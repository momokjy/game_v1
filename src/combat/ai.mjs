import { BATTLE_COLS, BATTLE_ROWS } from '../core/constants.mjs';
import { calcPhysicalDamage, calcMagicalDamage, getElementMultiplier } from '../core/contracts.mjs';
import { SKILLS } from '../data/skills.mjs';
import {
  getReachableTiles,
  getAttackableTiles,
  getAoETiles,
  computeFlankBonus,
  manhattan,
  isInBounds,
  tileKey,
  findPincerPartner,
  findSurroundPartner,
} from './grid.mjs';
import { getPatternPlan } from './bossPatterns.mjs';
import { BOSS_SCRIPTS } from '../data/bossScripts.mjs';
import { getTerrainStrikeModifiers, getTerrainStandScore } from './terrain.mjs';
import { findDashTile, getArmorMult, getSkillElement, isTaunting } from './companionCombat.mjs';

const TAUNT_PULL = 400;

const CARDINAL_DELTAS = Object.freeze([
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: -1 },
]);

function isAlive(unit) {
  return Boolean(unit) && unit.hp > 0 && unit.alive !== false;
}

function getTeam(unit) {
  if (!unit) return 'enemy';
  if (unit.team) return unit.team;
  return unit.isEnemy === false ? 'hero' : 'enemy';
}

function hasStatus(unit, statusId) {
  return Array.isArray(unit?.statuses) && unit.statuses.some((s) => s.id === statusId && (s.duration == null || s.duration > 0));
}

function buffMult(unit, statusId) {
  const st = Array.isArray(unit?.statuses) ? unit.statuses.find((s) => s.id === statusId) : null;
  return st ? 1 + (Number.isFinite(st.value) ? st.value : 0.25) : 1;
}

/** 다른 유닛이 예고해 둔 위험 칸. 같은 편이라도 휘말리므로 피해야 한다. */
function collectDangerKeys(units, self) {
  const keys = new Set();
  for (const u of units || []) {
    if (!u?.casting || u === self || !(u.hp > 0) || SKILLS[u.casting.skillId]?.pattern) continue;
    for (const t of u.casting.tiles || []) keys.add(tileKey(t.col, t.row));
  }
  return keys;
}

function normalizeRole(enemy) {
  const id = enemy.enemyId || enemy.id || '';
  const role = enemy.role || '';
  const aiRole = enemy.aiRole || '';

  if (role === 'boss_valen' || id === 'boss_valen' || id.startsWith('boss_valen')) {
    return 'boss_valen';
  }
  if (role === 'crystal' || aiRole === 'turret' || id === 'abyssal_crystal' || id.startsWith('abyssal_crystal')) {
    return 'crystal';
  }
  if (role === 'support' || aiRole === 'support') {
    return 'support';
  }
  if (role === 'mage' || aiRole === 'caster') {
    return 'mage';
  }
  if (role === 'ranged') {
    return 'ranged';
  }
  if (role === 'melee') {
    return 'melee';
  }
  if ((enemy.rng ?? 1) >= 3 && (enemy.mag ?? 0) > (enemy.atk ?? 0)) {
    return 'mage';
  }
  if ((enemy.rng ?? 1) >= 2 && (enemy.atk ?? 0) >= (enemy.mag ?? 0)) {
    return 'ranged';
  }
  return 'melee';
}

function estimateDamage(attacker, defender, skill = null, attackerPos = attacker, overchargeMult = 1.0, grid = null) {
  const isMagic = Boolean(skill?.isMagic);
  const basePower = skill ? (skill.power || 1.0) : 1.0;
  const hasCombo = Boolean(
    skill &&
    Array.isArray(skill.bonusVsStatus) &&
    skill.bonusVsStatus.some((sid) => hasStatus(defender, sid))
  );
  const comboMult = hasCombo ? (skill.comboMult || 1.30) : 1.0;
  const power = basePower * overchargeMult * comboMult;
  const element = getSkillElement(skill, attacker, defender);
  const elemMult = getElementMultiplier(element, defender.weaknesses, defender.resistances);
  const armorPierce = Math.max(0, Math.min(0.5, skill?.armorPierce || 0));

  let dmg;
  if (isMagic) {
    let mag = attacker.mag || 10;
    mag = Math.round(mag * buffMult(attacker, 'mag_up'));
    let defMag = defender.defMag ?? Math.round(((defender.def || 10) + (defender.mag || 10)) * 0.5);
    defMag = Math.round(defMag * buffMult(defender, 'def_up'));
    if (defender.defending) defMag = Math.round(defMag * 1.35);
    defMag = Math.round(defMag * (1 - armorPierce));
    dmg = calcMagicalDamage({ mag, defMag, power, elemMult, variance: 1.0 });
  } else {
    let atk = attacker.atk || 10;
    atk = Math.round(atk * buffMult(attacker, 'atk_up'));
    let def = defender.def || 8;
    def = Math.round(def * buffMult(defender, 'def_up') * getArmorMult(defender));
    if (defender.defending) def = Math.round(def * 1.35);
    def = Math.round(def * (1 - armorPierce));
    const flank = computeFlankBonus(attackerPos, defender, defender.dir || 'right');
    dmg = calcPhysicalDamage({
      atk,
      def,
      power,
      flankMult: flank.multiplier,
      elemMult,
      variance: 1.0,
    });
    dmg = Math.round(dmg * (1 + flank.critBonus * 0.5));
  }

  if (defender.defending) {
    dmg = Math.max(1, Math.round(dmg * 0.60));
  }
  if (grid) {
    dmg = Math.round(dmg * getTerrainStrikeModifiers(grid, attackerPos, defender, { element }).mult);
  }
  if (defender.staggered) dmg = Math.round(dmg * 1.25);

  return Math.max(1, dmg);
}

function isSkillUsable(enemy, skillId) {
  const skill = SKILLS[skillId];
  if (!skill) return false;
  if ((enemy.mp ?? 0) < (skill.mpCost || 0)) return false;
  if ((enemy.cp ?? 0) < (skill.cpCost || 0)) return false;
  return true;
}

