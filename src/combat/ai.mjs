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
} from './grid.mjs';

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

function estimateDamage(attacker, defender, skill = null, attackerPos = attacker) {
  const isMagic = Boolean(skill?.isMagic);
  const power = skill ? (skill.power || 1.0) : 1.0;
  const element = skill?.element || attacker.element || 'physical';
  const elemMult = getElementMultiplier(element, defender.weaknesses, defender.resistances);

  let dmg;
  if (isMagic) {
    let mag = attacker.mag || 10;
    if (hasStatus(attacker, 'mag_up')) mag = Math.round(mag * 1.25);
    let defMag = defender.defMag ?? Math.round(((defender.def || 10) + (defender.mag || 10)) * 0.5);
    if (hasStatus(defender, 'def_up')) defMag = Math.round(defMag * 1.25);
    if (defender.defending) defMag = Math.round(defMag * 1.35);
    dmg = calcMagicalDamage({ mag, defMag, power, elemMult, variance: 1.0 });
  } else {
    let atk = attacker.atk || 10;
    if (hasStatus(attacker, 'atk_up')) atk = Math.round(atk * 1.25);
    let def = defender.def || 8;
    if (hasStatus(defender, 'def_up')) def = Math.round(def * 1.25);
    if (defender.defending) def = Math.round(def * 1.35);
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
    if (score > bestScore) {
      bestScore = score;
      bestTile = tile;
    }
  }

  return moveOrNull(enemy, bestTile);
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

  for (const tile of reachable) {
    const minHeroDist = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row)));
    let posScore = 0;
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
      const estDmg = estimateDamage(enemy, hero, null, tile);
      const killBonus = estDmg >= hero.hp ? 75 : 0;
      const jitter = rng ? rng.range(0, 0.5) : 0;
      const score = estDmg + killBonus + posScore + jitter;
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
        const aoeTiles = getAoETiles(skill.shape || 'single', tile, targetTile, enemyTeam, units);
        const hitHeroes = heroes.filter((h) => aoeTiles.some((t) => t.col === h.col && t.row === h.row));
        if (hitHeroes.length === 0) continue;

        let totalDmg = 0;
        let killBonus = 0;
        for (const h of hitHeroes) {
          const estDmg = estimateDamage(enemy, h, skill, tile);
          totalDmg += estDmg;
          if (estDmg >= h.hp) killBonus += 75;
        }
        const multiHitBonus = (hitHeroes.length - 1) * 45;
        const statusBonus = skill.statusEffect ? hitHeroes.length * 10 : 0;
        const jitter = rng ? rng.range(0, 0.5) : 0;
        const score = totalDmg + killBonus + multiHitBonus + statusBonus + posScore + jitter;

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

function decideCrystalAction(enemy, heroes) {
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

  return { moveTo: null, actionType: 'wait' };
}

function decideSupportAction(grid, enemy, reachable, allies, heroes, units, rng) {
  const healSkills = (enemy.skills || [])
    .filter((sid) => isSkillUsable(enemy, sid))
    .map((sid) => SKILLS[sid])
    .filter((sk) => sk && sk.targetType === 'ally' && ((sk.healRatio || 0) > 0 || sk.cleanse));

  const injuredAllies = allies
    .filter((a) => a.hp < a.maxHp * 0.55)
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

  if (role === 'crystal') {
    return decideCrystalAction(enemy, heroes);
  }

  const reachable = getReachableTiles(grid, enemy, units);
  if (reachable.length === 0) {
    return { moveTo: null, actionType: 'wait' };
  }

  if (role === 'boss_valen') {
    return decideValenAction(grid, enemy, reachable, heroes, units, battleState, rng);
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
