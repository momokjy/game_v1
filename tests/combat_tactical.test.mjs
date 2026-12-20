import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BATTLE_COLS,
  BATTLE_ROWS,
} from '../src/core/constants.mjs';
import { createInitialGameState, createHeroInstance } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { HERO_DEFS, getStarterParty, createRecruitHero } from '../src/data/heroes.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import {
  createBattleGrid,
  getReachableTiles,
  findPath,
  getAttackableTiles,
  getAoETiles,
  computeFlankBonus,
  manhattan,
} from '../src/combat/grid.mjs';
import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { dressParty } from './helpers/gear.mjs';

function buildFullParty(level, equipTier = 'mid') {
  const party = [
    createHeroInstance(HERO_DEFS.kaien, level),
    createHeroInstance(HERO_DEFS.seria, level),
    createRecruitHero('raven', level),
    createRecruitHero('aira', level),
  ];
  if (equipTier === 'high') {
    party[0].equipment = { weapon: 'eq_crimson_sword', armor: 'eq_knight_plate', accessory: 'eq_crimson_pendant' };
    party[1].equipment = { weapon: 'eq_saint_staff', armor: 'eq_saint_robe', accessory: 'eq_spirit_ring' };
    party[2].equipment = { weapon: 'eq_sylph_bow', armor: 'eq_sylph_cloak', accessory: 'eq_power_crest' };
    party[3].equipment = { weapon: 'eq_astral_tome', armor: 'eq_saint_robe', accessory: 'eq_gale_boots' };
  } else if (equipTier === 'mid') {
    party[0].equipment = { weapon: 'eq_steel_sword', armor: 'eq_iron_brigandine', accessory: 'eq_power_crest' };
    party[1].equipment = { weapon: 'eq_silver_staff', armor: 'eq_mage_coat', accessory: 'eq_spirit_ring' };
    party[2].equipment = { weapon: 'eq_composite_bow', armor: 'eq_ranger_vest', accessory: 'eq_lucky_coin' };
    party[3].equipment = { weapon: 'eq_sage_tome', armor: 'eq_mage_coat', accessory: 'eq_spirit_ring' };
  }
  for (const h of party) {
    h.hp = 9999;
    h.mp = 9999;
  }
  return party;
}