function moveOrNull(enemy, tile) {
  if (!tile || (tile.col === enemy.col && tile.row === enemy.row)) return null;
  return { col: tile.col, row: tile.row };
}

function findBestAdvanceTile(grid, enemy, reachable, heroes, units, preferRanged = false) {
  if (!reachable || reachable.length === 0 || !heroes || heroes.length === 0) {
    return null;
  }

  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();
  const enemyTeam = getTeam(enemy);

  const heroTiles = new Set();
  const occupiedTiles = new Set();
  for (const u of units || []) {
    if (!isAlive(u) || u === enemy || (u.id != null && u.id === enemy.id)) continue;
    const k = tileKey(u.col, u.row);
    occupiedTiles.add(k);
    if (getTeam(u) !== enemyTeam) {
      heroTiles.add(k);
    }
  }

  const minRng = Math.max(1, enemy.minRng ?? 1);
  const maxRng = Math.max(minRng, enemy.rng ?? 1);
  const idealMin = preferRanged ? Math.min(2, maxRng) : minRng;

  const distMap = new Map();
  const queue = [];

  for (const hero of heroes) {
    const spots = getAttackableTiles(enemy, hero.col, hero.row, idealMin, maxRng);
    for (const s of spots) {
      if (!isInBounds(s.col, s.row, cols, rows)) continue;
      const k = tileKey(s.col, s.row);
      if (obstacles.has(k) || occupiedTiles.has(k) || distMap.has(k)) continue;
      distMap.set(k, 0);
      queue.push({ col: s.col, row: s.row, dist: 0 });
    }
  }

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    for (const { dx, dy } of CARDINAL_DELTAS) {
      const nc = curr.col + dx;
      const nr = curr.row + dy;
      if (!isInBounds(nc, nr, cols, rows)) continue;
      const k = tileKey(nc, nr);
      if (distMap.has(k) || obstacles.has(k) || heroTiles.has(k)) continue;
      const nd = curr.dist + 1;
      distMap.set(k, nd);
      queue.push({ col: nc, row: nr, dist: nd });
    }
  }

  let bestTile = reachable[0];
  let bestScore = -Infinity;

  for (const tile of reachable) {
    const k = tileKey(tile.col, tile.row);
    const pathDist = distMap.has(k) ? distMap.get(k) : 999;
    const minManh = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row)));
    let score = -pathDist * 10 - minManh * 0.5;
    if (preferRanged && minManh >= 2 && minManh <= maxRng) {
      score += 15;
    }
    if (tile.col === enemy.col && tile.row === enemy.row) {
      score -= 0.1;
    }
    score += getTerrainStandScore(grid, enemy, tile.col, tile.row) * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestTile = tile;
    }
  }

  return moveOrNull(enemy, bestTile);
}

/**
 * aiRole별 성향 점수.
 * flanker   : 등·옆구리와 협공 각을 집요하게 노린다.
 * aggressive: 체력이 낮은 영웅을 물고 늘어진다.
 * bruiser   : 여러 명을 한꺼번에 때릴 수 있는 자리를 선호한다.
 * caster    : 마법 방어가 낮은 대상을 멀리서 노린다.
 */
function roleTargetBonus(enemy, hero, tile, { isMagic, units, hitCount }) {
  let bonus = isTaunting(hero) ? TAUNT_PULL : 0;
  if (!isMagic) {
    const { flank } = computeFlankBonus(tile, hero, hero.dir || 'right');
    const weight = enemy.aiRole === 'flanker' ? 1 : 0.35;
    if (flank === 'BACK') bonus += 30 * weight;
    else if (flank === 'SIDE') bonus += 15 * weight;
    else if (hero.defending && manhattan(tile.col, tile.row, hero.col, hero.row) === 1) bonus -= 14;

    const partner = findPincerPartner({ ...enemy, col: tile.col, row: tile.row }, hero, units);
    if (partner) bonus += enemy.aiRole === 'flanker' ? 22 : 12;
  }
  const hpRatio = hero.hp / Math.max(1, hero.maxHp || hero.hp);
  if (enemy.aiRole === 'aggressive') bonus += (1 - hpRatio) * 26;
  if (enemy.aiRole === 'bruiser' && hitCount > 1) bonus += 18 * (hitCount - 1);
  if (enemy.aiRole === 'caster') bonus += Math.max(0, 14 - (hero.defMag || 0) * 0.3);
  return bonus;
}

