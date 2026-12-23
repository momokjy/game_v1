import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { SAVE_SLOTS, SCENES, SFX_IDS, TILE_SIZE } from '../src/core/constants.mjs';
import { createInitialGameState, createHeroInstance } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { SaveManager } from '../src/core/save.mjs';
import { InputManager } from '../src/core/input.mjs';
import { applyHeroXp, ensureBlessings, fillHeroVitals, normalizeLoadedState } from '../src/core/progression.mjs';
import { getStarterParty, createRecruitHero, HERO_DEFS } from '../src/data/heroes.mjs';
import { ENEMIES, ENEMY_GROUPS } from '../src/data/enemies.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { DIALOGUES } from '../src/data/dialogues.mjs';
import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { createBattleGrid, findPincerPartner, getThreatTiles } from '../src/combat/grid.mjs';
import { TERRAIN_TYPES, getTerrainStrikeModifiers, getHazardDamage } from '../src/combat/terrain.mjs';
import { WorldEngine } from '../src/world/worldEngine.mjs';
import { findPortalToward, getGuidePoint, getObjective } from '../src/world/objective.mjs';
import { MenuUI } from '../src/ui/menuUI.mjs';
import { BattleUI } from '../src/ui/battleUI.mjs';
import { GameApp } from '../src/main.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';
import { dressParty } from './helpers/gear.mjs';

function fullParty(level = 6) {
  return Object.keys(HERO_DEFS).map((id) => createHeroInstance(HERO_DEFS[id], level));
}

function startBattle(groupId = 'grp_road_slimes', options = {}) {
  const state = createInitialGameState(fullParty());
  const engine = new BattleEngine(state, groupId, { rng: createRNG(7), ...options });
  engine.skipIntro();
  return { state, engine };
}

/** 지정한 유닛만 남기고 원하는 칸에 세운다. */
function stage(engine, placements, activeId) {
  const keep = new Map(placements.map((p) => [p.unit, p]));
  for (const u of engine.units) {
    const p = keep.get(u);
    if (!p) {
      u.hp = 0;
      u.alive = false;
      continue;
    }
    Object.assign(u, {
      col: p.col, row: p.row, visualX: p.col, visualY: p.row, dir: p.dir || u.dir,
      hasMoved: false, hasActed: false, statuses: [], defending: false, turnBonus: null,
    });
  }
  engine.grid = createBattleGrid([], []);
  engine.activeUnit = engine.units.find((u) => u.id === activeId || u === activeId);
  engine.phase = 'PLAYER_COMMAND';
}

const hero = (engine, id) => engine.units.find((u) => u.team === 'hero' && (u.sourceId === id || u.id === id));
const enemies = (engine) => engine.units.filter((u) => u.team === 'enemy');

function press(input, code) {
  input.endFrame();
  input.tapKey(code);
}

function memoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

// ---------------------------------------------------------------------------
// 전투
// ---------------------------------------------------------------------------

test('v8 terrain: every battlefield has legal terrain and the shared modifier rules hold', () => {
  for (const group of Object.values(ENEMY_GROUPS)) {
    assert.ok(group.terrain?.length >= 3, `${group.id} needs tactical terrain`);
    const blocked = new Set((group.obstacles || []).map((o) => `${o.col},${o.row}`));
    for (const cell of group.terrain) {
      assert.ok(TERRAIN_TYPES[cell.type], `${group.id}: unknown terrain ${cell.type}`);
      assert.ok(cell.col >= 0 && cell.col < 10 && cell.row >= 0 && cell.row < 6);
      assert.ok(!blocked.has(`${cell.col},${cell.row}`), `${group.id}: terrain under an obstacle`);
    }
  }

  const grid = createBattleGrid([], [
    { col: 1, row: 1, type: 'high' },
    { col: 5, row: 1, type: 'cover' },
    { col: 6, row: 3, type: 'water' },
  ]);
  const at = (col, row) => ({ col, row });
  assert.equal(getTerrainStrikeModifiers(grid, at(1, 1), at(2, 1)).mult, 1.15);
  assert.equal(getTerrainStrikeModifiers(grid, at(2, 1), at(5, 1)).mult, 0.75, 'cover softens ranged hits');
  assert.equal(getTerrainStrikeModifiers(grid, at(4, 1), at(5, 1)).mult, 1, 'cover does not help in melee');
  assert.equal(getTerrainStrikeModifiers(grid, at(2, 3), at(6, 3), { element: 'lightning' }).mult, 1.25);

  const thorn = { type: 'thorn' };
  assert.ok(getHazardDamage(thorn, { maxHp: 1000, isBoss: true }) < getHazardDamage(thorn, { maxHp: 1000 }));
});