function runTacticalHeroTurn(engine) {
  const hero = engine.activeUnit;
  assert.ok(hero && hero.team === 'hero');

  const heroes = engine.getHeroes(true);
  const enemies = engine.getEnemies(true);
  if (enemies.length === 0) return;

  // 1. Emergency heal if any ally below 55% HP
  const injured = heroes.filter((h) => h.hp / h.maxHp < 0.55).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  if (injured.length > 0 && hero.sCraftId === 'sc_saint_miracle' && engine.canUseSkill(hero, 'sc_saint_miracle')) {
    engine.executeSkill('sc_saint_miracle', hero.col, hero.row);
    return;
  }
  if (injured.length > 0) {
    const healSkillId = hero.skills.find((sid) => {
      const sk = SKILLS[sid];
      return sk && sk.targetType === 'ally' && (sk.healRatio || 0) > 0 && engine.canUseSkill(hero, sid);
    });
    if (healSkillId) {
      const sk = SKILLS[healSkillId];
      const targetAlly = injured[0];
      const reachable = engine.getReachableForActive();
      const validTile = reachable.find((t) => {
        const d = manhattan(t.col, t.row, targetAlly.col, targetAlly.row);
        return sk.shape === 'all_allies' || d <= (sk.range ?? 3);
      });
      if (validTile) {
        if (validTile.col !== hero.col || validTile.row !== hero.row) {
          engine.moveActiveUnit(validTile.col, validTile.row);
        }
        engine.executeSkill(healSkillId, targetAlly.col, targetAlly.row);
        return;
      }
    }
  }

  // Prioritize crystals if Valen Phase 2 has alive crystals
  const crystals = enemies.filter((e) => e.enemyId === 'abyssal_crystal');
  const priorityTargets = (engine.valenPhase2 && crystals.length > 0) ? crystals : enemies;

  // Avoid telegraphed danger tiles when moving
  const dangerSet = new Set((engine.telegraphedTiles || []).map((t) => `${t.col},${t.row}`));

  const reachable = engine.getReachableForActive();
  const safeReachable = reachable.filter((t) => !dangerSet.has(`${t.col},${t.row}`));
  const moveCandidates = safeReachable.length > 0 ? safeReachable : reachable;

  // Try S-Craft if ready
  if (hero.sCraftId && engine.canUseSkill(hero, hero.sCraftId)) {
    const sc = SKILLS[hero.sCraftId];
    if (sc && sc.targetType === 'enemy') {
      if (sc.shape === 'all_enemies') {
        engine.executeSkill(hero.sCraftId, priorityTargets[0].col, priorityTargets[0].row);
        return;
      }
      for (const tile of moveCandidates) {
        for (const t of priorityTargets) {
          const d = manhattan(tile.col, tile.row, t.col, t.row);
          if (d >= (sc.minRange ?? 1) && d <= (sc.range ?? 2)) {
            if (tile.col !== hero.col || tile.row !== hero.row) engine.moveActiveUnit(tile.col, tile.row);
            engine.executeSkill(hero.sCraftId, t.col, t.row);
            return;
          }
        }
      }
    }
  }

  // Try best offensive skill or basic attack from moveCandidates
  const offSkills = hero.skills
    .map((sid) => SKILLS[sid])
    .filter((sk) => sk && sk.targetType === 'enemy' && engine.canUseSkill(hero, sk.id))
    .sort((a, b) => (b.power || 1) - (a.power || 1));

  let bestPlan = null;
  let bestScore = -Infinity;

  for (const tile of moveCandidates) {
    // Evaluate offensive skills
    for (const sk of offSkills) {
      const skMin = sk.minRange ?? 1;
      const skMax = sk.range ?? hero.rng ?? 1;
      for (const target of priorityTargets) {
        const d = manhattan(tile.col, tile.row, target.col, target.row);
        if (sk.shape !== 'all_enemies' && (d < skMin || d > skMax)) continue;
        const weakBonus = (target.weaknesses || []).includes(sk.element) ? 30 : 0;
        const score = (sk.power || 1) * 50 + weakBonus - tile.cost * 0.1;
        if (score > bestScore) {
          bestScore = score;
          bestPlan = { moveTo: tile, type: 'skill', skillId: sk.id, target };
        }
      }
    }

    // Evaluate basic attack
    for (const target of priorityTargets) {
      const d = manhattan(tile.col, tile.row, target.col, target.row);
      if (d < (hero.minRng ?? 1) || d > (hero.rng ?? 1)) continue;
      const flank = computeFlankBonus(tile, target, target.dir || 'left');
      const score = 40 * flank.multiplier - tile.cost * 0.1;
      if (score > bestScore) {
        bestScore = score;
        bestPlan = { moveTo: tile, type: 'attack', target };
      }
    }
  }

  if (bestPlan) {
    if (bestPlan.moveTo.col !== hero.col || bestPlan.moveTo.row !== hero.row) {
      engine.moveActiveUnit(bestPlan.moveTo.col, bestPlan.moveTo.row);
    }
    if (bestPlan.type === 'skill') {
      engine.executeSkill(bestPlan.skillId, bestPlan.target.col, bestPlan.target.row);
    } else {
      engine.executeAttack(bestPlan.target.col, bestPlan.target.row);
    }
    return;
  }

  // Otherwise advance toward closest priority target
  const target = priorityTargets[0];
  let closestTile = moveCandidates[0];
  let bestDist = Infinity;
  for (const tile of moveCandidates) {
    const d = manhattan(tile.col, tile.row, target.col, target.row);
    if (d < bestDist) {
      bestDist = d;
      closestTile = tile;
    }
  }
  if (closestTile && (closestTile.col !== hero.col || closestTile.row !== hero.row)) {
    engine.moveActiveUnit(closestTile.col, closestTile.row);
  }
  engine.waitTurn();
}

