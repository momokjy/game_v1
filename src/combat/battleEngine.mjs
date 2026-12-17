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
import { ENEMIES, ENEMY_GROUPS } from '../data/enemies.mjs';
import { HERO_DEFS } from '../data/heroes.mjs';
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
} from './grid.mjs';
import { decideEnemyAction, chooseHeroAutoAction } from './ai.mjs';

const NEGATIVE_STATUSES = new Set(['poison', 'burn', 'slow', 'stun']);
const TURN_END_BUFFS = new Set(['atk_up', 'def_up', 'mag_up', 'shield']);

const HERO_SLOTS = Object.freeze([
  { col: 2, row: 2 },
  { col: 1, row: 1 },
  { col: 1, row: 3 },
  { col: 2, row: 4 },
]);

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

function inferBackdrop(groupId = '') {
  if (groupId.includes('woods')) return 'woods';
  if (groupId.includes('ruins')) return 'ruins';
  if (groupId.includes('sanctum')) return 'sanctum';
  return 'field';
}

export function getActionCtbWeight(actionType, id = null) {
  if (actionType === 'defend') return 70;
  if (actionType === 'scraft') return SKILLS[id]?.ctbWeight ?? 70;
  if (actionType === 'wait') return 65;
  if (actionType === 'item') return 85;
  if (actionType === 'attack') return 100;
  if (actionType === 'skill' || actionType === 'craft' || actionType === 'magic') {
    const sk = SKILLS[id];
    return sk?.ctbWeight ?? (sk?.category === 'scraft' ? 70 : sk?.isMagic ? 120 : 108);
  }
  return 100;
}

export class BattleEngine {
  constructor(gameState, groupId, options = {}) {
    if (!gameState || !Array.isArray(gameState.party)) {
      throw new Error('BattleEngine requires gameState with a valid party array');
    }
    const group = ENEMY_GROUPS[groupId];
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

    this._initBattle();
  }

  _initBattle() {
    this.grid = createBattleGrid(this.group.obstacles || []);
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
    this.sCraftCutIn = null;
    this.floatingTexts = [];
    this.vfxEvents = [];
    this.battleLog = [];
    this.turnsTaken = 0;
    this.maxDamageDealt = 0;
    this.enemiesKilled = [];
    this.victorySummary = null;
    this.crystalSpawnCount = 0;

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
      this.banner = { text: '선제공격! (PREEMPTIVE)', subtext: '아군 선제 행동 & CP +15', color: '#58d68d', timer: 1.4 };
    } else if (this.mode === 'ambush') {
      this.banner = { text: '기습당했다! (AMBUSH)', subtext: '적 선제 행동 & 후방 노출', color: '#e74c3c', timer: 1.4 };
    } else {
      this.banner = { text: this.group.name || '전투 개시!', subtext: '', color: '#f4d03f', timer: 1.1 };
    }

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

      const heroUnit = {
        id: hero.id,
        sourceId: hero.id,
        name: hero.name,
        team: 'hero',
        isBoss: false,
        role: hero.role || 'hero',
        spriteId: hero.id,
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
        element: hero.element || 'physical',
        weaknesses: [],
        resistances: [],
        skills: [...(hero.skills || [])],
        sCraftId: hero.sCraftId || null,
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
      this.units.push(heroUnit);
    }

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

      const maxHp = Math.max(1, safeInt(def.maxHp ?? def.hp, 50));
      const maxMp = Math.max(0, safeInt(def.mp, 0));

      const enemyUnit = {
        id: unitId,
        enemyId: entry.enemyId,
        name: def.name,
        team: 'enemy',
        isBoss: Boolean(def.isBoss),
        role: def.role || def.aiRole || 'melee',
        aiRole: def.aiRole || def.role || 'melee',
        spriteId: def.spriteId || entry.enemyId,
        portraitId: def.spriteId || entry.enemyId,
        width: safeInt(def.width, 32),
        height: safeInt(def.height, 48),
        level: safeInt(def.level, 1),
        hp: maxHp,
        maxHp,
        mp: maxMp,
        maxMp,
        cp: 0,
        maxCp: 100,
        atk: Math.max(1, safeInt(def.atk, 10)),
        def: Math.max(0, safeInt(def.def, 8)),
        mag: Math.max(0, safeInt(def.mag, 10)),
        defMag: Math.max(0, safeInt(def.defMag ?? def.def, 8)),
        spd: Math.max(1, safeInt(def.spd, 10)),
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
        col: pos.col,
        row: pos.row,
        dir: this.mode === 'preemptive' ? 'right' : (entry.dir || 'left'),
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
      this.units.push(enemyUnit);
    }

