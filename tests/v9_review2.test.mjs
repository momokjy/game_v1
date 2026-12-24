// 두 번째 검토(docs/review/round2)에서 확인된 문제들의 시험
import test from 'node:test';
import assert from 'node:assert/strict';

import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { createBattleGrid } from '../src/combat/grid.mjs';
import { createHeroInstance, createInitialGameState, nextLevelXp } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { collectGearFx } from '../src/data/equipment.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { BattleUI } from '../src/ui/battleUI.mjs';
import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from '../src/core/constants.mjs';
import { getDialogue } from '../src/data/dialogues.mjs';
import { GameApp } from '../src/main.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

const makeState = (ids, level = 1) => createInitialGameState(ids.map((id) => createHeroInstance(ALL_HERO_DEFS[id], level)));

function startBattle(groupId, ids, level) {
  const state = makeState(ids, level);
  state.options.difficulty = 'normal';
  const engine = new BattleEngine(state, groupId, { rng: createRNG(7), instant: true });
  engine.skipIntro();
  return { state, engine, unit: (id) => engine.units.find((u) => u.sourceId === id) };
}

const place = (u, col, row, dir = u.dir) => Object.assign(u, { col, row, visualX: col, visualY: row, dir, statuses: [], defending: false, turnBonus: null });

/** 마르코가 정면에서 적을 치고, 카이엔이 그 적 곁에 붙은 판. 다른 유닛은 치운다. */
function besideBoard() {
  const { engine, unit } = startBattle('grp_road_slimes', ['kaien', 'marco', 'seria'], 6);
  const kaien = unit('kaien');
  const marco = unit('marco');
  const [foe, other] = engine.units.filter((u) => u.team === 'enemy');
  for (const u of engine.units) if (![kaien, marco, foe, other].includes(u)) Object.assign(u, { hp: 0, alive: false });
  engine.grid = createBattleGrid([], []);
  place(marco, 4, 2, 'right');
  place(kaien, 5, 3, 'up');
  place(foe, 5, 2, 'left');
  place(other, 9, 5);
  Object.assign(foe, { hp: 900, maxHp: 900, eva: 0, mov: 3, isBoss: false, gear: {} });
  return { engine, kaien, marco, foe, other };
}

test('review 2: the victory screen finds the faces of companions whose face name differs from their id', () => {
  const { state, engine, unit } = startBattle('grp_road_slimes', ['kaien', 'marco', 'ellen', 'mongle'], 3);
  for (const hero of state.party) hero.xp = nextLevelXp(hero.level) - 1;
  for (const u of engine.units.filter((e) => e.team === 'enemy')) engine._applyDamage(unit('kaien'), u, 99999);
  if (!engine.victorySummary) engine._handleVictory();
  const faces = Object.fromEntries(engine.victorySummary.levelUps.map((lu) => [lu.heroId, lu.portraitId]));
  assert.equal(faces.kaien, 'kaien');
  assert.equal(faces.marco, ALL_HERO_DEFS.marco.portraitId);
  assert.equal(faces.ellen, ALL_HERO_DEFS.ellen.portraitId);
  assert.equal(faces.mongle, ALL_HERO_DEFS.mongle.portraitId);
  assert.notEqual(ALL_HERO_DEFS.marco.portraitId, 'marco', 'the case this guards: face name and id differ');
});

test('review 2: breaking a cast pushes the turn order back once in the forecast, as much as it really does', () => {
  const { engine, marco, foe } = besideBoard();
  engine._beginCast(foe, { kind: 'script', skillId: 'sk_moon_tide', tiles: [], poise: 1 });
  const forecast = engine._computeStrikePreview(marco, foe);
  assert.equal(forecast.willBreak, true);
  assert.equal(forecast.delay, 45);
  const before = foe.actionGauge;
  engine._breakCast(foe, marco);
  assert.equal(before - foe.actionGauge, 45);

  const ui = new BattleUI();
  const fake = { phase: 'TARGET_SELECT', estimateActionPreview: () => [{ unit: { id: 'foe' }, delay: forecast.delay, willBreak: true }] };
  assert.equal(ui._getPreviewGaugeShifts(fake).get('foe'), 45);
});

test('review 2: a shove that moves the foe promises no follow-up and no counter, and none come', () => {
  const bash = SKILLS.sk_shield_bash;
  const { engine, marco, foe } = besideBoard();
  foe.defending = true;
  const moved = engine._computeStrikePreview(marco, foe, bash);
  assert.equal(moved.knockInto, 'move');
  assert.equal(moved.pincer, null);
  assert.equal(moved.counter, false);
  engine._resolveOffensiveStrike(marco, foe, bash, { allowPincer: true });
  assert.deepEqual([foe.col, foe.row], [6, 2], 'the foe was shoved');
  assert.equal(engine.tactics.pincers, 0);
  assert.equal(engine.tactics.counters, 0);

  // 뒤가 막혀 밀리지 않으면 곁의 동료가 거들고, 방어 중인 적은 되받아친다
  const blocked = besideBoard();
  place(blocked.other, 6, 2);
  blocked.foe.defending = true;
  const crash = blocked.engine._computeStrikePreview(blocked.marco, blocked.foe, bash);
  assert.equal(crash.knockInto, 'crash');
  assert.equal(crash.pincer?.unit, blocked.kaien);
  assert.equal(crash.counter, true);
  assert.equal(crash.counterChance, 1);
});