test('v8 terrain: standing on a sigil grants CP, hazards hurt, and fire turns a thicket into burning ground', () => {
  const { engine } = startBattle();
  const kaien = hero(engine, 'kaien');
  engine.grid = createBattleGrid([], [
    { col: 2, row: 2, type: 'sigil' },
    { col: 3, row: 2, type: 'thorn' },
    { col: 5, row: 2, type: 'thicket' },
  ]);
  kaien.col = 2; kaien.row = 2; kaien.cp = 10;
  engine._processTurnStartTerrain(kaien);
  assert.equal(kaien.cp, 25);

  kaien.col = 3;
  const before = kaien.hp;
  engine._processTurnStartTerrain(kaien);
  assert.ok(kaien.hp < before);

  engine._igniteTiles([{ col: 5, row: 2 }], 'fire');
  assert.equal(engine.getTerrainAt(5, 2).type, 'ember');
});

test('v8 pincer: an ally directly behind the target joins in, and the forecast says so beforehand', () => {
  const { engine } = startBattle();
  const kaien = hero(engine, 'kaien');
  const raven = hero(engine, 'raven');
  const [foe] = enemies(engine);
  stage(engine, [
    { unit: kaien, col: 4, row: 2 },
    { unit: raven, col: 6, row: 2 },
    { unit: foe, col: 5, row: 2, dir: 'up' },
  ], kaien);
  foe.hp = foe.maxHp = 900;
  foe.eva = 0;
  assert.equal(findPincerPartner(kaien, foe, engine.units), raven);

  const forecast = engine._computeStrikePreview(kaien, foe);
  assert.equal(forecast.pincer.unit, raven);
  assert.ok(forecast.pincer.amount > 0);

  engine.executeAttack(foe.col, foe.row);
  assert.equal(engine.tactics.pincers, 1);

  raven.row = 3;
  assert.equal(findPincerPartner(kaien, foe, engine.units), null, 'must be exactly opposite');
});

test('v8 counter: a guarding unit strikes back only when hit from the front in melee', () => {
  const { engine } = startBattle();
  const kaien = hero(engine, 'kaien');
  const [foe] = enemies(engine);
  stage(engine, [
    { unit: kaien, col: 4, row: 2, dir: 'right' },
    { unit: foe, col: 5, row: 2, dir: 'left' },
  ], foe);
  kaien.defending = true;
  kaien.eva = 0;
  foe.hp = foe.maxHp = 900;
  assert.equal(engine._canCounter(kaien, foe, null, 'FRONT'), true);
  assert.equal(engine._canCounter(kaien, foe, null, 'BACK'), false);
  assert.equal(engine._canCounter(kaien, { ...foe, col: 7 }, null, 'FRONT'), false);

  engine._resolveOffensiveStrike(foe, kaien, null, {});
  assert.equal(engine.tactics.counters, 1);
  assert.ok(foe.hp < 900);
});