function simulateBattle(gameState, groupId, seed = 42, maxTurns = 160) {
  const engine = new BattleEngine(gameState, groupId, {
    instant: true,
    rng: createRNG(seed),
  });
  let guard = 0;
  while (engine.phase !== 'VICTORY' && engine.phase !== 'DEFEAT' && guard < maxTurns) {
    guard += 1;
    if (engine.phase === 'PLAYER_COMMAND') {
      runTacticalHeroTurn(engine);
    } else if (engine.phase === 'ENEMY_TURN') {
      engine.stepEnemyTurn();
    } else {
      engine.advanceTurn();
    }
  }
  return engine;
}

test('grid pathfinding, reachability (obstacles block, allies pass-through), AoE shapes, and flank bonus', () => {
  const grid = createBattleGrid([
    { col: 2, row: 1, type: 'rock' },
    { col: 2, row: 2, type: 'rock' },
  ]);
  assert.equal(grid.cols, BATTLE_COLS);
  assert.equal(grid.rows, BATTLE_ROWS);
  assert.ok(grid.obstacles.has('2,1'));
  assert.ok(grid.obstacles.has('2,2'));

  const hero = { id: 'kaien', team: 'hero', col: 1, row: 2, mov: 3, minRng: 1, rng: 1, hp: 100 };
  const ally = { id: 'seria', team: 'hero', col: 1, row: 1, hp: 100 };
  const enemy = { id: 'slime_1', team: 'enemy', col: 3, row: 2, hp: 50 };
  const units = [hero, ally, enemy];

  const reachable = getReachableTiles(grid, hero, units);
  const keys = new Set(reachable.map((t) => `${t.col},${t.row}`));

  // Obstacles & enemy tile cannot be reached; ally tile can be passed through (e.g. (1,0)) but not stopped on
  assert.equal(keys.has('2,1'), false);
  assert.equal(keys.has('2,2'), false);
  assert.equal(keys.has('3,2'), false);
  assert.equal(keys.has('1,1'), false);
  assert.equal(keys.has('1,0'), true); // Passed through ally at (1,1)
  assert.equal(keys.has('2,3'), true);

  const path = findPath(grid, hero, 2, 3, units);
  assert.ok(path.length > 0);
  assert.deepEqual(path[path.length - 1], { col: 2, row: 3 });

  // Attackable tiles with minRng=2, maxRng=4
  const atkTiles = getAttackableTiles(hero, 3, 2, 2, 4);
  assert.ok(atkTiles.every((t) => {
    const d = manhattan(3, 2, t.col, t.row);
    return d >= 2 && d <= 4;
  }));

  // AoE shapes
  const allUnits = [
    { id: 'h1', team: 'hero', col: 1, row: 1, hp: 100 },
    { id: 'h2', team: 'hero', col: 1, row: 3, hp: 100 },
    { id: 'e1', team: 'enemy', col: 5, row: 2, hp: 50 },
    { id: 'e2', team: 'enemy', col: 7, row: 4, hp: 50 },
  ];
  assert.equal(getAoETiles('single', { col: 1, row: 1 }, { col: 5, row: 2 }, 'hero', allUnits).length, 1);
  assert.equal(getAoETiles('cross', { col: 1, row: 1 }, { col: 5, row: 2 }, 'hero', allUnits).length, 5);
  assert.equal(getAoETiles('square3x3', { col: 1, row: 1 }, { col: 5, row: 2 }, 'hero', allUnits).length, 9);
  assert.deepEqual(
    getAoETiles('line4', { col: 2, row: 2 }, { col: 3, row: 2 }, 'hero', allUnits),
    [
      { col: 3, row: 2 },
      { col: 4, row: 2 },
      { col: 5, row: 2 },
      { col: 6, row: 2 },
    ]
  );
  assert.equal(getAoETiles('all_enemies', { col: 1, row: 1 }, { col: 5, row: 2 }, 'hero', allUnits).length, 2);
  assert.equal(getAoETiles('all_allies', { col: 1, row: 1 }, { col: 1, row: 1 }, 'hero', allUnits).length, 2);

  // Flank bonuses (defender facing left: front is left, back is right, side is up/down)
  assert.equal(computeFlankBonus({ col: 6, row: 2 }, { col: 5, row: 2 }, 'left').flank, 'BACK');
  assert.equal(computeFlankBonus({ col: 6, row: 2 }, { col: 5, row: 2 }, 'left').multiplier, 1.30);
  assert.equal(computeFlankBonus({ col: 5, row: 1 }, { col: 5, row: 2 }, 'left').flank, 'SIDE');
  assert.equal(computeFlankBonus({ col: 5, row: 1 }, { col: 5, row: 2 }, 'left').multiplier, 1.15);
  assert.equal(computeFlankBonus({ col: 4, row: 2 }, { col: 5, row: 2 }, 'left').flank, 'FRONT');
  assert.equal(computeFlankBonus({ col: 4, row: 2 }, { col: 5, row: 2 }, 'left').multiplier, 1.0);
});

