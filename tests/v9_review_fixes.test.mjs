/** v9 검토에서 나온 지적: 회복량, 유령 위험 칸, 전투 도구, 첫 오의, 손가락 조작 안내, 대사. */
import test from 'node:test';
import assert from 'node:assert/strict';

import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { DISPLAY_HEIGHT, DISPLAY_WIDTH, SCENES } from '../src/core/constants.mjs';
import { computeHeroTotalStats, createHeroInstance, createInitialGameState, nextLevelXp } from '../src/core/contracts.mjs';
import { applyHeroXp, ensureBlessings, fillHeroVitals } from '../src/core/progression.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { DIALOGUES } from '../src/data/dialogues.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { getUltimate } from '../src/data/ultimates.mjs';
import { GameApp } from '../src/main.mjs';
import { BattleUI } from '../src/ui/battleUI.mjs';
import { setTouchUi } from '../src/ui/uiTheme.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

const makeState = (ids, level = 1) => createInitialGameState(ids.map((id) => createHeroInstance(ALL_HERO_DEFS[id], level)));

function startBattle(groupId, { state = makeState(['kaien', 'seria'], 2), difficulty = 'normal' } = {}) {
  state.options.difficulty = difficulty;
  const engine = new BattleEngine(state, groupId, { rng: createRNG(7), instant: true });
  engine.skipIntro();
  return { state, engine, kaien: engine.units.find((u) => u.sourceId === 'kaien') };
}

/** 화면에 그려지는 글을 모은다. */
function collectText(ctx, draw) {
  const seen = [];
  const original = ctx.fillText;
  ctx.fillText = (text, ...rest) => {
    seen.push(String(text));
    return original.call(ctx, text, ...rest);
  };
  try {
    draw();
  } finally {
    ctx.fillText = original;
  }
  return seen;
}

test('v9 review: growing stronger never lowers HP or MP that came from gear', () => {
  const hero = createHeroInstance(ALL_HERO_DEFS.kaien, 1);
  fillHeroVitals(hero);
  assert.ok(hero.hp > hero.maxHp, 'the starting armor should add HP, or this test proves nothing');
  const before = hero.hp;
  assert.equal(applyHeroXp(hero, nextLevelXp(1)), 1);
  assert.ok(hero.hp > before);
  assert.equal(hero.hp, computeHeroTotalStats(hero, ITEMS).maxHp);

  const blessed = createHeroInstance(ALL_HERO_DEFS.seria, 3);
  fillHeroVitals(blessed);
  assert.equal(ensureBlessings(blessed, { woodsSpiritPuzzleSolved: true }), true);
  const cap = computeHeroTotalStats(blessed, ITEMS);
  assert.deepEqual([blessed.hp, blessed.mp], [cap.maxHp, cap.maxMp]);
});

test('v9 review: Valen’s second form leaves no marked tiles from the cast it interrupted', () => {
  const { engine } = startBattle('grp_sanctum_valen', { state: makeState(['kaien', 'seria', 'raven', 'aira'], 11) });
  const valen = engine.units.find((u) => u.isBoss);
  engine._beginCast(valen, { kind: 'script', skillId: 'sk_abyssal_nova', tiles: [{ col: 1, row: 1 }, { col: 2, row: 1 }], poise: 50 });
  assert.equal(engine.telegraphedTiles.length, 2);
  engine._triggerValenPhase2(valen);
  assert.equal(valen.casting, null);
  assert.deepEqual(engine.telegraphedTiles, []);
});

test('v9 review: the battle item list offers only what can be used in battle', () => {
  const { state, engine } = startBattle('grp_road_slimes');
  Object.assign(state.inventory, { it_return_feather: 2, it_herb_small: 3, it_spirit_tonic: 1 });
  const ids = new BattleUI()._getBattleItems(engine).map((i) => i.id);
  assert.ok(ids.includes('it_herb_small') && ids.includes('it_spirit_tonic'));
  assert.ok(!ids.includes('it_return_feather'));
  assert.ok(ids.every((id) => engine.canUseItem(id)));
});