test('v8 casting: enemies that telegraph have a cast gauge, and breaking it cancels the skill and staggers them', () => {
  const casters = Object.values(ENEMIES).filter((e) => e.charge);
  assert.ok(casters.length >= 4);
  for (const e of casters) {
    assert.ok(SKILLS[e.charge.skillId], `${e.id} casts an unknown skill`);
    assert.ok(e.charge.poise > 0);
  }

  const { engine } = startBattle('grp_sanctum_captain');
  const boss = engine.units.find((u) => u.charge && u.isBoss);
  const raven = hero(engine, 'raven');
  raven.cp = 0;
  boss.actionGauge = 40;
  engine._beginCast(boss, { kind: 'charge', skillId: boss.charge.skillId, tiles: [{ col: 2, row: 2 }], poise: 30 });
  assert.deepEqual(engine.telegraphedTiles, [{ col: 2, row: 2 }]);

  assert.equal(engine._damagePoise(boss, 20, raven), false);
  assert.equal(boss.casting.poise, 10);
  assert.equal(engine._damagePoise(boss, 20, raven), true);
  assert.equal(boss.casting, null);
  assert.equal(boss.staggered, true);
  assert.equal(boss.actionGauge, -5, 'a broken cast costs the caster a turn');
  assert.equal(raven.cp, 20);
  assert.equal(engine.telegraphedTiles.length, 0);
  assert.equal(engine.tactics.breaks, 1);

  const back = engine._calcPoiseDamage(null, { flank: 'BACK' });
  const front = engine._calcPoiseDamage(null, { flank: 'FRONT' });
  assert.ok(back > front, 'flanking should matter against casts');
});

test('v8 timeline: turn bonuses land on a fixed rhythm that players can steal', () => {
  const { engine } = startBattle();
  const found = [];
  for (let t = 1; t <= 40; t += 1) {
    const bonus = engine.getTurnBonusFor(t);
    if (bonus) found.push([t, bonus.id]);
  }
  assert.ok(found.length >= 5);
  const gaps = new Set(found.slice(1).map(([t], i) => t - found[i][0]));
  assert.equal(gaps.size, 1, 'bonus turns are evenly spaced');
  assert.ok(new Set(found.map(([, id]) => id)).size >= 4);

  const kaien = hero(engine, 'kaien');
  kaien.cp = 0;
  engine.turnsTaken = found.find(([, id]) => id === 'cp')[0];
  engine._applyTurnBonus(kaien);
  assert.equal(kaien.cp, 30);
});

test('v8 drive: 60 CP pulls a hero to the next turn once, and never when it cannot be paid', () => {
  const { engine } = startBattle();
  const kaien = hero(engine, 'kaien');
  engine.activeUnit = kaien;
  engine.phase = 'PLAYER_COMMAND';
  for (const u of engine.units) u.actionGauge = 50;
  const late = hero(engine, 'seria');
  late.actionGauge = -40;
  late.cp = 59;
  assert.equal(engine.canUseDrive(late), false);
  late.cp = 100;
  assert.notEqual(engine.getTurnQueue(2)[1], late);
  assert.equal(engine.useDrive(late), true);
  assert.equal(late.cp, 40);
  assert.equal(engine.getTurnQueue(2)[1], late);
  late.cp = 100;
  assert.equal(engine.useDrive(late), false, 'one drive per turn');
});

test('v8 movement: a move can be taken back before acting but not afterwards', () => {
  const { engine } = startBattle();
  const kaien = hero(engine, 'kaien');
  const [foe] = enemies(engine);
  stage(engine, [
    { unit: kaien, col: 2, row: 2, dir: 'right' },
    { unit: foe, col: 5, row: 2, dir: 'left' },
  ], kaien);
  foe.hp = foe.maxHp = 900;
  engine.reachableTiles = engine.getReachableForActive();
  assert.equal(engine.canUndoMove(), false);
  assert.ok(engine.moveActiveUnit(4, 2));
  assert.deepEqual([kaien.col, kaien.hasMoved], [4, true]);
  assert.equal(engine.undoMove(), true);
  assert.deepEqual([kaien.col, kaien.row, kaien.hasMoved], [2, 2, false]);

  assert.ok(engine.moveActiveUnit(4, 2));
  engine.executeAttack(foe.col, foe.row);
  assert.equal(engine.canUndoMove(), false);
});