test('BattleEngine CTB turn queue, preemptive vs ambush, CP & S-Craft, statuses, and retryBattle snapshot', () => {
  const gsPre = createInitialGameState(getStarterParty());
  const preEngine = new BattleEngine(gsPre, 'grp_road_slimes', { mode: 'preemptive', instant: true, rng: createRNG(1) });
  const preQueue = preEngine.getTurnQueue(8);
  assert.equal(preQueue.length, 8);
  assert.equal(preQueue[0].team, 'hero');
  assert.equal(preEngine.activeUnit.team, 'hero');
  assert.equal(preEngine.activeUnit.cp, 45); // kaien startCp 30 + 15 preemptive

  const gsAmb = createInitialGameState(getStarterParty());
  const ambEngine = new BattleEngine(gsAmb, 'grp_road_slimes', { mode: 'ambush', instant: true, rng: createRNG(1) });
  assert.equal(ambEngine.activeUnit.team, 'enemy');
  assert.equal(ambEngine.getHeroes()[0].dir, 'left');

  // CP gain & S-Craft sc_crimson_dawn + sc_saint_miracle
  const gs = createInitialGameState(getStarterParty());
  gs.party[0].cp = 100;
  gs.party[1].cp = 100;
  gs.party[1].hp = 40;
  const eng = new BattleEngine(gs, 'grp_road_slimes', { instant: true, rng: createRNG(7) });
  const kaien = eng.getUnitById('kaien');
  const seria = eng.getUnitById('seria');
  assert.ok(eng.canUseSkill(kaien, 'sc_crimson_dawn'));
  assert.ok(eng.canUseSkill(seria, 'sc_saint_miracle'));

  // Put a slime in range of kaien for sc_crimson_dawn
  const slime = eng.getEnemies()[0];
  slime.col = kaien.col + 1;
  slime.row = kaien.row;
  assert.equal(eng.executeSkill('sc_crimson_dawn', slime.col, slime.row), true);
  assert.equal(kaien.cp, 0);
  assert.ok(eng.sCraftCutIn !== null);

  // Advance to seria's turn and test sc_saint_miracle + shield/status
  while (eng.activeUnit?.id !== 'seria') {
    if (eng.phase === 'ENEMY_TURN') eng.stepEnemyTurn();
    else if (eng.phase === 'PLAYER_COMMAND') eng.waitTurn();
    else eng.advanceTurn();
  }
  assert.equal(eng.executeSkill('sc_saint_miracle', seria.col, seria.row), true);
  assert.equal(seria.cp, 0);
  assert.ok(seria.hp > 40);
  assert.ok(eng.hasStatus(seria, 'def_up'));

  // Status effects: burn, poison, slow, stun, shield
  const testUnit = eng.getEnemies(true)[0] || eng.getHeroes(true)[0];
  if (testUnit) {
    const preSpd = eng.getEffectiveSpd(testUnit);
    eng._applyStatus(testUnit, 'slow', 2);
    assert.ok(eng.getEffectiveSpd(testUnit) < preSpd);
    eng._applyStatus(testUnit, 'burn', 2);
    eng._applyStatus(testUnit, 'poison', 2);
    eng._applyStatus(testUnit, 'stun', 1);
    eng._applyStatus(testUnit, 'shield', 2, { shieldHp: 50 });
    const hpBeforeDot = testUnit.hp;
    eng._processTurnStartStatuses(testUnit);
    assert.ok(testUnit.hp < hpBeforeDot);
    const dmgBlocked = eng._applyDamage(null, testUnit, 30, {});
    assert.equal(dmgBlocked, 0); // absorbed by 50 HP shield
  }

  // retryBattle() snapshot restoration
  gs.gold = 999;
  gs.inventory.it_herb_small = 0;
  eng.retryBattle();
  assert.equal(gs.gold, 300);
  assert.equal(gs.inventory.it_herb_small, 5);
  assert.equal(eng.valenPhase2, false);
});

