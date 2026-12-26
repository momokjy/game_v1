import { fixJosa } from '../core/korean.mjs';
import {
  BATTLE_COLS,
  BATTLE_ROWS,
  STATUS_IDS,
} from '../core/constants.mjs';
import {
  computeHeroTotalStats,
  calcPhysicalDamage,
  calcMagicalDamage,
  getElementMultiplier,
  nextLevelXp,
} from '../core/contracts.mjs';
import { createRNG } from '../core/rng.mjs';
import { SKILLS } from '../data/skills.mjs';
import { ITEMS } from '../data/items.mjs';
import { collectGearFx } from '../data/equipment.mjs';
import {
  applyGearOnHit, applyGearOpening, applyGearRegen, applyGearThorns, gainCp, getGearCritMult, getGearPierce, getGearStrikeMods,
  getPartyBonus, getSkillMpCost,
} from './gearCombat.mjs';
import { rollBattleLoot } from '../core/loot.mjs';
import { getBondFx, mergeFx } from '../core/partyOps.mjs';
import {
  BLIND_MISS, advanceAlly, applyRegenStatus, applySkillAftermath, dashToTarget, findDashTile, getArmorMult, getSkillElement, getTraitMods, isBlinded, trySteal,
} from './companionCombat.mjs';
import { ENEMIES, getEnemyGroup } from '../data/enemies.mjs';
import { getHeroDef } from '../data/roster.mjs';
import { getUltimate } from '../data/ultimates.mjs';
import { BOSS_SCRIPTS } from '../data/bossScripts.mjs';
import { scaleEnemyDef } from '../data/wildlands.mjs';
import { getFollowLevel } from '../data/enemyTuning.mjs';
import { getDifficulty, getEasierDifficulty } from '../data/difficulty.mjs';
import {
  createBattleGrid,
  getReachableTiles,
  findPath,
  getAttackableTiles,
  getAoETiles,
  computeFlankBonus,
  getKnockbackDestination,
  dirToward,
  manhattan,
  isInBounds,
  tileKey,
  findPincerPartner,
  findSurroundPartner,
  getThreatTiles,
} from './grid.mjs';
import {
  getTerrainAt,
  getTerrainDef,
  getTerrainStrikeModifiers,
  getHazardDamage,
  isHazardTerrain,
} from './terrain.mjs';
import { decideEnemyAction, chooseHeroAutoAction } from './ai.mjs';

/** 보스가 기술에 맞아 기절할 확률의 배율. 장비의 기절은 gearCombat 에서 30%만 걸린다. 기절 한 번에 보스전이 기울지 않게 한다. */
export const BOSS_SKILL_STUN = 0.5;

/** 기술의 상태 이상이 이 대상에게 걸릴 확률. */
export function statusChanceOn(se, target) {
  const chance = se?.chance ?? 1;
  return target?.isBoss && se?.id === 'stun' ? chance * BOSS_SKILL_STUN : chance;
}

/**
 * 타격의 무게. 멈춤(초)·흔들림(세기, 초)·화면 당김(배율, 초)을 단계마다 또렷이 다르게 둔다.
 * 평타 < 기술·약점 < 치명타 < 처치 < 영창 저지 < 보스 마무리.
 */
export const IMPACT_WEIGHTS = Object.freeze({
  light: { stop: 0.035, shake: 1.6, shakeDur: 0.1, punch: 0, punchDur: 0 },
  heavy: { stop: 0.06, shake: 3, shakeDur: 0.16, punch: 0, punchDur: 0 },
  crit: { stop: 0.1, shake: 6, shakeDur: 0.26, punch: 0.022, punchDur: 0.3 },
  kill: { stop: 0.12, shake: 4.5, shakeDur: 0.26, punch: 0.012, punchDur: 0.26 },
  break: { stop: 0.16, shake: 7, shakeDur: 0.3, punch: 0.032, punchDur: 0.36 },
  bossKill: { stop: 0.22, shake: 10, shakeDur: 0.55, punch: 0.05, punchDur: 0.6 },
});

/** 한 번의 타격이 어느 무게인지 고른다. */
export function impactWeightOf(imp) {
  if (!imp) return 'light';
  if (imp.hpAfter <= 0) return imp.target?.isBoss ? 'bossKill' : 'kill';
  if (imp.isCrit) return 'crit';
  if (imp.weak || imp.heavy) return 'heavy';
  return 'light';
}

const NEGATIVE_STATUSES = new Set(['poison', 'burn', 'slow', 'stun', 'blind', 'armor_break', 'mark']);
const TURN_END_BUFFS = new Set(['atk_up', 'def_up', 'mag_up', 'shield', 'regen', 'taunt']);

const HERO_SLOTS = Object.freeze([
  { col: 2, row: 2 },
  { col: 1, row: 1 },
  { col: 1, row: 3 },
  { col: 2, row: 4 },
]);

/** 성흔 가속: CP를 태워 다음 차례를 즉시 가져온다. */
export const DRIVE_CP_COST = 60;

/** 기세 칸: 다섯 번째 차례마다 먼저 도달한 쪽이 보너스를 얻는다. 순서는 고정이라 앞당기거나 늦춰 노릴 수 있다. */
const TURN_BONUS_INTERVAL = 5;
const TURN_BONUS_CYCLE = Object.freeze(['crit', 'cp', 'power', 'heal']);
export const TURN_BONUS_INFO = Object.freeze({
  crit: { id: 'crit', name: '회심', short: '회심', color: '#ffd166', desc: '이번 차례의 공격이 반드시 치명타' },
  cp: { id: 'cp', name: '투지', short: '투지', color: '#ff9f43', desc: '차례 시작 시 투지 +30' },
  power: { id: 'power', name: '맹공', short: '맹공', color: '#ff6b6b', desc: '이번 차례의 피해 +25%' },
  heal: { id: 'heal', name: '활력', short: '활력', color: '#58d68d', desc: '차례 시작 시 HP 12% 회복' },
});

export const STATUS_LABELS = Object.freeze({
  poison: '중독',
  burn: '화상',
  slow: '둔화',
  stun: '기절',
  atk_up: '공격 상승',
  def_up: '방어 상승',
  mag_up: '마력 상승',
  shield: '보호막',
  regen: '재생',
  taunt: '도발',
  blind: '실명',
  armor_break: '갑옷 파손',
  mark: '표식',
});

const CRYSTAL_SLOTS = Object.freeze([
  { col: 8, row: 1 },
  { col: 8, row: 4 },
]);

function safeNum(val, fallback = 0) {
  return Number.isFinite(val) ? val : fallback;
}

function safeInt(val, fallback = 0) {
  return Number.isFinite(val) ? Math.round(val) : fallback;
}

function isValenUnit(unit) {
  if (!unit) return false;
  return unit.enemyId === 'boss_valen' || unit.id === 'boss_valen' || unit.role === 'boss_valen';
}

function isCrystalUnit(unit) {
  if (!unit) return false;
  return unit.enemyId === 'abyssal_crystal' || unit.role === 'crystal';
}

export function inferBackdrop(groupId = '') {
  if (groupId.includes('woods')) return 'woods';
  if (groupId.includes('ruins')) return 'ruins';
  if (groupId.includes('sanctum')) return 'sanctum';
  return 'field';
}

export function getActionCtbWeight(actionType, id = null) {
  if (actionType === 'defend') return 70;
  if (actionType === 'ultimate') return SKILLS[id]?.ctbWeight ?? 70;
  if (actionType === 'wait') return 65;
  if (actionType === 'item') return 85;
  if (actionType === 'attack') return 100;
  if (actionType === 'skill' || actionType === 'magic') {
    const sk = SKILLS[id];
    return sk?.ctbWeight ?? (sk?.category === 'ultimate' ? 70 : sk?.isMagic ? 120 : 108);
  }
  return 100;
}

export class BattleEngine {
  constructor(gameState, groupId, options = {}) {
    if (!gameState || !Array.isArray(gameState.party)) {
      throw new Error('BattleEngine requires gameState with a valid party array');
    }
    const group = getEnemyGroup(groupId);
    if (!group) {
      throw new Error(`Unknown enemy group: ${groupId}`);
    }

    this.gameState = gameState;
    this.groupId = groupId;
    this.group = group;
    this.options = options || {};
    this.mode = this.options.mode || 'normal';
    this.rng = this.options.rng || createRNG();
    this.audio = this.options.audio || null;
    this.particles = this.options.particles || null;
    this.onBattleEnd = this.options.onBattleEnd || null;
    this.onBossPhase2 = this.options.onBossPhase2 || null;
    this.onEnemyKilled = this.options.onEnemyKilled || null;
    this.autoBattle = Boolean(this.options.autoBattle);
    this.battleSpeed = this.options.battleSpeed === 2 ? 2 : 1;
    this.fastForwardHeld = false;
    this._autoTimer = 0;

    this.initialSnapshot = {
      party: structuredClone(gameState.party || []),
      inventory: structuredClone(gameState.inventory || {}),
      gold: safeInt(gameState.gold, 0),
      stats: structuredClone(gameState.stats || {}),
    };

    this.difficulty = getDifficulty(this.options.difficulty ? { options: this.options } : gameState);

    this._initBattle();
  }

  _initBattle() {
    this.grid = createBattleGrid(this.group.obstacles || [], this.group.terrain || []);
    this.backdrop = this.group.backdrop || inferBackdrop(this.groupId);
    this.bgm = this.group.bgm || (this.group.isBoss ? 'boss' : 'battle');
    this.isBossBattle = Boolean(this.group.isBoss);

    this.units = [];
    this.activeUnit = null;
    this.pendingAction = null;
    this.reachableTiles = [];
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.previewMovePath = [];

    this.valenPhase2 = false;
    this.telegraphedTiles = [];
    this.lastValenAction = null;
    this.ultCutIn = null;
    this.ultimate = null;
    this.phaseCard = null;
    this.gatherTiles = [];
    this.gatherCenters = [];
    this.safeTiles = [];
    this.summonCount = 0;
    this._strikeTally = null;
    this.floatingTexts = [];
    this.vfxEvents = [];
    this.battleLog = [];
    this.turnsTaken = 0;
    this.itemUses = 0;
    this.maxDamageDealt = 0;
    this.enemiesKilled = [];
    this.stolenItems = [];
    this.victorySummary = null;
    this.crystalSpawnCount = 0;
    this.tactics = { breaks: 0, pincers: 0, backs: 0, counters: 0, hazards: 0, drives: 0, heroKos: 0 };
    this.hitStopTimer = 0;
    this.impactPunch = null;
    this._moveOrigin = null;
    this._deferredMoments = [];
    this._deferredFollowups = [];
    this._deferredSplits = [];

    this.animTimer = 0;
    this.animClock = 0;
    this._scheduledEvents = [];
    this._deferVisuals = false;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
    this.enemyThinkTimer = 0;
    this._autoTimer = 0;
    this.fastForwardHeld = false;
    this._onAnimDone = null;
    this.phase = 'INTRO';
    this.introTimer = this.options.instant ? 0 : 0.75;

    if (this.mode === 'preemptive') {
      this.banner = { text: '선제공격!', subtext: '아군 선제 행동 & 투지 +15', color: '#58d68d', timer: 1.4 };
    } else if (this.mode === 'ambush') {
      this.banner = { text: '기습당했다!', subtext: '적 선제 행동 & 후방 노출', color: '#e74c3c', timer: 1.4 };
    } else {
      this.banner = { text: this.group.name || '전투 개시!', subtext: this.group.openingText || '', color: '#f4d03f', timer: this.group.openingText ? 1.6 : 1.1 };
    }
    this.bossIntro = null;

    const occupied = new Set();

    // Spawn heroes on left columns 1..2, rows 1..4
    for (let i = 0; i < this.gameState.party.length; i++) {
      const hero = this.gameState.party[i];
      const pos = this._findFreeHeroSlot(HERO_SLOTS[i], occupied);
      occupied.add(tileKey(pos.col, pos.row));

      const totals = computeHeroTotalStats(hero, ITEMS);
      const startHp = Math.max(0, Math.min(totals.maxHp, safeInt(hero.hp, totals.maxHp)));
      const startMp = Math.max(0, Math.min(totals.maxMp, safeInt(hero.mp, totals.maxMp)));
      let startCp = Math.max(0, Math.min(200, safeInt(hero.cp, 25)));
      let actionGauge = 0;

      if (this.mode === 'preemptive') {
        actionGauge = 85;
        startCp = Math.min(200, startCp + 15);
      }

      const gear = mergeFx(collectGearFx(hero.equipment, ITEMS), getBondFx(this.gameState, hero.id));
      const heroUnit = {
        gear,
        id: hero.id,
        sourceId: hero.id,
        name: hero.name,
        team: 'hero',
        isBoss: false,
        role: hero.role || 'hero',
        spriteId: getHeroDef(hero.id)?.spriteId || hero.id,
        flipSprite: Boolean(getHeroDef(hero.id)?.flipSprite),
        portraitId: hero.portraitId || hero.id,
        width: 32,
        height: 48,
        level: safeInt(hero.level, 1),
        hp: startHp,
        maxHp: totals.maxHp,
        mp: startMp,
        maxMp: totals.maxMp,
        cp: startCp,
        maxCp: 200,
        atk: totals.atk,
        def: totals.def,
        mag: totals.mag,
        defMag: Math.round((totals.def + totals.mag) * 0.5),
        spd: totals.spd,
        crit: totals.crit,
        eva: totals.eva,
        mov: totals.mov,
        rng: totals.rng,
        minRng: totals.minRng,
        element: gear.atkElement || hero.element || 'physical',
        weaknesses: [],
        resistances: [],
        skills: [...(hero.skills || [])],
        ultId: hero.ultId || null,
        trait: getHeroDef(hero.id)?.trait || null,
        col: pos.col,
        row: pos.row,
        dir: this.mode === 'ambush' ? 'left' : 'right',
        actionGauge,
        statuses: [],
        defending: false,
        abyssalArmor: false,
        hasMoved: false,
        hasActed: false,
        alive: startHp > 0,
        visualX: pos.col,
        visualY: pos.row,
        animOffsetY: 0,
        animPose: startHp > 0 ? 'idle' : 'down',
        walkFrame: 1,
        displayHp: startHp,
        afterimages: [],
        motionTrack: null,
        flashTimer: 0,
        shakeTimer: 0,
      };
      applyGearOpening(heroUnit);
      this.units.push(heroUnit);
    }
    this.coach = this._awakenStigma(this.group.awaken);

    // Spawn enemies from group definition
    const enemyEntries = this.group.members || this.group.enemies || [];
    const idCounts = new Map();
    for (const entry of enemyEntries) {
      idCounts.set(entry.enemyId, (idCounts.get(entry.enemyId) || 0) + 1);
    }
    const idSeen = new Map();

    for (const entry of enemyEntries) {
      const def = ENEMIES[entry.enemyId];
      if (!def) continue;

      const count = idCounts.get(entry.enemyId) || 1;
      const seen = (idSeen.get(entry.enemyId) || 0) + 1;
      idSeen.set(entry.enemyId, seen);
      const unitId = count > 1 ? `${entry.enemyId}_${seen}` : entry.enemyId;

      const pos = this._findNearestFreeTile(entry.col, entry.row, occupied);
      occupied.add(tileKey(pos.col, pos.row));

      this.units.push(this._createEnemyUnit(def, { id: unitId, pos, dir: entry.dir }));
    }

    const boss = this.units.find((u) => u.isBoss && u.script);
    // 멈춘 전투를 이어 갈 때는 보스 소개를 다시 띄우지 않는다
    if (boss && !this.options.instant && !this.options.resume) {
      this.introTimer = 2.6;
      this.banner = null;
      this.bossIntro = { unit: boss, kicker: boss.script.title, title: boss.name, text: boss.script.tagline, subtext: '', duration: 2.6 };
      this._playSfx('ult_focus');
    }

    const firstHero = this.units.find((u) => u.team === 'hero');
    this.cursorCol = firstHero ? firstHero.col : 1;
    this.cursorRow = firstHero ? firstHero.row : 2;

    if (this.options.instant) {
      this.skipIntro();
    }
  }

  _getPartyLevel() {
    const party = this.gameState.party || [];
    return party.reduce((sum, h) => sum + safeInt(h.level, 1), 0) / Math.max(1, party.length);
  }

  _createEnemyUnit(baseDef, { id, pos, dir = 'left' }) {
    const diff = this.difficulty;
    const def = scaleEnemyDef(baseDef, this.group.targetLevel || getFollowLevel(baseDef, this._getPartyLevel()));
    const maxHp = Math.max(1, Math.round(safeInt(def.maxHp ?? def.hp, 50) * diff.hp));
    const maxMp = Math.max(0, safeInt(def.mp, 0));

    return {
      id,
      enemyId: def.id,
      name: def.name,
      team: 'enemy',
      isBoss: Boolean(def.isBoss),
      role: def.role || def.aiRole || 'melee',
      aiRole: def.aiRole || def.role || 'melee',
      spriteId: def.spriteId || def.id,
      portraitId: def.spriteId || def.id,
      width: safeInt(def.width, 32),
      height: safeInt(def.height, 48),
      level: safeInt(def.level, 1),
      hp: maxHp,
      maxHp,
      mp: maxMp,
      maxMp,
      cp: 0,
      maxCp: 100,
      atk: Math.max(1, Math.round(safeInt(def.atk, 10) * diff.power)),
      def: Math.max(0, safeInt(def.def, 8)),
      mag: Math.max(0, Math.round(safeInt(def.mag, 10) * diff.power)),
      defMag: Math.max(0, safeInt(def.defMag ?? def.def, 8)),
      spd: Math.max(1, Math.round(safeInt(def.spd, 10) * diff.spd)),
      crit: safeNum(def.crit, 0.05),
      eva: safeNum(def.eva, 0.03),
      mov: Math.max(0, safeInt(def.mov, 3)),
      rng: Math.max(1, safeInt(def.rng, 1)),
      minRng: Math.max(1, safeInt(def.minRng, 1)),
      element: def.element || 'physical',
      weaknesses: [...(def.weaknesses || [])],
      resistances: [...(def.resistances || [])],
      skills: [...(def.skills || [])],
      xp: Math.max(0, safeInt(def.xp, 0)),
      gold: Math.max(0, safeInt(def.gold, 0)),
      drops: Array.isArray(def.drops) ? def.drops.map((d) => ({ ...d })) : [],
      elite: Boolean(def.elite),
      gearPool: def.gearPool || null,
      noLoot: Boolean(def.noLoot),
      sureLoot: Boolean(def.sureLoot),
      fleeAfter: safeInt(def.fleeAfter, 0),
      immune: def.immune || null,
      species: def.species || null,
      charge: def.charge ? { ...def.charge } : null,
      chargeCd: def.charge ? Math.max(0, safeInt(def.charge.openAfter, 1)) : 0,
      enrage: def.enrage || null,
      script: BOSS_SCRIPTS[def.id] || null,
      phaseIndex: 0,
      scriptStep: 0,
      totem: def.totem || null,
      novaPoise: safeInt(def.novaPoise, 0),
      col: pos.col,
      row: pos.row,
      dir: this.mode === 'preemptive' ? 'right' : (dir || 'left'),
      actionGauge: this.mode === 'ambush' ? 85 : 0,
      statuses: [],
      defending: false,
      abyssalArmor: false,
      hasMoved: false,
      hasActed: false,
      alive: true,
      visualX: pos.col,
      visualY: pos.row,
      animOffsetY: 0,
      animPose: 'idle',
      walkFrame: 1,
      displayHp: maxHp,
      afterimages: [],
      motionTrack: null,
      flashTimer: 0,
      shakeTimer: 0,
    };
  }

  _findFreeHeroSlot(preferred, occupied) {
    if (
      preferred &&
      isInBounds(preferred.col, preferred.row, BATTLE_COLS, BATTLE_ROWS) &&
      !this.grid.obstacles.has(tileKey(preferred.col, preferred.row)) &&
      !occupied.has(tileKey(preferred.col, preferred.row))
    ) {
      return preferred;
    }

    for (let col = 1; col <= 2; col++) {
      for (let row = 1; row <= 4; row++) {
        const key = tileKey(col, row);
        if (!this.grid.obstacles.has(key) && !occupied.has(key)) {
          return { col, row };
        }
      }
    }

    return this._findNearestFreeTile(1, 2, occupied);
  }

  /** 성흔이 처음 깨어나는 싸움. 투지를 채워 주고, 오의를 쓸 때까지 방법을 일러 준다. 악몽에서는 도와주지 않는다. */
  _awakenStigma(awaken) {
    if (!awaken || this.gameState.flags?.[awaken.flag] || this.difficulty.id === 'nightmare') return null;
    const unit = this.units.find((u) => u.id === awaken.heroId && u.hp > 0);
    if (!unit?.ultId) return null;
    unit.cp = Math.max(unit.cp || 0, awaken.cp);
    return { unitId: unit.id, flag: awaken.flag };
  }

  _findNearestFreeTile(targetCol, targetRow, occupiedSet = null) {
    const occupied = occupiedSet || new Set(
      this.units.filter((u) => u.hp > 0).map((u) => tileKey(u.col, u.row)),
    );

    const startCol = Math.max(0, Math.min(BATTLE_COLS - 1, safeInt(targetCol, 0)));
    const startRow = Math.max(0, Math.min(BATTLE_ROWS - 1, safeInt(targetRow, 0)));
    const startKey = tileKey(startCol, startRow);

    if (!this.grid.obstacles.has(startKey) && !occupied.has(startKey)) {
      return { col: startCol, row: startRow };
    }

    let best = null;
    let bestDist = Infinity;
    for (let row = 0; row < BATTLE_ROWS; row++) {
      for (let col = 0; col < BATTLE_COLS; col++) {
        const key = tileKey(col, row);
        if (this.grid.obstacles.has(key) || occupied.has(key)) continue;
        const d = manhattan(startCol, startRow, col, row);
        if (d < bestDist) {
          bestDist = d;
          best = { col, row };
        }
      }
    }

    return best || { col: startCol, row: startRow };
  }

  retryBattle({ ease = false } = {}) {
    this.retryCount = (this.retryCount || 0) + 1;
    if (ease) {
      const easier = getEasierDifficulty(this.difficulty.id);
      if (easier) {
        this.difficulty = easier;
        this.gameState.options = { ...(this.gameState.options || {}), difficulty: easier.id };
      }
    }
    this.gameState.party = structuredClone(this.initialSnapshot.party);
    this.gameState.inventory = structuredClone(this.initialSnapshot.inventory);
    this.gameState.gold = this.initialSnapshot.gold;
    this.gameState.stats = structuredClone(this.initialSnapshot.stats);
    this._initBattle();
    this._playBgm(this.bgm);
  }

  _playSfx(sfxId) {
    if (!sfxId || !this.audio) return;
    if (typeof this.audio.playSfx === 'function') {
      this.audio.playSfx(sfxId);
    } else if (typeof this.audio.play === 'function') {
      this.audio.play(sfxId);
    }
  }

  _playBgm(bgmId) {
    if (!bgmId || !this.audio) return;
    if (typeof this.audio.playBgm === 'function') {
      this.audio.playBgm(bgmId);
    }
  }

  _emitVfx(vfxId, col, row, opts = {}) {
    if (this._deferVisuals) {
      this._deferredVfx.push({ vfxId: vfxId || 'hit', col, row, opts });
      return;
    }
    const event = { vfx: vfxId || 'hit', col, row, timer: 0.45 };
    this.vfxEvents.push(event);
    if (!this.particles) return;
    if (typeof this.particles.spawnBattleVfx === 'function') {
      this.particles.spawnBattleVfx(vfxId, col, row, opts);
    } else if (typeof this.particles.emit === 'function') {
      this.particles.emit(vfxId, col, row, opts);
    } else if (typeof this.particles.spawn === 'function') {
      this.particles.spawn(vfxId, col, row, opts);
    }
  }

  _addFloatingText(col, row, text, color = '#ffffff', isCrit = false, extra = {}) {
    const entry = {
      col,
      row,
      text: String(text),
      color,
      isCrit,
      yOffset: safeNum(extra?.yOffset, 0),
      subTag: Boolean(extra?.subTag),
      part: Boolean(extra?.part),
      timer: isCrit ? 1.15 : 0.9,
      maxTimer: isCrit ? 1.15 : 0.9,
    };
    if (this._deferVisuals) {
      this._deferredTexts.push(entry);
      return;
    }
    this.floatingTexts.push(entry);
  }