test('v8 threat range covers the enemy tiles that can really be attacked next turn', () => {
  const grid = createBattleGrid([], []);
  const wolf = { id: 'w', team: 'enemy', hp: 10, col: 5, row: 2, mov: 2, rng: 1, minRng: 1 };
  const keys = new Set(getThreatTiles(grid, wolf, [wolf]).map((t) => `${t.col},${t.row}`));
  assert.ok(keys.has('2,2'), 'two steps plus one tile of reach');
  assert.ok(!keys.has('1,2'));
});

test('v8 flee: allowed against roaming enemies, refused in boss and story battles', () => {
  let result = null;
  const road = startBattle('grp_road_slimes', { onBattleEnd: (r) => { result = r; } });
  road.engine.activeUnit = hero(road.engine, 'kaien');
  road.engine.phase = 'PLAYER_COMMAND';
  const gold = road.state.gold;
  assert.equal(road.engine.flee(), true);
  assert.equal(result.result, 'fled');
  assert.equal(road.state.gold, gold);

  assert.equal(startBattle('grp_sanctum_captain').engine.canFlee(), false);
  assert.equal(startBattle('grp_road_slimes', { canFlee: false }).engine.canFlee(), false);
});

test('v8 evaluation: tactical play raises the grade and knock-outs lower it', () => {
  const { engine } = startBattle();
  engine.turnsTaken = 10;
  const plain = engine._evaluateTactics();
  Object.assign(engine.tactics, { backs: 4, pincers: 3, breaks: 2 });
  const skilled = engine._evaluateTactics();
  engine.tactics.heroKos = 3;
  const sloppy = engine._evaluateTactics();
  assert.equal(skilled.grade, 'S');
  assert.ok(skilled.bonus > plain.bonus);
  assert.ok(sloppy.score < skilled.score);
});

test('v8 boss phase 2 waits for the blow to land before the cut-scene and crystals appear', () => {
  let calls = 0;
  const { engine } = startBattle('grp_sanctum_valen', { onBossPhase2: () => { calls += 1; } });
  const valen = engine.units.find((u) => u.enemyId === 'boss_valen');
  engine._beginVisualDeferral();
  engine._applyDamage(hero(engine, 'kaien'), valen, Math.ceil(valen.maxHp * 0.6));
  assert.equal(engine.valenPhase2, true, 'the rule applies at once');
  assert.equal(calls, 0, 'the presentation does not');
  const pending = engine.units.filter((u) => u.summoning);
  assert.equal(pending.length, 2);
  engine._takeDeferredBatch().apply();
  assert.equal(calls, 1);
  assert.equal(engine.units.some((u) => u.summoning), false);
});

test('v8 traits: each hero has its own passive, and all four change how they are played', () => {
  const ids = Object.values(HERO_DEFS).map((h) => h.trait?.id);
  assert.equal(new Set(ids).size, 4);

  const { engine } = startBattle();
  const raven = hero(engine, 'raven');
  const [foe] = enemies(engine);
  stage(engine, [
    { unit: raven, col: 2, row: 2 },
    { unit: foe, col: 4, row: 2, dir: 'left' },
  ], raven);
  const near = engine._computeStrikePreview(raven, foe).amount;
  foe.col = 5;
  const far = engine._computeStrikePreview(raven, foe).amount;
  assert.ok(far > near, 'marksman is rewarded for distance');
});

