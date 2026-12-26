// 전투 중간 저장. 아군 차례마다 전장을 따로 남기고, 다시 켜면 그 차례부터 잇는다.
// 같은 행동에는 같은 결과가 나와야 한다(난수 상태까지 남긴다).
import test from 'node:test';
import assert from 'node:assert/strict';

import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { captureBattle, isBattleSuspendPoint, restoreBattle, validateBattleSnapshot } from '../src/combat/battleSuspend.mjs';
import { SAVE_SLOTS, SCENES } from '../src/core/constants.mjs';
import { createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { SaveManager } from '../src/core/save.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { GameApp } from '../src/main.mjs';
import { MenuUI, describeSuspend, getContinueRows } from '../src/ui/menuUI.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

function memoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    _store: store,
  };
}

function party(level) {
  return ['kaien', 'seria', 'raven', 'aira'].map((id) => createHeroInstance(ALL_HERO_DEFS[id], level));
}

/** 자동 전투로 끝까지(또는 stop이 참일 때까지) 돌린다. */
function drive(engine, stop = null) {
  for (let guard = 0; guard < 2000; guard += 1) {
    if (engine.phase === 'VICTORY' || engine.phase === 'DEFEAT') return false;
    if (stop && stop(engine)) return true;
    if (engine.phase === 'PLAYER_COMMAND') {
      if (!engine.executeAutoHeroTurn({ animate: false })) engine.waitTurn();
    } else if (engine.phase === 'ENEMY_TURN') engine.stepEnemyTurn();
    else engine.advanceTurn();
  }
  return false;
}

/** 결과를 견줄 수 있게 한 줄로. 연출 값은 빼고 싸움에 쓰이는 값만. */
function view(engine) {
  return JSON.stringify({
    phase: engine.phase,
    turns: engine.turnsTaken,
    rng: engine.rng.state,
    units: engine.units.map((u) => [u.id, u.hp, u.mp, u.cp, u.col, u.row, u.actionGauge, u.phaseIndex ?? 0, (u.statuses || []).map((s) => `${s.id}${s.duration}`).join(','), u.casting?.skillId || '']),
    tactics: engine.tactics,
    killed: engine.enemiesKilled.map((u) => u.id),
    inventory: engine.gameState.inventory,
    terrain: [...engine.grid.terrain.entries()].sort(([a], [b]) => (a < b ? -1 : 1)),
  });
}

function withApp(fn, storage = memoryStorage()) {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(1280, 720), { storage, seed: 5 });
    return fn(app, storage);
  } finally {
    uninstallMockSurfaces();
  }
}

function newGame(app) {
  app.startNewGame({ skipIntro: true });
  app.dialogueUI.close?.();
  app.gameState.scene = SCENES.FIELD;
  Object.assign(app.gameState.flags, { introDone: true, ravenJoined: true, treantDefeated: true, mineKeyGiven: true });
}

/** 들판의 적과 부딪혀 첫 아군 차례까지 간다. 그 차례에 전투 중간 저장이 쓰인다. */
function fightToHeroTurn(app) {
  const s = app.gameState;
  app.worldEngine.initMap(s, 'windwhisper_road', 'default');
  const sym = MAPS.windwhisper_road.symbols[0];
  app._buildWorldCallbacks().onEncounter({ groupId: sym.groupId, symbolId: sym.id });
  app.battleEngine.skipIntro();
  for (let i = 0; i < 600 && !app.saveManager.hasSuspend(); i += 1) app.step(1 / 30);
  return sym;
}