function pickBestOffensiveAction(grid, enemy, reachable, heroes, units, opts = {}) {
  const {
    preferRanged = false,
    excludeSkillIds = [],
    rng = null,
  } = opts;

  const enemyTeam = getTeam(enemy);
  const usableSkills = (enemy.skills || [])
    .filter((sid) => !excludeSkillIds.includes(sid) && isSkillUsable(enemy, sid))
    .map((sid) => SKILLS[sid])
    .filter((sk) => sk && sk.targetType === 'enemy');

  let bestOption = null;
  let bestScore = -Infinity;
  const dangerKeys = collectDangerKeys(units, enemy);

  for (const tile of reachable) {
    const minHeroDist = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row)));
    let posScore = getTerrainStandScore(grid, enemy, tile.col, tile.row);
    if (dangerKeys.has(tileKey(tile.col, tile.row))) posScore -= 40;
    if (preferRanged) {
      const idealMax = Math.max(2, enemy.rng ?? 2);
      if (minHeroDist >= 2 && minHeroDist <= idealMax) {
        posScore += 35 + minHeroDist * 4;
      } else if (minHeroDist <= 1) {
        posScore -= 35;
      }
    } else {
      posScore -= tile.cost * 0.25;
    }

    // Evaluate basic attack
    const atkMin = Math.max(1, enemy.minRng ?? 1);
    const atkMax = Math.max(atkMin, enemy.rng ?? 1);
    for (const hero of heroes) {
      const d = manhattan(tile.col, tile.row, hero.col, hero.row);
      if (d < atkMin || d > atkMax) continue;
      const estDmg = estimateDamage(enemy, hero, null, tile, 1.0, grid);
      const killBonus = estDmg >= hero.hp ? 75 : 0;
      const jitter = rng ? rng.range(0, 0.5) : 0;
      const roleBonus = roleTargetBonus(enemy, hero, tile, { isMagic: false, units, hitCount: 1 });
      const score = estDmg + killBonus + posScore + roleBonus + jitter;
      if (score > bestScore) {
        bestScore = score;
        bestOption = {
          moveTo: moveOrNull(enemy, tile),
          actionType: 'attack',
          targetCol: hero.col,
          targetRow: hero.row,
          targetUnitId: hero.id,
        };
      }
    }

    // Evaluate offensive skills
    for (const skill of usableSkills) {
      const skMin = skill.minRange ?? 1;
      const skMax = skill.range ?? enemy.rng ?? 1;
      const candidates = skill.shape === 'all_enemies'
        ? [{ col: heroes[0].col, row: heroes[0].row }]
        : getAttackableTiles(enemy, tile.col, tile.row, skMin, skMax);

      for (const targetTile of candidates) {
        const aoeCenter = skill.centerOnSelf ? tile : targetTile;
        const aoeTiles = getAoETiles(skill.shape || 'single', tile, aoeCenter, enemyTeam, units);
        const hitHeroes = heroes.filter((h) => aoeTiles.some((t) => t.col === h.col && t.row === h.row));
        if (hitHeroes.length === 0) continue;

        let totalDmg = 0;
        let killBonus = 0;
        let roleBonus = 0;
        for (const h of hitHeroes) {
          const estDmg = estimateDamage(enemy, h, skill, tile, 1.0, grid);
          totalDmg += estDmg;
          if (estDmg >= h.hp) killBonus += 75;
          roleBonus += roleTargetBonus(enemy, h, tile, {
            isMagic: Boolean(skill.isMagic), units, hitCount: hitHeroes.length,
          }) / hitHeroes.length;
        }
        const multiHitBonus = (hitHeroes.length - 1) * 45;
        const statusBonus = skill.statusEffect ? hitHeroes.length * 10 : 0;
        const jitter = rng ? rng.range(0, 0.5) : 0;
        const score = totalDmg + killBonus + multiHitBonus + statusBonus + posScore + roleBonus + jitter;

        if (score > bestScore) {
          bestScore = score;
          bestOption = {
            moveTo: moveOrNull(enemy, tile),
            actionType: 'skill',
            skillId: skill.id,
            targetCol: targetTile.col,
            targetRow: targetTile.row,
            targetUnitId: hitHeroes[0].id,
          };
        }
      }
    }
  }

  return bestOption;
}

function decideCrystalAction(enemy, heroes, units) {
  const adjacentHero = heroes
    .filter((h) => manhattan(enemy.col, enemy.row, h.col, h.row) <= 1)
    .sort((a, b) => a.hp - b.hp)[0];

  if (adjacentHero && (enemy.atk || 0) > 0) {
    return {
      moveTo: null,
      actionType: 'attack',
      targetCol: adjacentHero.col,
      targetRow: adjacentHero.row,
      targetUnitId: adjacentHero.id,
    };
  }

  // 수정은 한 차례 걸러 한 번씩 어둠의 창을 쏜다. 방치하면 계속 깎인다.
  if ((enemy.actCount || 0) % 2 === 0 && isSkillUsable(enemy, 'sk_dark_lance')) {
    const lance = SKILLS.sk_dark_lance;
    let best = null;
    let bestHits = 0;
    for (const h of heroes) {
      const d = manhattan(enemy.col, enemy.row, h.col, h.row);
      if (d < 1 || d > (lance.range ?? 4)) continue;
      const tiles = getAoETiles(lance.shape, enemy, h, getTeam(enemy), units);
      const hits = heroes.filter((x) => tiles.some((t) => t.col === x.col && t.row === x.row)).length;
      if (hits > bestHits) {
        bestHits = hits;
        best = h;
      }
    }
    if (best) {
      return {
        moveTo: null,
        actionType: 'skill',
        skillId: lance.id,
        targetCol: best.col,
        targetRow: best.row,
        targetUnitId: best.id,
      };
    }
  }

  return { moveTo: null, actionType: 'wait' };
}

/** 영창 기술: 준비 → (다음 차례) 발동. 저지당하면 엔진이 casting을 지운다. */
function decideChargeAction(enemy, heroes, units) {
  if (enemy.casting?.kind === 'charge') {
    return { moveTo: null, actionType: 'charge_release' };
  }
  const { charge } = enemy;
  if (!charge || (enemy.chargeCd || 0) > 0) return null;
  return aimCharge(enemy, SKILLS[charge.skillId], heroes, units);
}

/** 영창 기술을 어디에 떨어뜨릴지 고른다. 맞힐 영웅이 없으면 null. */
function aimCharge(enemy, skill, heroes, units) {
  if (!skill) return null;

  let best = null;
  let bestScore = 0;
  for (const tile of getAttackableTiles(enemy, enemy.col, enemy.row, 1, skill.range ?? 5)) {
    const tiles = getAoETiles(skill.shape, enemy, tile, getTeam(enemy), units)
      .filter((t) => t.col !== enemy.col || t.row !== enemy.row);
    let score = 0;
    for (const t of tiles) {
      const u = units.find((x) => isAlive(x) && x.col === t.col && x.row === t.row);
      if (!u) continue;
      if (heroes.includes(u)) score += 100 + (1 - u.hp / Math.max(1, u.maxHp || u.hp)) * 20;
      else score -= 60; // 아군이 휘말리는 자리는 피한다
    }
    score -= manhattan(tile.col, tile.row, enemy.col, enemy.row) * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = { tile, tiles };
    }
  }
  if (!best || bestScore < 90) return null;
  return {
    moveTo: null,
    actionType: 'charge_begin',
    skillId: skill.id,
    targetCol: best.tile.col,
    targetRow: best.tile.row,
    tiles: best.tiles,
  };
}