test('v8 balance: an automatic Lv6 party beats every regular encounter, and the ambush is fair at Lv2', () => {
  const runAuto = (groupId, party, seed) => {
    const engine = new BattleEngine(createInitialGameState(party), groupId, { rng: createRNG(seed) });
    engine.skipIntro();
    let guard = 0;
    while (!['VICTORY', 'DEFEAT'].includes(engine.phase) && guard < 400) {
      guard += 1;
      if (engine.phase === 'PLAYER_COMMAND') engine.executeAutoHeroTurn({ animate: false });
      else if (engine.phase === 'ENEMY_TURN') engine.stepEnemyTurn();
      else engine.update(0.5);
    }
    return engine.phase;
  };
  for (const groupId of ['grp_road_wolves', 'grp_woods_patrol', 'grp_ruins_cult']) {
    assert.equal(runAuto(groupId, dressParty(fullParty(6)), 11), 'VICTORY', groupId);
  }
  let wins = 0;
  for (let seed = 1; seed <= 10; seed += 1) {
    const party = ['kaien', 'seria', 'raven'].map((id) => createHeroInstance(HERO_DEFS[id], id === 'raven' ? 4 : 2));
    if (runAuto('grp_road_ambush', party, seed) === 'VICTORY') wins += 1;
  }
  assert.ok(wins >= 9, `ambush was winnable only ${wins}/10 times`);
});

// ---------------------------------------------------------------------------
// 탐험 · 성장 · 세이브
// ---------------------------------------------------------------------------

test('v8 blessings survive level-ups, reach late recruits, and repair old saves', () => {
  const flags = { woodsSpiritPuzzleSolved: true, ruinsResonanceSolved: true };
  const kaien = createHeroInstance(HERO_DEFS.kaien, 3);
  assert.equal(ensureBlessings(kaien, flags), true);
  assert.equal(ensureBlessings(kaien, flags), false, 'applied once only');

  applyHeroXp(kaien, 5000);
  const plain = createHeroInstance(HERO_DEFS.kaien, kaien.level);
  assert.ok(kaien.level > 3);
  assert.equal(kaien.maxHp, plain.maxHp + 18);
  assert.equal(kaien.atk, plain.atk + 3);

  const oldSave = createInitialGameState([createRecruitHero('aira', 5)]);
  oldSave.flags = { ...flags };
  delete oldSave.world.readTablets;
  normalizeLoadedState(oldSave);
  assert.equal(oldSave.party[0].maxHp, createHeroInstance(HERO_DEFS.aira, 5).maxHp + 18);
  assert.deepEqual(oldSave.world.readTablets, {});
});

test('v8 loading: enemies and triggers are rebuilt from the save instead of leaking from the last session', () => {
  const world = new WorldEngine();
  const state = createInitialGameState(getStarterParty());
  world.initMap(state, 'windwhisper_road', 'default');
  const first = world.getActiveSymbols(state)[0];
  const saved = structuredClone(state);

  state.world.defeatedSymbols[first.id] = true;
  world.initMap(state, 'windwhisper_road', 'default');
  assert.ok(!world.getActiveSymbols(state).some((s) => s.id === first.id));

  world.resetForState(saved);
  assert.ok(world.getActiveSymbols(saved).some((s) => s.id === first.id), 'the enemy is back after loading');
  assert.ok(world.postBattleGraceTimer > 0, 'and does not pounce on the first frame');
});

test('v8 seals: the sanctum gate opens only after both seals, whichever comes first', () => {
  const ruins = MAPS.ashen_ruins;
  const seals = ruins.switches.filter((s) => s.requiresAllSwitches);
  assert.equal(seals.length, 2);
  for (const order of [seals, [...seals].reverse()]) {
    const world = new WorldEngine();
    const state = createInitialGameState(getStarterParty());
    world.initMap(state, 'ashen_ruins', 'default');
    const lines = [];
    const cb = { onDialogue: (id) => lines.push(id) };
    world._interactSwitch(state, ruins, order[0], cb);
    assert.ok(!state.flags.sanctumGateOpen);
    world._interactSwitch(state, ruins, order[1], cb);
    assert.equal(state.flags.sanctumGateOpen, true);
    assert.equal(lines[1], 'dlg_ruins_gate_open');
    assert.notEqual(lines[0], lines[1]);
  }
});