  _playImpactSfx(sfxId) {
    if (!sfxId) return;
    if (this._deferVisuals) {
      if (!this._deferredSfx.includes(sfxId)) {
        this._deferredSfx.push(sfxId);
      }
      return;
    }
    this._playSfx(sfxId);
  }

  /** 화면에서 타격이 닿는 순간에 실행한다. 연출을 미루지 않는 중이면 곧바로 실행한다. */
  _atImpact(fn) {
    if (this._deferVisuals) this._deferredMoments.push(fn);
    else fn();
  }

  _beginVisualDeferral() {
    this._deferVisuals = true;
    this._deferredMoments = [];
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
    this._deferredFollowups = [];
    this._deferredSplits = [];
  }

  _takeDeferredBatch(targetUnitSet = null) {
    this._deferVisuals = false;
    const moments = this._deferredMoments;
    this._deferredMoments = [];
    const followups = this._deferredFollowups;
    const splits = this._deferredSplits;
    this._deferredFollowups = [];
    this._deferredSplits = [];
    const impacts = this._deferredImpacts;
    const vfxList = this._deferredVfx;
    const texts = this._deferredTexts;
    const sfx = this._deferredSfx;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
    return {
      impacts,
      vfxList,
      texts,
      sfx,
      followups,
      splits,
      apply: () => {
        for (const s of sfx) this._playSfx(s);
        for (const v of vfxList) this._emitVfx(v.vfxId, v.col, v.row, v.opts);
        for (const ft of texts) this.floatingTexts.push(ft);
        for (const imp of impacts) this._triggerTargetImpact(imp);
        if (targetUnitSet) {
          for (const u of targetUnitSet) u.displayHp = u.hp;
        }
        for (const moment of moments) moment();
      },
    };
  }

  /** 타격 순간 화면을 아주 짧게 멈춰 무게감을 준다. 남은 연출 시간도 같은 만큼 늘린다. */
  _addHitStop(seconds) {
    if (this.options.instant || !(seconds > 0)) return;
    const extra = Math.max(0, seconds - this.hitStopTimer);
    this.hitStopTimer = Math.max(this.hitStopTimer, seconds);
    if (this.phase === 'ANIMATING') this.animTimer += extra;
  }

  /** 정해 둔 무게대로 멈추고, 때린 쪽에서 맞은 쪽으로 흔들고, 맞은 자리로 화면을 잠깐 당긴다. */
  _applyImpactWeight(weightId, col, row, dirX = 0, dirY = 0) {
    const w = IMPACT_WEIGHTS[weightId] || IMPACT_WEIGHTS.light;
    this._addHitStop(w.stop);
    const dir = dirX || dirY ? { x: dirX, y: dirY } : null;
    this.particles?.triggerShake?.(w.shake, w.shakeDur, dir);
    if (w.punch > 0 && !this.options.instant && !this.ultimate) {
      const cur = this.impactPunch;
      if (!cur || w.punch >= cur.strength * Math.max(0, 1 - cur.t / cur.dur)) {
        this.impactPunch = { col, row, strength: w.punch, dur: w.punchDur, t: 0 };
      }
    }
  }

  /**
   * 연타 기술은 한 방씩 끊어 보여주고, 협공·반격은 본 타격 뒤에 이어 붙인다.
   * @returns {number} 기본 연출보다 더 필요한 시간(초)
   */
  _scheduleImpactBatch(at, batch, { gap = 0.10 } = {}) {
    const maxHits = Math.max(1, ...batch.splits.map((sp) => sp.hits.length));
    for (let h = 0; h < maxHits - 1; h += 1) {
      this._scheduleAt(at + h * gap, () => {
        let struck = false;
        for (const sp of batch.splits) {
          const dmg = sp.hits[h];
          if (!(dmg > 0)) continue;
          struck = true;
          const dealt = sp.hits.slice(0, h + 1).reduce((a, b) => a + b, 0);
          const u = sp.target;
          u.displayHp = Math.max(1, sp.hpBefore - dealt);
          u.flashTimer = 0.14;
          u.shakeTimer = 0.18;
          u.animPose = 'hit';
          this._emitVfx('hit', sp.col, sp.row);
          this._addFloatingText(
            sp.col + (h % 2 === 0 ? -0.22 : 0.22),
            sp.row,
            `-${dmg}`,
            '#ffd9a0',
            false,
            { yOffset: -4 - h * 5, part: true },
          );
        }
        if (struck) {
          this._playSfx('hit');
          this._addHitStop(0.03);
          this.particles?.triggerShake?.(2, 0.1);
        }
      });
    }
    const mainAt = at + (maxHits - 1) * gap;
    this._scheduleAt(mainAt, () => batch.apply());
    const lead = (maxHits - 1) * gap;
    return Math.max(lead, lead + this._scheduleFollowups(mainAt, batch.followups));
  }

  /** 협공·반격을 하나씩 이어 붙인다. 더 필요한 시간(초)을 돌려준다. */
  _scheduleFollowups(from, followups) {
    let extra = 0;
    followups.forEach((fu, i) => {
      const t = from + 0.12 + i * 0.22;
      this._startUnitLunge(fu.unit, fu.col, fu.row, {
        startDelay: t,
        dashDur: 0.10,
        holdDur: 0.10,
        returnDur: 0.12,
        poseOnStrike: 'attack',
      });
      this._scheduleAt(t + 0.10, () => {
        this._playSfx(fu.sfx || 'slash');
        this._emitVfx(fu.vfx || 'slash', fu.col, fu.row);
        this._addFloatingText(fu.col, fu.row, fu.text, fu.color, false, { yOffset: -8 });
        fu.target.flashTimer = 0.18;
        fu.target.shakeTimer = 0.2;
        this._addHitStop(0.04);
      });
      extra = 0.30 + i * 0.22;
    });
    return extra;
  }

  // ---------------------------------------------------------------------------
  // 필살기 전용 장면
  // ---------------------------------------------------------------------------

  /** 공격을 계산하기 전에 부른다. 밀려나거나 쓰러지기 전의 자리를 장면에 남겨 둔다. */
  _beginUltimate(skill, { unit, targets = [], tiles = [], focusTile = null, delay = 0, overcharge = 0 }) {
    const plan = getUltimate(skill.id);
    if (!plan) return null;
    const spot = (u) => ({ col: u.col, row: u.row });
    const lead = delay + plan.cutIn;
    const ult = {
      ...plan,
      skillId: skill.id,
      name: skill.name,
      element: skill.element || 'physical',
      unit,
      caster: spot(unit),
      targets: targets.map(spot),
      tiles: tiles.map(spot),
      allies: this.units.filter((u) => u.team === unit.team && u.hp > 0).map(spot),
      focusTile: focusTile ? spot(focusTile) : null,
      lead,
      startAt: this.animClock + lead,
      t: -lead,
      hits: 0,
      total: 0,
      hitPulseAt: -9,
      skipped: false,
    };
    this.ultimate = ult;
    this._strikeTally = [];
    const openCutIn = () => {
      this.ultCutIn = { unit, skill, overcharge, shout: plan.shout, timer: plan.cutIn, duration: plan.cutIn };
      this._playSfx('ultimate');
    };
    if (delay > 0) this._scheduleAt(delay, openCutIn);
    else openCutIn();
    for (const [at, sfxId] of plan.sfx) {
      this._scheduleAt(lead + at, () => {
        if (!ult.skipped || at >= ult.finalAt) this._playSfx(sfxId);
      });
    }
    return ult;
  }

  /** 계산해 둔 피해를 장면의 타격 시각에 맞춰 나눠 보여 준다. 전체 연출 시간(초)을 돌려준다. */
  _scheduleUltimate(ult, batch) {
    const struck = (this._strikeTally || []).filter((entry) => entry.dealt > 0);
    this._strikeTally = null;
    const total = struck.reduce((sum, entry) => sum + entry.dealt, 0);
    const share = ult.hitAt.length > 0 ? 0.54 / ult.hitAt.length : 0;
    ult.hitAt.forEach((at, i) => {
      this._scheduleAt(ult.lead + at, () => {
        for (const { target, before, dealt, col, row } of struck) {
          const part = Math.max(1, Math.round(dealt * share));
          target.displayHp = Math.max(1, before - part * (i + 1));
          target.flashTimer = 0.14;
          target.shakeTimer = 0.2;
          target.animPose = 'hit';
          ult.total = Math.min(total, ult.total + part);
          this._addFloatingText(col + (i % 2 ? 0.24 : -0.24), row, `-${part}`, '#ffd9a0', false, { yOffset: -6 - i * 6, part: true });
        }
        if (struck.length === 0) return;
        ult.hits += 1;
        ult.hitPulseAt = ult.t;
        this._addHitStop(0.05);
      });
    });
    const end = ult.lead + ult.length;
    // 결정타 순간에는 피해 숫자만 남기고, 상태 변화는 장면이 걷힌 뒤에 알려 준다
    const notes = batch.texts.filter((ft) => ft.subTag || !/-\d+$/.test(ft.text) || /지연/.test(ft.text));
    batch.texts.splice(0, batch.texts.length, ...batch.texts.filter((ft) => !notes.includes(ft)));
    if (notes.length > 0) this._scheduleAt(end - 0.1, () => this.floatingTexts.push(...notes));
    this._scheduleAt(ult.lead + ult.finalAt, () => {
      ult.total = total;
      if (struck.length > 0) ult.hits += 1;
      ult.hitPulseAt = ult.t;
      batch.apply();
      this._addHitStop(0.12);
    });
    return (notes.length > 0 ? end + 0.25 : end) + this._scheduleFollowups(end - 0.1, batch.followups);
  }

  /** 장면을 빨리 감는다. 판정은 이미 끝나 있으므로 결과는 달라지지 않는다. */
  skipUltimate() {
    if (!this.ultimate || this.ultimate.skipped) return false;
    this.ultimate.skipped = true;
    return true;
  }

  _triggerTargetImpact(imp) {
    const target = imp.target;
    if (!target) return;
    target.displayHp = imp.hpAfter ?? target.hp;
    const slideFrom = target.visualHold;
    target.visualHold = null;
    if (imp.kind === 'miss') {
      const dx = imp.attacker ? target.col - imp.attacker.col : 1;
      const dy = imp.attacker ? target.row - imp.attacker.row : 0;
      const norm = Math.hypot(dx, dy) || 1;
      const sx = -dy / norm * 0.24;
      const sy = (dx / norm * 0.20) || -0.18;
      target.motionTrack = {
        kind: 'recoil',
        startAt: this.animClock,
        duration: 0.24,
        baseX: target.col,
        baseY: target.row,
        offsetX: sx,
        offsetY: sy,
      };
      return;
    }
    if (imp.kind === 'support') {
      target.motionTrack = {
        kind: 'hop',
        startAt: this.animClock,
        duration: 0.28,
        height: 4.5,
      };
      return;
    }
    target.flashTimer = 0.25;
    target.shakeTimer = 0.25;
    target.animPose = target.hp <= 0 ? 'hit' : 'hit';
    const ax = imp.attacker ? imp.attacker.col : target.col + (target.team === 'enemy' ? -1 : 1);
    const ay = imp.attacker ? imp.attacker.row : target.row;
    let kx = target.col - ax;
    let ky = target.row - ay;
    const len = Math.hypot(kx, ky) || 1;
    const recoilMag = imp.isCrit ? 0.34 : 0.22;
    if (Math.abs(kx) < 0.01 && Math.abs(ky) < 0.01) kx = target.team === 'enemy' ? 1 : -1;
    const isKill = imp.hpAfter <= 0;
    this._applyImpactWeight(impactWeightOf(imp), target.col, target.row, kx / len, ky / len);
    if (isKill) {
      this.particles?.spawnBattleVfx?.('defeat_burst', target.col, target.row, { isBoss: target.isBoss });
    } else {
      this.particles?.spawnBattleVfx?.(imp.isCrit ? 'impact_crit' : 'impact', target.col, target.row, {
        dirX: kx / len,
        dirY: ky / len,
      });
    }
    if (slideFrom && (slideFrom.col !== target.col || slideFrom.row !== target.row)) {
      target.motionTrack = {
        kind: 'slide',
        startAt: this.animClock,
        duration: 0.24,
        fromX: slideFrom.col,
        fromY: slideFrom.row,
      };
      this.particles?.spawnBattleVfx?.('walk_dust', slideFrom.col, slideFrom.row);
      return;
    }
    target.motionTrack = {
      kind: 'recoil',
      startAt: this.animClock,
      duration: 0.28,
      baseX: target.col,
      baseY: target.row,
      offsetX: (kx / len) * recoilMag,
      offsetY: (ky / len) * recoilMag,
    };
  }

  _scheduleAt(delaySec, fn) {
    this._scheduledEvents.push({
      at: this.animClock + Math.max(0, delaySec),
      fn,
    });
  }

  _startUnitPathWalk(unit, waypoints, duration, { startDelay = 0, playSteps = true } = {}) {
    if (!unit || !Array.isArray(waypoints) || waypoints.length < 2) return;
    unit.visualX = waypoints[0].col;
    unit.visualY = waypoints[0].row;
    const initTrack = () => {
      unit.motionTrack = {
        kind: 'walk',
        startAt: this.animClock,
        duration: Math.max(0.16, duration),
        waypoints,
        playSteps,
        lastStepSeg: 0,
      };
      unit.animPose = 'walk';
      unit.walkFrame = 0;
      unit.walkTrail = [{ col: waypoints[0].col, row: waypoints[0].row }];
      if (waypoints[1].col !== waypoints[0].col || waypoints[1].row !== waypoints[0].row) {
        unit.dir = dirToward(waypoints[0].col, waypoints[0].row, waypoints[1].col, waypoints[1].row);
      }
      if (playSteps) this._playSfx('step');
      this.particles?.spawnBattleVfx?.('walk_dust', waypoints[0].col, waypoints[0].row);
    };
    if (startDelay <= 0) initTrack();
    else this._scheduleAt(startDelay, initTrack);
  }

  _startUnitLunge(unit, toCol, toRow, opts = {}) {
    if (!unit) return;
    const fromCol = opts.fromCol ?? unit.col;
    const fromRow = opts.fromRow ?? unit.row;
    const startDelay = opts.startDelay || 0;
    const dashDur = opts.dashDur ?? 0.14;
    const holdDur = opts.holdDur ?? 0.16;
    const returnDur = opts.returnDur ?? 0.14;
    const poseOnStrike = opts.poseOnStrike || 'attack';

    const dx = toCol - fromCol;
    const dy = toRow - fromRow;
    const dist = Math.hypot(dx, dy);
    let toX = toCol;
    let toY = toRow;
    if (dist <= 0.01) {
      const nudge = unit.dir === 'left' ? -0.35 : unit.dir === 'up' ? 0 : unit.dir === 'down' ? 0 : 0.35;
      const nudgeY = unit.dir === 'up' ? -0.35 : unit.dir === 'down' ? 0.35 : 0;
      toX = fromCol + nudge;
      toY = fromRow + nudgeY;
    } else if (dist <= 1.5) {
      toX = fromCol + dx * 0.50;
      toY = fromRow + dy * 0.50;
    } else {
      toX = toCol - (dx / dist) * 0.62;
      toY = toRow - (dy / dist) * 0.62;
    }

    const startFn = () => {
      if (toCol !== fromCol || toRow !== fromRow) {
        unit.dir = dirToward(fromCol, fromRow, toCol, toRow);
      }
      unit.motionTrack = {
        kind: 'lunge',
        startAt: this.animClock,
        dashDur,
        holdDur,
        returnDur,
        fromX: fromCol,
        fromY: fromRow,
        toX,
        toY,
        restX: unit.col,
        restY: unit.row,
        poseOnStrike,
        useDashRun: dist > 1.5,
        ghostAccum: 0,
      };
      unit.animPose = dist > 1.5 ? 'walk' : poseOnStrike;
      this.particles?.spawnBattleVfx?.('dash_dust', fromCol, fromRow);
    };
    if (startDelay <= 0) startFn();
    else this._scheduleAt(startDelay, startFn);
  }

  _startUnitPose(unit, poseKey, duration, { startDelay = 0, floatPx = 0, backStep = 0 } = {}) {
    if (!unit) return;
    const startFn = () => {
      let stepX = 0;
      let stepY = 0;
      if (backStep !== 0) {
        stepX = unit.dir === 'left' ? backStep : unit.dir === 'right' ? -backStep : 0;
        stepY = unit.dir === 'up' ? backStep : unit.dir === 'down' ? -backStep : 0;
      }
      unit.motionTrack = {
        kind: 'pose',
        startAt: this.animClock,
        duration: Math.max(0.12, duration),
        poseKey,
        floatPx,
        baseX: unit.col,
        baseY: unit.row,
        stepX,
        stepY,
      };
      unit.animPose = poseKey;
    };
    if (startDelay <= 0) startFn();
    else this._scheduleAt(startDelay, startFn);
  }

  _tickUnitChoreography(stepDt) {
    // 1. Fire any scheduled timeline events whose trigger time arrived
    if (this._scheduledEvents.length > 0) {
      this._scheduledEvents.sort((a, b) => a.at - b.at);
      while (this._scheduledEvents.length > 0 && this._scheduledEvents[0].at <= this.animClock + 1e-6) {
        const ev = this._scheduledEvents.shift();
        ev.fn?.();
      }
    }

    // 2. Advance each unit's active motion track & afterimages
    const lerpAlpha = Math.min(1, stepDt * 14);
    for (const u of this.units) {
      if (u.flashTimer > 0) u.flashTimer = Math.max(0, u.flashTimer - stepDt);
      if (u.shakeTimer > 0) u.shakeTimer = Math.max(0, u.shakeTimer - stepDt);

      // Decay afterimages
      if (Array.isArray(u.afterimages) && u.afterimages.length > 0) {
        for (let i = u.afterimages.length - 1; i >= 0; i -= 1) {
          u.afterimages[i].alpha -= stepDt * 3.8;
          if (u.afterimages[i].alpha <= 0) u.afterimages.splice(i, 1);
        }
      }

      if ((u.displayHp ?? u.hp) <= 0 && u.hp <= 0) u.deathTimer = (u.deathTimer || 0) + stepDt;
      else u.deathTimer = 0;

      const tr = u.motionTrack;
      if (!tr && u.visualHold) {
        u.visualX = u.visualHold.col;
        u.visualY = u.visualHold.row;
        continue;
      }
      if (!tr) {
        u.visualX += (u.col - u.visualX) * lerpAlpha;
        u.visualY += (u.row - u.visualY) * lerpAlpha;
        u.animOffsetY += (0 - (u.animOffsetY || 0)) * lerpAlpha;
        if (Math.abs(u.col - u.visualX) < 0.01) u.visualX = u.col;
        if (Math.abs(u.row - u.visualY) < 0.01) u.visualY = u.row;
        if ((u.displayHp ?? u.hp) <= 0) {
          u.animPose = 'down';
        } else if (u.animPose !== 'hit' || u.flashTimer <= 0) {
          u.animPose = 'idle';
        }
        continue;
      }

      const el = Math.max(0, this.animClock - tr.startAt);
      if (tr.kind === 'walk') {
        const p = Math.min(1, el / tr.duration);
        const segCount = tr.waypoints.length - 1;
        const segFloat = p * segCount;
        const segIdx = Math.min(segCount - 1, Math.floor(segFloat));
        const segT = segFloat - segIdx;
        const p0 = tr.waypoints[segIdx];
        const p1 = tr.waypoints[segIdx + 1];
        u.visualX = p0.col + (p1.col - p0.col) * segT;
        u.visualY = p0.row + (p1.row - p0.row) * segT;
        u.animOffsetY = -Math.abs(Math.sin(segT * Math.PI)) * 3.2;
        if (p1.col !== p0.col || p1.row !== p0.row) {
          u.dir = dirToward(p0.col, p0.row, p1.col, p1.row);
        }
        u.animPose = 'walk';
        u.walkFrame = Math.floor(el * 12) % 3;
        if (segIdx !== tr.lastStepSeg) {
          tr.lastStepSeg = segIdx;
          if (!Array.isArray(u.walkTrail)) u.walkTrail = [];
          u.walkTrail.push({ col: p0.col, row: p0.row });
          if (tr.playSteps) this._playSfx('step');
          this.particles?.spawnBattleVfx?.('walk_dust', p0.col, p0.row);
        }
        if (p >= 1) {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = 'idle';
          u.walkTrail = [];
          u.motionTrack = null;
        }
      } else if (tr.kind === 'lunge') {
        const total = tr.dashDur + tr.holdDur + tr.returnDur;
        if (el < tr.dashDur) {
          const t = el / Math.max(0.001, tr.dashDur);
          const ease = 1 - (1 - t) * (1 - t);
          u.visualX = tr.fromX + (tr.toX - tr.fromX) * ease;
          u.visualY = tr.fromY + (tr.toY - tr.fromY) * ease;
          u.animOffsetY = -Math.sin(t * Math.PI) * 3.5;
          u.animPose = tr.useDashRun && t < 0.72 ? 'walk' : tr.poseOnStrike;
          u.walkFrame = Math.floor(el * 14) % 3;
          tr.ghostAccum += stepDt;
          if (tr.ghostAccum >= 0.032) {
            tr.ghostAccum = 0;
            u.afterimages.push({
              gx: u.visualX,
              gy: u.visualY,
              offsetY: u.animOffsetY,
              facing: u.dir,
              poseKey: u.animPose,
              walkFrame: u.walkFrame,
              alpha: 0.45,
            });
          }
        } else if (el < tr.dashDur + tr.holdDur) {
          u.visualX = tr.toX;
          u.visualY = tr.toY;
          u.animOffsetY = 0;
          u.animPose = tr.poseOnStrike;
        } else if (el < total) {
          const t = (el - tr.dashDur - tr.holdDur) / Math.max(0.001, tr.returnDur);
          const ease = t * (2 - t);
          u.visualX = tr.toX + (tr.restX - tr.toX) * ease;
          u.visualY = tr.toY + (tr.restY - tr.toY) * ease;
          u.animOffsetY = -Math.sin(t * Math.PI) * 2.5;
          u.animPose = 'walk';
          u.walkFrame = Math.floor(el * 12) % 3;
        } else {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = (u.displayHp ?? u.hp) <= 0 ? 'down' : 'idle';
          u.motionTrack = null;
        }
      } else if (tr.kind === 'slide') {
        const p = Math.min(1, el / tr.duration);
        const ease = 1 - (1 - p) * (1 - p) * (1 - p);
        u.visualX = tr.fromX + (u.col - tr.fromX) * ease;
        u.visualY = tr.fromY + (u.row - tr.fromY) * ease;
        u.animOffsetY = -Math.sin(p * Math.PI) * 3;
        u.animPose = 'hit';
        if (p >= 1) {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = (u.displayHp ?? u.hp) <= 0 ? 'down' : 'idle';
          u.motionTrack = null;
        }
      } else if (tr.kind === 'recoil') {
        const p = Math.min(1, el / tr.duration);
        const env = p < 0.3 ? (p / 0.3) : Math.max(0, 1 - (p - 0.3) / 0.7);
        u.visualX = tr.baseX + tr.offsetX * env;
        u.visualY = tr.baseY + tr.offsetY * env;
        u.animOffsetY = -env * 2.0;
        u.animPose = (u.displayHp ?? u.hp) <= 0 && p >= 0.78 ? 'down' : (u.flashTimer > 0 ? 'hit' : 'idle');
        if (p >= 1) {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = (u.displayHp ?? u.hp) <= 0 ? 'down' : 'idle';
          u.motionTrack = null;
        }
      } else if (tr.kind === 'hop') {
        const p = Math.min(1, el / tr.duration);
        u.animOffsetY = -Math.sin(p * Math.PI) * tr.height;
        if (p >= 1) {
          u.animOffsetY = 0;
          u.motionTrack = null;
        }
      } else if (tr.kind === 'pose') {
        const p = Math.min(1, el / tr.duration);
        const env = Math.sin(p * Math.PI);
        u.animPose = tr.poseKey;
        u.animOffsetY = -tr.floatPx * env;
        u.visualX = tr.baseX + (tr.stepX || 0) * Math.min(1, env * 1.4);
        u.visualY = tr.baseY + (tr.stepY || 0) * Math.min(1, env * 1.4);
        if (p >= 1) {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = (u.displayHp ?? u.hp) <= 0 ? 'down' : 'idle';
          u.motionTrack = null;
        }
      }
    }
  }