/** 대본이 있는 보스의 이번 행동. 대본대로 할 수 없으면 null을 돌려주고 평소처럼 공격한다. */
function decideScriptAction(grid, enemy, heroes, units, rng) {
  const script = BOSS_SCRIPTS[enemy.enemyId];
  const rotation = script?.phases[enemy.phaseIndex || 0]?.rotation;
  if (enemy.casting?.kind === 'charge') return { moveTo: null, actionType: 'charge_release' };
  if (!rotation) return null;
  const [kind, id, count] = rotation[(enemy.scriptStep || 0) % rotation.length].split(':');

  if (kind === 'cast') {
    if ((enemy.chargeCd || 0) > 0) return { scriptStep: 0 };
    const skill = SKILLS[id];
    const plan = skill?.pattern ? getPatternPlan(skill.pattern, { boss: enemy, heroes, units, grid, rng }) : null;
    if (plan) {
      return {
        moveTo: null,
        actionType: 'charge_begin',
        skillId: id,
        targetCol: heroes[0].col,
        targetRow: heroes[0].row,
        tiles: plan.tiles,
        safe: plan.safe || null,
        shared: Boolean(plan.shared),
        scriptStep: 1,
      };
    }
    const aimed = aimCharge(enemy, skill, heroes, units);
    return aimed ? { ...aimed, scriptStep: 1 } : { scriptStep: 1 };
  }
  if (kind === 'summon') {
    const present = units.filter((u) => isAlive(u) && u.enemyId === id).length;
    const lack = Number(count || 1) - present;
    if (lack > 0) return { moveTo: null, actionType: 'summon', enemyId: id, count: lack, scriptStep: 1 };
  }
  return { scriptStep: 1 };
}

/** 치유 기술이 있으면 위급한 아군(자신 포함)을 먼저 살린다. */
function decideHealAction(enemy, reachable, allies, heroes, threshold) {
  if ((enemy.healCd || 0) > 0) return null;
  const heal = (enemy.skills || [])
    .filter((sid) => isSkillUsable(enemy, sid))
    .map((sid) => SKILLS[sid])
    .find((sk) => sk && sk.targetType === 'ally' && (sk.healRatio || 0) > 0);
  if (!heal) return null;
  const target = allies
    .filter((a) => a.hp < a.maxHp * threshold && (a.mov ?? 1) > 0)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (!target) return null;

  let bestTile = null;
  let bestSafety = -Infinity;
  for (const tile of reachable) {
    const pos = target === enemy ? tile : target;
    const d = manhattan(tile.col, tile.row, pos.col, pos.row);
    if (d < (heal.minRange ?? 0) || d > (heal.range ?? 3)) continue;
    const safety = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row))) * 10 - tile.cost * 0.5;
    if (safety > bestSafety) {
      bestSafety = safety;
      bestTile = tile;
    }
  }
  if (!bestTile) return null;
  const pos = target === enemy ? bestTile : target;
  return {
    moveTo: moveOrNull(enemy, bestTile),
    actionType: 'skill',
    skillId: heal.id,
    targetCol: pos.col,
    targetRow: pos.row,
    targetUnitId: target.id,
  };
}

function decideSupportAction(grid, enemy, reachable, allies, heroes, units, rng) {
  const healSkills = (enemy.skills || [])
    .filter((sid) => isSkillUsable(enemy, sid))
    .map((sid) => SKILLS[sid])
    .filter((sk) => sk && sk.targetType === 'ally' && ((sk.healRatio || 0) > 0 || sk.cleanse));

  const injuredAllies = allies
    .filter((a) => (enemy.healCd || 0) <= 0 && a.hp < a.maxHp * 0.55)
    .sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)) || a.hp - b.hp);

  if (healSkills.length > 0 && injuredAllies.length > 0) {
    const healSkill = healSkills[0];
    const targetAlly = injuredAllies[0];
    const skMin = healSkill.minRange ?? 0;
    const skMax = healSkill.range ?? enemy.rng ?? 2;

    let bestTile = null;
    let bestSafety = -Infinity;

    for (const tile of reachable) {
      const distToAlly = manhattan(tile.col, tile.row, targetAlly.col, targetAlly.row);
      const inRange = healSkill.shape === 'all_allies' || (distToAlly >= skMin && distToAlly <= skMax);
      if (!inRange) continue;

      const minHeroDist = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row)));
      const safety = minHeroDist * 10 - tile.cost * 0.5;
      if (safety > bestSafety) {
        bestSafety = safety;
        bestTile = tile;
      }
    }

    if (bestTile) {
      return {
        moveTo: moveOrNull(enemy, bestTile),
        actionType: 'skill',
        skillId: healSkill.id,
        targetCol: targetAlly.col,
        targetRow: targetAlly.row,
        targetUnitId: targetAlly.id,
      };
    }
  }

  // 아직 북소리를 듣지 못한 무리가 있으면 사기부터 올린다
  const cheer = (enemy.skills || []).filter((sid) => isSkillUsable(enemy, sid)).map((sid) => SKILLS[sid])
    .find((sk) => sk?.targetType === 'ally' && sk.shape === 'all_allies' && sk.buffEffect);
  if (cheer && allies.length > 1 && allies.filter((a) => !hasStatus(a, cheer.buffEffect.id)).length >= Math.max(2, allies.length - 1)) {
    const safest = [...reachable].sort((a, b) => Math.min(...heroes.map((h) => manhattan(b.col, b.row, h.col, h.row))) - Math.min(...heroes.map((h) => manhattan(a.col, a.row, h.col, h.row))))[0];
    return { moveTo: moveOrNull(enemy, safest), actionType: 'skill', skillId: cheer.id, targetCol: safest.col, targetRow: safest.row };
  }

  const preferRanged = (enemy.rng ?? 1) >= 2;
  const offensive = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, { preferRanged, rng });
  if (offensive) return offensive;

  return {
    moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, preferRanged),
    actionType: 'wait',
  };
}