test('v9 review: the first ambush hands Kaien one ultimate and explains it until it is used', () => {
  const { state, engine, kaien } = startBattle('grp_road_ambush');
  assert.ok(kaien.cp >= 100);
  assert.equal(engine.coach.unitId, kaien.id);

  const canvas = createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
  const ui = new BattleUI();
  const hint = () => collectText(canvas.getContext('2d'), () => ui._renderCoach(canvas.getContext('2d'), engine, 0)).join(' ');
  const foe = engine.units.find((u) => u.team === 'enemy');
  Object.assign(kaien, { col: 1, row: foe.row, hasMoved: false, hasActed: false });
  for (const u of engine.units) if (u.team === 'enemy' && u !== foe) u.hp = 0;
  Object.assign(foe, { col: 8 });
  engine.activeUnit = kaien;
  engine.phase = 'PLAYER_COMMAND';
  assert.match(hint(), /먼저 \[이동\]/);
  kaien.col = 7;
  kaien.hasMoved = true;
  assert.match(hint(), /\[필살기\]를 골라/);

  assert.equal(engine.executeSkill(kaien.ultId, foe.col, foe.row, { animate: false }), true);
  assert.equal(engine.coach, null);
  assert.equal(state.flags.stigmaAwakened, true);

  // 한 번 써 본 뒤에는 다시 도와주지 않고, 악몽에서는 처음부터 도와주지 않는다
  assert.equal(startBattle('grp_road_ambush', { state }).engine.coach, null);
  assert.equal(startBattle('grp_road_ambush', { difficulty: 'nightmare' }).engine.coach, null);
  assert.equal(startBattle('grp_road_slimes').engine.coach, null);
});

test('v9 review: Raven fights in the first ambush, joins for good only after the win, and a retry keeps him', () => {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT), { seed: 11 });
    app.startNewGame({ skipIntro: true });
    app.startBattle('grp_road_ambush');
    const state = app.gameState;
    const raven = () => app.battleEngine.units.filter((u) => u.sourceId === 'raven');
    assert.equal(raven().length, 1);
    assert.equal(raven()[0].hp, raven()[0].maxHp);
    assert.equal(state.flags.ravenJoined, false);

    app.battleEngine.retryBattle();
    assert.equal(raven().length, 1);
    assert.deepEqual(state.party.map((h) => h.id), ['kaien', 'seria', 'raven']);

    app._handleDialogueAction({ type: 'recruit', heroId: 'raven', level: 3 });
    assert.equal(state.flags.ravenJoined, true);
    const joined = state.party.filter((h) => h.id === 'raven');
    assert.equal(joined.length, 1);
    assert.equal('guest' in joined[0], false);
    assert.match(app.noticeText, /레이븐/);

    // 다른 싸움에는 손님이 오지 않고, 이미 일행이면 두 번 들어오지 않는다
    app.startBattle('grp_road_ambush');
    assert.equal(state.party.length, 3);
    app.startNewGame({ skipIntro: true });
    app.startBattle('grp_road_slimes');
    assert.equal(app.gameState.party.length, 2);
  } finally {
    uninstallMockSurfaces();
  }
});