  _flushChoreography() {
    while (this._scheduledEvents.length > 0) {
      const ev = this._scheduledEvents.shift();
      ev.fn?.();
    }
    this._deferVisuals = false;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
    this._deferredFollowups = [];
    this._deferredSplits = [];
    this.hitStopTimer = 0;
    this.impactPunch = null;
    for (const u of this.units) {
      u.motionTrack = null;
      u.visualHold = null;
      u.afterimages = [];
      u.walkTrail = [];
      u.visualX = u.col;
      u.visualY = u.row;
      u.animOffsetY = 0;
      u.displayHp = u.hp;
      u.animPose = u.hp <= 0 ? 'down' : 'idle';
    }
  }

  _log(message) {
    if (!message) return;
    this.battleLog.push(fixJosa(message));
    if (this.battleLog.length > 50) {
      this.battleLog.shift();
    }
  }

  hasStatus(unit, statusId) {
    return Array.isArray(unit?.statuses) && unit.statuses.some((s) => s.id === statusId && s.duration > 0);
  }

  _applyStatus(unit, statusId, duration = 2, extra = {}) {
    if (!unit || unit.hp <= 0 || !STATUS_IDS.includes(statusId)) return;
    if (unit.gear?.immune?.includes(statusId) || unit.immune?.includes(statusId)) {
      this._addFloatingText(unit.col, unit.row, '면역', '#bfe8ff', false, { yOffset: 12 });
      return;
    }
    if (!Array.isArray(unit.statuses)) unit.statuses = [];
    const existing = unit.statuses.find((s) => s.id === statusId);
    const dur = Math.max(1, safeInt(duration, 2));
    if (existing) {
      existing.duration = Math.max(existing.duration, dur);
      Object.assign(existing, extra);
    } else {
      unit.statuses.push({ id: statusId, duration: dur, ...extra });
    }
    if (statusId === 'stun' && unit.casting && !unit.isBoss) {
      this._breakCast(unit, null);
    }
  }

  /** 버프 배율. 스킬 데이터의 value를 그대로 쓰고, 값이 없으면 25%로 본다. */
  _getBuffMult(unit, statusId) {
    const st = Array.isArray(unit?.statuses)
      ? unit.statuses.find((x) => x.id === statusId && x.duration > 0)
      : null;
    if (!st) return 1;
    return 1 + Math.max(0, safeNum(st.value, 0.25));
  }

  _cleanseNegativeStatuses(unit) {
    if (!unit || !Array.isArray(unit.statuses)) return 0;
    const before = unit.statuses.length;
    unit.statuses = unit.statuses.filter((s) => !NEGATIVE_STATUSES.has(s.id));
    return before - unit.statuses.length;
  }

  getEffectiveSpd(unit) {
    const base = Math.max(1, safeNum(unit?.spd, 10));
    const mult = this.hasStatus(unit, 'slow') ? 0.70 : 1.0;
    return Math.max(1, Math.round(base * mult));
  }

  getAliveUnits() {
    return this.units.filter((u) => u.hp > 0);
  }

  getHeroes(aliveOnly = true) {
    return this.units.filter((u) => u.team === 'hero' && (!aliveOnly || u.hp > 0));
  }

  getEnemies(aliveOnly = true) {
    return this.units.filter((u) => u.team === 'enemy' && (!aliveOnly || u.hp > 0));
  }

  getUnitAt(col, row) {
    return this.units.find((u) => u.hp > 0 && u.col === col && u.row === row) || null;
  }

  getUnitById(id) {
    return this.units.find((u) => u.id === id) || null;
  }

  hasAliveCrystal() {
    return this.units.some((u) => u.hp > 0 && u.team === 'enemy' && isCrystalUnit(u));
  }

  getBattleStateForAI() {
    const valen = this.units.find((u) => isValenUnit(u));
    const novaTiles = valen?.casting?.kind === 'nova' ? valen.casting.tiles : [];
    return {
      valenPhase2: this.valenPhase2,
      telegraphedTiles: novaTiles.map((t) => ({ col: t.col, row: t.row })),
      lastValenAction: this.lastValenAction,
      turnsTaken: this.turnsTaken,
    };
  }

  getTurnQueue(count = 8) {
    const alive = this.getAliveUnits();
    if (alive.length === 0 || count <= 0) return [];

    const queue = [];
    const activeTakingTurn = this.activeUnit &&
      this.activeUnit.hp > 0 &&
      ['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT', 'ENEMY_TURN'].includes(this.phase);

    if (activeTakingTurn) {
      queue.push(this.activeUnit);
    }

    const sim = alive.map((u, idx) => ({
      unit: u,
      gauge: safeNum(u.actionGauge, 0),
      spd: this.getEffectiveSpd(u),
      idx,
    }));

    let guard = 0;
    while (queue.length < count && guard < 1000) {
      guard++;
      let ready = sim.filter((s) => s.gauge >= 100);
      let tickGuard = 0;
      while (ready.length === 0 && tickGuard < 500) {
        tickGuard++;
        for (const entry of sim) {
          entry.gauge += entry.spd;
        }
        ready = sim.filter((s) => s.gauge >= 100);
      }

      if (ready.length === 0) break;

      ready.sort((a, b) => {
        if (b.gauge !== a.gauge) return b.gauge - a.gauge;
        if (b.spd !== a.spd) return b.spd - a.spd;
        if (a.unit.team !== b.unit.team) return a.unit.team === 'hero' ? -1 : 1;
        return a.idx - b.idx;
      });

      const winner = ready[0];
      winner.gauge -= 100;
      queue.push(winner.unit);
    }

    return queue;
  }

  getActionCtbWeight(actionType, id = null) {
    return getActionCtbWeight(actionType, id);
  }

  /** 대기열 index번째 차례가 전투 전체에서 몇 번째 차례인지. 기세 칸 표시에 쓴다. */
  getTurnNumberAt(index) {
    const activeTakingTurn = this.activeUnit &&
      this.activeUnit.hp > 0 &&
      ['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT', 'ENEMY_TURN'].includes(this.phase);
    return this.turnsTaken + index + (activeTakingTurn ? 0 : 1);
  }

  getTurnBonusFor(turnNumber) {
    if (!(turnNumber > 0) || turnNumber % TURN_BONUS_INTERVAL !== 0) return null;
    const id = TURN_BONUS_CYCLE[(turnNumber / TURN_BONUS_INTERVAL - 1) % TURN_BONUS_CYCLE.length];
    return TURN_BONUS_INFO[id];
  }

  /**
   * @param {Map<string, number>|null} gaugeShifts 유닛 id별 게이지 감소량(지연 미리보기)
   */
  previewTurnQueue(count = 8, hypotheticalWeight = 100, gaugeShifts = null) {
    const alive = this.getAliveUnits();
    if (alive.length === 0 || count <= 0) {
      return { queue: [], nextSelfIndex: -1 };
    }

    const queue = [];
    const activeTakingTurn = Boolean(
      this.activeUnit &&
      this.activeUnit.hp > 0 &&
      ['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT', 'ENEMY_TURN'].includes(this.phase),
    );

    if (activeTakingTurn) {
      queue.push(this.activeUnit);
    }

    const deltaGauge = 100 - safeNum(hypotheticalWeight, 100);
    const sim = alive.map((u, idx) => ({
      unit: u,
      gauge: (activeTakingTurn && u === this.activeUnit)
        ? Math.max(-60, safeNum(u.actionGauge, 0) + deltaGauge)
        : Math.max(-60, safeNum(u.actionGauge, 0) - safeNum(gaugeShifts?.get?.(u.id), 0)),
      spd: this.getEffectiveSpd(u),
      idx,
    }));

    let guard = 0;
    while (queue.length < count && guard < 1000) {
      guard++;
      let ready = sim.filter((s) => s.gauge >= 100);
      let tickGuard = 0;
      while (ready.length === 0 && tickGuard < 500) {
        tickGuard++;
        for (const entry of sim) {
          entry.gauge += entry.spd;
        }
        ready = sim.filter((s) => s.gauge >= 100);
      }

      if (ready.length === 0) break;

      ready.sort((a, b) => {
        if (b.gauge !== a.gauge) return b.gauge - a.gauge;
        if (b.spd !== a.spd) return b.spd - a.spd;
        if (a.unit.team !== b.unit.team) return a.unit.team === 'hero' ? -1 : 1;
        return a.idx - b.idx;
      });

      const winner = ready[0];
      winner.gauge -= 100;
      queue.push(winner.unit);
    }

    const activeId = this.activeUnit?.id;
    let nextSelfIndex = -1;
    if (activeId != null) {
      for (let i = 1; i < queue.length; i++) {
        if (queue[i].id === activeId) {
          nextSelfIndex = i;
          break;
        }
      }
    }

    return { queue, nextSelfIndex };
  }

  toggleAutoBattle() {
    this.autoBattle = !this.autoBattle;
    this._autoTimer = 0;
    return this.autoBattle;
  }

  setAutoBattle(on) {
    this.autoBattle = Boolean(on);
    this._autoTimer = 0;
    return this.autoBattle;
  }

  toggleBattleSpeed() {
    return this.setBattleSpeed(this.battleSpeed === 2 ? 1 : 2);
  }

  setBattleSpeed(mult) {
    this.battleSpeed = mult === 2 ? 2 : 1;
    // 전투 중에 고른 속도는 설정에도 남아 다음 전투까지 이어진다
    if (this.gameState) this.gameState.options = { ...(this.gameState.options || {}), battleSpeed: this.battleSpeed };
    return this.battleSpeed;
  }

  setFastForward(held) {
    this.fastForwardHeld = Boolean(held);
    return this.fastForwardHeld;
  }

  executeAutoHeroTurn(opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    if (this.phase !== 'PLAYER_COMMAND') {
      this.pendingAction = null;
      this.attackableTiles = [];
      this.previewAoETiles = [];
      this.previewMovePath = [];
      this.phase = 'PLAYER_COMMAND';
    }

    const plan = chooseHeroAutoAction(this);
    if (!plan) return false;
    const animate = opts.animate ?? !this.options.instant;

    const runAction = () => {
      if (!this.activeUnit || this.activeUnit !== unit || unit.hp <= 0 || unit.hasActed) return false;
      let ok = false;
      if (plan.actionType === 'ultimate' || plan.actionType === 'skill') {
        ok = this.executeSkill(plan.skillId, plan.targetCol, plan.targetRow, { animate });
      } else if (plan.actionType === 'item') {
        ok = this.executeItem(plan.itemId, plan.targetCol, plan.targetRow, { animate });
      } else if (plan.actionType === 'attack') {
        ok = this.executeAttack(plan.targetCol, plan.targetRow, { animate });
      } else if (plan.actionType === 'defend') {
        ok = this.executeDefend({ animate });
      } else {
        ok = this.waitTurn({ animate: false });
      }
      if (!ok && this.phase === 'PLAYER_COMMAND' && this.activeUnit === unit && !unit.hasActed) {
        ok = this.waitTurn({ animate: false });
      }
      return ok;
    };

    if (plan.moveTo && !unit.hasMoved && (plan.moveTo.col !== unit.col || plan.moveTo.row !== unit.row)) {
      const moved = this.moveActiveUnit(plan.moveTo.col, plan.moveTo.row, { animate });
      if (!moved) return false;
      if (animate && this.phase === 'ANIMATING') {
        const prevDone = this._onAnimDone;
        this._onAnimDone = () => {
          prevDone?.();
          runAction();
        };
        return true;
      }
    }

    return runAction();
  }

  skipIntro() {
    if (this.phase === 'INTRO') {
      this.introTimer = 0;
      if (this.banner && this.mode) {
        this.banner = null;
      }
      this.advanceTurn();
    }
  }

  _stepVisualTimers(delta) {
    if (this.impactPunch) {
      this.impactPunch.t += delta;
      if (this.impactPunch.t >= this.impactPunch.dur) this.impactPunch = null;
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].timer -= delta;
      if (this.floatingTexts[i].timer <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    for (let i = this.vfxEvents.length - 1; i >= 0; i--) {
      this.vfxEvents[i].timer -= delta;
      if (this.vfxEvents[i].timer <= 0) {
        this.vfxEvents.splice(i, 1);
      }
    }

    if (this.ultCutIn) {
      this.ultCutIn.timer -= delta;
      if (this.ultCutIn.timer <= 0) {
        this.ultCutIn = null;
      }
    }

    if (this.phaseCard) {
      this.phaseCard.timer -= delta;
      if (this.phaseCard.timer <= 0) this.phaseCard = null;
    }

    if (this.banner) {
      this.banner.timer -= delta;
      if (this.banner.timer <= 0) {
        this.banner = null;
      }
    }

    let motionDelta = delta;
    if (this.hitStopTimer > 0) {
      const frozen = Math.min(this.hitStopTimer, motionDelta);
      this.hitStopTimer -= frozen;
      motionDelta -= frozen;
      if (motionDelta <= 0) return;
    }
    this.animClock += motionDelta;
    if (this.ultimate) {
      this.ultimate.t = this.animClock - this.ultimate.startAt;
      if (this.ultimate.t >= this.ultimate.length) this.ultimate = null;
    }
    this._tickUnitChoreography(motionDelta);
  }

  update(dt) {
    let speedMult = (this.battleSpeed === 2 ? 2 : 1) * (this.fastForwardHeld ? 1.75 : 1);
    if (this.ultimate) speedMult *= this.ultimate.skipped ? 12 : this.options.shortCinematics ? 2.2 : 1;
    const delta = Math.max(0, safeNum(dt, 0)) * speedMult;
    if (delta <= 0) {
      this._stepVisualTimers(0);
      return;
    }

    let remaining = delta;
    const maxSubStep = 0.04;
    let safety = 0;
    while (remaining > 1e-6 && safety < 320) {
      safety += 1;
      const hasTimed =
        this.phase === 'ANIMATING' ||
        this._scheduledEvents.length > 0 ||
        this.units.some((u) => u.motionTrack) ||
        (this.autoBattle && this.phase === 'PLAYER_COMMAND');
      const step = hasTimed ? Math.min(maxSubStep, remaining) : remaining;
      remaining -= step;

      this._stepVisualTimers(step);

      if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') {
        continue;
      }
      if (this.phase === 'INTRO') {
        this.introTimer -= step;
        if (this.introTimer <= 0) {
          this.advanceTurn();
        }
        continue;
      }
      if (this.phase === 'ANIMATING') {
        this.animTimer -= step;
        if (this.animTimer <= 0) {
          this._completeAnimation();
        }
        continue;
      }
      if (this.phase === 'PLAYER_COMMAND') {
        if (this.autoBattle && this.activeUnit?.team === 'hero') {
          this._autoTimer += step;
          if (this._autoTimer >= 0.20) {
            this._autoTimer = 0;
            this.executeAutoHeroTurn({ animate: !this.options.instant });
          }
        } else {
          this._autoTimer = 0;
        }
        continue;
      }
      if (this.phase === 'ENEMY_TURN') {
        this.enemyThinkTimer -= step;
        if (this.enemyThinkTimer <= 0) {
          this._executeEnemyTurn({ withAnimationDelay: !this.options.instant });
        }
      }
    }
  }

  _completeAnimation() {
    this.animTimer = 0;
    this._flushChoreography();
    const cb = this._onAnimDone;
    this._onAnimDone = null;
    if (cb) {
      cb();
    } else if (!this._checkVictoryOrDefeat()) {
      this.advanceTurn();
    }
  }

  advanceTurn() {
    if (this._checkVictoryOrDefeat()) return null;

    this.pendingAction = null;
    this.reachableTiles = [];
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.previewMovePath = [];

    for (const u of this.units) u.phaseGuard = false;

    const maxAttempts = this.units.length * 4 + 24;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const alive = this.getAliveUnits();
      if (alive.length === 0 || this._checkVictoryOrDefeat()) return null;

      let ready = alive.filter((u) => u.actionGauge >= 100);
      let tickGuard = 0;
      while (ready.length === 0 && tickGuard < 500) {
        tickGuard++;
        for (const u of alive) {
          u.actionGauge = safeNum(u.actionGauge, 0) + this.getEffectiveSpd(u);
        }
        ready = alive.filter((u) => u.actionGauge >= 100);
      }

      if (ready.length === 0) {
        ready = [alive[0]];
      }

      ready.sort((a, b) => {
        if (b.actionGauge !== a.actionGauge) return b.actionGauge - a.actionGauge;
        const spdDiff = this.getEffectiveSpd(b) - this.getEffectiveSpd(a);
        if (spdDiff !== 0) return spdDiff;
        if (a.team !== b.team) return a.team === 'hero' ? -1 : 1;
        return 0;
      });

      const unit = ready[0];
      unit.actionGauge -= 100;
      unit.defending = false;
      unit.staggered = false;
      unit.driveUsed = false;
      unit.movedTiles = 0;
      unit.turnBonus = null;
      this._moveOrigin = null;
      this.turnsTaken += 1;
      this._tickTerrainDurations();

      this._processTurnStartStatuses(unit);
      if (this._checkVictoryOrDefeat()) return null;
      if (unit.hp <= 0) continue;

      const isStunned = this.hasStatus(unit, 'stun');
      this._tickTurnStartStatuses(unit);

      if (isStunned) {
        this._addFloatingText(unit.col, unit.row, '기절!', '#f1c40f');
        this._log(`${unit.name}은(는) 기절 상태라 행동할 수 없다!`);
        this._tickTurnEndBuffs(unit);
        continue;
      }

      this.activeUnit = unit;
      unit.hasMoved = false;
      unit.hasActed = false;
      this._applyTurnBonus(unit);
      this.cursorCol = unit.col;
      this.cursorRow = unit.row;

      if (unit.team === 'hero') {
        this.phase = 'PLAYER_COMMAND';
        this._autoTimer = 0;
        this.reachableTiles = getReachableTiles(this.grid, unit, this.units);
        return unit;
      }

      this.phase = 'ENEMY_TURN';
      this.enemyThinkTimer = this.options.instant ? 0 : 0.25;
      return unit;
    }