test('Boss Valen Phase 2 at <= 45% HP: 20% heal, 2 crystals, 50% armor, crystal removal, and nova telegraph/detonate cycle', () => {
  const gs = createInitialGameState(buildFullParty(10, 'high'));
  const eng = new BattleEngine(gs, 'grp_sanctum_valen', { instant: true, rng: createRNG(99) });

  const valen = eng.getUnitById('boss_valen');
  assert.ok(valen);
  // Kill initial crystals first so we cleanly test Phase 2 crystal spawning & armor
  for (const c of eng.getEnemies(true).filter((e) => e.enemyId === 'abyssal_crystal')) {
    eng._applyDamage(null, c, 9999, {});
  }
  assert.equal(eng.hasAliveCrystal(), false);

  // Drop Valen below 45% HP
  const hpTarget = Math.floor(valen.maxHp * 0.40);
  const dropDmg = valen.hp - hpTarget;
  eng._applyDamage(null, valen, dropDmg, {});

  assert.equal(eng.valenPhase2, true);
  assert.equal(valen.abyssalArmor, true);
  const expectedHeal = Math.round(valen.maxHp * 0.20);
  assert.equal(valen.hp, Math.min(valen.maxHp, hpTarget + expectedHeal));

  const p2Crystals = eng.getEnemies(true).filter((e) => e.enemyId === 'abyssal_crystal');
  assert.equal(p2Crystals.length, 2);

  // 50% damage reduction while crystals alive
  const hpBeforeArmored = valen.hp;
  const dealtArmored = eng._applyDamage(null, valen, 200, {});
  assert.equal(dealtArmored, 100);
  assert.equal(valen.hp, hpBeforeArmored - 100);

  // Destroy both crystals -> armor removed
  for (const c of p2Crystals) {
    eng._applyDamage(null, c, 9999, {});
  }
  assert.equal(eng.hasAliveCrystal(), false);
  assert.equal(valen.abyssalArmor, false);

  const hpBeforeUnarmored = valen.hp;
  const dealtUnarmored = eng._applyDamage(null, valen, 200, {});
  assert.equal(dealtUnarmored, 200);
  assert.equal(valen.hp, hpBeforeUnarmored - 200);

  // telegraph_nova -> detonate_nova cycle
  eng.activeUnit = valen;
  eng.phase = 'ENEMY_TURN';
  eng.lastValenAction = null;
  eng.telegraphedTiles = [];
  const teleAction = eng.stepEnemyTurn();
  assert.equal(teleAction.actionType, 'telegraph_nova');
  assert.ok(eng.telegraphedTiles.length > 0);
  assert.equal(eng.lastValenAction, 'telegraph_nova');

  eng.activeUnit = valen;
  eng.phase = 'ENEMY_TURN';
  const detAction = eng.stepEnemyTurn();
  assert.equal(detAction.actionType, 'detonate_nova');
  assert.equal(eng.telegraphedTiles.length, 0);
  assert.equal(eng.lastValenAction, 'detonate_nova');
});