// ---------------------------------------------------------------------------
// 엔진: 뜨고 되살리기
// ---------------------------------------------------------------------------
test('a battle saved at a hero turn and restored plays out exactly like the one that kept going', () => {
  const cases = [
    ['grp_woods_treant', 5], // 국면과 묘목 소환, 가시덤불
    ['grp_lake_queen', 7], // 국면 문턱
    ['grp_crypt_king', 10],
    ['grp_sanctum_valen', 11], // 심연의 수정과 2국면
  ];
  let compared = 0;
  for (const [groupId, level] of cases) {
    for (const k of [2, 6]) {
      const gs = createInitialGameState(party(level));
      Object.assign(gs.inventory, { it_herb_medium: 5, it_ether_small: 5 });
      const a = new BattleEngine(gs, groupId, { instant: true, rng: createRNG(31 * k + level) });
      let n = 0;
      if (!drive(a, (e) => isBattleSuspendPoint(e) && ++n >= k)) continue;

      const snap = JSON.parse(JSON.stringify(captureBattle(a)));
      const b = new BattleEngine(structuredClone(gs), groupId, { instant: true, resume: true, rng: createRNG(777) });
      restoreBattle(b, snap);
      assert.equal(view(b), view(a), `${groupId} #${k}: same board right after the restore`);

      drive(a);
      drive(b);
      assert.notEqual(a.phase, 'PLAYER_COMMAND');
      assert.equal(view(b), view(a), `${groupId} #${k}: same ending`);
      compared += 1;
    }
  }
  assert.ok(compared >= 6, `compared ${compared} battles`);
});

test('the saved board drops what only the screen uses and comes back standing still', () => {
  const gs = createInitialGameState(party(5));
  const a = new BattleEngine(gs, 'grp_woods_treant', { instant: true, rng: createRNG(4) });
  let n = 0;
  assert.ok(drive(a, (e) => isBattleSuspendPoint(e) && ++n >= 4));
  const snap = captureBattle(a);
  for (const u of snap.units) {
    for (const key of ['visualX', 'motionTrack', 'afterimages', 'script', 'displayHp']) assert.equal(key in u, false, `${u.id}.${key}`);
  }
  const b = new BattleEngine(structuredClone(gs), 'grp_woods_treant', { instant: true, resume: true, rng: createRNG(1) });
  restoreBattle(b, JSON.parse(JSON.stringify(snap)));
  const boss = b.units.find((u) => u.enemyId === 'boss_corrupted_treant');
  assert.ok(boss.script?.phases?.length, 'boss script linked again');
  for (const u of b.units) {
    assert.equal(u.visualX, u.col);
    assert.equal(u.displayHp, Math.max(0, u.hp));
    assert.equal(u.motionTrack, null);
  }
  assert.equal(b.phase, 'PLAYER_COMMAND');
  assert.equal(b.activeUnit.team, 'hero');
  assert.ok(b.reachableTiles.length > 0);
  assert.match(b.banner?.text || '', /전투 재개/);
});

test('only the very start of a hero turn is a save point', () => {
  const gs = createInitialGameState(party(5));
  const e = new BattleEngine(gs, 'grp_road_slimes', { instant: true, rng: createRNG(2) });
  assert.ok(drive(e, (x) => x.phase === 'PLAYER_COMMAND'));
  assert.equal(isBattleSuspendPoint(e), true);
  const reach = e.getReachableForActive().find((t) => t.col !== e.activeUnit.col || t.row !== e.activeUnit.row);
  assert.ok(reach);
  e.moveActiveUnit(reach.col, reach.row, { animate: false });
  assert.equal(isBattleSuspendPoint(e), false, 'after moving');
  assert.throws(() => captureBattle(e));
  e.undoMove();
  assert.equal(isBattleSuspendPoint(e), true, 'move taken back');
  e.phase = 'ANIMATING';
  assert.equal(isBattleSuspendPoint(e), false);
});