test('v8 click-to-move walks around obstacles and stops next to the clicked person', () => {
  const world = new WorldEngine();
  const state = createInitialGameState(getStarterParty());
  world.initMap(state, 'elmheart_town', 'default');
  const map = world.getMapForState(state);
  const npc = world.getActiveNpcs(state).find((n) => n.id === 'npc_guild_greg');
  const tx = Math.floor((npc.px + TILE_SIZE / 2) / TILE_SIZE);
  const ty = Math.floor((npc.py + TILE_SIZE / 2) / TILE_SIZE);
  assert.equal(world.setMoveTarget(state, (tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE), true);
  assert.ok(world.moveTarget.face);
  const path = world.moveTarget.path;
  for (const step of path) assert.equal(world.isTileSolid(state, map, step.x, step.y), false);
  const end = path[path.length - 1];
  assert.equal(Math.abs(end.x - world.moveTarget.face.x) + Math.abs(end.y - world.moveTarget.face.y), 1);
});

test('v8 objective: the goal text, map and compass follow the story from start to finish', () => {
  const state = createInitialGameState(getStarterParty());
  state.world.mapId = 'elmheart_town';
  const steps = [
    [{}, 'elmheart_town'],
    [{ introDone: true }, 'windwhisper_road'],
    [{ ravenJoined: true }, 'sylphid_woods'],
    [{ treantDefeated: true }, 'ashen_ruins'],
    [{ sanctumGateOpen: true }, 'ashen_sanctum'],
    [{ cultCaptainDefeated: true }, 'ashen_sanctum'],
  ];
  const texts = new Set();
  state.flags = {};
  for (const [flag, mapId] of steps) {
    Object.assign(state.flags, flag);
    const goal = getObjective(state);
    assert.equal(goal.mapId, mapId);
    assert.ok(Number.isFinite(goal.x) && Number.isFinite(goal.y), goal.text);
    texts.add(goal.text);
    const guide = getGuidePoint(state);
    assert.ok(guide, `no guidance for "${goal.text}"`);
    assert.equal(guide.viaPortal, mapId !== 'elmheart_town');
  }
  assert.equal(texts.size, steps.length);
  state.flags.valenDefeated = true;
  assert.equal(getGuidePoint(state), null);
  assert.ok(findPortalToward('elmheart_town', 'ashen_sanctum'));
  assert.equal(findPortalToward('elmheart_town', 'elmheart_town'), null);
});

test('v8 townsfolk talk about what just happened, and the bubble clears once heard', () => {
  const staged = MAPS.elmheart_town.npcs.filter((n) => n.dialogueStages);
  assert.ok(staged.length >= 8);
  for (const npc of staged) {
    for (const stage of npc.dialogueStages) assert.ok(DIALOGUES[stage.dialogueId], stage.dialogueId);
  }
  const world = new WorldEngine();
  const state = createInitialGameState(getStarterParty());
  const npc = staged[0];
  const opening = world.resolveNpcDialogueId(state, npc);
  state.flags.ravenJoined = true;
  const woods = world.resolveNpcDialogueId(state, npc);
  state.flags.treantDefeated = true;
  const ruins = world.resolveNpcDialogueId(state, npc);
  assert.equal(new Set([opening, woods, ruins]).size, 3);
  assert.equal(world.hasFreshDialogue(state, npc), true);
  state.world.heardLines = { ...(state.world.heardLines || {}), [ruins]: true };
  assert.equal(world.hasFreshDialogue(state, npc), false);
});

test('v8 atmosphere: each map has its own mix of drifting particles, known to the particle system', () => {
  const source = fs.readFileSync(new URL('../src/gfx/particles.mjs', import.meta.url), 'utf8');
  const mixes = new Set();
  for (const map of Object.values(MAPS)) {
    assert.ok(map.ambient?.length >= 2, `${map.id} feels empty`);
    for (const a of map.ambient) {
      assert.ok(a.interval > 0);
      assert.ok(new RegExp(`['"]?${a.kind}['"]?\\b`).test(source), `unknown ambient kind ${a.kind}`);
    }
    if (!map.id.startsWith('elm_') && !map.id.startsWith('lib_')) mixes.add(map.ambient.map((a) => a.kind).join('+')); // 실내는 같은 공기를 나눠 쓴다
  }
  const outdoors = Object.keys(MAPS).filter((id) => !id.startsWith('elm_') && !id.startsWith('lib_'));
  assert.equal(mixes.size, outdoors.length);
});

test('v8 save list: unchanged slots are not re-parsed, and changed slots are', () => {
  const saves = new SaveManager(memoryStorage());
  const state = createInitialGameState(getStarterParty());
  saves.save(SAVE_SLOTS.SLOT_1, state, '엘름하트');
  const a = saves.getSlotSummary(SAVE_SLOTS.SLOT_1);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1), a);
  assert.equal(a.state, undefined);
  saves.save(SAVE_SLOTS.SLOT_1, state, '바람결 가도');
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1).mapTitle, '바람결 가도');
  saves.deleteSlot(SAVE_SLOTS.SLOT_1);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1), null);
});