function chooseNovaTelegraphTiles(heroes) {
  if (!heroes || heroes.length === 0) return { center: null, tiles: [] };
  const highestHpHero = [...heroes].sort((a, b) => b.hp - a.hp)[0];

  let bestScore = -Infinity;
  let bestCenter = { col: highestHpHero.col, row: highestHpHero.row };
  let bestTiles = [];

  for (let row = 0; row < BATTLE_ROWS; row++) {
    for (let col = 0; col < BATTLE_COLS; col++) {
      const tiles = getAoETiles('square3x3', { col, row }, { col, row }, 'enemy', heroes);
      const hitHeroes = heroes.filter((h) => tiles.some((t) => t.col === h.col && t.row === h.row));
      if (hitHeroes.length === 0) continue;

      const hitsHighest = hitHeroes.some((h) => h.id === highestHpHero.id) ? 150 : 0;
      const totalHp = hitHeroes.reduce((sum, h) => sum + h.hp, 0);
      const distPenalty = manhattan(col, row, highestHpHero.col, highestHpHero.row);
      const score = hitHeroes.length * 1000 + totalHp * 0.1 + hitsHighest - distPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestCenter = { col, row };
        bestTiles = tiles;
      }
    }
  }

  return { center: bestCenter, tiles: bestTiles };
}

function decideValenAction(grid, enemy, reachable, heroes, units, battleState, rng) {
  const isPhase2 = Boolean(battleState?.valenPhase2);
  const telegraphed = Array.isArray(battleState?.telegraphedTiles) ? battleState.telegraphedTiles : [];

  if (isPhase2) {
    if (telegraphed.length > 0) {
      return {
        moveTo: null,
        actionType: 'detonate_nova',
        tiles: telegraphed.map((t) => ({ col: t.col, row: t.row })),
      };
    }

    if (battleState?.lastValenAction !== 'detonate_nova') {
      const { center, tiles } = chooseNovaTelegraphTiles(heroes);
      if (tiles.length > 0) {
        return {
          moveTo: null,
          actionType: 'telegraph_nova',
          targetCol: center.col,
          targetRow: center.row,
          tiles,
        };
      }
    }

    // Phase 2 non-nova turn: strong single/cross dark attacks
    const p2Attack = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, {
      preferRanged: false,
      excludeSkillIds: ['sk_abyssal_nova'],
      rng,
    });
    if (p2Attack) return p2Attack;

    return {
      moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, false),
      actionType: 'wait',
    };
  }

  // Phase 1: Aggressive dark paladin flanking & shadow lance skills
  const p1Attack = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, {
    preferRanged: false,
    excludeSkillIds: ['sk_abyssal_nova'],
    rng,
  });
  if (p1Attack) return p1Attack;

  return {
    moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, false),
    actionType: 'wait',
  };
}


/** 자동 전투가 회복약을 쓰는 체력 비율. 이보다 다친 동료가 있을 때만 약을 쓴다. */
export const AUTO_ITEM_HP = 0.35;

/**
 * 자동 전투는 이번 전투의 아이템 한도 가운데 절반(올림)까지만 쓴다. 나머지는 손으로 쓸 몫이다.
 * 한도가 없는 난이도에서는 제한하지 않는다.
 */
export function autoMayUseItem(engine) {
  const limit = engine?.getItemLimit?.();
  if (limit == null) return true;
  return (Math.floor(engine.itemUses) || 0) < Math.ceil(limit / 2);
}
export function decideEnemyAction(grid, enemy, units = [], battleState = {}, rng = null) {
  if (!enemy || !isAlive(enemy)) {
    return { moveTo: null, actionType: 'wait' };
  }

  const enemyTeam = getTeam(enemy);
  const heroes = (units || []).filter((u) => isAlive(u) && getTeam(u) !== enemyTeam);
  const allies = (units || []).filter((u) => isAlive(u) && getTeam(u) === enemyTeam);

  if (heroes.length === 0) {
    return { moveTo: null, actionType: 'wait' };
  }

  const role = normalizeRole(enemy);
  if (enemy.fleeAfter > 0 && (enemy.actCount || 0) > enemy.fleeAfter) return { moveTo: null, actionType: 'escape' };

  if (role === 'crystal') {
    return decideCrystalAction(enemy, heroes, units);
  }
  if (enemy.totem) return { moveTo: null, actionType: 'totem' };

  if (BOSS_SCRIPTS[enemy.enemyId]) {
    const scripted = decideScriptAction(grid, enemy, heroes, units, rng);
    if (scripted?.actionType) return scripted;
    if (scripted) {
      // 이번 차례는 평범한 공격이다
      const reach = getReachableTiles(grid, enemy, units);
      const hit = pickBestOffensiveAction(grid, enemy, reach, heroes, units, {
        preferRanged: role === 'mage' || role === 'ranged',
        excludeSkillIds: ['sk_abyssal_nova'],
        rng,
      });
      return {
        ...(hit || { moveTo: findBestAdvanceTile(grid, enemy, reach, heroes, units, false), actionType: 'wait' }),
        scriptStep: scripted.scriptStep,
      };
    }
  }

  const reachable = getReachableTiles(grid, enemy, units);
  if (reachable.length === 0) {
    return { moveTo: null, actionType: 'wait' };
  }

  if (role === 'boss_valen') {
    return decideValenAction(grid, enemy, reachable, heroes, units, battleState, rng);
  }

  const chargeAction = decideChargeAction(enemy, heroes, units);
  if (chargeAction) return chargeAction;

  if (role === 'mage' || enemy.isBoss) {
    const healAction = decideHealAction(enemy, reachable, allies, heroes, enemy.isBoss ? 0.4 : 0.45);
    if (healAction) return healAction;
  }

  if (role === 'support') {
    return decideSupportAction(grid, enemy, reachable, allies, heroes, units, rng);
  }

  const preferRanged = role === 'mage' || role === 'ranged';
  const offensive = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, {
    preferRanged,
    rng,
  });
  if (offensive) {
    return offensive;
  }

  return {
    moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, preferRanged),
    actionType: 'wait',
  };
}