test('a snapshot that does not fit this build is refused and the engine is left alone', () => {
  const gs = createInitialGameState(party(5));
  const a = new BattleEngine(gs, 'grp_road_slimes', { instant: true, rng: createRNG(2) });
  drive(a, (x) => isBattleSuspendPoint(x));
  const good = JSON.parse(JSON.stringify(captureBattle(a)));
  assert.equal(validateBattleSnapshot(good), null);

  const bad = [
    { ...good, version: 99 },
    { ...good, units: good.units.map((u) => (u.team === 'enemy' ? { ...u, enemyId: 'no_such_enemy' } : u)) },
    { ...good, activeUnitId: good.units.find((u) => u.team === 'enemy').id },
    { ...good, units: [...good.units, good.units[0]] },
  ];
  for (const snap of bad) {
    const b = new BattleEngine(structuredClone(gs), 'grp_road_slimes', { instant: true, resume: true, rng: createRNG(1) });
    const before = b.units;
    assert.throws(() => restoreBattle(b, snap));
    assert.equal(b.units, before);
  }
  const other = new BattleEngine(structuredClone(gs), 'grp_woods_treant', { instant: true, resume: true, rng: createRNG(1) });
  assert.throws(() => restoreBattle(other, good), /group/);

  // 바위가 옮겨진 판: 서 있던 자리에 바위가 있으면 잇지 않는다
  const moved = new BattleEngine(structuredClone(gs), 'grp_road_slimes', { instant: true, resume: true, rng: createRNG(1) });
  const hero = good.units.find((u) => u.team === 'hero' && u.hp > 0);
  moved.grid.obstacles.add(`${hero.col},${hero.row}`);
  assert.throws(() => restoreBattle(moved, good), /tile/);
  const offBoard = { ...good, units: good.units.map((u) => (u.id === hero.id ? { ...u, col: 40 } : u)) };
  const fresh = new BattleEngine(structuredClone(gs), 'grp_road_slimes', { instant: true, resume: true, rng: createRNG(1) });
  assert.throws(() => restoreBattle(fresh, offBoard), /tile/);
});

// ---------------------------------------------------------------------------
// 게임: 언제 쓰고 언제 지우나
// ---------------------------------------------------------------------------
test('every hero turn writes the suspend save, once per turn, beside the four slots', () => {
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    const meta = app.saveManager.getSuspendSummary();
    assert.ok(meta, 'written on the first hero turn');
    assert.equal(meta.mapTitle, '바람결 가도');
    assert.ok(meta.groupName);
    assert.equal(meta.heroesTotal, app.battleEngine.getHeroes(false).length);
    assert.ok(meta.enemiesLeft > 0);
    // 저장 4칸은 그대로다
    assert.equal(app.saveManager.listSlots().filter((s) => s.meta).length, 1);

    const writes = [];
    const orig = app.saveManager.saveSuspend.bind(app.saveManager);
    app.saveManager.saveSuspend = (...args) => {
      writes.push(app.battleEngine.turnsTaken);
      return orig(...args);
    };
    for (let i = 0; i < 30; i += 1) app.step(1 / 30);
    assert.equal(writes.length, 0, 'not again while the same turn waits');

    // 이 차례를 넘기면 다음 아군 차례에 다시 쓴다
    const first = app.battleEngine.turnsTaken;
    app.battleEngine.waitTurn();
    for (let i = 0; i < 600 && writes.length === 0; i += 1) app.step(1 / 30);
    assert.equal(writes.length, 1, 'the next hero turn');
    assert.ok(writes[0] > first);
  });
});