    return null;
  }

  _processTurnStartStatuses(unit) {
    if (!unit || unit.hp <= 0 || !Array.isArray(unit.statuses)) return;

    if (this.hasStatus(unit, 'poison')) {
      const dmg = Math.max(1, Math.round(unit.maxHp * (unit.isBoss ? 0.03 : 0.08)));
      this._applyDamage(null, unit, dmg, {
        label: `중독 -${dmg}`,
        color: '#a569bd',
        bypassShield: true,
        isDot: true,
      });
      this._log(`${unit.name}은(는) 중독으로 ${dmg} 피해를 입었다.`);
    }

    if (unit.hp > 0 && this.hasStatus(unit, 'burn')) {
      const dmg = Math.max(1, Math.round(unit.maxHp * (unit.isBoss ? 0.035 : 0.10)));
      this._applyDamage(null, unit, dmg, {
        label: `화상 -${dmg}`,
        color: '#e67e22',
        bypassShield: true,
        isDot: true,
      });
      this._log(`${unit.name}은(는) 화상으로 ${dmg} 피해를 입었다.`);
    }

    if (unit.hp > 0) this._processTurnStartTerrain(unit);
    if (unit.hp > 0) applyGearRegen(this, unit);
    applyRegenStatus(this, unit);
  }

  /** 차례 시작 시 발밑 지형과 고유 특성을 처리한다. */
  _processTurnStartTerrain(unit) {
    const cell = getTerrainAt(this.grid, unit.col, unit.row);
    if (isHazardTerrain(cell)) {
      this._applyHazard(unit, cell);
    } else if (cell?.type === 'sigil') {
      if (unit.team === 'hero') {
        const before = unit.cp || 0;
        unit.cp = Math.min(unit.maxCp || 200, before + 15);
        if (unit.cp > before) this._addFloatingText(unit.col, unit.row, `문양 투지 +${unit.cp - before}`, '#ff9fc0');
      } else if (unit.hp < unit.maxHp && !isCrystalUnit(unit)) {
        const amt = Math.max(1, Math.round(unit.maxHp * (unit.isBoss ? 0.012 : 0.04)));
        unit.hp = Math.min(unit.maxHp, unit.hp + amt);
        unit.displayHp = unit.hp;
        this._addFloatingText(unit.col, unit.row, `문양 +${amt}`, '#58d68d');
      }
    }

    if (unit.hp > 0 && unit.trait?.id === 'saint_grace') {
      for (const ally of this.getHeroes(true)) {
        if (manhattan(ally.col, ally.row, unit.col, unit.row) > 1 || ally.hp >= ally.maxHp) continue;
        const amt = Math.max(1, Math.round(ally.maxHp * 0.05));
        ally.hp = Math.min(ally.maxHp, ally.hp + amt);
        ally.displayHp = ally.hp;
        this._addFloatingText(ally.col, ally.row, `가호 +${amt}`, '#9df0b8');
      }
    }
  }

  _applyHazard(unit, cell, { pushed = false } = {}) {
    const dmg = unit.gear?.safeStep ? 0 : getHazardDamage(cell, unit);
    if (dmg <= 0 || unit.hp <= 0) return 0;
    const def = getTerrainDef(cell);
    const dealt = this._applyDamage(null, unit, dmg, {
      label: `${def.short} -${dmg}`,
      color: def.color,
      bypassShield: true,
      isDot: true,
    });
    this._emitVfx(cell.type === 'ember' ? 'fire' : 'roots', unit.col, unit.row);
    if (pushed && cell.type === 'ember') this._applyStatus(unit, 'burn', 2);
    this._log(`${unit.name}이(가) ${def.name}에서 ${dealt} 피해를 입었다.`);
    return dealt;
  }

  _tickTerrainDurations() {
    const map = this.grid?.terrain;
    if (!(map instanceof Map)) return;
    for (const [key, cell] of map) {
      if (cell.turns == null) continue;
      cell.turns -= 1;
      if (cell.turns <= 0) map.delete(key);
    }
  }

  /** 화염 기술이 수풀에 닿으면 수풀이 사라지고 잠시 불타는 땅이 된다. */
  _igniteTiles(tiles, element) {
    if (element !== 'fire') return;
    for (const t of tiles || []) {
      const cell = getTerrainAt(this.grid, t.col, t.row);
      if (cell?.type !== 'thicket') continue;
      this.grid.terrain.set(tileKey(t.col, t.row), { col: t.col, row: t.row, type: 'ember', turns: 9 });
      this._addFloatingText(t.col, t.row, '수풀 발화!', '#ff8a4c', false, { yOffset: 10 });
      this._log('수풀에 불이 옮겨붙었다!');
    }
  }

  _applyTurnBonus(unit) {
    const bonus = this.getTurnBonusFor(this.turnsTaken);
    if (!bonus || isCrystalUnit(unit)) return;
    unit.turnBonus = bonus.id;
    this._addFloatingText(unit.col, unit.row, `기세 · ${bonus.name}!`, bonus.color, false, { yOffset: -18 });
    this._log(`${unit.name}이(가) 기세를 잡았다: ${bonus.desc}`);
    if (bonus.id === 'cp') {
      unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 30);
    } else if (bonus.id === 'heal') {
      const ratio = unit.team === 'enemy' && unit.isBoss ? 0.02 : 0.12;
      const amt = Math.max(1, Math.round(unit.maxHp * ratio));
      unit.hp = Math.min(unit.maxHp, unit.hp + amt);
      unit.displayHp = unit.hp;
    }
    if (unit.team === 'hero') this._playSfx('buff');
  }

  _tickTurnStartStatuses(unit) {
    if (!unit || !Array.isArray(unit.statuses)) return;
    const kept = [];
    for (const st of unit.statuses) {
      if (TURN_END_BUFFS.has(st.id)) {
        kept.push(st);
        continue;
      }
      st.duration -= 1;
      if (st.duration > 0) {
        kept.push(st);
      }
    }
    unit.statuses = kept;
  }

  _tickTurnEndBuffs(unit) {
    if (!unit || !Array.isArray(unit.statuses)) return;
    const kept = [];
    for (const st of unit.statuses) {
      if (!TURN_END_BUFFS.has(st.id)) {
        kept.push(st);
        continue;
      }
      if (st.justApplied) {
        st.justApplied = false;
        kept.push(st);
        continue;
      }
      st.duration -= 1;
      if (st.duration > 0) {
        kept.push(st);
      }
    }
    unit.statuses = kept;
  }

  /** 국면이 깊어진 보스는 공격과 영창을, 마지막 국면에서는 큰 기술과 공격을 이어서 한다. */
  _wantsChain(enemy, actionType) {
    const phases = enemy.script?.phases;
    const rotation = phases?.[enemy.phaseIndex || 0]?.rotation;
    if (!rotation || enemy.chain) return false;
    const depth = (enemy.phaseIndex || 0) + (this.difficulty.relentless ? 1 : 0);
    if (depth < 1) return false;
    const next = rotation[(enemy.scriptStep || 0) % rotation.length];
    if (actionType === 'attack' || actionType === 'skill') return next.startsWith('cast:');
    return actionType === 'charge_release' && depth >= phases.length - 1 && next === 'strike';
  }

  _chainTurn(unit) {
    const top = Math.max(100, ...this.getAliveUnits().filter((u) => u !== unit).map((u) => safeNum(u.actionGauge, 0)));
    unit.actionGauge = top + 1;
    this._addFloatingText(unit.col, unit.row, '연속 행동!', '#ff9b6b', true, { yOffset: -22 });
  }

  _finishUnitTurn(unit, { withAnimationDelay = false, animDuration = 0.35, actionWeight = 100 } = {}) {
    if (unit) {
      if (unit.hp > 0) {
        unit.actionGauge = Math.max(-60, safeNum(unit.actionGauge, 0) + (100 - safeNum(actionWeight, 100)));
        if (unit.isBoss && unit.casting) this._grantReaction(unit);
        else if (unit.chain) this._chainTurn(unit);
      }
      unit.turnBonus = null;
      this._moveOrigin = null;
      this._tickTurnEndBuffs(unit);
    }
    this.pendingAction = null;
    this.reachableTiles = [];
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.previewMovePath = [];

    if (withAnimationDelay && !this.options.instant && animDuration > 0) {
      this.phase = 'ANIMATING';
      this.animTimer = animDuration;
      this._onAnimDone = () => {
        if (!this._checkVictoryOrDefeat()) {
          this.advanceTurn();
        }
      };
    } else {
      if (!this._checkVictoryOrDefeat()) {
        this.advanceTurn();
      }
    }
  }

  getReachableForActive() {
    if (!this.activeUnit || this.activeUnit.hasMoved) return [];
    return getReachableTiles(this.grid, this.activeUnit, this.units);
  }

  beginMoveSelect() {
    if (!this.activeUnit || this.activeUnit.team !== 'hero' || this.activeUnit.hasMoved) {
      return [];
    }
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) {
      return [];
    }
    this.pendingAction = null;
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.reachableTiles = getReachableTiles(this.grid, this.activeUnit, this.units);
    this.phase = 'MOVE_SELECT';
    return this.reachableTiles;
  }

  cancelSubPhase() {
    if (this.phase === 'MOVE_SELECT' || this.phase === 'TARGET_SELECT') {
      this.pendingAction = null;
      this.attackableTiles = [];
      this.previewAoETiles = [];
      this.previewMovePath = [];
      this.reachableTiles = this.activeUnit && !this.activeUnit.hasMoved
        ? getReachableTiles(this.grid, this.activeUnit, this.units)
        : [];
      this.phase = 'PLAYER_COMMAND';
      this._playSfx('cancel');
      return true;
    }
    return false;
  }

  selectMoveTile(col, row) {
    return this.moveActiveUnit(col, row);
  }

  confirmMove(col, row, opts = {}) {
    return this.moveActiveUnit(col, row, { animate: true, ...opts });
  }

  moveActiveUnit(col, row, opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hasMoved) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT'].includes(this.phase)) return false;

    const reachable = getReachableTiles(this.grid, unit, this.units);
    const dest = reachable.find((t) => t.col === col && t.row === row);
    if (!dest) return false;

    const prevCol = unit.col;
    const prevRow = unit.row;
    const prevDir = unit.dir;
    const path = findPath(this.grid, unit, col, row, this.units);
    const moved = col !== prevCol || row !== prevRow;
    const animate = Boolean(opts.animate) && !this.options.instant && moved;

    if (moved) {
      if (path.length > 0) {
        const prev = path.length >= 2 ? path[path.length - 2] : { col: prevCol, row: prevRow };
        unit.dir = dirToward(prev.col, prev.row, col, row);
      } else {
        unit.dir = dirToward(prevCol, prevRow, col, row);
      }
      unit.col = col;
      unit.row = row;
    }

    unit.hasMoved = true;
    unit.movedTiles = moved ? Math.max(1, path.length || manhattan(prevCol, prevRow, col, row)) : 0;
    this._moveOrigin = moved ? { unitId: unit.id, col: prevCol, row: prevRow, dir: prevDir } : null;
    this.reachableTiles = [];
    this.cursorCol = col;
    this.cursorRow = row;

    if (animate) {
      const waypoints = path.length > 0
        ? [{ col: prevCol, row: prevRow }, ...path]
        : [{ col: prevCol, row: prevRow }, { col, row }];
      const steps = Math.max(1, waypoints.length - 1);
      const walkDur = Math.max(0.24, Math.min(0.60, steps * 0.14));
      this._startUnitPathWalk(unit, waypoints, walkDur, { startDelay: 0, playSteps: true });
      this.phase = 'ANIMATING';
      this.animTimer = walkDur + 0.04;
      this._onAnimDone = () => {
        this.phase = 'PLAYER_COMMAND';
      };
      return true;
    }

    if (moved) {
      this._playSfx('step');
      if (this.options.instant) {
        unit.visualX = col;
        unit.visualY = row;
      }
    }
    this.phase = 'PLAYER_COMMAND';
    return true;
  }

  /** 행동하기 전이라면 이번 차례의 이동을 되돌릴 수 있다. */
  canUndoMove() {
    const unit = this.activeUnit;
    return Boolean(
      unit && unit.team === 'hero' && unit.hasMoved && !unit.hasActed &&
      this.phase === 'PLAYER_COMMAND' &&
      this._moveOrigin && this._moveOrigin.unitId === unit.id,
    );
  }

  undoMove() {
    if (!this.canUndoMove()) return false;
    const unit = this.activeUnit;
    const { col, row, dir } = this._moveOrigin;
    unit.col = col;
    unit.row = row;
    unit.visualX = col;
    unit.visualY = row;
    unit.dir = dir;
    unit.hasMoved = false;
    unit.movedTiles = 0;
    this._moveOrigin = null;
    this.cursorCol = col;
    this.cursorRow = row;
    this.reachableTiles = getReachableTiles(this.grid, unit, this.units);
    this._playSfx('cancel');
    return true;
  }

  /** 살아 있는 적이 다음 차례에 공격할 수 있는 칸과, 그 칸을 노리는 적의 수. */
  getThreatMap() {
    const map = new Map();
    for (const enemy of this.getEnemies(true)) {
      if (enemy.casting) continue;
      for (const t of getThreatTiles(this.grid, enemy, this.units)) {
        const k = tileKey(t.col, t.row);
        map.set(k, (map.get(k) || 0) + 1);
      }
    }
    return map;
  }

  getThreatTilesFor(unit) {
    if (!unit || unit.hp <= 0) return [];
    return getThreatTiles(this.grid, unit, this.units);
  }

  getTerrainAt(col, row) {
    return getTerrainAt(this.grid, col, row);
  }

  // ---------- 성흔 가속 (CP 60 → 다음 차례 즉시 획득) ----------

  canUseDrive(unitOrId) {
    const unit = typeof unitOrId === 'string' ? this.getUnitById(unitOrId) : unitOrId;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit === this.activeUnit) return false;
    if (unit.driveUsed || (unit.cp || 0) < DRIVE_CP_COST || this.hasStatus(unit, 'stun')) return false;
    if (!['PLAYER_COMMAND', 'ENEMY_TURN'].includes(this.phase)) return false;
    return this.getTurnQueue(2)[1] !== unit;
  }

  useDrive(unitOrId) {
    const unit = typeof unitOrId === 'string' ? this.getUnitById(unitOrId) : unitOrId;
    if (!this.canUseDrive(unit)) return false;
    unit.cp -= DRIVE_CP_COST;
    unit.driveUsed = true;
    const top = Math.max(100, ...this.getAliveUnits().filter((u) => u !== unit).map((u) => safeNum(u.actionGauge, 0)));
    unit.actionGauge = top + 1;
    this.tactics.drives += 1;
    this._addFloatingText(unit.col, unit.row, '성흔 가속!', '#ffe066', true, { yOffset: -14 });
    this._emitVfx('buff_gold', unit.col, unit.row);
    this._playSfx('buff');
    this._log(`${unit.name}이(가) 투지 ${DRIVE_CP_COST}을 태워 다음 차례를 끌어당겼다!`);
    return true;
  }

  // ---------- 영창 · 저지 ----------

  _refreshDangerTiles() {
    const seen = new Map();
    const gather = [];
    const centers = [];
    const safe = [];
    for (const u of this.units) {
      if (u.hp <= 0 || !u.casting) continue;
      if (u.casting.safe) safe.push(...u.casting.safe);
      if (u.casting.shared) {
        gather.push(...u.casting.tiles);
        const n = u.casting.tiles.length;
        if (n > 0) {
          const col = Math.round(u.casting.tiles.reduce((s, t) => s + t.col, 0) / n);
          const row = Math.round(u.casting.tiles.reduce((s, t) => s + t.row, 0) / n);
          centers.push({ col, row });
        }
        continue;
      }
      for (const t of u.casting.tiles) seen.set(tileKey(t.col, t.row), { col: t.col, row: t.row });
    }
    this.telegraphedTiles = [...seen.values()];
    this.gatherTiles = gather; // 함께 나눠 받아야 하는 칸
    this.gatherCenters = centers; // 그 무리의 한가운데. 화면에 방패를 그린다
    this.safeTiles = safe;
  }

  /** 예고를 본 영웅 모두가 한 번은 움직일 수 있도록 보스의 다음 차례를 늦춘다. */
  _grantReaction(caster) {
    const ticks = this.getHeroes(true).map((h) => Math.max(0, 100 - safeNum(h.actionGauge, 0)) / Math.max(1, this.getEffectiveSpd(h)));
    if (ticks.length === 0) return;
    const want = 99 - this.getEffectiveSpd(caster) * Math.ceil(Math.max(...ticks));
    caster.actionGauge = Math.max(-260, Math.min(safeNum(caster.actionGauge, 0), want));
  }

  _beginCast(unit, { kind, skillId, tiles, poise, safe = null, shared = false }) {
    unit.casting = {
      safe,
      shared,
      kind,
      skillId,
      skillName: SKILLS[skillId]?.name || '대기술',
      tiles: tiles.map((t) => ({ col: t.col, row: t.row })),
      poise,
      maxPoise: poise,
    };
    this._refreshDangerTiles();
  }

  /** 한 번의 타격이 영창을 얼마나 흔드는지. 배후·지연·밀치기·약점·필살기가 크게 흔든다. */
  _calcPoiseDamage(skill, { flank = 'FRONT', elemMult = 1, isCrit = false, attacker = null } = {}) {
    let amt = skill ? 18 : 15;
    if (skill?.category === 'ultimate') amt = 80;
    if (flank === 'BACK') amt += 16;
    else if (flank === 'SIDE') amt += 8;
    if ((skill?.delayAction || 0) > 0) {
      const d = skill.delayAction < 1 ? skill.delayAction * 100 : skill.delayAction;
      amt += Math.round(d * 0.8);
    }
    if ((skill?.knockback || 0) > 0) amt += 14;
    amt += skill?.poiseBonus || 0;
    if (elemMult > 1.1) amt += 14;
    if (isCrit) amt += 8;
    return Math.round(amt * (1 + (attacker?.gear?.poise || 0)) * (attacker?.trait?.id === 'breaker' ? 1.5 : 1));
  }

  _damagePoise(target, amount, attacker) {
    if (!target?.casting || target.hp <= 0 || amount <= 0) return false;
    target.casting.poise = Math.max(0, target.casting.poise - amount);
    if (target.casting.poise <= 0) {
      this._breakCast(target, attacker);
      return true;
    }
    return false;
  }

  _breakCast(unit, attacker) {
    if (!unit?.casting) return;
    const { kind, skillName } = unit.casting;
    unit.casting = null;
    unit.staggered = true;
    unit.actionGauge = Math.max(-60, safeNum(unit.actionGauge, 0) - 45);
    if (unit.charge) unit.chargeCd = Math.max(1, safeInt(unit.charge.cooldown, 3));
    if (kind === 'nova') this.lastValenAction = 'detonate_nova';
    this._refreshDangerTiles();
    this.tactics.breaks += 1;
    if (attacker?.team === 'hero' && attacker.hp > 0) {
      attacker.cp = Math.min(attacker.maxCp || 200, (attacker.cp || 0) + 20);
    }
    this._addFloatingText(unit.col, unit.row, '영창 저지!', '#7df9ff', true, { yOffset: -24 });
    const bx = attacker ? unit.col - attacker.col : 0;
    const by = attacker ? unit.row - attacker.row : 0;
    const blen = Math.hypot(bx, by) || 1;
    this._atImpact(() => this._applyImpactWeight('break', unit.col, unit.row, bx / blen, by / blen));
    this._emitVfx('break_shatter', unit.col, unit.row);
    this._playImpactSfx('break');
    this.banner = {
      text: '영창 저지!',
      subtext: `${unit.name}의 【${skillName}】 중단 · 무방비 (받는 피해 +25%)`,
      color: '#7df9ff',
      timer: 1.5,
    };
    this._log(`${unit.name}의 【${skillName}】 영창을 저지했다!`);
  }

  _triggerEnrage(unit) {
    const en = unit?.enrage;
    if (!en || unit.enraged) return;
    unit.enraged = true;
    if (en.buff) this._applyStatus(unit, en.buff.id, en.buff.duration || 3, { value: en.buff.value, justApplied: true });
    if (en.terrain) this._spreadTerrain(en.terrain, en.terrainCount, en.turns);
    this.banner = { text: en.text, subtext: en.subtext || '', color: '#ff7a5c', timer: 1.9 };
    this._log(en.text);
    this._playImpactSfx('ultimate');
  }

  // ---------------------------------------------------------------------------
  // 보스 국면
  // ---------------------------------------------------------------------------

  _nextPhase(unit) {
    return unit?.script?.phases?.[(unit.phaseIndex || 0) + 1] || null;
  }

  /** 필살기 장면이 흐르는 중이면 걷힌 뒤에, 아니면 곧바로 실행한다. */
  _afterScene(fn) {
    if (this.ultimate && !this.options.instant) this._scheduleAt(Math.max(0, this.ultimate.length - this.ultimate.t) + 0.05, fn);
    else fn();
  }

  /** 보스가 다음 국면으로 넘어간다. 영창은 끊기고 해로운 상태가 풀리며, 곧 반격에 나선다. */
  _shiftPhase(unit) {
    const next = this._nextPhase(unit);
    if (!next) return;
    unit.phaseIndex = (unit.phaseIndex || 0) + 1;
    unit.scriptStep = 0;
    unit.phaseGuard = true;
    if (next.unique === 'valen') {
      this._triggerValenPhase2(unit);
      return;
    }
    if (unit.casting) {
      unit.casting = null;
      this._refreshDangerTiles();
    }
    unit.chargeCd = 0;
    this._cleanseNegativeStatuses(unit);
    unit.actionGauge = Math.max(safeNum(unit.actionGauge, 0), 40);
    for (const [stat, mult] of Object.entries(next.mult || {})) unit[stat] = Math.round(unit[stat] * mult);
    if (next.buff) this._applyStatus(unit, next.buff.id, next.buff.duration || 3, { value: next.buff.value, justApplied: true });
    if (next.terrain) this._spreadTerrain(next.terrain.type, next.terrain.count, next.terrain.turns);
    this._log(next.text);
    this._atImpact(() => this._afterScene(() => this._showPhaseCard(unit, next)));
  }

  _showPhaseCard(unit, phase) {
    const duration = 1.9;
    this.phaseCard = {
      unit,
      name: phase.name,
      text: phase.text,
      subtext: phase.subtext,
      index: unit.phaseIndex + 1,
      total: unit.script.phases.length,
      timer: duration,
      duration,
    };
    this.audio?.setTempo?.(1 + unit.phaseIndex * 0.06);
    if (this.phase === 'ANIMATING') this.animTimer = Math.max(this.animTimer, duration + 0.1);
    unit.flashTimer = 0.3;
    this._playSfx('ult_boom');
    this._emitVfx('ult_abyss', unit.col, unit.row);
    this.particles?.triggerShake?.(8, 0.7);
  }

  /** 영웅들의 발치에 위험한 지형을 퍼뜨린다. */
  _spreadTerrain(type, count = 3, turns = 8) {
    const occupied = new Set(this.getAliveUnits().map((u) => tileKey(u.col, u.row)));
    const cand = [];
    for (const h of this.getHeroes(true)) {
      for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) {
        const col = h.col + dx;
        const row = h.row + dy;
        const k = tileKey(col, row);
        if (!isInBounds(col, row) || this.grid.obstacles.has(k) || occupied.has(k) || this.grid.terrain.has(k)) continue;
        if (!cand.some((c) => c.col === col && c.row === row)) cand.push({ col, row });
      }
    }
    for (const c of cand.slice(0, safeInt(count, 3))) {
      this.grid.terrain.set(tileKey(c.col, c.row), { ...c, type, turns: safeInt(turns, 8) });
      this._emitVfx(type === 'ember' ? 'fire' : 'roots', c.col, c.row);
    }
  }

  /** 보스가 부르는 부하. 보스 곁의 빈칸에 나타난다. */
  _summonEnemies(caller, enemyId, count) {
    const def = ENEMIES[enemyId];
    const spawned = [];
    for (let i = 0; def && i < count; i += 1) {
      const row = caller.row + (i % 2 ? 2 : -2);
      const pos = this._findNearestFreeTile(caller.col, Math.max(0, Math.min(BATTLE_ROWS - 1, row)));
      if (!pos || this.getUnitAt(pos.col, pos.row)) break;
      this.summonCount += 1;
      const unit = this._createEnemyUnit(def, { id: `${enemyId}_s${this.summonCount}`, pos });
      unit.summoned = true;
      unit.xp = 0;
      unit.gold = 0;
      unit.drops = [];
      unit.flashTimer = 0.4;
      this.units.push(unit);
      spawned.push(unit);
    }
    return spawned;
  }

  getTargetTilesForAction(actionType, id = null) {
    const unit = this.activeUnit;
    if (!unit) return [];

    if (actionType === 'defend') {
      return [[1, 0], [0, 1], [-1, 0], [0, -1]]
        .map(([dx, dy]) => ({ col: unit.col + dx, row: unit.row + dy }))
        .filter((t) => isInBounds(t.col, t.row));
    }

    if (actionType === 'attack') {
      return getAttackableTiles(unit, unit.col, unit.row, unit.minRng, unit.rng);
    }

    if (actionType === 'item') {
      const item = ITEMS[id];
      if (!item) return [];
      return getAttackableTiles(unit, unit.col, unit.row, 0, item.range ?? 2);
    }

    const skillId = actionType === 'ultimate' ? (id || unit.ultId) : id;
    const skill = SKILLS[skillId];
    if (!skill) return [];

    if (skill.shape === 'self') {
      return [{ col: unit.col, row: unit.row }];
    }
    if (skill.shape === 'all_enemies') {
      const enemies = this.getEnemies(true);
      return enemies.map((e) => ({ col: e.col, row: e.row }));
    }
    if (skill.shape === 'all_allies') {
      const allies = this.getHeroes(!skill.revive);
      return allies.map((a) => ({ col: a.col, row: a.row }));
    }

    const defaultMin = skill.targetType === 'ally' ? 0 : 1;
    const minRng = skill.minRange ?? defaultMin;
    const maxRng = skill.range ?? unit.rng ?? 1;
    if (maxRng === 0 && minRng === 0) {
      return [{ col: unit.col, row: unit.row }];
    }
    return getAttackableTiles(unit, unit.col, unit.row, skill.notSelf ? Math.max(1, minRng) : minRng, maxRng);
  }

  canUseSkill(unit, skillId) {
    if (!unit || unit.hp <= 0) return false;
    const skill = SKILLS[skillId];
    if (!skill) return false;
    if (skill.category === 'ultimate' && (unit.cp || 0) < 100) return false;
    if ((unit.mp || 0) < getSkillMpCost(unit, skill)) return false;
    if ((unit.cp || 0) < (skill.cpCost || 0)) return false;
    return true;
  }

  canUseItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.type !== 'consumable' || item.fieldOnly) return false;
    if (this.getItemUsesLeft() <= 0) return false;
    return (this.gameState.inventory?.[itemId] || 0) > 0;
  }

  /** 이번 전투에서 일행이 아이템을 쓸 수 있는 횟수(난이도마다 다르다). 한도가 없으면 null. */
  getItemLimit() {
    const n = this.difficulty?.itemLimit;
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
  }

  /**
   * 맞은 영웅의 가방을 터는 기술(그리멜다의 '도둑의 손'): 이번 전투에서 쓸 수 있는 아이템이 한 번 줄어든다.
   * 한도가 없는 난이도이거나 이미 다 썼으면 아무 일도 없다. 마녀는 돌려주지 않는다.
   */
  _stealItemUse(attacker, target) {
    if (this.getItemLimit() == null || this.getItemUsesLeft() <= 0) return false;
    this.itemUses = (Math.floor(this.itemUses) || 0) + 1;
    this._addFloatingText(target.col, target.row, '가방을 털렸다!', '#c39bd3', false, { yOffset: -26 });
    this._log(`${attacker.name}이(가) ${target.name}의 가방을 뒤졌다! 이번 전투에서 쓸 수 있는 아이템이 한 번 줄었다.`);
    return true;
  }

  /** 이번 전투에서 아이템을 더 쓸 수 있는 횟수. 한도가 없으면 Infinity. */
  getItemUsesLeft() {
    const limit = this.getItemLimit();
    if (limit == null) return Infinity;
    return Math.max(0, limit - (Math.floor(this.itemUses) || 0));
  }

  beginTargetSelect(actionType, id = null) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    let resolvedId = id;
    if (actionType === 'ultimate') {
      resolvedId = id || unit.ultId;
      if (!this.canUseSkill(unit, resolvedId)) return false;
    } else if (actionType === 'magic' || actionType === 'skill') {
      if (!this.canUseSkill(unit, resolvedId)) return false;
    } else if (actionType === 'item') {
      if (!this.canUseItem(resolvedId)) return false;
    } else if (actionType !== 'attack' && actionType !== 'defend') {
      return false;
    }

    const tiles = this.getTargetTilesForAction(actionType, resolvedId);
    this.pendingAction = { actionType, id: resolvedId };
    this.attackableTiles = tiles;
    this.reachableTiles = [];
    this.phase = 'TARGET_SELECT';

    // Snap cursor to sensible default target if possible
    const defaultTarget = this._pickDefaultCursorTarget(actionType, resolvedId, tiles);
    if (defaultTarget) {
      this.cursorCol = defaultTarget.col;
      this.cursorRow = defaultTarget.row;
    }
    this.previewAoETiles = this.getAoEPreview(this.cursorCol, this.cursorRow);
    return true;
  }

  _pickDefaultCursorTarget(actionType, id, tiles) {
    if (!tiles || tiles.length === 0) return null;
    const tileSet = new Set(tiles.map((t) => tileKey(t.col, t.row)));

    if (actionType === 'defend') {
      const { activeUnit } = this;
      const dir = this._dirToNearestThreat(activeUnit);
      return tiles.find((t) => dirToward(activeUnit.col, activeUnit.row, t.col, t.row) === dir) || tiles[0];
    }

    // 예상 피해가 가장 큰(마무리·저지 가능하면 최우선) 적에게 커서를 둔다
    const bestEnemy = () => {
      let best = null;
      let bestScore = -Infinity;
      for (const e of this.getEnemies(true)) {
        if (!tileSet.has(tileKey(e.col, e.row))) continue;
        let score = 0;
        for (const r of this.estimateActionPreview(e.col, e.row, { actionType, id })) {
          if (r.kind !== 'damage') continue;
          score += Math.min(r.amount, r.unit.hp) * (r.hitChance ?? 1);
          if (r.amount >= r.unit.hp) score += 60;
          if (r.willBreak) score += 80;
        }
        if (score > bestScore) {
          bestScore = score;
          best = e;
        }
      }
      return best;
    };

    if (actionType === 'attack') {
      return bestEnemy() || tiles[0];
    }

    if (actionType === 'item') {
      const item = ITEMS[id];
      if (item?.targetType === 'enemy') {
        return this.getEnemies(true).find((e) => tileSet.has(tileKey(e.col, e.row))) || tiles[0];
      }
      const eff = item?.effect || item;
      if (eff?.revive) {
        const ko = this.getHeroes(false).find((h) => h.hp <= 0 && tileSet.has(tileKey(h.col, h.row)));
        if (ko) return ko;
      }
      return this.getHeroes(true).find((h) => tileSet.has(tileKey(h.col, h.row))) || tiles[0];
    }

    const skill = SKILLS[id];
    if (skill?.targetType === 'enemy') {
      return bestEnemy() || tiles[0];
    }
    if (skill?.targetType === 'ally') {
      const injured = this.getHeroes(true)
        .filter((h) => tileSet.has(tileKey(h.col, h.row)))
        .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      return injured[0] || tiles[0];
    }
    return tiles[0];
  }

  getAoEPreview(targetCol, targetRow) {
    if (!this.activeUnit || !this.pendingAction) return [];
    const { actionType, id } = this.pendingAction;
    if (actionType === 'attack') {
      return isInBounds(targetCol, targetRow) ? [{ col: targetCol, row: targetRow }] : [];
    }
    if (actionType === 'defend') return [];
    if (actionType === 'item') {
      const item = ITEMS[id];
      return getAoETiles(
        item?.shape || 'single',
        this.activeUnit,
        { col: targetCol, row: targetRow },
        this.activeUnit.team,
        this.units,
      );
    }
    const skill = SKILLS[id];
    const aoeCenter = skill?.centerOnSelf ? this.activeUnit : { col: targetCol, row: targetRow };
    return getAoETiles(
      skill?.shape || 'single',
      this.activeUnit,
      aoeCenter,
      this.activeUnit.team,
      this.units,
    );
  }

  estimateActionPreview(targetCol, targetRow, overrideAction = null) {
    const unit = this.activeUnit;
    if (!unit || unit.hp <= 0) return [];
    const action = overrideAction || this.pendingAction || { actionType: 'attack', id: null };
    const { actionType, id } = action;
    const tCol = safeInt(targetCol, unit.col);
    const tRow = safeInt(targetRow, unit.row);
    const results = [];
    if (actionType === 'defend') return results;

    if (actionType === 'item') {
      const item = ITEMS[id];
      if (!item) return [];
      const eff = item.effect || item;
      const aoeTiles = getAoETiles(item.shape || 'single', unit, { col: tCol, row: tRow }, unit.team, this.units);
      const seen = new Set();
      for (const tile of aoeTiles) {
        if (item.targetType === 'enemy') {
          const target = this.getUnitAt(tile.col, tile.row);
          if (!target || target.team === unit.team || seen.has(target)) continue;
          seen.add(target);
          const elemMult = getElementMultiplier(eff.element || 'physical', target.weaknesses, target.resistances);
          let dmg = Math.max(1, Math.round((eff.damage || 50) * elemMult * (1 + (unit.gear?.itemPower || 0))));
          if (isValenUnit(target) && this.valenPhase2 && this.hasAliveCrystal()) {
            dmg = Math.max(1, Math.round(dmg * 0.5));
          }
          results.push({
            unit: target,
            col: target.col,
            row: target.row,
            kind: 'damage',
            amount: dmg,
            flank: 'FRONT',
            flankMult: 1.0,
            elemRelation: elemMult > 1.1 ? 'weak' : elemMult < 0.9 ? 'resist' : 'neutral',
            guaranteedHit: true,
            hasCombo: false,
            knockback: false,
          });
        } else {
          const ally = this.units.find(
            (u) => u.team === unit.team && u.col === tile.col && u.row === tile.row && (u.hp > 0 || eff.revive),
          );
          if (!ally || seen.has(ally)) continue;
          seen.add(ally);
          const healAmt = eff.revive && ally.hp <= 0
            ? Math.max(1, Math.round(ally.maxHp * (eff.healRatio || 0.5)))
            : Math.max(0, Math.round(safeInt(eff.healHp, 0) * (1 + (unit.gear?.itemPower || 0))));
          results.push({
            unit: ally,
            col: ally.col,
            row: ally.row,
            kind: healAmt > 0 ? 'heal' : 'buff',
            amount: healAmt,
            flank: 'FRONT',
            flankMult: 1.0,
            elemRelation: 'neutral',
            guaranteedHit: true,
            hasCombo: false,
            knockback: false,
          });
        }
      }
      return results;
    }

    const isAttack = actionType === 'attack';
    const skillId = actionType === 'ultimate' ? (id || unit.ultId) : id;
    const skill = isAttack ? null : SKILLS[skillId];
    if (!isAttack && !skill) return [];

    let aoeTiles;
    if (skill?.shape === 'all_allies' && skill?.revive) {
      aoeTiles = this.units.filter((u) => u.team === unit.team).map((u) => ({ col: u.col, row: u.row }));
    } else if (isAttack) {
      aoeTiles = isInBounds(tCol, tRow) ? [{ col: tCol, row: tRow }] : [];
    } else {
      const aoeCenter = skill.centerOnSelf ? unit : { col: tCol, row: tRow };
      aoeTiles = getAoETiles(skill.shape || 'single', unit, aoeCenter, unit.team, this.units);
    }

    const isUlt = skill?.category === 'ultimate';
    const overchargeMult = isUlt ? (1 + Math.max(0, Math.max(100, unit.cp || 100) - 100) / 200) : 1.0;
    const seen = new Set();

    if (isAttack || skill.targetType === 'enemy') {
      for (const tile of aoeTiles) {
        const target = this.getUnitAt(tile.col, tile.row);
        if (!target || target.team === unit.team || seen.has(target)) continue;
        seen.add(target);
        const calc = this._computeStrikePreview(unit, target, skill, { overchargeMult });
        results.push({
          unit: target,
          col: target.col,
          row: target.row,
          kind: 'damage',
          amount: calc.amount,
          flank: calc.flank.flank,
          flankMult: calc.flank.multiplier,
          elemRelation: calc.elemMult > 1.1 ? 'weak' : calc.elemMult < 0.9 ? 'resist' : 'neutral',
          guaranteedHit: calc.isMagic || isUlt || calc.flank.flank === 'BACK',
          hasCombo: calc.hasCombo,
          knockback: Boolean(skill?.knockback),
          hitChance: calc.hitChance,
          critChance: calc.critChance,
          tags: calc.tags,
          poise: calc.poise,
          willBreak: calc.willBreak,
          pincer: calc.pincer,
          counter: calc.counter,
          counterChance: calc.counterChance,
          knockInto: calc.knockInto,
          delay: calc.delay,
        });
      }
      return results;
    }

    for (const tile of aoeTiles) {
      const ally = this.units.find(
        (u) => u.team === unit.team && u.col === tile.col && u.row === tile.row && (u.hp > 0 || skill.revive),
      );
      if (!ally || seen.has(ally)) continue;
      seen.add(ally);
      let healAmt = 0;
      if (skill.revive && ally.hp <= 0) {
        healAmt = Math.max(1, Math.round(ally.maxHp * (skill.healRatio || 0.5) * overchargeMult));
      } else if ((skill.healRatio || 0) > 0) {
        healAmt = this._computeSupportHeal(unit, ally, skill, overchargeMult);
      }
      results.push({
        unit: ally,
        col: ally.col,
        row: ally.row,
        kind: healAmt > 0 ? 'heal' : 'buff',
        amount: healAmt,
        flank: 'FRONT',
        flankMult: 1.0,
        elemRelation: 'neutral',
        guaranteedHit: true,
        hasCombo: false,
        knockback: false,
      });
    }
    return results;
  }

  updateCursor(col, row) {
    const c = Math.max(0, Math.min(BATTLE_COLS - 1, safeInt(col, 0)));
    const r = Math.max(0, Math.min(BATTLE_ROWS - 1, safeInt(row, 0)));
    this.cursorCol = c;
    this.cursorRow = r;
    if (this.phase === 'TARGET_SELECT') {
      this.previewAoETiles = this.getAoEPreview(c, r);
      this.previewMovePath = [];
    } else if (this.phase === 'MOVE_SELECT' && this.activeUnit) {
      const ok = this.reachableTiles.some((t) => t.col === c && t.row === r);
      this.previewMovePath = ok ? findPath(this.grid, this.activeUnit, c, r, this.units) : [];
    } else {
      this.previewMovePath = [];
    }
  }

  confirmTarget(col = this.cursorCol, row = this.cursorRow, opts = {}) {
    if (!this.pendingAction) return false;
    const { actionType, id } = this.pendingAction;
    if (actionType === 'defend') {
      const unit = this.activeUnit;
      const dir = col === unit.col && row === unit.row ? unit.dir : dirToward(unit.col, unit.row, col, row);
      return this.executeDefend({ ...opts, dir });
    }
    if (actionType === 'attack') {
      return this.executeAttack(col, row, opts);
    }
    // 아무에게도 닿지 않는 시전은 막아 CP·MP·차례를 헛되이 쓰지 않게 한다
    if (this.estimateActionPreview(col, row).length === 0) {
      this._addFloatingText(col, row, '대상이 없습니다', '#ffd9a0');
      return false;
    }
    if (actionType === 'item') {
      return this.executeItem(id, col, row, opts);
    }
    return this.executeSkill(id, col, row, opts);
  }

  executeAttack(colOrUnit, rowOrOpts = null, maybeOpts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    let col;
    let row;
    let opts;
    if (colOrUnit && typeof colOrUnit === 'object') {
      col = colOrUnit.col;
      row = colOrUnit.row;
      opts = (rowOrOpts && typeof rowOrOpts === 'object') ? rowOrOpts : {};
    } else {
      col = colOrUnit;
      row = rowOrOpts;
      opts = maybeOpts || {};
    }

    if (!opts.ignoreRange) {
      const d = manhattan(unit.col, unit.row, col, row);
      if (d < (unit.minRng ?? 1) || d > (unit.rng ?? 1)) return false;
    }

    const target = this.getUnitAt(col, row);
    if (!target || target.team === unit.team) return false;

    if (col !== unit.col || row !== unit.row) {
      unit.dir = dirToward(unit.col, unit.row, col, row);
    }

    const isRanged = (unit.rng ?? 1) >= 3 || unit.id === 'raven';
    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);
    const hitCol = target.col;
    const hitRow = target.row;
    let animDur = 0.35;

    if (animate) {
      this._beginVisualDeferral();
      this._resolveOffensiveStrike(unit, target, null);
      gainCp(unit, 15);
      unit.hasActed = true;
      this._playImpactSfx(isRanged ? 'bow' : 'slash');
      this._emitVfx(isRanged ? 'arrow_heavy' : 'slash', target.col, target.row);
      const batch = this._takeDeferredBatch([target]);

      if (isRanged) {
        this._startUnitPose(unit, 'attack', 0.42, { backStep: 0.08 });
        this._scheduleAt(0.10, () => {
          this._playSfx('bow');
          this.particles?.spawnBattleVfx?.('arrow_fly', target.col, target.row, {
            fromCol: unit.col,
            fromRow: unit.row,
            duration: 0.18,
          });
        });
        animDur = 0.50 + this._scheduleImpactBatch(0.28, batch);
      } else {
        this._playSfx('step');
        this._startUnitLunge(unit, hitCol, hitRow, {
          dashDur: 0.14,
          holdDur: 0.18,
          returnDur: 0.14,
          poseOnStrike: 'attack',
        });
        animDur = 0.48 + this._scheduleImpactBatch(0.14, batch);
      }
    } else {
      this._resolveOffensiveStrike(unit, target, null);
      gainCp(unit, 15);
      unit.hasActed = true;
      this._playSfx(isRanged ? 'bow' : 'slash');
      this._emitVfx(isRanged ? 'arrow_heavy' : 'slash', target.col, target.row);
    }

    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: animDur, actionWeight: 100 });
    return true;
  }

  executeSkill(skillId, col, row, opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    const skill = SKILLS[skillId];
    if (!skill || !this.canUseSkill(unit, skillId)) return false;

    const tCol = col ?? unit.col;
    const tRow = row ?? unit.row;

    if (!opts.ignoreRange && skill.shape !== 'self' && skill.shape !== 'all_enemies' && skill.shape !== 'all_allies') {
      const d = manhattan(unit.col, unit.row, tCol, tRow);
      const minR = skill.minRange ?? (skill.targetType === 'ally' ? 0 : 1);
      const maxR = skill.range ?? unit.rng ?? 1;
      if (d < minR || d > maxR) return false;
    }

    if (tCol !== unit.col || tRow !== unit.row) {
      unit.dir = dirToward(unit.col, unit.row, tCol, tRow);
    }

    const isUlt = skill.category === 'ultimate';
    let overchargeMult = 1.0;
    let consumedCp = 0;

    unit.mp = Math.max(0, (unit.mp || 0) - getSkillMpCost(unit, skill));
    if (isUlt) {
      consumedCp = Math.max(100, unit.cp || 100);
      unit.cp = 0;
      if (this.coach?.unitId === unit.id) {
        this.gameState.flags = { ...this.gameState.flags, [this.coach.flag]: true };
        this.coach = null;
      }
      overchargeMult = 1 + Math.max(0, consumedCp - 100) / 200;
    } else {
      unit.cp = Math.max(0, (unit.cp || 0) - (skill.cpCost || 0));
    }

    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);
    const isBow = String(skill.vfx || '').startsWith('arrow_');
    const isCaster = Boolean(skill.isMagic || skill.targetType === 'ally');

    const staged = isUlt && animate && Boolean(getUltimate(skillId));
    if (isUlt) {
      if (!staged) {
        this.ultCutIn = {
          unit,
          skill,
          overchargeMult,
          consumedCp,
          timer: 1.1,
          duration: 1.1,
        };
        this._playSfx('ultimate');
      }
      this._log(`${unit.name}의 성흔 오의 【${skill.name}】 발동!`);
    } else if (!animate) {
      this._playSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
    }

    if (animate) {
      this._beginVisualDeferral();
    }

    if (isUlt && !staged && consumedCp >= 115) {
      this._addFloatingText(
        unit.col,
        unit.row,
        `OVERCHARGE +${Math.round((overchargeMult - 1) * 100)}%!`,
        '#ffe066',
        false,
        { yOffset: -16 },
      );
    }

    let targets = [];
    const affectedTiles = [];
    if (skill.shape === 'all_allies' && skill.revive) {
      targets = this.units.filter((u) => u.team === unit.team);
      for (const u of targets) affectedTiles.push({ col: u.col, row: u.row });
    } else {
      const aoeCenter = skill.centerOnSelf ? unit : { col: tCol, row: tRow };
      const aoeTiles = getAoETiles(skill.shape || 'single', unit, aoeCenter, unit.team, this.units);
      for (const tile of aoeTiles) {
        affectedTiles.push(tile);
        this._emitVfx(skill.vfx || 'hit', tile.col, tile.row);
        const u = this.units.find((cand) => cand.col === tile.col && cand.row === tile.row && (cand.hp > 0 || skill.revive));
        if (u) targets.push(u);
      }
    }

    const ult = staged
      ? this._beginUltimate(skill, {
        unit,
        targets: targets.filter((u) => (skill.targetType === 'enemy') === (u.team !== unit.team) && (u.hp > 0 || skill.revive)),
        tiles: affectedTiles,
        focusTile: skill.shape === 'all_enemies' || skill.targetType !== 'enemy' ? null : { col: tCol, row: tRow },
        overcharge: overchargeMult - 1,
      })
      : null;

    if (skill.targetType === 'enemy') {
      targets = targets.filter((u) => u.team !== unit.team && u.hp > 0);
      const allowPincer = targets.length === 1 && (skill.shape || 'single') === 'single';
      if (skill.dash && targets[0] && manhattan(unit.col, unit.row, targets[0].col, targets[0].row) >= 1) dashToTarget(this, unit, targets[0]);
      for (const target of targets) {
        this._resolveOffensiveStrike(unit, target, skill, { overchargeMult, allowPincer });
      }
      this._igniteTiles(affectedTiles, skill.element);
    } else {
      targets = targets.filter((u) => u.team === unit.team && (u.hp > 0 || skill.revive));
      for (const ally of targets) {
        this._resolveSupportSkill(unit, ally, skill, { overchargeMult });
      }
    }

    if (unit.hp > 0) applySkillAftermath(this, unit, skill);
    if (unit.team === 'hero' && skill.category === 'magic' && unit.hp > 0) {
      gainCp(unit, 8);
    }

    unit.hasActed = true;
    let animDur = isUlt ? 1.15 : 0.48;

    if (animate) {
      if (!isUlt) {
        this._playImpactSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
      }
      const batch = this._takeDeferredBatch(targets);
      let extraDur = 0;

      if (ult) {
        const { lead } = ult;
        const span = ult.length;
        this._startUnitPose(unit, 'cast', lead + 0.4, { floatPx: 4 });
        if (ult.hideCaster) {
          // 어둠이나 하늘로 사라졌다가 장면이 끝날 때 돌아온다
        } else if (skill.targetType === 'enemy' && !isCaster && ult.stance !== 'bow') {
          const first = ult.hitAt[0] ?? ult.finalAt;
          this._startUnitLunge(unit, tCol, tRow, {
            startDelay: lead + first - 0.14,
            dashDur: 0.12,
            holdDur: Math.max(0.3, ult.finalAt - first + 0.25),
            returnDur: 0.2,
            poseOnStrike: 'attack',
          });
        } else {
          this._startUnitPose(unit, ult.stance === 'bow' ? 'attack' : 'cast', span - 0.8, { startDelay: lead + 0.4, floatPx: ult.stance === 'bow' ? 0 : 7 });
        }
        animDur = this._scheduleUltimate(ult, batch);
      } else if (isUlt) {
        this._startUnitPose(unit, 'cast', 0.56, { floatPx: 4 });
        this.particles?.spawnBattleVfx?.('cast_circle', unit.col, unit.row, { element: skill.element || 'fire' });
        if (skill.targetType === 'enemy' && !isCaster && !isBow) {
          const multi = Math.max(1, safeInt(skill.hits, 1)) - 1;
          this._startUnitLunge(unit, tCol, tRow, { startDelay: 0.54, dashDur: 0.14, holdDur: 0.24 + multi * 0.1, returnDur: 0.16, poseOnStrike: 'attack' });
          extraDur = this._scheduleImpactBatch(0.68, batch);
        } else if (isBow) {
          this._startUnitPose(unit, 'attack', 0.42, { startDelay: 0.52, backStep: 0.1 });
          this._scheduleAt(0.58, () => {
            this._playSfx('bow');
            for (const tile of affectedTiles.slice(0, 6)) {
              this.particles?.spawnBattleVfx?.('arrow_fly', tile.col, tile.row, { fromCol: unit.col, fromRow: unit.row, duration: 0.18 });
            }
          });
          extraDur = this._scheduleImpactBatch(0.74, batch);
        } else {
          this._startUnitPose(unit, 'cast', 0.42, { startDelay: 0.54, floatPx: 6 });
          extraDur = this._scheduleImpactBatch(0.66, batch);
        }
        animDur = 1.15 + extraDur;
      } else if (isBow) {
        this._startUnitPose(unit, 'attack', 0.42, { backStep: 0.08 });
        this._scheduleAt(0.10, () => {
          this._playSfx('bow');
          const arrowTargets = affectedTiles.length > 0 ? affectedTiles.slice(0, 6) : [{ col: tCol, row: tRow }];
          for (const tile of arrowTargets) {
            this.particles?.spawnBattleVfx?.('arrow_fly', tile.col, tile.row, { fromCol: unit.col, fromRow: unit.row, duration: 0.18 });
          }
        });
        animDur = 0.50 + this._scheduleImpactBatch(0.28, batch);
      } else if (isCaster) {
        this._startUnitPose(unit, 'cast', 0.46, { floatPx: 3.5 });
        this.particles?.spawnBattleVfx?.('cast_circle', unit.col, unit.row, { element: skill.element || 'holy' });
        animDur = 0.52 + this._scheduleImpactBatch(0.22, batch);
      } else {
        this._playSfx('step');
        this._startUnitLunge(unit, tCol, tRow, { dashDur: 0.15, holdDur: 0.20, returnDur: 0.14, poseOnStrike: 'attack' });
        animDur = 0.52 + this._scheduleImpactBatch(0.15, batch);
      }
    }

    this._finishUnitTurn(unit, {
      withAnimationDelay: animate,
      animDuration: animDur,
      actionWeight: getActionCtbWeight(skill.category, skillId),
    });
    return true;
  }

  executeItem(itemId, col, row, opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;
    const item = ITEMS[itemId];
    if (!item || !this.canUseItem(itemId)) return false;

    const tCol = col ?? unit.col;
    const tRow = row ?? unit.row;
    if (!opts.ignoreRange) {
      const d = manhattan(unit.col, unit.row, tCol, tRow);
      if (d > (item.range ?? 2)) return false;
    }

    const eff = item.effect || item;
    const aoeTiles = getAoETiles(item.shape || 'single', unit, { col: tCol, row: tRow }, unit.team, this.units);
    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);

    if (tCol !== unit.col || tRow !== unit.row) {
      unit.dir = dirToward(unit.col, unit.row, tCol, tRow);
    }
    if (animate) {
      this._beginVisualDeferral();
    }

    let appliedAny = false;
    const touchedUnits = [];
    for (const tile of aoeTiles) {
      if (item.targetType === 'enemy') {
        const target = this.getUnitAt(tile.col, tile.row);
        if (!target || target.team === unit.team) continue;
        appliedAny = true;
        touchedUnits.push(target);
        const elemMult = getElementMultiplier(eff.element || 'physical', target.weaknesses, target.resistances);
        const dmg = Math.max(1, Math.round((eff.damage || 50) * elemMult * (1 + (unit.gear?.itemPower || 0))));
        this._applyDamage(unit, target, dmg, { elemMult });
        if (target.hp > 0 && eff.statusEffect && this.rng.chance(eff.statusEffect.chance ?? 1)) {
          this._applyStatus(target, eff.statusEffect.id, eff.statusEffect.duration || 2);
        }
        this._emitVfx(eff.element || 'fire', tile.col, tile.row);
        this._igniteTiles([tile], eff.element);
      } else {
        const ally = this.units.find(
          (u) => u.team === unit.team && u.col === tile.col && u.row === tile.row && (u.hp > 0 || eff.revive),
        );
        if (!ally) continue;
        appliedAny = true;
        touchedUnits.push(ally);
        if (eff.revive && ally.hp <= 0) {
          const revHp = Math.max(1, Math.round(ally.maxHp * (eff.healRatio || 0.5)));
          ally.hp = revHp;
          ally.alive = true;
          this._addFloatingText(ally.col, ally.row, `부활 +${revHp}`, '#58d68d');
          this._log(`${ally.name}이(가) 부활했다!`);
        }
        if ((eff.cleanse || eff.cureStatus) && ally.hp > 0) {
          this._cleanseNegativeStatuses(ally);
          this._addFloatingText(ally.col, ally.row, '정화!', '#85c1e9');
        }
        if ((eff.healHp || 0) > 0 && ally.hp > 0) {
          const healAmt = Math.max(1, Math.round(safeInt(eff.healHp, 0) * (1 + (unit.gear?.itemPower || 0))));
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
          this._addFloatingText(ally.col, ally.row, `+${healAmt}`, '#58d68d');
        }
        if ((eff.healMp || 0) > 0 && ally.hp > 0) {
          const mpAmt = Math.max(1, safeInt(eff.healMp, 0));
          ally.mp = Math.min(ally.maxMp, ally.mp + mpAmt);
          this._addFloatingText(ally.col, ally.row, `+${mpAmt} MP`, '#5dade2');
        }
        if ((eff.grantCp || 0) > 0 && ally.hp > 0) {
          const got = gainCp(ally, eff.grantCp);
          this._addFloatingText(ally.col, ally.row, `투지 +${got}`, '#ffe066', false, { yOffset: -12 });
        }
        for (const buff of eff.buffs || []) {
          if (ally.hp <= 0) break;
          this._applyStatus(ally, buff.id, buff.duration || 3, { value: buff.value, justApplied: ally === unit });
          this._addFloatingText(ally.col, ally.row, STATUS_LABELS[buff.id] || buff.id, '#5dade2', false, { yOffset: -20 });
        }
        this._queueDeferredImpact('support', unit, ally, false);
        this._emitVfx('heal', tile.col, tile.row);
      }
    }

    if (!appliedAny) {
      if (animate) this._takeDeferredBatch(null);
      return false;
    }

    const currentQty = this.gameState.inventory[itemId] || 0;
    if (currentQty <= 1) {
      delete this.gameState.inventory[itemId];
    } else {
      this.gameState.inventory[itemId] = currentQty - 1;
    }

    this._log(`${unit.name}은(는) ${item.name}을(를) 사용했다!`);
    this.itemUses = (Math.floor(this.itemUses) || 0) + 1;
    if (this.getItemLimit() != null && this.getItemUsesLeft() === 0) this._log('이번 전투에서 쓸 수 있는 아이템을 모두 썼다.');
    unit.hasActed = true;

    if (animate) {
      this._playImpactSfx(item.sfx || 'heal');
      const batch = this._takeDeferredBatch(touchedUnits);
      this._startUnitPose(unit, item.targetType === 'enemy' ? 'attack' : 'cast', 0.36, { floatPx: 2 });
      this._scheduleAt(0.16, () => batch.apply());
    } else {
      this._playSfx(item.sfx || 'heal');
    }

    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: 0.42, actionWeight: 85 });
    return true;
  }

  executeDefend(opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    unit.defending = true;
    unit.hasActed = true;
    unit.dir = opts.dir || this._dirToNearestThreat(unit);
    gainCp(unit, 15);
    this._playSfx('buff');
    this._emitVfx('shield_holy', unit.col, unit.row);
    this._addFloatingText(unit.col, unit.row, '방어 태세', '#5dade2');
    this._log(`${unit.name}은(는) 방어 태세를 취했다. (피해 40% 경감 · 정면 근접 공격 반격 · 투지 +15)`);

    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);
    if (animate) {
      this._startUnitPose(unit, 'cast', 0.26, { floatPx: 2 });
    }
    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: 0.30, actionWeight: 70 });
    return true;
  }

  defend(opts = {}) {
    return this.executeDefend(opts);
  }

  waitTurn(opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;
    unit.hasActed = true;
    unit.dir = opts.dir || this._dirToNearestThreat(unit);
    this._log(`${unit.name}은(는) 대기했다.`);
    const animate = opts.animate ?? false;
    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: 0.15, actionWeight: 65 });
    return true;
  }

  endTurn(opts = {}) {
    return this.waitTurn(opts);
  }

  /** 가장 가까운 적 쪽 방향. 차례를 마칠 때 등을 보이지 않게 한다. */
  _dirToNearestThreat(unit) {
    const foes = this.units.filter((u) => u.hp > 0 && u.team !== unit.team);
    if (foes.length === 0) return unit.dir;
    let best = foes[0];
    let bestDist = Infinity;
    for (const f of foes) {
      const d = manhattan(unit.col, unit.row, f.col, f.row);
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return dirToward(unit.col, unit.row, best.col, best.row);
  }

  canFlee() {
    return !this.isBossBattle && this.group.canFlee !== false && this.options.canFlee !== false;
  }

  /** 전투 이탈. 보상은 없고 적은 필드에 그대로 남는다. */
  flee() {
    if (!this.canFlee() || this.phase !== 'PLAYER_COMMAND' || this.activeUnit?.team !== 'hero') return false;
    this._syncPartyToGameState({ reviveDead: true });
    this.fled = true;
    this.phase = 'VICTORY';
    this.activeUnit = null;
    this.onBattleEnd?.({ result: 'fled', stolen: this.stolenItems });
    return true;
  }

  _queueDeferredImpact(kind, attacker, target, isCrit = false, extra = {}) {
    if (!target) return;
    if (!this._deferVisuals) {
      target.displayHp = target.hp;
      return;
    }
    const existing = this._deferredImpacts.find((e) => e.target === target);
    if (existing) {
      existing.kind = kind;
      existing.attacker = attacker || existing.attacker;
      existing.hpAfter = target.hp;
      existing.isCrit = existing.isCrit || isCrit;
      existing.weak = existing.weak || Boolean(extra.weak);
      existing.heavy = existing.heavy || Boolean(extra.heavy);
    } else {
      this._deferredImpacts.push({
        kind,
        attacker,
        target,
        hpAfter: target.hp,
        isCrit: Boolean(isCrit),
        weak: Boolean(extra.weak),
        heavy: Boolean(extra.heavy),
      });
    }
  }

  _calcHitDamage(attacker, target, skill, { power, elemMult, flank, variance = 1.0, armorPierce = 0 }) {
    const isMagic = Boolean(skill?.isMagic);
    let dmg;
    if (isMagic) {
      let mag = Math.max(1, safeNum(attacker.mag, 10));
      mag = Math.round(mag * this._getBuffMult(attacker, 'mag_up'));

      let defMag = Math.max(0, safeNum(target.defMag, target.def ?? 10));
      defMag = Math.round(defMag * this._getBuffMult(target, 'def_up'));
      if (target.defending) defMag = Math.round(defMag * 1.35);
      defMag = Math.round(defMag * (1 - armorPierce));

      dmg = calcMagicalDamage({
        mag,
        defMag,
        power,
        elemMult,
        variance,
      });
    } else {
      let atk = Math.max(1, safeNum(attacker.atk, 10));
      atk = Math.round(atk * this._getBuffMult(attacker, 'atk_up'));

      let def = Math.max(0, safeNum(target.def, 8));
      def = Math.round(def * this._getBuffMult(target, 'def_up') * getArmorMult(target));
      if (target.defending) def = Math.round(def * 1.35);
      def = Math.round(def * (1 - armorPierce));

      dmg = calcPhysicalDamage({
        atk,
        def,
        power,
        flankMult: flank.multiplier,
        elemMult,
        variance,
      });
    }
    return dmg;
  }

  /** 지형·특성·기세·무방비 보정. 예측과 실제 판정이 반드시 같은 값을 쓰도록 한 곳에 모은다. */
  _getStrikeModifiers(attacker, target, element, isMagic, { flankId = 'FRONT', hasCombo = false } = {}) {
    const terrain = getTerrainStrikeModifiers(this.grid, attacker, target, { element });
    const gear = getGearStrikeMods(attacker, target, { element, isMagic, flankId, hasCombo });
    const trait = getTraitMods(attacker, target, { isMagic, flankId, units: this.units });
    let mult = terrain.mult * gear.mult * trait.mult;
    const tags = [...terrain.tags, ...gear.tags, ...trait.tags];
    const dist = manhattan(attacker.col, attacker.row, target.col, target.row);
    if (attacker.trait?.id === 'charge_instinct' && !isMagic && (attacker.movedTiles || 0) > 0) {
      const pct = Math.min(4, attacker.movedTiles) * 4;
      mult *= 1 + pct / 100;
      tags.push(`돌격 +${pct}%`);
    }
    if (attacker.trait?.id === 'marksman' && !isMagic && dist >= 3) {
      mult *= 1.12;
      tags.push('저격 +12%');
    }
    if (target.staggered) {
      mult *= 1.25;
      tags.push('무방비 +25%');
    }
    if (attacker.turnBonus === 'power') {
      mult *= 1.25;
      tags.push('맹공 +25%');
    }
    return { mult, evaBonus: terrain.evaBonus, tags };
  }

  /** 본 타격을 따라 칠 동료: 마주 선 협공이 먼저, 없으면 대상 곁에 붙은 동료의 에워싸기(동료 편만). */
  _findFollowupPartner(attacker, target) {
    const awake = (u) => !this.hasStatus(u, 'stun');
    const straight = findPincerPartner(attacker, target, this.units);
    if (straight && awake(straight)) return { unit: straight, surround: false };
    if (attacker.team !== 'hero') return null;
    const side = findSurroundPartner(attacker, target, this.units, awake);
    return side ? { unit: side, surround: true } : null;
  }

  _getPincerDamage(partner, target, lead = null, surround = false) {
    const atk = Math.max(
      safeNum(partner.atk, 10) * this._getBuffMult(partner, 'atk_up'),
      safeNum(partner.mag, 10) * 0.8 * this._getBuffMult(partner, 'mag_up'),
    );
    const bond = Math.max(partner.gear?.pincer || 0, lead?.gear?.pincer || 0);
    // 동료의 협공은 적의 협공보다 세다(근접 편성 보상). 곁에서 거드는 에워싸기는 그 60%
    const rate = (partner.team === 'hero' ? 0.55 : 0.42) * (surround ? 0.6 : 1);
    // 본 타격처럼 공격 강화, 방어 강화, 갑옷 깨기, 방어 자세를 따른다
    return Math.max(1, Math.round((atk * 1.65 - this._getGuardedDef(target) * 0.85) * rate * (1 + bond) * (target.defending ? 0.6 : 1)));
  }

  /** 협공과 반격이 보는 방어력: 방어 강화와 갑옷 깨기를 반영한다. */
  _getGuardedDef(unit) {
    return safeNum(unit.def, 8) * this._getBuffMult(unit, 'def_up') * getArmorMult(unit);
  }

  /** 반격 피해. 동료의 반격은 적의 반격보다 세다(버티는 전열의 보상). */
  _getCounterDamage(defender, attacker) {
    const atk = safeNum(defender.atk, 10) * this._getBuffMult(defender, 'atk_up');
    return Math.max(1, Math.round((atk * 1.65 - this._getGuardedDef(attacker) * 0.85) * (defender.team === 'hero' ? 0.75 : 0.60)));
  }

  _canCounter(defender, attacker, skill, flankId, { gear = false } = {}) {
    return Boolean(
      (defender.defending || (gear && defender.gear?.counter)) && defender.hp > 0 && !skill?.isMagic && skill?.category !== 'ultimate' &&
      flankId === 'FRONT' && !this.hasStatus(defender, 'stun') &&
      manhattan(attacker.col, attacker.row, defender.col, defender.row) === 1,
    );
  }

  _computeStrikePreview(attacker, target, skill = null, { overchargeMult = 1.0 } = {}) {
    const isMagic = Boolean(skill?.isMagic);
    if (skill?.dash) {
      // 등 뒤로 파고드는 기술은 옮겨 간 자리에서 친 것으로 예측한다
      const landing = findDashTile(this.grid, attacker, target, this.units);
      if (landing) attacker = { ...attacker, col: landing.col, row: landing.row };
    }
    const totalPower = skill ? safeNum(skill.power, 1.0) : 1.0;
    const hasCombo = Boolean(
      skill &&
      Array.isArray(skill.bonusVsStatus) &&
      skill.bonusVsStatus.some((sid) => this.hasStatus(target, sid)),
    );
    const comboMult = hasCombo ? safeNum(skill.comboMult, 1.30) : 1.0;
    const effectivePower = totalPower * overchargeMult * comboMult;
    const element = getSkillElement(skill, attacker, target);
    const elemMult = getElementMultiplier(element, target.weaknesses, target.resistances);
    const flank = isMagic
      ? { flank: 'FRONT', multiplier: 1.0, critBonus: 0 }
      : computeFlankBonus(attacker, target, target.dir);
    const armorPierce = getGearPierce(attacker, safeNum(skill?.armorPierce, 0));

    let dmg = this._calcHitDamage(attacker, target, skill, {
      power: effectivePower,
      elemMult,
      flank,
      variance: 1.0,
      armorPierce,
    });
    const mods = this._getStrikeModifiers(attacker, target, element, isMagic, { flankId: flank.flank, hasCombo });
    dmg = Math.max(1, Math.round(dmg * mods.mult));
    if (target.defending) {
      dmg = Math.max(1, Math.round(dmg * 0.60));
    }
    const armored = isValenUnit(target) && this.valenPhase2 && this.hasAliveCrystal();

    // 실제로 깎일 체력은 보호막, 심연 갑옷, 국면의 문턱, 마지막 버티기를 거친다. 같은 순서로 셈한다
    const hits = Math.max(1, safeInt(skill?.hits, 1));
    const shieldSt = (target.statuses || []).find((st) => st.id === 'shield' && (st.shieldHp || 0) > 0);
    const freshSim = () => ({
      hp: safeNum(target.hp, 0),
      shield: shieldSt ? shieldSt.shieldHp : 0,
      phaseIndex: target.phaseIndex || 0,
      phaseGuard: Boolean(target.phaseGuard),
      lastStand: Boolean(target.gear?.lastStand),
      lastStandUsed: Boolean(target.lastStandUsed),
      armored,
    });
    const strike = (sim, total) => {
      const per = Math.max(1, Math.round(total / hits));
      let dealt = 0;
      for (let h = 0; h < hits && sim.hp > 0; h += 1) dealt += this._simulateDamage(target, sim, per);
      return dealt;
    };
    const expSim = freshSim();
    const expected = strike(expSim, dmg);

    const isUlt = skill?.category === 'ultimate';
    const sureHit = isMagic || isUlt || flank.flank === 'BACK';
    const hitChance = (sureHit ? 1 : 1 - Math.max(0, Math.min(0.45, safeNum(target.eva, 0) + mods.evaBonus)))
      * (!isMagic && !isUlt && isBlinded(attacker) ? 1 - BLIND_MISS : 1);
    const critChance = attacker.turnBonus === 'crit' ? 1 : Math.min(0.95, safeNum(attacker.crit, 0.08) + flank.critBonus);

    // 밀치기는 본 타격 뒤에 대상을 옮긴다. 옮겨진 대상에게는 협공도 반격도 이어지지 않는다.
    // 뒤가 막혀 부딪히면 충돌 피해가 더해진다. 가장 약하게 맞아도 쓰러지면 확실한 처치로 본다
    let knockInto = null;
    let canMove = false;
    let kb = null;
    if ((skill?.knockback || 0) > 0) {
      canMove = target.mov > 0 && !target.isBoss;
      kb = canMove ? getKnockbackDestination(this.grid, attacker, target, this.units) : { blocked: true };
      knockInto = kb.blocked ? 'crash' : (getTerrainAt(this.grid, kb.col, kb.row)?.type || 'move');
    }
    const minSim = freshSim();
    const minDealt = strike(minSim, Math.floor(dmg * 0.95));
    if (knockInto === 'crash' && minSim.hp > 0 && minDealt > 0 && target.trait?.id !== 'squishy') {
      this._simulateDamage(target, minSim, Math.max(1, Math.round(minDealt * 0.25)));
    }
    const sureKill = minSim.hp <= 0;
    const knockMoves = canMove && kb && !kb.blocked && !sureKill;

    // 본 타격의 상태 이상(갑옷 깨기, 기절)은 협공과 반격보다 먼저 걸린다.
    // 협공 피해는 걸릴 가능성이 높으면(75% 이상) 걸린 것으로 보고, 반격을 막는 기절은 틀림없을 때만 믿는다
    const se = skill?.statusEffect;
    const seOk = se && expSim.hp > 0 && STATUS_IDS.includes(se.id) && !target.gear?.immune?.includes(se.id) && !target.immune?.includes(se.id);
    const withStatus = () => ({ ...target, statuses: [...(target.statuses || []).filter((st) => st.id !== se.id), { id: se.id, duration: Math.max(1, safeInt(se.duration, 2)) }] });
    const seChance = statusChanceOn(se, target);
    const likely = seOk && seChance >= 0.75 ? withStatus() : target;
    const after = seOk && seChance >= 1 ? withStatus() : target;

    const singleTarget = !skill || (skill.shape || 'single') === 'single';
    const follow = !isMagic && singleTarget && !knockMoves && !sureKill && expSim.hp > 0 ? this._findFollowupPartner(attacker, target) : null;
    const pincer = follow
      ? {
        unit: follow.unit,
        surround: follow.surround,
        amount: this._simulateDamage(target, expSim, this._getPincerDamage(follow.unit, likely, attacker, follow.surround)),
      }
      : null;

    let poise = 0;
    let willBreak = false;
    if (target.casting) {
      poise = this._calcPoiseDamage(skill, { flank: flank.flank, elemMult, attacker }) + (pincer ? (pincer.surround ? 8 : 12) : 0);
      willBreak = poise >= target.casting.poise;
    }

    // 방어 자세면 반드시, 반격 장비만 있으면 그 확률로 되받아친다. 기절하면 되받아치지 못한다
    const canCounter = !sureKill && !knockMoves && this._canCounter(after, attacker, skill, flank.flank, { gear: true });
    const counterChance = canCounter ? (target.defending ? 1 : Math.min(1, safeNum(target.gear?.counter, 0))) : 0;

    let delay = 0;
    if ((skill?.delayAction || 0) > 0) {
      delay += skill.delayAction < 1 ? Math.round(skill.delayAction * 100) : skill.delayAction;
    }
    if (attacker.trait?.id === 'elemental_echo' && elemMult > 1.1) delay += 12;
    if (attacker.gear?.delayHit) delay += target.isBoss ? Math.ceil(attacker.gear.delayHit / 2) : attacker.gear.delayHit;
    if (willBreak) delay += 45;

    return {
      amount: expected,
      flank,
      elemMult,
      isMagic,
      hasCombo,
      hitChance,
      critChance,
      tags: mods.tags,
      pincer,
      poise,
      willBreak,
      knockInto,
      delay,
      counter: counterChance > 0,
      counterChance,
    };
  }

  /**
   * _applyDamage가 체력에서 실제로 깎을 양을 미리 셈한다. 대상은 그대로 두고 sim만 바꾼다.
   * sim: { hp, shield, phaseIndex, phaseGuard, lastStand, lastStandUsed, armored }
   */
  _simulateDamage(target, sim, rawDmg) {
    if (sim.hp <= 0) return 0;
    let dmg = Math.max(0, safeInt(rawDmg, 0));
    if (dmg > 0 && sim.shield > 0) {
      const absorbed = Math.min(dmg, sim.shield);
      dmg -= absorbed;
      sim.shield -= absorbed;
    }
    if (sim.armored && dmg > 0) dmg = Math.max(1, Math.round(dmg * 0.5));
    const phases = target.script?.phases;
    const gate = dmg > 0 ? phases?.[sim.phaseIndex + 1] || null : null;
    if (gate || sim.phaseGuard) {
      const floor = gate ? Math.ceil(target.maxHp * gate.at) : 1;
      if (sim.phaseGuard) dmg = Math.max(1, Math.round(dmg * 0.35));
      if (sim.hp > floor) dmg = Math.min(dmg, sim.hp - floor);
      if (gate && sim.phaseGuard && sim.hp - dmg <= floor) dmg = Math.max(0, sim.hp - floor - 1);
    }
    if (sim.lastStand && !sim.lastStandUsed && sim.hp > 1 && dmg >= sim.hp) {
      sim.lastStandUsed = true;
      dmg = sim.hp - 1;
    }
    sim.hp = Math.max(0, sim.hp - dmg);
    const reached = phases?.[sim.phaseIndex + 1];
    if (reached && (sim.hp > 0 || reached.unique) && sim.hp <= Math.ceil(target.maxHp * reached.at)) {
      sim.phaseIndex += 1;
      sim.phaseGuard = true;
    }
    return dmg;
  }

  _computeSupportHeal(caster, ally, skill, overchargeMult = 1.0) {
    let mag = Math.max(1, safeNum(caster.mag, 10));
    mag = Math.round(mag * this._getBuffMult(caster, 'mag_up'));

    // 보스가 비율 회복으로 전투를 무한정 늘리지 못하게 한다
    const bossScale = ally.team === 'enemy' && ally.isBoss ? 0.28 : 1;
    const ratioHeal = Math.round(ally.maxHp * skill.healRatio * bossScale);
    const magicHeal = skill.isMagic && (skill.power || 0) > 0 ? Math.round(mag * skill.power * 1.25) : 0;
    const baseHeal = Math.max(1, Math.max(ratioHeal, Math.round(ratioHeal * 0.65 + magicHeal * 0.65)));
    return Math.max(1, Math.round(baseHeal * overchargeMult * (1 + (caster.gear?.heal || 0))));
  }

  _resolveOffensiveStrike(attacker, target, skill = null, strikeOpts = {}) {
    if (!attacker || !target || target.hp <= 0) return;

    const isMagic = Boolean(skill?.isMagic);
    const isUlt = skill?.category === 'ultimate';
    const hits = Math.max(1, safeInt(skill?.hits, 1));
    const overchargeMult = safeNum(strikeOpts?.overchargeMult, 1.0);
    const hasCombo = Boolean(
      skill &&
      Array.isArray(skill.bonusVsStatus) &&
      skill.bonusVsStatus.some((sid) => this.hasStatus(target, sid)),
    );
    const comboMult = hasCombo ? safeNum(skill.comboMult, 1.30) : 1.0;
    const totalPower = (skill ? safeNum(skill.power, 1.0) : 1.0) * overchargeMult * comboMult;
    const perHitPower = totalPower / hits;
    const element = getSkillElement(skill, attacker, target);
    const elemMult = getElementMultiplier(element, target.weaknesses, target.resistances);
    const flank = isMagic
      ? { flank: 'FRONT', multiplier: 1.0, critBonus: 0 }
      : computeFlankBonus(attacker, target, target.dir);
    const armorPierce = getGearPierce(attacker, safeNum(skill?.armorPierce, 0));
    const mods = this._getStrikeModifiers(attacker, target, element, isMagic, { flankId: flank.flank, hasCombo });
    const hpBefore = target.hp;
    const hitLog = [];

    if (!isMagic && !isUlt && isBlinded(attacker) && this.rng.chance(BLIND_MISS)) {
      this._addFloatingText(target.col, target.row, '헛손질!', '#bdc3c7');
      this._queueDeferredImpact('miss', attacker, target, false);
      this._log(`${attacker.name}은(는) 앞이 보이지 않아 헛손질했다!`);
      return;
    }
    // Evasion check for physical non-ultimate, non-BACK strikes
    if (!isMagic && !isUlt && flank.flank !== 'BACK') {
      const evaChance = Math.max(0, Math.min(0.45, safeNum(target.eva, 0) + mods.evaBonus));
      if (this.rng.chance(evaChance)) {
        this._addFloatingText(target.col, target.row, 'MISS!', '#bdc3c7');
        this._queueDeferredImpact('miss', attacker, target, false);
        this._log(`${attacker.name}의 공격을 ${target.name}이(가) 회피했다!`);
        return;
      }
    }

    let totalDamage = 0;
    let anyCrit = false;
    const hitCol = target.col;
    const hitRow = target.row;

    for (let h = 0; h < hits; h++) {
      if (target.hp <= 0) break;

      const variance = this.rng.range(0.95, 1.05);
      const critChance = Math.min(0.95, safeNum(attacker.crit, 0.08) + flank.critBonus);
      const isCrit = this.rng.chance(critChance) || attacker.turnBonus === 'crit';
      if (isCrit) anyCrit = true;

      let dmg = this._calcHitDamage(attacker, target, skill, {
        power: perHitPower,
        elemMult,
        flank,
        variance,
        armorPierce,
      });

      dmg = Math.max(1, Math.round(dmg * mods.mult));
      if (isCrit) {
        dmg = Math.max(1, Math.round(dmg * getGearCritMult(attacker)));
      }
      if (target.defending) {
        dmg = Math.max(1, Math.round(dmg * 0.60));
      }

      const dealt = this._applyDamage(attacker, target, dmg, {
        isCrit,
        elemMult,
        flank: flank.flank,
        suppressFloatingText: hits > 1,
        heavy: Boolean(skill) && !isUlt,
      });
      hitLog.push(dealt);
      totalDamage += dealt;
    }
    if (hits > 1 && this._deferVisuals) {
      this._deferredSplits.push({ target, hpBefore, hits: hitLog, col: hitCol, row: hitRow });
    }
    this._strikeTally?.push({ target, before: hpBefore, dealt: totalDamage, col: hitCol, row: hitRow });

    if (hits > 1 && totalDamage > 0) {
      const weakPrefix = elemMult > 1.1 ? 'WEAK! ' : '';
      const tag = anyCrit ? `CRIT! ${weakPrefix}-${totalDamage}` : `${weakPrefix}${hits}HIT -${totalDamage}`;
      const color = anyCrit ? '#f4d03f' : (elemMult > 1.1 ? '#ff9f43' : '#ff6b6b');
      this._addFloatingText(hitCol, hitRow, tag, color, anyCrit);
    }

    if (!isMagic) {
      if (flank.flank === 'BACK') {
        if (attacker.team === 'hero') this.tactics.backs += 1;
        this._addFloatingText(hitCol, hitRow, '배후 ×1.30!', '#6dffb3', false, { yOffset: -15 });
      } else if (flank.flank === 'SIDE') {
        this._addFloatingText(hitCol, hitRow, '측면 ×1.15!', '#70e4ff', false, { yOffset: -15 });
      }
    }
    if (target.hp > 0 && target.casting) {
      this._damagePoise(
        target,
        this._calcPoiseDamage(skill, { flank: flank.flank, elemMult, isCrit: anyCrit, attacker }),
        attacker,
      );
    }
    if (elemMult < 0.9) {
      this._addFloatingText(hitCol, hitRow, 'RESIST', '#95a5a6', false, { yOffset: 12 });
    }
    if (hasCombo) {
      this._addFloatingText(hitCol, hitRow, `연계 ×${comboMult.toFixed(2)}!`, '#ffd166', false, { yOffset: -26 });
    }

    if (anyCrit) {
      this._playImpactSfx('crit');
    }

    const actionName = skill ? skill.name : '공격';
    const flankLabel = !isMagic && flank.flank !== 'FRONT' ? ` [${flank.flank}]` : '';
    this._log(`${attacker.name}의 ${actionName}${flankLabel}! ${target.name}에게 ${totalDamage} 피해!`);

    if (target.hp > 0 && elemMult > 1.1 && attacker.trait?.id === 'elemental_echo') {
      target.actionGauge = Math.max(Math.min(-50, safeNum(target.actionGauge, 0)), safeNum(target.actionGauge, 0) - 12);
      this._addFloatingText(target.col, target.row, '잔향 지연 -12', '#c7b6ff', false, { yOffset: 22 });
    }

    // Status effect, AT delay, and knockback on surviving target
    if (target.hp > 0 && skill) {
      if (skill.statusEffect && this.rng.chance(statusChanceOn(skill.statusEffect, target))) {
        this._applyStatus(target, skill.statusEffect.id, skill.statusEffect.duration || 2);
        this._addFloatingText(target.col, target.row, STATUS_LABELS[skill.statusEffect.id] || skill.statusEffect.id, '#d7bde2');
      }
      if ((skill.delayAction || 0) > 0) {
        const delayAmt = skill.delayAction < 1 ? Math.round(skill.delayAction * 100) : skill.delayAction;
        target.actionGauge = Math.max(Math.min(-50, safeNum(target.actionGauge, 0)), safeNum(target.actionGauge, 0) - delayAmt);
        this._addFloatingText(target.col, target.row, `지연 -${delayAmt}`, '#f5b041', false, { yOffset: 14 });
      }
      if ((skill.knockback || 0) > 0 && totalDamage > 0 && target.hp > 0) {
        const canMove = target.mov > 0 && !target.isBoss;
        const kb = canMove ? getKnockbackDestination(this.grid, attacker, target, this.units) : { blocked: true };
        if (canMove && !kb.blocked) {
          if (this._deferVisuals) {
            target.visualHold = { col: target.col, row: target.row };
          } else {
            target.visualX = kb.col;
            target.visualY = kb.row;
          }
          target.col = kb.col;
          target.row = kb.row;
          this._addFloatingText(kb.col, kb.row, '밀치기!', '#85c1e9', false, { yOffset: -8 });
          this._log(`${target.name}이(가) 뒤로 밀려났다!`);
          const landing = getTerrainAt(this.grid, kb.col, kb.row);
          if (isHazardTerrain(landing)) {
            if (attacker.team === 'hero') this.tactics.hazards += 1;
            this._applyHazard(target, landing, { pushed: true });
          }
        } else {
          const crashDmg = target.trait?.id === 'squishy' ? 0 : Math.max(1, Math.round(totalDamage * 0.25));
          if (crashDmg > 0) this._applyDamage(attacker, target, crashDmg, {
            label: `충돌! -${crashDmg}`,
            color: '#ff9f43',
          });
          this._log(`${target.name}이(가) 충돌 충격으로 ${crashDmg} 추가 피해를 입었다!`);
        }
      }
    }

    if (skill?.steal && totalDamage > 0) trySteal(this, attacker, target, skill.steal);
    if (skill?.stealItemUse && totalDamage > 0 && target.team === 'hero') this._stealItemUse(attacker, target);
    applyGearOnHit(this, attacker, target, { dealt: totalDamage, skill, isMagic, hitCol, hitRow });
    this._resolveFollowups(attacker, target, skill, flank.flank, { ...strikeOpts, dealt: totalDamage }, hitCol, hitRow);
  }

  /** 본 타격 뒤에 이어지는 협공(공격 측)과 반격(방어 측). */
  _resolveFollowups(attacker, target, skill, flankId, strikeOpts, hitCol, hitRow) {
    const pincerAllowed = !skill?.isMagic && (!skill || strikeOpts?.allowPincer);
    if (pincerAllowed && target.hp > 0 && target.col === hitCol && target.row === hitRow) {
      const follow = this._findFollowupPartner(attacker, target);
      if (follow) {
        const partner = follow.unit;
        const dealt = this._applyDamage(partner, target, this._getPincerDamage(partner, target, attacker, follow.surround), {
          suppressFloatingText: true,
          isDot: true,
        });
        gainCp(partner, follow.surround ? 6 : 8);
        if (attacker.team === 'hero') this.tactics.pincers += 1;
        this._pushFollowup({
          unit: partner,
          target,
          col: hitCol,
          row: hitRow,
          text: `${follow.surround ? '에워싸기' : '협공'}! -${dealt}`,
          color: '#ffb3f0',
          sfx: (partner.rng ?? 1) >= 3 ? 'bow' : 'slash',
          vfx: 'slash',
        });
        this._log(follow.surround
          ? `${partner.name}이(가) 곁에서 거든다! ${target.name}에게 ${dealt} 추가 피해!`
          : `${partner.name}이(가) 협공! ${target.name}에게 ${dealt} 추가 피해!`);
        if (target.hp > 0 && target.casting) this._damagePoise(target, follow.surround ? 8 : 12, attacker);
      }
    }

    const adjacent = manhattan(attacker.col, attacker.row, hitCol, hitRow) === 1;
    applyGearThorns(this, attacker, target, { dealt: strikeOpts?.dealt || 0, isMagic: Boolean(skill?.isMagic), adjacent });
    if (
      attacker.hp > 0 && this._canCounter(target, attacker, skill, flankId, { gear: true }) &&
      (target.defending || this.rng.chance(target.gear.counter))
    ) {
      const dealt = this._applyDamage(target, attacker, this._getCounterDamage(target, attacker), { suppressFloatingText: true, isDot: true });
      if (target.team === 'hero') this.tactics.counters += 1;
      this._pushFollowup({
        unit: target,
        target: attacker,
        col: attacker.col,
        row: attacker.row,
        text: `반격! -${dealt}`,
        color: '#9fe3ff',
        sfx: 'guard',
        vfx: 'slash',
      });
      this._log(`${target.name}의 반격! ${attacker.name}에게 ${dealt} 피해!`);
    }
  }

  _pushFollowup(fu) {
    if (this._deferVisuals) {
      this._deferredFollowups.push(fu);
      return;
    }
    this._addFloatingText(fu.col, fu.row, fu.text, fu.color, false, { yOffset: -8 });
  }

  _resolveSupportSkill(caster, ally, skill, supportOpts = {}) {
    if (!ally) return;
    const overchargeMult = safeNum(supportOpts?.overchargeMult, 1.0);

    if (skill.revive && ally.hp <= 0) {
      const revHp = Math.max(1, Math.round(ally.maxHp * (skill.healRatio || 0.5) * overchargeMult));
      ally.hp = revHp;
      ally.alive = true;
      this._addFloatingText(ally.col, ally.row, `부활 +${revHp}`, '#58d68d');
      this._log(`${ally.name}이(가) 기적의 빛으로 부활했다!`);
    }

    if (ally.hp <= 0) return;

    if (skill.cleanse) {
      this._cleanseNegativeStatuses(ally);
      this._addFloatingText(ally.col, ally.row, '정화!', '#85c1e9');
    }

    if ((skill.healRatio || 0) > 0) {
      const healAmt = this._computeSupportHeal(caster, ally, skill, overchargeMult);

      ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
      this._addFloatingText(ally.col, ally.row, `+${healAmt}`, '#58d68d');
      this._log(`${caster.name}의 ${skill.name}! ${ally.name} HP +${healAmt}`);
    }

    if ((skill.grantCp || 0) > 0) {
      const maxCp = ally.maxCp || (ally.team === 'hero' ? 200 : 100);
      const beforeCp = ally.cp || 0;
      ally.cp = Math.min(maxCp, beforeCp + skill.grantCp);
      this._addFloatingText(ally.col, ally.row, `투지 +${skill.grantCp}`, '#ffe066', false, { yOffset: -14 });
      if (ally.cp > beforeCp) {
        this._log(`${ally.name}의 투지가 ${ally.cp - beforeCp} 회복되었다!`);
      }
    }

    if (skill.buffEffect && STATUS_IDS.includes(skill.buffEffect.id)) {
      const extra = { justApplied: ally === caster, value: skill.buffEffect.value };
      if (skill.buffEffect.id === 'shield') {
        extra.shieldHp = Math.max(1, Math.round(ally.maxHp * (skill.buffEffect.value || 0.35)));
      }
      this._applyStatus(ally, skill.buffEffect.id, skill.buffEffect.duration || 3, extra);
      const buffLabel = STATUS_LABELS[skill.buffEffect.id] || skill.buffEffect.id;
      this._addFloatingText(ally.col, ally.row, buffLabel, '#5dade2');
      this._log(`${ally.name}에게 ${buffLabel} 효과 부여!`);
    }
    if (skill.extraBuff) {
      this._applyStatus(ally, skill.extraBuff.id, skill.extraBuff.duration || 3, { justApplied: ally === caster, value: skill.extraBuff.value });
      this._addFloatingText(ally.col, ally.row, STATUS_LABELS[skill.extraBuff.id] || '', '#8fd0ff', false, { yOffset: 12 });
    }
    if (skill.advance && ally !== caster) advanceAlly(this, ally, skill.advance);
    this._queueDeferredImpact('support', caster, ally, false);
  }

  _applyDamage(attacker, target, rawDmg, opts = {}) {
    if (!target || target.hp <= 0) return 0;

    let dmg = Math.max(0, safeInt(rawDmg, 0));

    // Shield absorbs damage
    if (!opts.bypassShield && dmg > 0 && Array.isArray(target.statuses)) {
      const shieldIdx = target.statuses.findIndex((s) => s.id === 'shield' && (s.shieldHp || 0) > 0);
      if (shieldIdx !== -1) {
        const shield = target.statuses[shieldIdx];
        const absorbed = Math.min(dmg, shield.shieldHp);
        dmg -= absorbed;
        shield.shieldHp -= absorbed;
        if (shield.shieldHp <= 0) {
          target.statuses.splice(shieldIdx, 1);
        }
        if (absorbed > 0 && dmg === 0) {
          this._addFloatingText(target.col, target.row, `방어 (${absorbed})`, '#85c1e9');
        }
      }
    }

    // Valen Abyssal Armor: reduces damage by 50% while >= 1 crystal is alive in Phase 2
    const valenArmored = isValenUnit(target) && this.valenPhase2 && this.hasAliveCrystal();
    if (valenArmored && dmg > 0) {
      target.abyssalArmor = true;
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }

    // 국면의 문턱: 한 번의 행동으로 두 국면을 건너뛸 수 없다
    const gate = attacker && dmg > 0 ? this._nextPhase(target) : null;
    if (gate || (attacker && target.phaseGuard)) {
      const floor = gate ? Math.ceil(target.maxHp * gate.at) : 1;
      if (target.phaseGuard) dmg = Math.max(1, Math.round(dmg * 0.35));
      if (target.hp > floor) dmg = Math.min(dmg, target.hp - floor);
      if (gate && target.phaseGuard && target.hp - dmg <= floor) dmg = Math.max(0, target.hp - floor - 1);
    }

    // 마지막 버티기: 전투마다 한 번, 쓰러질 공격을 HP 1로 견딘다
    if (target.gear?.lastStand && !target.lastStandUsed && target.hp > 1 && dmg >= target.hp) {
      target.lastStandUsed = true;
      dmg = target.hp - 1;
      this._addFloatingText(target.col, target.row, '버텨 냈다!', '#ffe27a', true, { yOffset: -26 });
      this._log(`${target.name}이(가) 성흔의 힘으로 버텨 냈다!`);
    }

    target.hp = Math.max(0, target.hp - dmg);
    if (!this._deferVisuals) {
      target.displayHp = target.hp;
      target.flashTimer = 0.25;
      target.shakeTimer = 0.25;
    } else {
      this._queueDeferredImpact('hit', attacker, target, Boolean(opts.isCrit), {
        weak: safeNum(opts.elemMult, 1) > 1.1,
        heavy: Boolean(opts.heavy),
      });
    }

    if (attacker?.team === 'hero' && dmg > 0) {
      this.maxDamageDealt = Math.max(this.maxDamageDealt, dmg);
    }

    if (!opts.suppressFloatingText && dmg > 0) {
      const prefix = opts.isCrit ? 'CRIT! ' : (opts.elemMult > 1.1 ? 'WEAK! ' : '');
      const text = opts.label || `${prefix}-${dmg}`;
      const color = opts.color || (opts.isCrit ? '#f4d03f' : (opts.elemMult > 1.1 ? '#ff9f43' : '#ff6b6b'));
      this._addFloatingText(target.col, target.row, text, color, Boolean(opts.isCrit));
    }

    const reached = this._nextPhase(target);
    if (reached && (target.hp > 0 || reached.unique) && target.hp <= Math.ceil(target.maxHp * reached.at)) {
      this._shiftPhase(target);
      if (reached.unique) return dmg;
    }

    if (target.hp > 0 && target.enrage && !target.enraged && target.hp <= target.maxHp * target.enrage.hpRatio) {
      this._triggerEnrage(target);
    }

    if (target.hp <= 0) {
      this._handleUnitDeath(target);
      if (attacker?.gear?.killCp && target.team !== attacker.team) gainCp(attacker, attacker.gear.killCp);
    } else if (!opts.isDot && dmg > 0) {
      gainCp(target, 12);
    }

    return dmg;
  }

  _triggerValenPhase2(valen) {
    this.valenPhase2 = true;
    const p2 = ENEMIES.boss_valen?.phase2 || {};

    // Ensure Valen survives Phase 1 hit before applying 20% Phase 2 heal
    const healAmt = Math.max(1, Math.round(valen.maxHp * safeNum(p2.healRatio, 0.20)));
    valen.casting = null;
    this._refreshDangerTiles(); // 끊긴 기술의 예고 칸을 바닥에 남기지 않는다
    valen.hp = Math.min(valen.maxHp, Math.max(1, valen.hp) + healAmt);
    valen.alive = true;

    if (p2.name) valen.name = p2.name;
    valen.atk = Math.round(valen.atk * (p2.atkMult || 1.2));
    valen.mag = Math.round(valen.mag * (p2.magMult || 1.25));
    valen.spd = valen.spd + (p2.spdBonus || 4);

    if (Array.isArray(p2.unlockSkills)) {
      for (const sid of p2.unlockSkills) {
        if (!valen.skills.includes(sid)) valen.skills.push(sid);
      }
    }

    // Summon 2 abyssal_crystal units at (8,1) and (8,4) or nearest free
    const crystalDef = ENEMIES.abyssal_crystal || {
      id: 'abyssal_crystal',
      name: '심연의 수정',
      spriteId: 'abyssal_crystal',
      width: 32,
      height: 32,
      hp: 410,
      mp: 100,
      atk: 30,
      def: 22,
      mag: 44,
      defMag: 21,
      spd: 16,
      mov: 0,
      rng: 4,
      xp: 160,
      gold: 200,
      weaknesses: ['holy', 'physical'],
      resistances: ['dark', 'ice', 'lightning'],
      skills: ['sk_dark_lance', 'sk_enemy_heal'],
      drops: [{ itemId: 'it_ether_high', chance: 0.5 }],
      aiRole: 'turret',
    };

    const spawned = [];
    for (const slot of CRYSTAL_SLOTS) {
      const pos = this._findNearestFreeTile(slot.col, slot.row);
      this.crystalSpawnCount += 1;
      const crystalUnit = {
        id: `abyssal_crystal_p2_${this.crystalSpawnCount}`,
        enemyId: 'abyssal_crystal',
        name: crystalDef.name,
        team: 'enemy',
        isBoss: false,
        role: 'crystal',
        aiRole: 'turret',
        spriteId: crystalDef.spriteId || 'abyssal_crystal',
        portraitId: crystalDef.spriteId || 'abyssal_crystal',
        width: safeInt(crystalDef.width, 32),
        height: safeInt(crystalDef.height, 32),
        level: safeInt(crystalDef.level, 10),
        hp: safeInt(crystalDef.hp, 410),
        maxHp: safeInt(crystalDef.hp, 410),
        mp: safeInt(crystalDef.mp, 100),
        maxMp: safeInt(crystalDef.mp, 100),
        cp: 0,
        maxCp: 100,
        atk: safeInt(crystalDef.atk, 30),
        def: safeInt(crystalDef.def, 22),
        mag: safeInt(crystalDef.mag, 44),
        defMag: safeInt(crystalDef.defMag ?? crystalDef.def, 21),
        spd: safeInt(crystalDef.spd, 16),
        crit: 0.05,
        eva: 0,
        mov: 0,
        rng: safeInt(crystalDef.rng, 4),
        minRng: 1,
        element: 'dark',
        weaknesses: [...(crystalDef.weaknesses || [])],
        resistances: [...(crystalDef.resistances || [])],
        skills: [...(crystalDef.skills || [])],
        xp: safeInt(crystalDef.xp, 160),
        gold: safeInt(crystalDef.gold, 200),
        drops: Array.isArray(crystalDef.drops) ? crystalDef.drops.map((d) => ({ ...d })) : [],
        col: pos.col,
        row: pos.row,
        dir: 'left',
        actionGauge: 25,
        statuses: [],
        defending: false,
        abyssalArmor: false,
        hasMoved: false,
        hasActed: false,
        alive: true,
        visualX: pos.col,
        visualY: pos.row,
        flashTimer: 0.3,
        shakeTimer: 0,
      };
      crystalUnit.summoning = true; // 각성 순간까지 화면에 나타나지 않는다
      this.units.push(crystalUnit);
      spawned.push(crystalUnit);
    }

    valen.abyssalArmor = this.hasAliveCrystal();
    this._addFloatingText(valen.col, valen.row, `+${healAmt}`, '#58d68d');
    this._log(`${valen.name}이(가) 제2형태로 각성하며 심연의 수정 2기를 소환했다!`);
    this._atImpact(() => this._afterScene(() => {
      for (const c of spawned) {
        c.summoning = false;
        c.flashTimer = 0.3;
        this._emitVfx('dark_mist', c.col, c.row);
      }
      this.banner = {
        text: '발렌 제2형태 각성!',
        subtext: '심연의 수정 소환 & 피해 50% 경감 갑주 발동!',
        color: '#e74c3c',
        timer: 2.2,
      };
      this._playSfx('ultimate');
      this.particles?.triggerShake?.(7, 0.5);
      this.onBossPhase2?.({
        boss: valen,
        crystals: spawned,
        engine: this,
      });
    }));
  }

  _handleUnitDeath(unit) {
    unit.hp = 0;
    unit.alive = false;
    unit.statuses = [];
    unit.defending = false;
    if (unit.casting) {
      unit.casting = null;
      this._refreshDangerTiles();
    }
    if (unit.team === 'hero') this.tactics.heroKos += 1;

    if (unit.team === 'enemy') {
      this.enemiesKilled.push(unit);
      this._log(`${unit.name}을(를) 쓰러뜨렸다!`);
      this.onEnemyKilled?.(unit);

      if (isCrystalUnit(unit)) {
        const valen = this.units.find((u) => isValenUnit(u));
        if (valen) {
          valen.abyssalArmor = this.valenPhase2 && this.hasAliveCrystal();
          if (this.valenPhase2 && !valen.abyssalArmor) {
            this.banner = {
              text: '심연의 갑주 해제!',
              subtext: '모든 심연의 수정이 파괴되어 발렌에게 정상 피해가 들어간다!',
              color: '#f4d03f',
              timer: 1.8,
            };
            this._log('모든 심연의 수정이 파괴되어 발렌의 심연 갑주가 해제되었다!');
          }
        }
      }

      if (isValenUnit(unit)) {
        this.telegraphedTiles = [];
        for (const c of this.units) {
          if (c.team === 'enemy' && isCrystalUnit(c) && c.hp > 0) {
            c.hp = 0;
            c.alive = false;
            this._emitVfx('dark_mist', c.col, c.row);
          }
        }
      }
    } else {
      this._log(`${unit.name}이(가) 쓰러졌다...`);
    }
  }

  stepEnemyTurn() {
    if (this.phase === 'INTRO') {
      this.skipIntro();
    }
    if (this.phase === 'ANIMATING') {
      this._completeAnimation();
    }
    if (this.phase !== 'ENEMY_TURN') {
      return null;
    }
    return this._executeEnemyTurn({ withAnimationDelay: false });
  }

  _executeEnemyTurn({ withAnimationDelay = false } = {}) {
    const enemy = this.activeUnit;
    if (!enemy || enemy.hp <= 0 || enemy.team !== 'enemy') {
      this.advanceTurn();
      return null;
    }

    const animate = Boolean(withAnimationDelay) && !this.options.instant;
    if ((enemy.chargeCd || 0) > 0 && !enemy.casting) enemy.chargeCd -= 1;
    if ((enemy.healCd || 0) > 0) enemy.healCd -= 1;
    enemy.actCount = (enemy.actCount || 0) + 1;
    const action = decideEnemyAction(this.grid, enemy, this.units, this.getBattleStateForAI(), this.rng);
    if (action.scriptStep) enemy.scriptStep = (enemy.scriptStep || 0) + action.scriptStep;
    enemy.chain = this._wantsChain(enemy, action.actionType || action.type);

    const origCol = enemy.col;
    const origRow = enemy.row;
    let moved = false;
    let moveDur = 0;

    // Stage 1: Movement (computes BFS path BEFORE updating logical tile)
    if (action.moveTo) {
      const reachable = getReachableTiles(this.grid, enemy, this.units);
      const validMove = reachable.find((t) => t.col === action.moveTo.col && t.row === action.moveTo.row);
      if (validMove && !this.getUnitAt(validMove.col, validMove.row)) {
        moved = validMove.col !== origCol || validMove.row !== origRow;
        const movePath = moved ? findPath(this.grid, enemy, validMove.col, validMove.row, this.units) : [];
        if (moved) {
          if (movePath.length >= 2) {
            const prev = movePath[movePath.length - 2];
            enemy.dir = dirToward(prev.col, prev.row, validMove.col, validMove.row);
          } else {
            enemy.dir = dirToward(origCol, origRow, validMove.col, validMove.row);
          }
        }
        enemy.col = validMove.col;
        enemy.row = validMove.row;
        enemy.hasMoved = true;
        enemy.movedTiles = moved ? Math.max(1, movePath.length) : 0;

        if (animate && moved) {
          const waypoints = movePath.length > 0
            ? [{ col: origCol, row: origRow }, ...movePath]
            : [{ col: origCol, row: origRow }, { col: validMove.col, row: validMove.row }];
          moveDur = Math.max(0.24, Math.min(0.55, Math.max(1, waypoints.length - 1) * 0.13));
          this._startUnitPathWalk(enemy, waypoints, moveDur, { startDelay: 0, playSteps: true });
        } else if (this.options.instant) {
          enemy.visualX = validMove.col;
          enemy.visualY = validMove.row;
        }
      }
    }

    const actionDelay = animate && moved ? moveDur + 0.05 : 0;
    const actionType = action.actionType || action.type || 'wait';
    let strikeDur = 0.38;

    if (actionType === 'telegraph_nova' || actionType === 'telegraph_abyssal_nova') {
      const tiles = (action.tiles || []).filter((t) => isInBounds(t.col, t.row));
      this._beginCast(enemy, {
        kind: 'nova',
        skillId: 'sk_abyssal_nova',
        tiles,
        poise: Math.max(1, safeInt(enemy.novaPoise, 0) || 118),
      });
      this.lastValenAction = 'telegraph_nova';
      this.banner = {
        text: '심연의 파동 예고!',
        subtext: '위험 칸에서 벗어나거나, 집중 공격으로 영창을 저지하라!',
        color: '#e74c3c',
        timer: 1.6,
      };
      this._log(`${enemy.name}이(가) 【심연의 파동】을 영창하기 시작했다!`);
      if (animate) {
        this._startUnitPose(enemy, 'cast', 0.45, { startDelay: actionDelay, floatPx: 4 });
        this._scheduleAt(actionDelay + 0.1, () => {
          this._playSfx('buff');
          for (const t of this.telegraphedTiles) {
            this._emitVfx('dark_mist', t.col, t.row);
          }
        });
      } else {
        this._playSfx('buff');
        for (const t of this.telegraphedTiles) {
          this._emitVfx('dark_mist', t.col, t.row);
        }
      }
      strikeDur = 0.55;
    } else if (actionType === 'detonate_nova' || actionType === 'detonate_abyssal_nova') {
      const tiles = (action.tiles && action.tiles.length > 0) ? action.tiles : this.telegraphedTiles;
      enemy.casting = null;
      const novaSkill = SKILLS.sk_abyssal_nova || {
        id: 'sk_abyssal_nova',
        name: '심연의 파동',
        element: 'dark',
        power: 1.65,
        isMagic: true,
        hits: 1,
      };

      let ult = null;
      if (animate) {
        this._beginVisualDeferral();
        ult = this._beginUltimate(novaSkill, { unit: enemy, tiles, delay: actionDelay });
      } else {
        this.ultCutIn = { unit: enemy, skill: novaSkill, timer: 0.95, duration: 0.95 };
        this._playSfx('ultimate');
      }
      const struck = [];
      for (const t of tiles) {
        this._emitVfx('ult_abyss', t.col, t.row);
        const target = this.getUnitAt(t.col, t.row);
        if (target && target.team === 'hero') {
          struck.push(target);
          this._resolveOffensiveStrike(enemy, target, novaSkill);
        }
      }

      if (animate) {
        const batch = this._takeDeferredBatch(struck);
        this._startUnitPose(enemy, 'cast', ult.cutIn + ult.finalAt - 0.1, { startDelay: actionDelay, floatPx: 7 });
        this._startUnitPose(enemy, 'attack', 0.6, { startDelay: ult.lead + ult.finalAt - 0.1, floatPx: 2 });
        strikeDur = this._scheduleUltimate(ult, batch) - actionDelay;
      } else {
        strikeDur = 0.85;
      }

      this._refreshDangerTiles();
      this.lastValenAction = 'detonate_nova';
    } else if (actionType === 'charge_begin' && SKILLS[action.skillId]) {
      const skill = SKILLS[action.skillId];
      const tiles = (action.tiles || []).filter((t) => isInBounds(t.col, t.row));
      this._beginCast(enemy, { kind: 'charge', skillId: skill.id, tiles, poise: Math.max(1, safeInt(skill.poise ?? enemy.charge?.poise, 50)), safe: action.safe, shared: action.shared });
      enemy.chargeCd = enemy.script ? 0 : Math.max(1, safeInt(enemy.charge?.cooldown, 3));
      if (skill.castHint) {
        this.banner = { text: `${skill.name} 예고!`, subtext: `${skill.castHint} — 집중 공격으로 저지할 수도 있다`, color: action.shared ? '#6fd4ff' : '#ff6b6b', timer: 2.4 };
      }
      if (action.targetCol != null && (action.targetCol !== enemy.col || action.targetRow !== enemy.row)) {
        enemy.dir = dirToward(enemy.col, enemy.row, action.targetCol, action.targetRow);
      }
      this._log(`${enemy.name}이(가) 【${skill.name}】 영창을 시작했다! 위험 칸을 피하거나 저지하라!`);
      const showCast = () => {
        this._playSfx('charge');
        for (const t of enemy.casting?.tiles || []) this._emitVfx('danger_mark', t.col, t.row);
      };
      if (animate) {
        this._startUnitPose(enemy, 'cast', 0.45, { startDelay: actionDelay, floatPx: 4 });
        this._scheduleAt(actionDelay + 0.1, showCast);
      } else {
        showCast();
      }
      strikeDur = 0.55;
    } else if (actionType === 'totem') {
      const lord = this.units.find((u) => u.team === enemy.team && u.isBoss && u.hp > 0);
      if (lord && lord.hp < lord.maxHp) {
        const amt = Math.max(1, Math.round(lord.maxHp * safeNum(enemy.totem.healRatio, 0.04)));
        lord.hp = Math.min(lord.maxHp, lord.hp + amt);
        lord.displayHp = lord.hp;
        this._addFloatingText(lord.col, lord.row, `+${amt}`, '#58d68d');
        this._addFloatingText(enemy.col, enemy.row, enemy.totem.text, '#b6f27a', false, { yOffset: -14 });
        this._emitVfx('heal', lord.col, lord.row);
        this._playSfx('heal');
        this._log(`${enemy.name}이(가) ${lord.name}에게 생명력을 나눠 주었다! (+${amt})`);
      }
      if (animate) this._startUnitPose(enemy, 'cast', 0.4);
    } else if (actionType === 'escape') {
      enemy.hp = 0;
      enemy.alive = false;
      enemy.escaped = true;
      enemy.statuses = [];
      this._emitVfx('dash_dust', enemy.col, enemy.row);
      this._addFloatingText(enemy.col, enemy.row, '도망쳤다!', '#ffe27a', true, { yOffset: -18 });
      this._playSfx('ult_bounce');
      this._log(`${enemy.name}이(가) 달아났다!`);
      strikeDur = 0.6;
    } else if (actionType === 'summon') {
      const spawned = this._summonEnemies(enemy, action.enemyId, action.count || 1);
      if (animate) this._startUnitPose(enemy, 'cast', 0.6, { floatPx: 5 });
      this._playSfx('ult_stone');
      for (const s of spawned) this._emitVfx('dark_mist', s.col, s.row);
      if (spawned.length > 0) {
        this.banner = { text: `${spawned[0].name} 등장!`, subtext: ENEMIES[action.enemyId]?.totem ? '내버려 두면 보스가 회복한다' : '', color: '#c99cff', timer: 1.7 };
        this._log(`${enemy.name}이(가) ${spawned[0].name}을(를) 불러냈다!`);
      }
      strikeDur = 0.8;
    } else if (actionType === 'charge_release' && enemy.casting) {
      const skill = SKILLS[enemy.casting.skillId];
      const { tiles, shared } = enemy.casting;
      enemy.casting = null;
      this._refreshDangerTiles();
      let ult = null;
      if (animate) {
        this._beginVisualDeferral();
        ult = this._beginUltimate(skill, { unit: enemy, tiles, delay: actionDelay });
      }
      const struck = [];
      for (const t of tiles) {
        if (!skill.pattern || !ult) this._emitVfx(skill.vfx || 'hit', t.col, t.row);
        const target = this.getUnitAt(t.col, t.row);
        // 예고 칸은 피아를 가리지 않는다. 적을 밀어 넣으면 적이 맞는다. 전장 전체 기술만은 부하를 비켜 간다.
        if (target && target !== enemy && !struck.includes(target) && (!skill.pattern || target.team === 'hero')) {
          struck.push(target);
          if (!shared) this._resolveOffensiveStrike(enemy, target, skill);
        }
      }
      if (shared) {
        // 함께 선 사람 수만큼 충격을 나눈다. 아무도 받지 않으면 모두에게 터진다
        const bearers = struck.length > 0 ? struck : this.getHeroes(true);
        const overchargeMult = struck.length > 0 ? 1 / struck.length : 0.62;
        if (struck.length === 0) struck.push(...bearers);
        for (const target of bearers) this._resolveOffensiveStrike(enemy, target, skill, { overchargeMult });
      }
      this._igniteTiles(tiles, skill.element);
      if (struck.length === 0) {
        this._addFloatingText(enemy.col, enemy.row, '빗나감!', '#bdc3c7', false, { yOffset: -14 });
        this._log(`${enemy.name}의 【${skill.name}】이(가) 허공을 갈랐다!`);
      }
      if (!ult) this._playImpactSfx(skill.sfx || 'hit');
      if (ult) {
        const batch = this._takeDeferredBatch(struck);
        this._startUnitPose(enemy, 'cast', ult.cutIn + ult.finalAt - 0.1, { startDelay: actionDelay, floatPx: 6 });
        this._startUnitPose(enemy, 'attack', 0.5, { startDelay: ult.lead + ult.finalAt - 0.1, floatPx: 3 });
        strikeDur = this._scheduleUltimate(ult, batch) - actionDelay;
      } else if (animate) {
        const batch = this._takeDeferredBatch(struck);
        this._startUnitPose(enemy, 'attack', 0.5, { startDelay: actionDelay, floatPx: 5 });
        const extra = this._scheduleImpactBatch(actionDelay + 0.24, batch);
        this._scheduleAt(actionDelay + 0.24, () => this.particles?.triggerShake?.(6, 0.35));
        strikeDur = 0.68 + extra;
      } else {
        strikeDur = 0.5;
      }
    } else if (actionType === 'skill' && action.skillId && SKILLS[action.skillId]) {
      const skill = SKILLS[action.skillId];
      const tCol = action.targetCol ?? enemy.col;
      const tRow = action.targetRow ?? enemy.row;
      const faceDir = (tCol !== enemy.col || tRow !== enemy.row) ? dirToward(enemy.col, enemy.row, tCol, tRow) : enemy.dir;
      if (!animate) enemy.dir = faceDir;
      enemy.mp = Math.max(0, (enemy.mp || 0) - (skill.mpCost || 0));
      enemy.cp = Math.max(0, (enemy.cp || 0) - (skill.cpCost || 0));

      if (animate) this._beginVisualDeferral();
      else this._playSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));

      const aoeCenter = skill.centerOnSelf ? enemy : { col: tCol, row: tRow };
      const aoeTiles = getAoETiles(skill.shape || 'single', enemy, aoeCenter, enemy.team, this.units);
      const touched = [];
      for (const t of aoeTiles) {
        this._emitVfx(skill.vfx || 'hit', t.col, t.row);
        const u = this.getUnitAt(t.col, t.row);
        if (!u) continue;
        if (skill.targetType === 'enemy' && u.team !== enemy.team) {
          touched.push(u);
          this._resolveOffensiveStrike(enemy, u, skill, { allowPincer: (skill.shape || 'single') === 'single' });
        } else if (skill.targetType === 'ally' && u.team === enemy.team) {
          touched.push(u);
          this._resolveSupportSkill(enemy, u, skill);
        }
      }

      if (animate) {
        this._playImpactSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
        const batch = this._takeDeferredBatch(touched);
        const isCaster = Boolean(skill.isMagic || skill.targetType === 'ally');
        this._scheduleAt(actionDelay, () => {
          enemy.dir = faceDir;
        });
        if (isCaster) {
          this._startUnitPose(enemy, 'cast', 0.42, { startDelay: actionDelay, floatPx: 3 });
          this._scheduleAt(actionDelay + 0.04, () => {
            this.particles?.spawnBattleVfx?.('cast_circle', enemy.col, enemy.row, { element: skill.element || 'dark' });
          });
          strikeDur = 0.48 + this._scheduleImpactBatch(actionDelay + 0.22, batch);
        } else {
          this._startUnitLunge(enemy, tCol, tRow, {
            startDelay: actionDelay,
            fromCol: enemy.col,
            fromRow: enemy.row,
            dashDur: 0.14,
            holdDur: 0.18,
            returnDur: 0.14,
          });
          strikeDur = 0.48 + this._scheduleImpactBatch(actionDelay + 0.14, batch);
        }
      } else {
        strikeDur = 0.42;
      }
      if (skill.targetType === 'enemy') this._igniteTiles(aoeTiles, skill.element);
      if ((skill.healRatio || 0) > 0) enemy.healCd = 3;
      if (isValenUnit(enemy)) this.lastValenAction = 'skill';
    } else if (actionType === 'attack') {
      const target = (action.targetUnitId && this.getUnitById(action.targetUnitId)) ||
        (action.targetCol != null ? this.getUnitAt(action.targetCol, action.targetRow) : null);
      if (target && target.hp > 0 && target.team !== enemy.team) {
        const faceDir = (target.col !== enemy.col || target.row !== enemy.row)
          ? dirToward(enemy.col, enemy.row, target.col, target.row)
          : enemy.dir;
        if (!animate) enemy.dir = faceDir;
        const isRanged = (enemy.rng ?? 1) >= 3;

        if (animate) {
          this._beginVisualDeferral();
          this._resolveOffensiveStrike(enemy, target, null);
          this._playImpactSfx(isRanged ? 'bow' : 'hit');
          this._emitVfx(isRanged ? 'arrow_heavy' : 'slash', target.col, target.row);
          const batch = this._takeDeferredBatch([target]);
          this._scheduleAt(actionDelay, () => {
            enemy.dir = faceDir;
          });
          if (isRanged) {
            this._startUnitPose(enemy, 'attack', 0.36, { startDelay: actionDelay, backStep: 0.08 });
            this._scheduleAt(actionDelay + 0.08, () => {
              this._playSfx('bow');
              this.particles?.spawnBattleVfx?.('arrow_fly', target.col, target.row, {
                fromCol: enemy.col,
                fromRow: enemy.row,
                duration: 0.16,
              });
            });
            strikeDur = 0.46 + this._scheduleImpactBatch(actionDelay + 0.24, batch);
          } else {
            this._startUnitLunge(enemy, target.col, target.row, {
              startDelay: actionDelay,
              fromCol: enemy.col,
              fromRow: enemy.row,
              dashDur: 0.14,
              holdDur: 0.16,
              returnDur: 0.14,
            });
            strikeDur = 0.46 + this._scheduleImpactBatch(actionDelay + 0.14, batch);
          }
        } else {
          this._resolveOffensiveStrike(enemy, target, null);
          this._playSfx(isRanged ? 'bow' : 'hit');
          this._emitVfx('slash', target.col, target.row);
        }
      }
      if (isValenUnit(enemy)) this.lastValenAction = 'attack';
    } else {
      this._log(`${enemy.name}은(는) 상황을 주시하고 있다.`);
      if (isValenUnit(enemy)) this.lastValenAction = 'wait';
      strikeDur = 0.20;
    }

    enemy.hasActed = true;
    const totalDur = actionDelay + strikeDur;
    this._finishUnitTurn(enemy, { withAnimationDelay, animDuration: totalDur, actionWeight: 100 });
    return action;
  }

  _checkVictoryOrDefeat() {
    if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') {
      return true;
    }

    const aliveHeroes = this.getHeroes(true);
    if (aliveHeroes.length === 0) {
      this.phase = 'DEFEAT';
      this.activeUnit = null;
      this._log('아군이 전멸했다...');
      this.onBattleEnd?.({ result: 'defeat' });
      return true;
    }

    const aliveEnemies = this.getEnemies(true);
    if (aliveEnemies.length === 0) {
      this._handleVictory();
      return true;
    }

    return false;
  }

  _syncPartyToGameState({ reviveDead = true } = {}) {
    for (const hero of this.gameState.party) {
      const unit = this.units.find((u) => u.team === 'hero' && (u.sourceId === hero.id || u.id === hero.id));
      if (!unit) continue;
      const totals = computeHeroTotalStats(hero, ITEMS);
      if (unit.hp <= 0) {
        hero.hp = reviveDead ? 1 : 0;
      } else {
        hero.hp = Math.max(1, Math.min(totals.maxHp, unit.hp));
      }
      hero.mp = Math.max(0, Math.min(totals.maxMp, unit.mp));
      hero.cp = Math.max(0, Math.min(hero.maxCp || 200, unit.cp));
    }
  }

  /** 전술 평가: 협공·배후·저지·지형 활용을 점수로 바꿔 경험치와 골드를 최대 20% 더 준다. */
  _evaluateTactics() {
    const t = this.tactics;
    const parTurns = this.isBossBattle ? 34 : 16;
    let score = 40;
    score += Math.min(24, t.backs * 5);
    score += Math.min(20, t.pincers * 6);
    score += Math.min(30, t.breaks * 12);
    score += Math.min(14, t.counters * 5);
    score += Math.min(16, t.hazards * 8);
    score += Math.min(8, t.drives * 4);
    score -= t.heroKos * 18;
    score -= Math.max(0, Math.round(this.turnsTaken * 0.55) - parTurns);
    const grade = score >= 80 ? 'S' : score >= 62 ? 'A' : score >= 45 ? 'B' : 'C';
    const bonus = { S: 0.20, A: 0.12, B: 0.05, C: 0 }[grade];
    return { grade, bonus, score: Math.round(score), ...t };
  }

  _handleVictory() {
    this.phase = 'VICTORY';
    this.activeUnit = null;

    this._syncPartyToGameState({ reviveDead: true });

    let xpGained = 0;
    let goldGained = 0;
    const dropCounts = new Map();

    for (const deadEnemy of this.enemiesKilled) {
      xpGained += safeInt(deadEnemy.xp, 0);
      goldGained += safeInt(deadEnemy.gold, 0);
      for (const drop of deadEnemy.drops || []) {
        if (!drop?.itemId || !ITEMS[drop.itemId]) continue;
        if (this.rng.chance(drop.chance ?? 0)) {
          dropCounts.set(drop.itemId, (dropCounts.get(drop.itemId) || 0) + 1);
          this.gameState.inventory[drop.itemId] = (this.gameState.inventory[drop.itemId] || 0) + 1;
        }
      }
    }

    const evaluation = this._evaluateTactics();
    const heroes = this.getHeroes(false);
    xpGained = Math.round(xpGained * (1 + evaluation.bonus) * (1 + getPartyBonus(heroes, 'xp')) * this.difficulty.reward);
    goldGained = Math.round(goldGained * (1 + evaluation.bonus) * (1 + getPartyBonus(heroes, 'gold') + (heroes.some((h) => h.trait?.id === 'ambusher') ? 0.1 : 0)) * this.difficulty.reward);
    const gearDrops = rollBattleLoot(this.rng, {
      killed: this.enemiesKilled,
      gameState: this.gameState,
      luck: getPartyBonus(heroes, 'luck') + this.difficulty.luck + { S: 0.3, A: 0.15, B: 0, C: 0 }[evaluation.grade],
      stolen: this.stolenItems,
    });
    for (const itemId of gearDrops) {
      dropCounts.set(itemId, (dropCounts.get(itemId) || 0) + 1);
      this.gameState.inventory[itemId] = (this.gameState.inventory[itemId] || 0) + 1;
    }
    this.gameState.gold = safeInt(this.gameState.gold, 0) + goldGained;

    const levelUps = [];
    for (const hero of this.gameState.party) {
      const battleUnit = this.units.find((u) => u.team === 'hero' && (u.sourceId === hero.id || u.id === hero.id));
      const wasDead = battleUnit ? battleUnit.hp <= 0 : hero.hp <= 0;
      const fromLevel = safeInt(hero.level, 1);
      hero.xp = safeInt(hero.xp, 0) + xpGained;

      const unlockedSkills = [];
      while (hero.xp >= nextLevelXp(hero.level) && hero.level < 99) {
        const req = nextLevelXp(hero.level);
        hero.xp -= req;
        const oldLv = hero.level;
        const newLv = oldLv + 1;
        hero.level = newLv;

        const def = getHeroDef(hero.id);
        const growth = def?.growth || { hp: 18, mp: 6, atk: 3.2, def: 2.4, mag: 2.5, spd: 1.8 };
        const baseHp = def?.baseHp ?? 100;
        const baseMp = def?.baseMp ?? 30;
        const baseAtk = def?.baseAtk ?? 18;
        const baseDef = def?.baseDef ?? 12;
        const baseMag = def?.baseMag ?? 12;
        const baseSpd = def?.baseSpd ?? 14;

        const dHp = Math.round(baseHp + (newLv - 1) * growth.hp) - Math.round(baseHp + (oldLv - 1) * growth.hp);
        const dMp = Math.round(baseMp + (newLv - 1) * growth.mp) - Math.round(baseMp + (oldLv - 1) * growth.mp);
        const dAtk = Math.round(baseAtk + (newLv - 1) * growth.atk) - Math.round(baseAtk + (oldLv - 1) * growth.atk);
        const dDef = Math.round(baseDef + (newLv - 1) * growth.def) - Math.round(baseDef + (oldLv - 1) * growth.def);
        const dMag = Math.round(baseMag + (newLv - 1) * growth.mag) - Math.round(baseMag + (oldLv - 1) * growth.mag);
        const dSpd = Math.round(baseSpd + (newLv - 1) * growth.spd) - Math.round(baseSpd + (oldLv - 1) * growth.spd);

        hero.maxHp = Math.max(1, hero.maxHp + dHp);
        if (wasDead) {
          hero.hp = 1;
        } else {
          const newTotals = computeHeroTotalStats(hero, ITEMS);
          hero.hp = Math.min(newTotals.maxHp, Math.max(1, hero.hp + Math.max(0, dHp)));
        }
        hero.maxMp = Math.max(0, hero.maxMp + dMp);
        hero.mp = Math.max(0, hero.mp + Math.max(0, dMp));
        hero.atk = Math.max(1, hero.atk + dAtk);
        hero.def = Math.max(0, hero.def + dDef);
        hero.mag = Math.max(1, hero.mag + dMag);
        hero.spd = Math.max(1, hero.spd + dSpd);

        if (!Array.isArray(hero.skills)) hero.skills = [];
        for (const entry of def?.skillProgression || []) {
          if (entry.unlockLevel <= newLv && !hero.skills.includes(entry.skillId)) {
            hero.skills.push(entry.skillId);
            unlockedSkills.push(entry.skillId);
          }
        }
      }

      if (hero.level > fromLevel) {
        levelUps.push({
          heroId: hero.id,
          portraitId: hero.portraitId || battleUnit?.portraitId || hero.id,
          name: hero.name,
          fromLevel,
          toLevel: hero.level,
          unlockedSkills,
        });
      }
    }

    if (levelUps.length > 0) {
      this._playSfx('levelup');
    }

    if (!this.gameState.stats) this.gameState.stats = {};
    this.gameState.stats.battlesWon = (this.gameState.stats.battlesWon || 0) + 1;
    this.gameState.stats.enemiesDefeated = (this.gameState.stats.enemiesDefeated || 0) + this.enemiesKilled.length;
    this.gameState.stats.turnsTaken = (this.gameState.stats.turnsTaken || 0) + this.turnsTaken;
    this.gameState.stats.maxDamageDealt = Math.max(this.gameState.stats.maxDamageDealt || 0, this.maxDamageDealt);

    const drops = Array.from(dropCounts.entries()).map(([itemId, qty]) => ({
      itemId,
      name: ITEMS[itemId]?.name || itemId,
      qty,
      rarity: ITEMS[itemId]?.rarity || null,
    }));

    this.victorySummary = {
      groupId: this.groupId,
      groupName: this.group.name,
      xpGained,
      goldGained,
      drops,
      levelUps,
      turnsTaken: this.turnsTaken,
      maxDamageDealt: this.maxDamageDealt,
      isBoss: this.isBossBattle,
      evaluation,
    };

    this._playBgm('victory');
    this.onBattleEnd?.({ result: 'victory', summary: this.victorySummary });
  }
}