    const firstHero = this.units.find((u) => u.team === 'hero');
    this.cursorCol = firstHero ? firstHero.col : 1;
    this.cursorRow = firstHero ? firstHero.row : 2;

    if (this.options.instant) {
      this.skipIntro();
    }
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

  retryBattle() {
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

  _beginVisualDeferral() {
    this._deferVisuals = true;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
  }

  _takeDeferredBatch(targetUnitSet = null) {
    this._deferVisuals = false;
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
      apply: () => {
        for (const s of sfx) this._playSfx(s);
        for (const v of vfxList) this._emitVfx(v.vfxId, v.col, v.row, v.opts);
        for (const ft of texts) this.floatingTexts.push(ft);
        for (const imp of impacts) this._triggerTargetImpact(imp);
        if (targetUnitSet) {
          for (const u of targetUnitSet) u.displayHp = u.hp;
        }
      },
    };
  }

  _triggerTargetImpact(imp) {
    const target = imp.target;
    if (!target) return;
    target.displayHp = imp.hpAfter ?? target.hp;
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
    target.motionTrack = {
      kind: 'recoil',
      startAt: this.animClock,
      duration: 0.28,
      baseX: target.col,
      baseY: target.row,
      offsetX: (kx / len) * recoilMag,
      offsetY: (ky / len) * recoilMag,
    };
    if (imp.isCrit) {
      this.particles?.triggerShake?.(4, 0.22);
    }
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

      const tr = u.motionTrack;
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
    for (const u of this.units) {
      u.motionTrack = null;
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
    this.battleLog.push(message);
    if (this.battleLog.length > 50) {
      this.battleLog.shift();
    }
  }

  hasStatus(unit, statusId) {
    return Array.isArray(unit?.statuses) && unit.statuses.some((s) => s.id === statusId && s.duration > 0);
  }

  _applyStatus(unit, statusId, duration = 2, extra = {}) {
    if (!unit || unit.hp <= 0 || !STATUS_IDS.includes(statusId)) return;
    if (!Array.isArray(unit.statuses)) unit.statuses = [];
    const existing = unit.statuses.find((s) => s.id === statusId);
    const dur = Math.max(1, safeInt(duration, 2));
    if (existing) {
      existing.duration = Math.max(existing.duration, dur);
      Object.assign(existing, extra);
    } else {
      unit.statuses.push({ id: statusId, duration: dur, ...extra });
    }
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
    return {
      valenPhase2: this.valenPhase2,
      telegraphedTiles: this.telegraphedTiles.map((t) => ({ col: t.col, row: t.row })),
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

  previewTurnQueue(count = 8, hypotheticalWeight = 100) {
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
        : safeNum(u.actionGauge, 0),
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
    this.battleSpeed = this.battleSpeed === 2 ? 1 : 2;
    return this.battleSpeed;
  }

  setBattleSpeed(mult) {
    this.battleSpeed = mult === 2 ? 2 : 1;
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
      if (plan.actionType === 'scraft' || plan.actionType === 'skill') {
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

    if (this.sCraftCutIn) {
      this.sCraftCutIn.timer -= delta;
      if (this.sCraftCutIn.timer <= 0) {
        this.sCraftCutIn = null;
      }
    }

    if (this.banner) {
      this.banner.timer -= delta;
      if (this.banner.timer <= 0) {
        this.banner = null;
      }
    }

    this.animClock += delta;
    this._tickUnitChoreography(delta);
  }

  update(dt) {
    const speedMult = (this.battleSpeed === 2 ? 2 : 1) * (this.fastForwardHeld ? 1.75 : 1);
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
      this.turnsTaken += 1;

      this._processTurnStartStatuses(unit);
      if (this._checkVictoryOrDefeat()) return null;
      if (unit.hp <= 0) continue;

      const isStunned = this.hasStatus(unit, 'stun');
      this._tickTurnStartStatuses(unit);

      if (isStunned) {
        this._addFloatingText(unit.col, unit.row, 'STUN!', '#f1c40f');
        this._log(`${unit.name}은(는) 기절 상태라 행동할 수 없다!`);
        this._tickTurnEndBuffs(unit);
        continue;
      }

      this.activeUnit = unit;
      unit.hasMoved = false;
      unit.hasActed = false;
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
      const dmg = Math.max(1, Math.round(unit.maxHp * 0.08));
      this._applyDamage(null, unit, dmg, {
        label: `중독 -${dmg}`,
        color: '#a569bd',
        bypassShield: true,
        isDot: true,
      });
      this._log(`${unit.name}은(는) 중독 피해 ${dmg}을(를) 입었다.`);
    }

    if (unit.hp > 0 && this.hasStatus(unit, 'burn')) {
      const dmg = Math.max(1, Math.round(unit.maxHp * 0.10));
      this._applyDamage(null, unit, dmg, {
        label: `화상 -${dmg}`,
        color: '#e67e22',
        bypassShield: true,
        isDot: true,
      });
      this._log(`${unit.name}은(는) 화상 피해 ${dmg}을(를) 입었다.`);
    }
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

  _finishUnitTurn(unit, { withAnimationDelay = false, animDuration = 0.35, actionWeight = 100 } = {}) {
    if (unit) {
      if (unit.hp > 0) {
        unit.actionGauge = Math.max(-60, safeNum(unit.actionGauge, 0) + (100 - safeNum(actionWeight, 100)));
      }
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

  getTargetTilesForAction(actionType, id = null) {
    const unit = this.activeUnit;
    if (!unit) return [];

    if (actionType === 'attack') {
      return getAttackableTiles(unit, unit.col, unit.row, unit.minRng, unit.rng);
    }

    if (actionType === 'item') {
      const item = ITEMS[id];
      if (!item) return [];
      return getAttackableTiles(unit, unit.col, unit.row, 0, item.range ?? 2);
    }

    const skillId = actionType === 'scraft' ? (id || unit.sCraftId) : id;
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
    return getAttackableTiles(unit, unit.col, unit.row, minRng, maxRng);
  }

  canUseSkill(unit, skillId) {
    if (!unit || unit.hp <= 0) return false;
    const skill = SKILLS[skillId];
    if (!skill) return false;
    if (skill.category === 'scraft' && (unit.cp || 0) < 100) return false;
    if ((unit.mp || 0) < (skill.mpCost || 0)) return false;
    if ((unit.cp || 0) < (skill.cpCost || 0)) return false;
    return true;
  }

  canUseItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.type !== 'consumable') return false;
    return (this.gameState.inventory?.[itemId] || 0) > 0;
  }

  beginTargetSelect(actionType, id = null) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    let resolvedId = id;
    if (actionType === 'scraft') {
      resolvedId = id || unit.sCraftId;
      if (!this.canUseSkill(unit, resolvedId)) return false;
    } else if (actionType === 'craft' || actionType === 'magic' || actionType === 'skill') {
      if (!this.canUseSkill(unit, resolvedId)) return false;
    } else if (actionType === 'item') {
      if (!this.canUseItem(resolvedId)) return false;
    } else if (actionType !== 'attack') {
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

    if (actionType === 'attack') {
      return this.getEnemies(true).find((e) => tileSet.has(tileKey(e.col, e.row))) || tiles[0];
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
      return this.getEnemies(true).find((e) => tileSet.has(tileKey(e.col, e.row))) || tiles[0];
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
          let dmg = Math.max(1, Math.round((eff.damage || 50) * elemMult));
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
            : Math.max(0, safeInt(eff.healHp, 0));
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
    const skillId = actionType === 'scraft' ? (id || unit.sCraftId) : id;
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

    const isSCraft = skill?.category === 'scraft';
    const overchargeMult = isSCraft ? (1 + Math.max(0, Math.max(100, unit.cp || 100) - 100) / 200) : 1.0;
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
          guaranteedHit: calc.isMagic || isSCraft || calc.flank.flank === 'BACK',
          hasCombo: calc.hasCombo,
          knockback: Boolean(skill?.knockback),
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
    if (actionType === 'attack') {
      return this.executeAttack(col, row, opts);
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
    let animDur = 0.35;

    if (animate) {
      this._beginVisualDeferral();
      this._resolveOffensiveStrike(unit, target, null);
      if (unit.hp > 0) unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 15);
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
        this._scheduleAt(0.28, () => batch.apply());
        animDur = 0.50;
      } else {
        this._playSfx('step');
        this._startUnitLunge(unit, target.col, target.row, {
          dashDur: 0.14,
          holdDur: 0.18,
          returnDur: 0.14,
          poseOnStrike: 'attack',
        });
        this._scheduleAt(0.14, () => batch.apply());
        animDur = 0.48;
      }
    } else {
      this._resolveOffensiveStrike(unit, target, null);
      if (unit.hp > 0) unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 15);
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

    const isSCraft = skill.category === 'scraft';
    let overchargeMult = 1.0;
    let consumedCp = 0;

    unit.mp = Math.max(0, (unit.mp || 0) - (skill.mpCost || 0));
    if (isSCraft) {
      consumedCp = Math.max(100, unit.cp || 100);
      unit.cp = 0;
      overchargeMult = 1 + Math.max(0, consumedCp - 100) / 200;
    } else {
      unit.cp = Math.max(0, (unit.cp || 0) - (skill.cpCost || 0));
    }

    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);
    const isBow = String(skill.vfx || '').startsWith('arrow_');
    const isCaster = Boolean(skill.isMagic || skill.targetType === 'ally');

    if (isSCraft) {
      this.sCraftCutIn = {
        unit,
        skill,
        overchargeMult,
        consumedCp,
        timer: 1.1,
        duration: 1.1,
      };
      this._playSfx('scraft');
      this._log(`${unit.name}의 S-크래프트 【${skill.name}】 발동!`);
    } else if (!animate) {
      this._playSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
    }

    if (animate) {
      this._beginVisualDeferral();
    }

    if (isSCraft && consumedCp >= 115) {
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

    if (skill.targetType === 'enemy') {
      targets = targets.filter((u) => u.team !== unit.team && u.hp > 0);
      for (const target of targets) {
        this._resolveOffensiveStrike(unit, target, skill, { overchargeMult });
      }
    } else {
      targets = targets.filter((u) => u.team === unit.team && (u.hp > 0 || skill.revive));
      for (const ally of targets) {
        this._resolveSupportSkill(unit, ally, skill, { overchargeMult });
      }
    }

    if (unit.team === 'hero' && skill.category === 'magic' && unit.hp > 0) {
      unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 8);
    }

    unit.hasActed = true;
    let animDur = isSCraft ? 1.15 : 0.48;

    if (animate) {
      if (!isSCraft) {
        this._playImpactSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
      }
      const batch = this._takeDeferredBatch(targets);

      if (isSCraft) {
        this._startUnitPose(unit, 'cast', 0.56, { floatPx: 4 });
        this.particles?.spawnBattleVfx?.('cast_circle', unit.col, unit.row, { element: skill.element || 'fire' });
        if (skill.targetType === 'enemy' && !isCaster && !isBow) {
          this._startUnitLunge(unit, tCol, tRow, { startDelay: 0.54, dashDur: 0.14, holdDur: 0.24, returnDur: 0.16, poseOnStrike: 'attack' });
          this._scheduleAt(0.68, () => batch.apply());
        } else if (isBow) {
          this._startUnitPose(unit, 'attack', 0.42, { startDelay: 0.52, backStep: 0.1 });
          this._scheduleAt(0.58, () => {
            this._playSfx('bow');
            for (const tile of affectedTiles.slice(0, 6)) {
              this.particles?.spawnBattleVfx?.('arrow_fly', tile.col, tile.row, { fromCol: unit.col, fromRow: unit.row, duration: 0.18 });
            }
          });
          this._scheduleAt(0.74, () => batch.apply());
        } else {
          this._startUnitPose(unit, 'cast', 0.42, { startDelay: 0.54, floatPx: 6 });
          this._scheduleAt(0.66, () => batch.apply());
        }
        animDur = 1.15;
      } else if (isBow) {
        this._startUnitPose(unit, 'attack', 0.42, { backStep: 0.08 });
        this._scheduleAt(0.10, () => {
          this._playSfx('bow');
          const arrowTargets = affectedTiles.length > 0 ? affectedTiles.slice(0, 6) : [{ col: tCol, row: tRow }];
          for (const tile of arrowTargets) {
            this.particles?.spawnBattleVfx?.('arrow_fly', tile.col, tile.row, { fromCol: unit.col, fromRow: unit.row, duration: 0.18 });
          }
        });
        this._scheduleAt(0.28, () => batch.apply());
        animDur = 0.50;
      } else if (isCaster) {
        this._startUnitPose(unit, 'cast', 0.46, { floatPx: 3.5 });
        this.particles?.spawnBattleVfx?.('cast_circle', unit.col, unit.row, { element: skill.element || 'holy' });
        this._scheduleAt(0.22, () => batch.apply());
        animDur = 0.52;
      } else {
        this._playSfx('step');
        this._startUnitLunge(unit, tCol, tRow, { dashDur: 0.15, holdDur: 0.20, returnDur: 0.14, poseOnStrike: 'attack' });
        this._scheduleAt(0.15, () => batch.apply());
        animDur = 0.52;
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
        const dmg = Math.max(1, Math.round((eff.damage || 50) * elemMult));
        this._applyDamage(unit, target, dmg, { elemMult });
        if (target.hp > 0 && eff.statusEffect && this.rng.chance(eff.statusEffect.chance ?? 1)) {
          this._applyStatus(target, eff.statusEffect.id, eff.statusEffect.duration || 2);
        }
        this._emitVfx(eff.element || 'fire', tile.col, tile.row);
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
          const healAmt = Math.max(1, safeInt(eff.healHp, 0));
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
          this._addFloatingText(ally.col, ally.row, `+${healAmt}`, '#58d68d');
        }
        if ((eff.healMp || 0) > 0 && ally.hp > 0) {
          const mpAmt = Math.max(1, safeInt(eff.healMp, 0));
          ally.mp = Math.min(ally.maxMp, ally.mp + mpAmt);
          this._addFloatingText(ally.col, ally.row, `+${mpAmt} MP`, '#5dade2');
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
    unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 15);
    this._playSfx('buff');
    this._emitVfx('shield_holy', unit.col, unit.row);
    this._addFloatingText(unit.col, unit.row, '방어 태세', '#5dade2');
    this._log(`${unit.name}은(는) 방어 태세를 취했다. (피해 40% 경감 · CP +15)`);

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
    this._log(`${unit.name}은(는) 대기했다.`);
    const animate = opts.animate ?? false;
    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: 0.15, actionWeight: 65 });
    return true;
  }

  endTurn(opts = {}) {
    return this.waitTurn(opts);
  }

  flee() {
    if (this.isBossBattle || this.group.canFlee === false) return false;
    this._syncPartyToGameState({ reviveDead: false });
    this.phase = 'VICTORY';
    this.onBattleEnd?.({ result: 'fled' });
    return true;
  }

  _queueDeferredImpact(kind, attacker, target, isCrit = false) {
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
    } else {
      this._deferredImpacts.push({
        kind,
        attacker,
        target,
        hpAfter: target.hp,
        isCrit: Boolean(isCrit),
      });
    }
  }

  _calcHitDamage(attacker, target, skill, { power, elemMult, flank, variance = 1.0, armorPierce = 0 }) {
    const isMagic = Boolean(skill?.isMagic);
    let dmg;
    if (isMagic) {
      let mag = Math.max(1, safeNum(attacker.mag, 10));
      if (this.hasStatus(attacker, 'mag_up')) mag = Math.round(mag * 1.25);

      let defMag = Math.max(0, safeNum(target.defMag, target.def ?? 10));
      if (this.hasStatus(target, 'def_up')) defMag = Math.round(defMag * 1.25);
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
      if (this.hasStatus(attacker, 'atk_up')) atk = Math.round(atk * 1.25);

      let def = Math.max(0, safeNum(target.def, 8));
      if (this.hasStatus(target, 'def_up')) def = Math.round(def * 1.25);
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

  _computeStrikePreview(attacker, target, skill = null, { overchargeMult = 1.0 } = {}) {
    const isMagic = Boolean(skill?.isMagic);
    const totalPower = skill ? safeNum(skill.power, 1.0) : 1.0;
    const hasCombo = Boolean(
      skill &&
      Array.isArray(skill.bonusVsStatus) &&
      skill.bonusVsStatus.some((sid) => this.hasStatus(target, sid)),
    );
    const comboMult = hasCombo ? safeNum(skill.comboMult, 1.30) : 1.0;
    const effectivePower = totalPower * overchargeMult * comboMult;
    const element = skill?.element || attacker.element || 'physical';
    const elemMult = getElementMultiplier(element, target.weaknesses, target.resistances);
    const flank = isMagic
      ? { flank: 'FRONT', multiplier: 1.0, critBonus: 0 }
      : computeFlankBonus(attacker, target, target.dir);
    const armorPierce = Math.max(0, Math.min(0.5, safeNum(skill?.armorPierce, 0)));

    let dmg = this._calcHitDamage(attacker, target, skill, {
      power: effectivePower,
      elemMult,
      flank,
      variance: 1.0,
      armorPierce,
    });
    if (target.defending) {
      dmg = Math.max(1, Math.round(dmg * 0.60));
    }
    if (isValenUnit(target) && this.valenPhase2 && this.hasAliveCrystal()) {
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }
    return { amount: dmg, flank, elemMult, isMagic, hasCombo };
  }

  _computeSupportHeal(caster, ally, skill, overchargeMult = 1.0) {
    let mag = Math.max(1, safeNum(caster.mag, 10));
    if (this.hasStatus(caster, 'mag_up')) mag = Math.round(mag * 1.25);

    const ratioHeal = Math.round(ally.maxHp * skill.healRatio);
    const magicHeal = skill.isMagic && (skill.power || 0) > 0 ? Math.round(mag * skill.power * 1.25) : 0;
    const baseHeal = Math.max(1, Math.max(ratioHeal, Math.round(ratioHeal * 0.65 + magicHeal * 0.65)));
    return Math.max(1, Math.round(baseHeal * overchargeMult));
  }

  _resolveOffensiveStrike(attacker, target, skill = null, strikeOpts = {}) {
    if (!attacker || !target || target.hp <= 0) return;

    const isMagic = Boolean(skill?.isMagic);
    const isSCraft = skill?.category === 'scraft';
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
    const element = skill?.element || attacker.element || 'physical';
    const elemMult = getElementMultiplier(element, target.weaknesses, target.resistances);
    const flank = isMagic
      ? { flank: 'FRONT', multiplier: 1.0, critBonus: 0 }
      : computeFlankBonus(attacker, target, target.dir);
    const armorPierce = Math.max(0, Math.min(0.5, safeNum(skill?.armorPierce, 0)));

    // Evasion check for physical non-SCraft, non-BACK strikes
    if (!isMagic && !isSCraft && flank.flank !== 'BACK') {
      const evaChance = Math.max(0, Math.min(0.45, safeNum(target.eva, 0)));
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
      const isCrit = this.rng.chance(critChance);
      if (isCrit) anyCrit = true;

      let dmg = this._calcHitDamage(attacker, target, skill, {
        power: perHitPower,
        elemMult,
        flank,
        variance,
        armorPierce,
      });

      if (isCrit) {
        dmg = Math.max(1, Math.round(dmg * 1.5));
      }
      if (target.defending) {
        dmg = Math.max(1, Math.round(dmg * 0.60));
      }

      totalDamage += this._applyDamage(attacker, target, dmg, {
        isCrit,
        elemMult,
        flank: flank.flank,
        suppressFloatingText: hits > 1,
      });
    }

    if (hits > 1 && totalDamage > 0) {
      const weakPrefix = elemMult > 1.1 ? 'WEAK! ' : '';
      const tag = anyCrit ? `CRIT! ${weakPrefix}-${totalDamage}` : `${weakPrefix}${hits}HIT -${totalDamage}`;
      const color = anyCrit ? '#f4d03f' : (elemMult > 1.1 ? '#ff9f43' : '#ff6b6b');
      this._addFloatingText(hitCol, hitRow, tag, color, anyCrit);
    }

    if (!isMagic) {
      if (flank.flank === 'BACK') {
        this._addFloatingText(hitCol, hitRow, 'BACK ×1.30!', '#6dffb3', false, { yOffset: -15 });
      } else if (flank.flank === 'SIDE') {
        this._addFloatingText(hitCol, hitRow, 'SIDE ×1.15!', '#70e4ff', false, { yOffset: -15 });
      }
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

    // Status effect, AT delay, and knockback on surviving target
    if (target.hp > 0 && skill) {
      if (skill.statusEffect && this.rng.chance(skill.statusEffect.chance ?? 1)) {
        this._applyStatus(target, skill.statusEffect.id, skill.statusEffect.duration || 2);
        this._addFloatingText(target.col, target.row, skill.statusEffect.id.toUpperCase(), '#d7bde2');
      }
      if ((skill.delayAction || 0) > 0) {
        const delayAmt = skill.delayAction < 1 ? Math.round(skill.delayAction * 100) : skill.delayAction;
        target.actionGauge = Math.max(-50, safeNum(target.actionGauge, 0) - delayAmt);
        this._addFloatingText(target.col, target.row, `DELAY -${delayAmt}`, '#f5b041', false, { yOffset: 14 });
      }
      if ((skill.knockback || 0) > 0 && totalDamage > 0 && target.hp > 0) {
        const canMove = target.mov > 0 && !target.isBoss;
        const kb = canMove ? getKnockbackDestination(this.grid, attacker, target, this.units) : { blocked: true };
        if (canMove && !kb.blocked) {
          target.col = kb.col;
          target.row = kb.row;
          target.visualX = kb.col;
          target.visualY = kb.row;
          this._addFloatingText(kb.col, kb.row, '밀치기!', '#85c1e9', false, { yOffset: -8 });
          this._log(`${target.name}이(가) 뒤로 밀려났다!`);
        } else {
          const crashDmg = Math.max(1, Math.round(totalDamage * 0.25));
          this._applyDamage(attacker, target, crashDmg, {
            label: `충돌! -${crashDmg}`,
            color: '#ff9f43',
          });
          this._log(`${target.name}이(가) 충돌 충격으로 ${crashDmg} 추가 피해를 입었다!`);
        }
      }
    }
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
      this._addFloatingText(ally.col, ally.row, `CP +${skill.grantCp}`, '#ffe066', false, { yOffset: -14 });
      if (ally.cp > beforeCp) {
        this._log(`${ally.name}의 CP가 ${ally.cp - beforeCp} 회복되었다!`);
      }
    }

    if (skill.buffEffect && STATUS_IDS.includes(skill.buffEffect.id)) {
      const extra = { justApplied: ally === caster };
      if (skill.buffEffect.id === 'shield') {
        extra.shieldHp = Math.max(1, Math.round(ally.maxHp * (skill.buffEffect.value || 0.35)));
      }
      this._applyStatus(ally, skill.buffEffect.id, skill.buffEffect.duration || 3, extra);
      this._addFloatingText(ally.col, ally.row, skill.buffEffect.id.toUpperCase(), '#5dade2');
      this._log(`${ally.name}에게 ${skill.buffEffect.id} 효과 부여!`);
    }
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

    target.hp = Math.max(0, target.hp - dmg);
    if (!this._deferVisuals) {
      target.displayHp = target.hp;
      target.flashTimer = 0.25;
      target.shakeTimer = 0.25;
    } else {
      this._queueDeferredImpact('hit', attacker, target, Boolean(opts.isCrit));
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

    // Check Boss Valen Phase 2 transition at hp <= maxHp * 0.45
    if (isValenUnit(target) && !this.valenPhase2 && target.hp <= target.maxHp * 0.45) {
      this._triggerValenPhase2(target);
      return dmg;
    }

    if (target.hp <= 0) {
      this._handleUnitDeath(target);
    } else if (!opts.isDot && dmg > 0) {
      const maxCp = target.maxCp || (target.team === 'hero' ? 200 : 100);
      target.cp = Math.min(maxCp, (target.cp || 0) + 12);
    }

    return dmg;
  }

  _triggerValenPhase2(valen) {
    this.valenPhase2 = true;
    const p2 = ENEMIES.boss_valen?.phase2 || {};

    // Ensure Valen survives Phase 1 hit before applying 20% Phase 2 heal
    const healAmt = Math.max(1, Math.round(valen.maxHp * 0.20));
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
      this.units.push(crystalUnit);
      spawned.push(crystalUnit);
      this._emitVfx('dark_mist', pos.col, pos.row);
    }

    valen.abyssalArmor = this.hasAliveCrystal();
    this._addFloatingText(valen.col, valen.row, `+${healAmt}`, '#58d68d');
    this.banner = {
      text: '발렌 제2형태 각성!',
      subtext: '심연의 수정 소환 & 피해 50% 경감 갑주 발동!',
      color: '#e74c3c',
      timer: 2.2,
    };
    this._log(`${valen.name}이(가) 제2형태로 각성하며 심연의 수정 2기를 소환했다!`);
    this._playSfx('scraft');

    this.onBossPhase2?.({
      boss: valen,
      crystals: spawned,
      engine: this,
    });
  }

  _handleUnitDeath(unit) {
    unit.hp = 0;
    unit.alive = false;
    unit.statuses = [];
    unit.defending = false;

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
    const action = decideEnemyAction(this.grid, enemy, this.units, this.getBattleStateForAI(), this.rng);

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
      this.telegraphedTiles = tiles.map((t) => ({ col: t.col, row: t.row }));
      this.lastValenAction = 'telegraph_nova';
      this.banner = {
        text: '심연의 파동 예고!',
        subtext: '붉은 위험 타일에서 벗어나라!',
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
      const novaSkill = SKILLS.sk_abyssal_nova || {
        id: 'sk_abyssal_nova',
        name: '심연의 파동',
        element: 'dark',
        power: 1.65,
        isMagic: true,
        hits: 1,
      };

      this.sCraftCutIn = {
        unit: enemy,
        skill: novaSkill,
        timer: 0.95,
        duration: 0.95,
      };
      this._playSfx('scraft');

      if (animate) this._beginVisualDeferral();
      const struck = [];
      for (const t of tiles) {
        this._emitVfx('scraft_abyss', t.col, t.row);
        const target = this.getUnitAt(t.col, t.row);
        if (target && target.team === 'hero') {
          struck.push(target);
          this._resolveOffensiveStrike(enemy, target, novaSkill);
        }
      }

      if (animate) {
        const batch = this._takeDeferredBatch(struck);
        this._startUnitPose(enemy, 'cast', 0.42, { startDelay: actionDelay, floatPx: 5 });
        this._startUnitPose(enemy, 'attack', 0.36, { startDelay: actionDelay + 0.42, floatPx: 2 });
        this._scheduleAt(actionDelay + 0.44, () => batch.apply());
      }

      this.telegraphedTiles = [];
      this.lastValenAction = 'detonate_nova';
      strikeDur = 0.85;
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
          this._resolveOffensiveStrike(enemy, u, skill);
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
          this._scheduleAt(actionDelay + 0.22, () => batch.apply());
          strikeDur = 0.48;
        } else {
          this._startUnitLunge(enemy, tCol, tRow, {
            startDelay: actionDelay,
            fromCol: enemy.col,
            fromRow: enemy.row,
            dashDur: 0.14,
            holdDur: 0.18,
            returnDur: 0.14,
          });
          this._scheduleAt(actionDelay + 0.14, () => batch.apply());
          strikeDur = 0.48;
        }
      } else {
        strikeDur = 0.42;
      }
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
            this._scheduleAt(actionDelay + 0.24, () => batch.apply());
            strikeDur = 0.46;
          } else {
            this._startUnitLunge(enemy, target.col, target.row, {
              startDelay: actionDelay,
              fromCol: enemy.col,
              fromRow: enemy.row,
              dashDur: 0.14,
              holdDur: 0.16,
              returnDur: 0.14,
            });
            this._scheduleAt(actionDelay + 0.14, () => batch.apply());
            strikeDur = 0.46;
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

        const def = HERO_DEFS[hero.id];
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
    };

    this._playBgm('victory');
    this.onBattleEnd?.({ result: 'victory', summary: this.victorySummary });
  }
}