test('v9 review: keyboard hints disappear while playing by touch, and come back after', () => {
  installMockSurfaces();
  try {
    const canvas = createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    const ctx = canvas.getContext('2d');
    const app = new GameApp(canvas, { seed: 5 });
    const keyHint = /\((Esc|M|F|Enter)|\[[C-Z]\]$|Shift|WASD|클릭|Q\s?\/\s?E|^[FR]: /;

    const everyScreen = () => {
      const all = [];
      const shoot = () => all.push(...collectText(ctx, () => app.render()));
      app.gameState.scene = SCENES.TITLE;
      for (const modal of [null, 'difficulty', 'controls']) {
        app.menuUI.titleModal = modal;
        shoot();
      }
      app.menuUI.titleModal = null;
      app.startNewGame({ skipIntro: true });
      app.menuUI.showMinimap = true;
      all.push(...collectText(ctx, () => app.menuUI.renderFieldHud(ctx, app.worldEngine, app.gameState, 0)));
      app._openMenu();
      for (let tab = 0; tab < 8; tab += 1) {
        app.menuUI.tabIndex = tab;
        shoot();
      }
      app.startBattle('grp_road_slimes');
      app.battleEngine.skipIntro();
      for (let i = 0; i < 600 && app.battleEngine.phase !== 'PLAYER_COMMAND'; i += 1) app.step(1 / 30);
      setTouchUi(touch);
      shoot();
      app.battleEngine.beginMoveSelect?.();
      shoot();
      return all;
    };

    let touch = true;
    setTouchUi(true);
    assert.deepEqual(everyScreen().filter((t) => keyHint.test(t)), []);
    touch = false;
    setTouchUi(false);
    const desktop = everyScreen().join('\n');
    for (const want of ['닫기 (Esc)', '추천 장비 입기 (F)', '[Q]', 'WASD']) assert.ok(desktop.includes(want), `desktop should show ${want}`);
  } finally {
    setTouchUi(false);
    uninstallMockSurfaces();
  }
});

test('v9 review: townsfolk talk like people, and Mongle keeps his own color', () => {
  for (const [id, steps] of Object.entries(DIALOGUES)) {
    for (const step of Array.isArray(steps) ? steps : []) {
      assert.doesNotMatch(step.text || '', /Shift|Esc|Enter|PREEMPTIVE|AMBUSH/, `${id} should not explain the keyboard`);
    }
  }
  assert.equal(getUltimate('ult_royal_bounce').tone, 'rose');
});

test('v9 review: a melee hit draws in the ally standing beside the same foe, weaker than a true pincer', async () => {
  const { createBattleGrid, findPincerPartner, findSurroundPartner } = await import('../src/combat/grid.mjs');
  const { engine, kaien } = startBattle('grp_road_slimes', { state: makeState(['kaien', 'marco', 'seria'], 6) });
  const marco = engine.units.find((u) => u.sourceId === 'marco');
  const [foe, other] = engine.units.filter((u) => u.team === 'enemy');
  const place = (u, col, row, dir = u.dir) => Object.assign(u, { col, row, visualX: col, visualY: row, dir, statuses: [], defending: false, turnBonus: null });
  for (const u of engine.units) if (![kaien, marco, foe, other].includes(u)) Object.assign(u, { hp: 0, alive: false });
  engine.grid = createBattleGrid([], []);
  place(kaien, 4, 2, 'right');
  place(marco, 5, 3, 'up');
  place(foe, 5, 2, 'left');
  place(other, 9, 5);
  Object.assign(foe, { hp: 900, maxHp: 900, eva: 0 });

  assert.equal(findPincerPartner(kaien, foe, engine.units), null, 'Marco stands beside the foe, not across from Kaien');
  assert.equal(findSurroundPartner(kaien, foe, engine.units), marco);
  const forecast = engine._computeStrikePreview(kaien, foe);
  assert.equal(forecast.pincer.unit, marco);
  assert.equal(forecast.pincer.surround, true);
  const across = engine._getPincerDamage(marco, foe, kaien);
  assert.ok(forecast.pincer.amount < across && forecast.pincer.amount >= Math.floor(across * 0.55), 'beside is weaker than across');

  // 적끼리는 곁에 서 있어도 따라 치지 않는다. 동료의 협공은 같은 힘의 적보다 세다
  place(other, 4, 3);
  assert.equal(engine._findFollowupPartner(other, kaien), null);
  assert.ok(engine._getPincerDamage(marco, foe) > engine._getPincerDamage({ ...marco, team: 'enemy' }, foe));

  place(other, 9, 5);
  engine.activeUnit = kaien;
  engine.phase = 'PLAYER_COMMAND';
  engine.executeAttack(foe.col, foe.row);
  assert.equal(engine.tactics.pincers, 1);
  assert.ok(engine.battleLog.some((line) => line.includes('곁에서 거든다')));
});

test('v9 review: wearing the recommended gear says which special effects came and went', async () => {
  const { diffGearFx, summarizeGearFx } = await import('../src/ui/gearView.mjs');
  const { describeFx } = await import('../src/data/equipment.mjs');
  const withFx = Object.values(ITEMS).filter((d) => d.type === 'equipment' && d.slot === 'weapon' && d.fx && describeFx(d.fx).length);
  const [a, b] = [withFx[0], withFx.find((d) => JSON.stringify(describeFx(d.fx)) !== JSON.stringify(describeFx(withFx[0].fx)))];
  assert.ok(a && b, 'two weapons with different effects');

  const put = diffGearFx({}, { weapon: a.id });
  assert.deepEqual(put.lost, []);
  for (const line of describeFx(a.fx)) assert.ok(put.gained.includes(line), line);
  const swap = diffGearFx({ weapon: a.id }, { weapon: b.id });
  assert.ok(swap.gained.length > 0 || swap.lost.length > 0);
  assert.deepEqual(diffGearFx({ weapon: a.id }, { weapon: a.id }), { gained: [], lost: [] });

  assert.equal(summarizeGearFx({ gained: [], lost: [] }), '');
  assert.equal(summarizeGearFx({ gained: ['가', '나', '다', '라'], lost: ['마'] }), '새 효과: 가, 나 외 2  ·  빠진 효과: 마');
});