// ---------------------------------------------------------------------------
// 화면 · 조작
// ---------------------------------------------------------------------------

test('v8 items: a potion is never wasted on a healthy or fallen ally', () => {
  const ui = new MenuUI();
  const state = createInitialGameState(getStarterParty());
  const potion = Object.values(ITEMS).find((i) => (i.healHp ?? i.effect?.healHp ?? 0) > 0 && !(i.revive || i.effect?.revive));
  state.inventory = { [potion.id]: 2 };
  const [kaien] = state.party;
  const entry = ui._getInventoryEntries(state).find((e) => e.id === potion.id);
  fillHeroVitals(kaien);

  assert.equal(ui._useFieldItem(state, entry, kaien), false);
  assert.equal(state.inventory[potion.id], 2);
  assert.equal(ui.toastBad, true);

  kaien.hp = 0;
  assert.equal(ui._useFieldItem(state, entry, kaien), false);
  kaien.hp = 1;
  assert.equal(ui._useFieldItem(state, entry, kaien), true);
  assert.equal(state.inventory[potion.id], 1);
  assert.ok(kaien.hp > 1);
});

test('v8 shop: the first click only selects, arrows change quantity, and new gear can be worn on the spot', () => {
  const ui = new MenuUI();
  const state = createInitialGameState(getStarterParty());
  state.gold = 100000;
  const run = (input, type) => ui.updateShop(1 / 60, input, state, type, {});
  const input = new InputManager();

  // 첫 클릭은 고르기, 두 번째 클릭이 구매
  run(input, 'potion');
  const row = ui.buttons.buttons.find((b) => b.id === 'shop_row_0');
  const clickRow = () => {
    input.endFrame();
    Object.assign(input.mouse, { x: row.x + 20, y: row.y + 10, inside: true, justClicked: true });
    run(input, 'potion');
    input.endFrame();
  };
  const focused = ui._getShopContext(state, 'potion').focused;
  const owned = () => state.inventory[focused.id] || 0;
  const before = owned();
  clickRow();
  assert.equal(owned(), before);
  clickRow();
  assert.equal(owned(), before + 1);

  // 화살표로 수량
  press(input, 'ArrowRight');
  run(input, 'potion');
  press(input, 'ArrowRight');
  run(input, 'potion');
  assert.equal(ui.shopQty, 3);
  press(input, 'Enter');
  run(input, 'potion');
  assert.equal(owned(), before + 4);

  // 산 장비를 바로 장착
  ui._setShopMode('buy');
  const [kaien] = state.party;
  const { list } = ui._getShopContext(state, 'weapon');
  ui.shopIndex = list.findIndex((i) => i.allowedHeroes?.includes('kaien') && kaien.equipment.weapon !== i.id);
  assert.ok(ui.shopIndex >= 0);
  ui.shopHeroIndex = 0;
  const weapon = list[ui.shopIndex];
  press(input, 'KeyF');
  run(input, 'weapon');
  assert.notEqual(kaien.equipment.weapon, weapon.id, 'cannot wear what was not bought');
  press(input, 'Enter');
  run(input, 'weapon');
  press(input, 'KeyF');
  run(input, 'weapon');
  assert.equal(kaien.equipment.weapon, weapon.id);
});