test('closing the app mid-fight and choosing it on the title resumes that very turn', () => {
  const storage = memoryStorage();
  const saved = withApp((app) => {
    newGame(app);
    const sym = fightToHeroTurn(app);
    const e = app.battleEngine;
    e.activeUnit.hp = Math.max(1, e.activeUnit.hp - 7); // 지금 판의 상처
    e.setAutoBattle(true);
    app._suspendMark = null;
    app.step(1 / 60);
    return { sym, active: e.activeUnit.id, hp: e.activeUnit.hp, turns: e.turnsTaken, rng: app.rng.state, inv: { ...app.gameState.inventory } };
  }, storage);

  withApp((app) => {
    assert.equal(app.gameState.scene, SCENES.TITLE);
    const rows = getContinueRows(app.saveManager);
    assert.equal(rows[0].kind, 'suspend', 'top row of the continue window');
    assert.equal(app.resumeSuspendedBattle(), true);
    const e = app.battleEngine;
    assert.equal(app.gameState.scene, SCENES.BATTLE);
    assert.equal(e.phase, 'PLAYER_COMMAND');
    assert.equal(e.activeUnit.id, saved.active);
    assert.equal(e.activeUnit.hp, saved.hp);
    assert.equal(e.turnsTaken, saved.turns);
    assert.equal(app.rng.state, saved.rng, 'same dice');
    assert.deepEqual(app.gameState.inventory, saved.inv);
    assert.equal(app.battleContext.symbolId, saved.sym.id);
    assert.equal(e.bossIntro, null);
    assert.equal(e.autoBattle, false, 'waits for the player even if auto was on');
    // 이어 간 차례는 다시 쓰지 않는다
    const writes = [];
    const orig = app.saveManager.saveSuspend.bind(app.saveManager);
    app.saveManager.saveSuspend = (...args) => {
      writes.push(1);
      return orig(...args);
    };
    app.step(1 / 60);
    assert.equal(writes.length, 0);
    // 이기고 들판으로 돌아오면 그 자동 저장이 중간 저장을 지운다
    app._finalizeBattleVictory();
    assert.equal(app.saveManager.hasSuspend(), true, 'kept until the field save');
    app.step(1 / 60);
    assert.equal(app.saveManager.hasSuspend(), false);
    assert.equal(app.saveManager.load(SAVE_SLOTS.AUTO).state.world.defeatedSymbols[saved.sym.id], true);
  }, storage);
});

test('a resumed fight in the real game loop ends the same way as the one that never stopped', () => {
  const storage = memoryStorage();
  const run = (app) => {
    app.battleEngine.setAutoBattle(true);
    for (let i = 0; i < 20000 && app.battleEngine && !['VICTORY', 'DEFEAT'].includes(app.battleEngine.phase); i += 1) app.step(1 / 20);
    const e = app.battleEngine;
    return { phase: e.phase, units: e.units.map((u) => [u.id, u.hp, u.col, u.row]), rng: app.rng.state, killed: e.enemiesKilled.map((u) => u.id) };
  };
  let kept;
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    // 저장을 떠 둔 기록을 따로 두고, 이 판은 멈추지 않고 끝까지 간다
    const raw = storage.getItem('crimson_stigma_estellia_save_v1_battle_suspend');
    kept = run(app);
    storage.setItem('crimson_stigma_estellia_save_v1_battle_suspend', raw);
  }, storage);
  withApp((app) => {
    assert.equal(app.resumeSuspendedBattle(), true);
    const resumed = run(app);
    assert.ok(['VICTORY', 'DEFEAT'].includes(kept.phase), kept.phase);
    assert.deepEqual(resumed, kept);
  }, storage);
});

test('the suspend save goes away on defeat, on running, and when another save is chosen', () => {
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    assert.equal(app.saveManager.hasSuspend(), true);
    for (const u of app.battleEngine.getHeroes()) u.hp = 0;
    app.battleEngine.advanceTurn();
    assert.equal(app.battleEngine.phase, 'DEFEAT');
    app.step(1 / 60);
    assert.equal(app.saveManager.hasSuspend(), false, 'a lost fight is not kept');
  });
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    app._finalizeFlee([]);
    assert.equal(app.saveManager.hasSuspend(), false, 'ran away');
  });
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    app.gameState.scene = SCENES.TITLE;
    assert.equal(app.loadFromSlot(SAVE_SLOTS.AUTO), true);
    assert.equal(app.saveManager.hasSuspend(), false, 'picked the auto slot instead');
  });
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    app.startNewGame({ skipIntro: true });
    assert.equal(app.saveManager.hasSuspend(), false, 'new game');
  });
});