test('Seeded tactical AI-vs-AI simulations: Lv 1 slimes, Lv 5 treant, Lv 10 Valen', () => {
  // Lv 1: grp_road_slimes
  const gs1 = createInitialGameState(getStarterParty());
  const eng1 = simulateBattle(gs1, 'grp_road_slimes', 101, 120);
  assert.equal(eng1.phase, 'VICTORY');
  assert.ok(eng1.turnsTaken <= 60);

  // Lv 5: grp_woods_treant
  const gs5 = createInitialGameState(dressParty(buildFullParty(5, 'mid'), { tier: 2, rarity: 'uncommon' }));
  const eng5 = simulateBattle(gs5, 'grp_woods_treant', 202, 160);
  assert.equal(eng5.phase, 'VICTORY');
  assert.ok(eng5.turnsTaken <= 100);

  // Lv 10: grp_sanctum_valen. 한 번의 운이 아니라 여러 번 싸워도 대체로 이기는지 본다
  const runs = [300, 301, 302, 303, 304, 305].map((seed) => {
    const gs10 = createInitialGameState(dressParty(buildFullParty(10, 'high'), { tier: 4, rarity: 'epic', plus: 2 }));
    return simulateBattle(gs10, 'grp_sanctum_valen', seed, 220);
  });
  const won = runs.filter((e) => e.phase === 'VICTORY');
  assert.ok(won.length >= 5, `${won.length} of ${runs.length} fights won`);
  for (const e of won) {
    assert.equal(e.valenPhase2, true);
    assert.ok(e.turnsTaken <= 160);
  }
});

