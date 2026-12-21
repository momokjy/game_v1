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

  assert.equal(engine.executeSkill(kaien.sCraftId, foe.col, foe.row, { animate: false }), true);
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
  assert.equal(getUltimate('sc_royal_bounce').tone, 'rose');
});