test('a broken suspend save falls back to the auto save taken just before the fight', () => {
  const storage = memoryStorage();
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    const raw = JSON.parse(storage.getItem('crimson_stigma_estellia_save_v1_battle_suspend'));
    raw.battle.units = raw.battle.units.map((u) => (u.team === 'enemy' ? { ...u, enemyId: 'gone_in_a_later_build' } : u));
    storage.setItem('crimson_stigma_estellia_save_v1_battle_suspend', JSON.stringify(raw));
  }, storage);
  withApp((app) => {
    assert.equal(app.saveManager.hasSuspend(), true);
    assert.equal(app.resumeSuspendedBattle(), true);
    assert.equal(app.gameState.scene, SCENES.FIELD);
    assert.equal(app.battleEngine, null);
    assert.equal(app.saveManager.hasSuspend(), false);
    assert.match(app.noticeText || '', /자동 저장/);
  }, storage);
});

test('bringing in a save backup forgets the fight that was paused on this device', () => {
  const storage = memoryStorage();
  withApp((app) => {
    newGame(app);
    fightToHeroTurn(app);
    const sm = app.saveManager;
    const backup = sm.exportBackup();
    sm.importBackup(JSON.parse(backup.text));
    assert.equal(sm.hasSuspend(), false);
  }, storage);
});

// ---------------------------------------------------------------------------
// 타이틀
// ---------------------------------------------------------------------------
test('the title continue window puts the paused fight on top and opens on it', () => {
  const sm = new SaveManager(memoryStorage());
  const state = createInitialGameState(party(3));
  sm.save(SAVE_SLOTS.AUTO, state, '바람결 가도');
  const e = new BattleEngine(state, 'grp_road_slimes', { instant: true, rng: createRNG(2) });
  drive(e, (x) => isBattleSuspendPoint(x));
  sm.saveSuspend({ state, battle: captureBattle(e), summary: { groupName: '슬라임 무리', heroesUp: 3, heroesTotal: 4, enemiesLeft: 2 }, mapTitle: '바람결 가도' }, new Date());

  const rows = getContinueRows(sm);
  assert.equal(rows.length, 5);
  assert.deepEqual(rows.map((r) => r.kind), ['suspend', 'slot', 'slot', 'slot', 'slot']);
  assert.match(describeSuspend(rows[0].meta), /^바람결 가도 · 아군 3\/4 · 적 2 남음 · 오늘 \d\d:\d\d 멈춤$/);

  const ui = new MenuUI();
  const calls = [];
  const callbacks = { onResumeBattle: () => calls.push('resume'), onLoadGame: (id) => calls.push(id) };
  ui._triggerTitleAction('continue', sm, callbacks);
  assert.equal(ui.titleModal, 'continue');
  assert.equal(ui.continueIndex, 0);
  ui._chooseContinueRow(rows[0], callbacks);
  ui._chooseContinueRow(rows[1], callbacks);
  assert.deepEqual(calls, ['resume', 'auto']);

  // 저장 4칸이 비었어도 멈춘 전투가 있으면 [이어하기]를 고를 수 있다
  sm.deleteSlot(SAVE_SLOTS.AUTO);
  sm._summaryCache.clear();
  sm.saveSuspend({ state, battle: captureBattle(e), summary: {} });
  const ui2 = new MenuUI();
  ui2._triggerTitleAction('continue', sm, callbacks);
  assert.equal(ui2.titleModal, 'continue');
});

test('writing the auto slot clears the suspend save; manual slots leave it alone', () => {
  const sm = new SaveManager(memoryStorage());
  const state = createInitialGameState(party(3));
  const e = new BattleEngine(state, 'grp_road_slimes', { instant: true, rng: createRNG(2) });
  drive(e, (x) => isBattleSuspendPoint(x));
  sm.saveSuspend({ state, battle: captureBattle(e) });
  sm.save(SAVE_SLOTS.SLOT_2, state, 'x');
  assert.equal(sm.hasSuspend(), true);
  sm.save(SAVE_SLOTS.AUTO, state, 'x');
  assert.equal(sm.hasSuspend(), false);
});