test('Battle movement and attack animations: path walk, melee lunge, cast pose, target recoil, and enemy 2-stage turn', () => {
  const gs = createInitialGameState(buildFullParty(5, 'mid'));
  const particlesMock = {
    calls: [],
    spawnBattleVfx(vfxId, col, row, opts) { this.calls.push({ vfxId, col, row, opts }); },
    triggerShake() {},
  };
  const eng = new BattleEngine(gs, 'grp_road_slimes', { mode: 'preemptive', rng: createRNG(17), particles: particlesMock });
  eng.skipIntro();
  // Test Raven ranged bow flight first
  const raven = eng.activeUnit;
  assert.equal(raven.id, 'raven');
  assert.equal(eng.phase, 'PLAYER_COMMAND');
  const firstEnemy = eng.getEnemies(true)[0];
  firstEnemy.hp = 999;
  firstEnemy.displayHp = 999;
  firstEnemy.eva = 0;
  assert.equal(eng.executeAttack(firstEnemy.col, firstEnemy.row, { animate: true, ignoreRange: true }), true);
  assert.equal(eng.phase, 'ANIMATING');
  for (let i = 0; i < 6; i += 1) eng.update(0.025);
  assert.equal(raven.animPose, 'attack');
  assert.ok(particlesMock.calls.some((c) => c.vfxId === 'arrow_fly'), 'Ranged bow attack should spawn arrow_fly');
  eng.update(0.6);

  // Advance until Kaien's turn and test tactical path walk + melee lunge
  while (eng.activeUnit?.id !== 'kaien' && eng.phase !== 'VICTORY') {
    if (eng.phase === 'PLAYER_COMMAND') eng.waitTurn();
    else if (eng.phase === 'ENEMY_TURN') eng.stepEnemyTurn();
    else eng.update(0.2);
  }
  const kaien = eng.activeUnit;
  assert.equal(kaien.id, 'kaien');
  assert.equal(eng.phase, 'PLAYER_COMMAND');

  // 1. Tactical path walk via confirmMove -> mid-walk pose & interpolated visual coordinates
  eng.beginMoveSelect();
  const dest = eng.reachableTiles.find((t) => manhattan(kaien.col, kaien.row, t.col, t.row) >= 3);
  assert.ok(dest, 'Expected reachable tile at distance >= 3');
  const startCol = kaien.col;
  const startRow = kaien.row;
  assert.equal(eng.confirmMove(dest.col, dest.row), true);
  assert.equal(eng.phase, 'ANIMATING');
  assert.equal(kaien.col, dest.col);

  for (let i = 0; i < 6; i += 1) eng.update(0.02);
  assert.equal(kaien.animPose, 'walk');
  const movedYet = Math.abs(kaien.visualX - startCol) + Math.abs(kaien.visualY - startRow);
  const remDist = Math.abs(dest.col - kaien.visualX) + Math.abs(dest.row - kaien.visualY);
  assert.ok(movedYet > 0.05 && remDist > 0.05, 'Hero should smoothly interpolate along tiles during walk');

  eng.update(1.0);
  assert.equal(eng.phase, 'PLAYER_COMMAND');
  assert.equal(kaien.animPose, 'idle');
  assert.equal(kaien.visualX, dest.col);

  // 2. Melee lunge + delayed impact + recoil & floating text
  const slime = eng.getEnemies(true)[0];
  slime.col = dest.col + 1;
  slime.row = dest.row;
  slime.visualX = slime.col;
  slime.visualY = slime.row;
  slime.eva = 0;
  const hpBefore = slime.hp;
  assert.equal(eng.executeAttack(slime.col, slime.row, { animate: true }), true);
  assert.equal(eng.phase, 'ANIMATING');
  assert.ok(slime.hp < hpBefore);
  assert.equal(slime.displayHp, hpBefore, 'Visible HP waits until blade impact beat');

  // Tick during dash -> should lunge forward toward slime and leave afterimages
  for (let i = 0; i < 4; i += 1) eng.update(0.025);
  assert.ok(kaien.visualX > dest.col + 0.1, 'Kaien should lunge toward enemy');
  assert.ok(kaien.afterimages.length > 0, 'Melee lunge should emit afterimages');

  // Tick past impact beat (t = 0.14s) -> target should flash/recoil and drop displayHp
  for (let i = 0; i < 4; i += 1) eng.update(0.025);
  assert.equal(kaien.animPose, 'attack');
  assert.equal(slime.displayHp, slime.hp);
  assert.ok(slime.flashTimer > 0 && slime.animPose === 'hit');
  assert.ok(eng.floatingTexts.length > 0);
  assert.ok(particlesMock.calls.some((c) => c.vfxId === 'slash'));

  // Complete attack animation -> settles cleanly
  eng.update(0.6);
  assert.equal(kaien.visualX, dest.col);
  assert.equal(kaien.animPose, 'idle');

  // 3. Two-stage Enemy turn (walk first, then attack)
  const enemy = eng.getEnemies(true)[0];
  enemy.col = Math.min(9, kaien.col + 3);
  enemy.row = kaien.row;
  enemy.visualX = enemy.col;
  enemy.visualY = enemy.row;
  eng.activeUnit = enemy;
  eng.phase = 'ENEMY_TURN';
  eng.enemyThinkTimer = 0;
  eng.update(0.02);
  if (eng.phase === 'ANIMATING') {
    assert.ok(enemy.animPose === 'walk' || enemy.animPose === 'attack');
    eng.update(1.5);
  }
  assert.equal(enemy.animPose, 'idle');
});