test('v8 long lists keep the cursor on screen and can be wheeled through', () => {
  const ui = new MenuUI();
  assert.equal(ui._listStart('items', 0, 25, 10), 0);
  assert.equal(ui._listStart('items', 14, 25, 10), 5);
  assert.equal(ui._scrollList('items', 1, 14, 25, 10), 14);
  assert.equal(ui._listStart('items', 14, 25, 10), 6);
  assert.equal(ui._scrollList('items', -6, 14, 25, 10), 9, 'the cursor follows the window');
  assert.equal(ui._scrollList('items', 5, 3, 6, 10), 3, 'short lists do not scroll');
});

test('v8 pause menu: loading works from the menu and leaving for the title asks twice', () => {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(1280, 720), { storage: memoryStorage(), seed: 3 });
    app.startNewGame({ skipIntro: true });
    for (const h of app.gameState.party) {
      assert.ok(h.hp >= h.maxHp, 'a new journey starts at full health');
    }
    app.gameState.gold = 777;
    app.saveManager.save(SAVE_SLOTS.SLOT_1, app.gameState, '엘름하트');
    app.gameState.gold = 1;
    app.gameState.scene = SCENES.MENU;
    app.step(1 / 60);
    assert.equal(app.loadFromSlot(SAVE_SLOTS.SLOT_1), true);
    assert.equal(app.gameState.gold, 777);
    assert.equal(app.gameState.scene, SCENES.FIELD);
    app.render();
  } finally {
    uninstallMockSurfaces();
  }

  const ui = new MenuUI();
  let left = 0;
  const cb = { onTitle: () => { left += 1; } };
  ui._requestTitle(cb);
  assert.equal(left, 0);
  ui._requestTitle(cb);
  assert.equal(left, 1);
});

test('v8 defeat screen offers the auto save only when there is one', () => {
  const ui = new BattleUI();
  const engine = { phase: 'DEFEAT', units: [] };
  const input = new InputManager();
  ui.update(1 / 60, input, engine, { canLoad: () => false });
  assert.deepEqual(ui._getDefeatOptions().map((o) => o.id), ['retry', 'title']);
  ui.update(1 / 60, input, engine, { canLoad: () => true });
  assert.deepEqual(ui._getDefeatOptions().map((o) => o.id), ['retry', 'load', 'title']);
  let loaded = 0;
  ui._runDefeatOption('load', engine, { onLoad: () => { loaded += 1; } });
  assert.equal(loaded, 1);
});

test('v8 ships as one offline bundle with a fresh cache name and no new runtime dependency', () => {
  const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(read('sw.js'), /CACHE_NAME = 'estellia-pwa-v9-2'/);
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.scripts.test, 'node --test');
  const bundle = read('dist/game.bundle.js');
  for (const token of ['getTerrainStrikeModifiers', 'ensureBlessings', 'getGuidePoint', 'drawCloudShadows']) {
    assert.ok(bundle.includes(token), `bundle is stale: ${token}`);
  }
  assert.ok(!/\bimport\s*\(/.test(bundle));
  assert.equal(new Set(SFX_IDS).size, SFX_IDS.length);
});