test('review 2: the counter warning counts counter gear as a chance, and stays quiet when the hit surely kills', () => {
  const { engine, marco, foe } = besideBoard();
  foe.gear = { counter: 0.4 };
  const geared = engine._computeStrikePreview(marco, foe);
  assert.equal(geared.counter, true);
  assert.equal(geared.counterChance, 0.4);

  Object.assign(foe, { gear: {}, defending: true, hp: 1 });
  const lethal = engine._computeStrikePreview(marco, foe);
  assert.equal(lethal.counter, false);
});

test('review 2: follow-ups and counters feel attack ups, defense ups, armor breaks and guarding like the main hit', () => {
  const { engine, kaien, marco, foe } = besideBoard();
  const base = engine._getPincerDamage(kaien, foe, marco);
  engine._applyStatus(kaien, 'atk_up', 3);
  const buffed = engine._getPincerDamage(kaien, foe, marco);
  assert.ok(buffed > base, `attack up raises the follow-up (${base} -> ${buffed})`);
  kaien.statuses = [];

  engine._applyStatus(foe, 'def_up', 3);
  assert.ok(engine._getPincerDamage(kaien, foe, marco) < base, 'a guarded foe takes less');
  foe.statuses = [];
  engine._applyStatus(foe, 'armor_break', 3);
  assert.ok(engine._getPincerDamage(kaien, foe, marco) > base, 'broken armor takes more');
  foe.statuses = [];
  foe.defending = true;
  assert.ok(engine._getPincerDamage(kaien, foe, marco) < base, 'a defending foe takes less');
  foe.defending = false;

  foe.atk = 200;
  const counter = engine._getCounterDamage(foe, marco);
  engine._applyStatus(marco, 'armor_break', 3);
  assert.ok(engine._getCounterDamage(foe, marco) > counter, 'a counter bites harder into broken armor');
});

test('review 2: boss patterns without a scene of their own still burst on every tile they hit', () => {
  const { engine } = startBattle('grp_mine_golem', ['kaien', 'seria'], 5);
  const golem = engine.units.find((u) => u.isBoss);
  const tiles = [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 4 }];
  engine._beginCast(golem, { kind: 'charge', skillId: 'sk_golem_quake', tiles, poise: 999 });
  const bursts = [];
  const emit = engine._emitVfx.bind(engine);
  engine._emitVfx = (id, col, row, ...rest) => {
    bursts.push(`${col},${row}`);
    return emit(id, col, row, ...rest);
  };
  engine.activeUnit = golem;
  engine.phase = 'ENEMY_TURN';
  engine.stepEnemyTurn();
  for (const t of tiles) assert.ok(bursts.includes(`${t.col},${t.row}`), `burst on ${t.col},${t.row}`);
});

test('review 2: counter gear stops at 60%; guarding still always counters', () => {
  const fx = collectGearFx({ weapon: 'eq_bastion_lance', armor: 'eq_border_plate', acc1: 'eq_relic_mirror' }, ITEMS);
  assert.equal(fx.counter, 0.6);
  assert.equal(collectGearFx({ weapon: 'eq_bastion_lance' }, ITEMS).counter, 0.4);
});

test('review 2: a healing statue speaks with its own name, and stones and tablets show no companion face', () => {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT), { seed: 3 });
    app.startNewGame({ skipIntro: true });
    app.dialogueUI.close?.();
    app._buildWorldCallbacks().onDialogue('dlg_heal_statue', { node: { name: '정령의 샘 치유석' } });
    assert.equal(app.dialogueUI.steps[0].speaker, '정령의 샘 치유석');
    assert.equal(getDialogue('dlg_heal_statue')[0].speaker, '루미나 여신상', 'the shared data stays as it was');
  } finally {
    uninstallMockSurfaces();
  }
  for (const id of ['dlg_tablet_1', 'dlg_tablet_2', 'dlg_tablet_3', 'dlg_woods_stele_hint', 'dlg_ruins_plaque_hint']) {
    assert.equal(getDialogue(id)[0].portraitId, null, id);
  }
  for (const id of ['dlg_woods_spirit_solved', 'dlg_ruins_resonance_solved']) {
    const reward = getDialogue(id).at(-1);
    assert.notEqual(reward.speaker, '카이엔', `${id}: the reward line is not Kaien talking about himself`);
  }
});