/** 노래·도발·보호막처럼 아군에게 쓰는 기술의 값어치. 공격 점수와 같은 잣대(피해량)로 잰다. */
function planSupport(engine, hero, heroes, enemies, tiles, pickSafestTile) {
  const near = Math.min(...enemies.map((e) => manhattan(hero.col, hero.row, e.col, e.row)));
  if (near > 6) return null;
  const ref = Math.max(...heroes.map((h) => Math.max(h.atk || 0, h.mag || 0)));
  const worth = (sk, u) => {
    let v = 0;
    const missing = 1 - u.hp / Math.max(1, u.maxHp);
    for (const b of [sk.buffEffect, sk.extraBuff, ...(sk.partyBuffs || [])]) {
      if (!b || hasStatus(u, b.id)) continue;
      const main = (u.atk || 0) >= (u.mag || 0) ? 'atk_up' : 'mag_up';
      if (b.id === main) v += (b.value || 0.2) * ref * 2.1;
      else if (b.id === 'def_up') v += (b.value || 0.2) * ref * 0.7;
      else if (b.id === 'shield') v += (b.value || 0.2) * ref * (missing > 0.25 ? 1.7 : 1.1);
      else if (b.id === 'regen') v += missing > 0.15 ? ref * 0.25 : 0;
      else if (b.id === 'taunt') v += u.hp / u.maxHp > 0.5 ? Math.min(3, enemies.filter((e) => manhattan(u.col, u.row, e.col, e.row) <= 5).length) * ref * 0.34 : 0;
    }
    if (sk.healRatio > 0) v += missing > 0.2 ? Math.min(missing, sk.healRatio + 0.2) * ref * 1.6 : 0;
    if (sk.advance && u !== hero) v += sk.advance * 0.01 * ref * ((u.cp || 0) >= 100 ? 1.9 : 0.75);
    if (sk.grantCp) v += sk.grantCp * 0.012 * ref;
    return v;
  };
  let best = null;
  for (const sid of [hero.ultId, ...(hero.skills || [])]) {
    const sk = SKILLS[sid];
    if (!sk || (sk.targetType !== 'ally' && sk.targetType !== 'self') || !engine.canUseSkill(hero, sid)) continue;
    const safe = pickSafestTile(tiles.filter((t) => t.cost <= 2));
    let score = 0;
    let moveTile = { col: hero.col, row: hero.row };
    let target = hero;
    const stay = tiles.some((t) => t.col === hero.col && t.row === hero.row);
    if (!stay) moveTile = safe || tiles[0];
    if (sk.targetType === 'self') score = worth(sk, hero);
    else if (sk.shape === 'all_allies') score = heroes.reduce((s, u) => s + worth(sk, u), 0);
    else if (sk.centerOnSelf) score = heroes.filter((u) => Math.max(Math.abs(u.col - moveTile.col), Math.abs(u.row - moveTile.row)) <= 1).reduce((s, u) => s + worth(sk, u), 0);
    else {
      for (const u of heroes) {
        if (sk.notSelf && u === hero) continue;
        if (manhattan(moveTile.col, moveTile.row, u.col, u.row) > (sk.range ?? 3)) continue;
        const v = worth(sk, u);
        if (v > score) {
          score = v;
          target = u;
        }
      }
    }
    if (sk.category === 'ultimate') score *= heroes.length > 2 ? 0.9 : 0.7;
    if (score > (best?.score || 0)) {
      const self = target === hero;
      best = {
        score,
        plan: {
          moveTo: moveOrNull(hero, moveTile),
          actionType: sk.category === 'ultimate' ? 'ultimate' : 'skill',
          skillId: sid,
          targetCol: self ? moveTile.col : target.col,
          targetRow: self ? moveTile.row : target.row,
        },
      };
    }
  }
  return best;
}

export function chooseHeroAutoAction(engine) {
  const hero = engine?.activeUnit;
  if (!hero || !isAlive(hero) || getTeam(hero) !== 'hero') {
    return { moveTo: null, actionType: 'wait' };
  }

  const allHeroes = engine.getHeroes(false);
  const heroes = engine.getHeroes(true);
  const enemies = engine.getEnemies(true);
  if (enemies.length === 0) {
    return { moveTo: null, actionType: 'wait' };
  }

  const rawReachable = hero.hasMoved
    ? [{ col: hero.col, row: hero.row, cost: 0 }]
    : engine.getReachableForActive();
  const reachable = rawReachable.length > 0 ? rawReachable : [{ col: hero.col, row: hero.row, cost: 0 }];

  const dangerSet = new Set((engine.telegraphedTiles || []).map((t) => tileKey(t.col, t.row)));
  const gather = new Set((engine.gatherTiles || []).map((t) => tileKey(t.col, t.row)));
  const unharmed = reachable.filter((t) => !dangerSet.has(tileKey(t.col, t.row)));
  const together = unharmed.filter((t) => gather.has(tileKey(t.col, t.row)));
  const safeReachable = together.length > 0 ? together : unharmed;
  const moveCandidates = safeReachable.length > 0 ? safeReachable : reachable;

  const pickSafestTile = (candidates) => {
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const t of candidates) {
      const minEnemyDist = Math.min(...enemies.map((e) => manhattan(t.col, t.row, e.col, e.row)));
      const dangerPenalty = dangerSet.has(tileKey(t.col, t.row)) ? 200 : 0;
      const score = minEnemyDist * 6 - t.cost * 0.2 - dangerPenalty;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
    return best;
  };

  // 1. Revive fallen allies
  const fallen = allHeroes.filter((h) => h.hp <= 0);
  if (fallen.length > 0) {
    if (hero.ultId === 'ult_saint_miracle' && engine.canUseSkill(hero, 'ult_saint_miracle')) {
      const safeTile = pickSafestTile(moveCandidates);
      return {
        moveTo: moveOrNull(hero, safeTile),
        actionType: 'ultimate',
        skillId: 'ult_saint_miracle',
        targetCol: safeTile.col,
        targetRow: safeTile.row,
      };
    }
    if (engine.canUseItem('it_revive_leaf') && autoMayUseItem(engine)) {
      const targetFallen = fallen[0];
      const validTiles = moveCandidates.filter((t) => manhattan(t.col, t.row, targetFallen.col, targetFallen.row) <= 2);
      if (validTiles.length > 0) {
        const bestTile = pickSafestTile(validTiles);
        return {
          moveTo: moveOrNull(hero, bestTile),
          actionType: 'item',
          itemId: 'it_revive_leaf',
          targetCol: targetFallen.col,
          targetRow: targetFallen.row,
        };
      }
    }
  }

  // 2. Heal injured allies (< 60% HP)
  const injured = heroes
    .filter((h) => h.hp / Math.max(1, h.maxHp) < 0.60)
    .sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)));

  if (injured.length > 0) {
    const worstRatio = injured[0].hp / Math.max(1, injured[0].maxHp);
    if ((injured.length >= 2 || worstRatio < 0.35) && hero.ultId === 'ult_saint_miracle' && engine.canUseSkill(hero, 'ult_saint_miracle')) {
      const safeTile = pickSafestTile(moveCandidates);
      return {
        moveTo: moveOrNull(hero, safeTile),
        actionType: 'ultimate',
        skillId: 'ult_saint_miracle',
        targetCol: safeTile.col,
        targetRow: safeTile.row,
      };
    }

    const healSkills = (hero.skills || [])
      .filter((sid) => engine.canUseSkill(hero, sid))
      .map((sid) => SKILLS[sid])
      .filter((sk) => sk && sk.targetType === 'ally' && (sk.healRatio || 0) > 0)
      .sort((a, b) => {
        const aMulti = a.shape === 'all_allies' || a.shape === 'cross' ? 1 : 0;
        const bMulti = b.shape === 'all_allies' || b.shape === 'cross' ? 1 : 0;
        if (injured.length >= 2 && bMulti !== aMulti) return bMulti - aMulti;
        return (b.healRatio || 0) - (a.healRatio || 0);
      });

    for (const sk of healSkills) {
      const targetAlly = injured[0];
      const skMin = sk.minRange ?? 0;
      const skMax = sk.range ?? 3;
      const validTiles = moveCandidates.filter((t) => {
        if (sk.shape === 'all_allies') return true;
        const d = manhattan(t.col, t.row, targetAlly.col, targetAlly.row);
        return d >= skMin && d <= skMax;
      });
      if (validTiles.length > 0) {
        const bestTile = pickSafestTile(validTiles);
        // 다친 사람이 자기 자신이면 옮겨 간 칸을 겨눈다(떠난 칸은 비어 있다)
        const aim = targetAlly === hero ? bestTile : targetAlly;
        return {
          moveTo: moveOrNull(hero, bestTile),
          actionType: 'skill',
          skillId: sk.id,
          targetCol: aim.col,
          targetRow: aim.row,
        };
      }
    }

    // 약은 회복 기술로 손쓸 수 없고 누군가 크게 다쳤을 때만, 이번 전투 한도의 절반까지만 쓴다
    const healItem = worstRatio < AUTO_ITEM_HP && autoMayUseItem(engine)
      ? ['it_herb_high', 'it_herb_medium', 'it_herb_small'].find((id) => engine.canUseItem(id))
      : null;
    if (healItem) {
      const targetAlly = injured[0];
      const validTiles = moveCandidates.filter((t) => manhattan(t.col, t.row, targetAlly.col, targetAlly.row) <= 2);
      if (validTiles.length > 0) {
        const bestTile = pickSafestTile(validTiles);
        const aim = targetAlly === hero ? bestTile : targetAlly;
        return {
          moveTo: moveOrNull(hero, bestTile),
          actionType: 'item',
          itemId: healItem,
          targetCol: aim.col,
          targetRow: aim.row,
        };
      }
    }
  }

  // 3. Focus abyssal_crystal during Valen Phase 2
  const crystals = enemies.filter((e) => e.enemyId === 'abyssal_crystal' || e.role === 'crystal');
  const priorityTargets = (engine.valenPhase2 && crystals.length > 0) ? crystals : enemies;
  const prioritySet = new Set(priorityTargets);

  const offSkills = [];
  if (hero.ultId && engine.canUseSkill(hero, hero.ultId)) {
    const sc = SKILLS[hero.ultId];
    if (sc && sc.targetType === 'enemy') offSkills.push(sc);
  }
  for (const sid of hero.skills || []) {
    if (!engine.canUseSkill(hero, sid)) continue;
    const sk = SKILLS[sid];
    if (sk && sk.targetType === 'enemy') offSkills.push(sk);
  }

  const isRangedHero = (hero.rng ?? 1) >= 3;
  const overchargeMult = 1 + Math.max(0, (hero.cp || 100) - 100) / 200;

  let bestPlan = null;
  let bestScore = -Infinity;

  // 저지까지 남은 수치를 한 번에 깎을 수 있으면 크게 우대한다
  const breakBonus = (e, sk, flankId, elemWeak) => {
    if (!e.casting || typeof engine._calcPoiseDamage !== 'function') return 0;
    const poise = engine._calcPoiseDamage(sk, { flank: flankId, elemMult: elemWeak ? 1.5 : 1, attacker: hero });
    return poise >= e.casting.poise ? 120 : poise * 0.7;
  };

  for (const tile of moveCandidates) {
    const minEnemyDist = Math.min(...enemies.map((e) => manhattan(tile.col, tile.row, e.col, e.row)));
    let posScore = -tile.cost * 0.2 + getTerrainStandScore(engine.grid, hero, tile.col, tile.row);
    if (dangerSet.has(tileKey(tile.col, tile.row))) posScore -= 250;
    if (isRangedHero) {
      if (minEnemyDist >= 2 && minEnemyDist <= (hero.rng ?? 4)) posScore += 18;
      else if (minEnemyDist <= 1) posScore -= 18;
    }

    // Evaluate offensive skills & ultimate
    for (const sk of offSkills) {
      const isUlt = sk.category === 'ultimate';
      const ocMult = isUlt ? overchargeMult : 1.0;
      const skMin = sk.minRange ?? 1;
      const skMax = sk.range ?? hero.rng ?? 1;

      let candidates;
      if (sk.shape === 'all_enemies') {
        candidates = [{ col: priorityTargets[0].col, row: priorityTargets[0].row }];
      } else if (sk.centerOnSelf) {
        candidates = [{ col: tile.col, row: tile.row }];
      } else {
        candidates = getAttackableTiles(hero, tile.col, tile.row, skMin, skMax);
      }

      for (const targetTile of candidates) {
        const aoeCenter = sk.centerOnSelf ? tile : targetTile;
        const aoeTiles = getAoETiles(sk.shape || 'single', tile, aoeCenter, 'hero', engine.units);
        const hitEnemies = enemies.filter((e) => aoeTiles.some((t) => t.col === e.col && t.row === e.row));
        if (hitEnemies.length === 0) continue;

        let totalDmg = 0;
        let bonus = 0;
        let hitsPriority = false;
        for (const e of hitEnemies) {
          const from = sk.dash ? findDashTile(engine.grid, hero, e, engine.units) || tile : tile;
          let estDmg = estimateDamage(hero, e, sk, from, ocMult, engine.grid);
          const isWeak = (e.weaknesses || []).includes(sk.element);
          const flankId = sk.isMagic ? 'FRONT' : computeFlankBonus(from, e, e.dir || 'left').flank;
          bonus += breakBonus(e, sk, flankId, isWeak);
          if (e.enemyId === 'boss_valen' && engine.valenPhase2 && crystals.length > 0) {
            estDmg = Math.max(1, Math.round(estDmg * 0.5));
          }
          totalDmg += estDmg;
          if (prioritySet.has(e)) {
            hitsPriority = true;
            bonus += 35;
          }
          if (estDmg >= e.hp) bonus += 85;
          if ((e.weaknesses || []).includes(sk.element)) bonus += 25;
          if (Array.isArray(sk.bonusVsStatus) && sk.bonusVsStatus.some((sid) => hasStatus(e, sid))) bonus += 30;
          if (!sk.isMagic) {
            const flank = computeFlankBonus(from, e, e.dir || 'left');
            if (flank.flank === 'BACK') bonus += 28;
            else if (flank.flank === 'SIDE') bonus += 12;
          }
        }
        if (priorityTargets !== enemies && !hitsPriority) {
          bonus -= 40;
        }
        const multiBonus = (hitEnemies.length - 1) * 42;
        const delayBonus = (sk.delayAction || 0) > 0 ? 10 : 0;
        const score = totalDmg + bonus + multiBonus + delayBonus + posScore;

        if (score > bestScore) {
          bestScore = score;
          bestPlan = {
            moveTo: moveOrNull(hero, tile),
            actionType: isUlt ? 'ultimate' : 'skill',
            skillId: sk.id,
            targetCol: targetTile.col,
            targetRow: targetTile.row,
          };
        }
      }
    }

    // Evaluate basic attack
    const atkMin = Math.max(1, hero.minRng ?? 1);
    const atkMax = Math.max(atkMin, hero.rng ?? 1);
    for (const e of enemies) {
      const d = manhattan(tile.col, tile.row, e.col, e.row);
      if (d < atkMin || d > atkMax) continue;
      let estDmg = estimateDamage(hero, e, null, tile, 1.0, engine.grid);
      if (e.enemyId === 'boss_valen' && engine.valenPhase2 && crystals.length > 0) {
        estDmg = Math.max(1, Math.round(estDmg * 0.5));
      }
      const flank = computeFlankBonus(tile, e, e.dir || 'left');
      const flankScore = flank.flank === 'BACK' ? 28 : flank.flank === 'SIDE' ? 12 : 0;
      const prioScore = prioritySet.has(e) ? 35 : (priorityTargets !== enemies ? -40 : 0);
      const killScore = estDmg >= e.hp ? 85 : 0;
      // 엔진의 따라 치기와 같은 규칙: 기절한 동료는 거들지 못한다
      const awake = (u) => !engine.hasStatus?.(u, 'stun');
      const straight = findPincerPartner({ ...hero, col: tile.col, row: tile.row }, e, engine.units);
      const partner = straight && awake(straight) ? straight : null;
      const side = partner ? null : findSurroundPartner({ ...hero, col: tile.col, row: tile.row }, e, engine.units, awake);
      const score = estDmg + flankScore + prioScore + killScore + posScore +
        (partner ? 24 : side ? 12 : 0) + breakBonus(e, null, flank.flank, (e.weaknesses || []).includes(hero.element));
      if (score > bestScore) {
        bestScore = score;
        bestPlan = {
          moveTo: moveOrNull(hero, tile),
          actionType: 'attack',
          targetCol: e.col,
          targetRow: e.row,
        };
      }
    }
  }

  const support = planSupport(engine, hero, heroes, enemies, moveCandidates, pickSafestTile);
  if (support && support.score > bestScore) return support.plan;

  if (bestPlan) {
    return bestPlan;
  }

  // 4. Out of range: advance safely toward priority targets
  const advanceTile = findBestAdvanceTile(engine.grid, hero, moveCandidates, priorityTargets, engine.units, isRangedHero);
  const destPos = advanceTile || { col: hero.col, row: hero.row };
  const closestDist = Math.min(...enemies.map((e) => manhattan(destPos.col, destPos.row, e.col, e.row)));

  // Use self/ally buff if available while advancing
  const buffSkill = (hero.skills || [])
    .filter((sid) => engine.canUseSkill(hero, sid))
    .map((sid) => SKILLS[sid])
    .find((sk) => sk && (sk.targetType === 'self' || sk.targetType === 'ally') && sk.buffEffect && !hasStatus(hero, sk.buffEffect.id));

  if (buffSkill) {
    return {
      moveTo: advanceTile,
      actionType: 'skill',
      skillId: buffSkill.id,
      targetCol: destPos.col,
      targetRow: destPos.row,
    };
  }

  return {
    moveTo: advanceTile,
    actionType: closestDist <= 2 ? 'defend' : 'wait',
  };
}
