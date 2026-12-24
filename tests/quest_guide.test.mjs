// 의뢰 길 안내와 자동 이동.
// 출퇴근길에 짧게 하는 사람도 "어디로 가야 하지?"를 헤매지 않게, 맡은 의뢰의 장소를 가리키고
// 한 번 누르면 출구를 지나 그곳까지 걸어간다.
import test from 'node:test';
import assert from 'node:assert/strict';

import { SCENES, TILE_SIZE } from '../src/core/constants.mjs';
import { createInitialGameState } from '../src/core/contracts.mjs';
import { normalizeLoadedState } from '../src/core/progression.mjs';
import { getEnemyGroup } from '../src/data/enemies.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { QUESTS } from '../src/data/quests.mjs';
import { GameApp } from '../src/main.mjs';
import { MenuUI } from '../src/ui/menuUI.mjs';
import { QUEST_ACTION } from '../src/ui/panels/questPanel.mjs';
import {
  describeQuestPlace,
  findPortalToward,
  findRoute,
  getFieldObjective,
  getGuidePoint,
  getQuestObjective,
  getTrackedQuestId,
  setTrackedQuest,
} from '../src/world/objective.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

const ALL_OPEN = { introDone: true, ravenJoined: true, treantDefeated: true, mineKeyGiven: true, starMapFound: true, sanctumGateOpen: true };
const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function stateAt(mapId, tx, ty, flags = {}) {
  const s = createInitialGameState();
  s.world.mapId = mapId;
  s.world.x = tx * TILE_SIZE;
  s.world.y = ty * TILE_SIZE;
  Object.assign(s.flags, flags);
  return s;
}

function take(s, id) {
  s.quests.active[id] = true;
  s.quests.progress[id] = 0;
  setTrackedQuest(s, id);
}

test('every guild quest says where it is done, and every place in it exists and can be reached', () => {
  for (const quest of Object.values(QUESTS)) {
    const steps = list(quest.where);
    assert.ok(steps.length > 0, `${quest.id} has no place`);
    for (const step of steps) {
      assert.ok(step.text, `${quest.id}: a step without words`);
      const maps = list(step.maps);
      assert.ok(maps.length > 0, `${quest.id}: a step without maps`);
      for (const mapId of maps) {
        assert.ok(MAPS[mapId], `${quest.id}: unknown map ${mapId}`);
        assert.ok(findRoute('elmheart_town', mapId, { flags: ALL_OPEN }), `${quest.id}: ${mapId} cannot be reached from town`);
      }
      const inMaps = (key) => (id) => maps.some((m) => (MAPS[m][key] || []).some((e) => e.id === id));
      for (const id of list(step.nodes)) assert.ok(inMaps('nodes')(id) || inMaps('switches')(id), `${quest.id}: no ${id} in ${maps}`);
      if (step.trigger) assert.ok(inMaps('triggers')(step.trigger), `${quest.id}: no ${step.trigger}`);
      for (const enemyId of list(step.hunt)) {
        const roams = maps.some((m) => (MAPS[m].symbols || []).some((sym) => (getEnemyGroup(sym.groupId)?.members || []).some((mm) => mm.enemyId === enemyId)));
        assert.ok(roams, `${quest.id}: no ${enemyId} roams in ${maps}`);
      }
    }
  }
});

test('a tracked quest leads the needle; when it is done the needle points back to the guild master', () => {
  const s = stateAt('elmheart_town', 20, 20, ALL_OPEN);
  take(s, 'q_herb_gather');
  assert.equal(getTrackedQuestId(s), 'q_herb_gather');
  let guide = getGuidePoint(s);
  const exit = MAPS.elmheart_town.portals.find((p) => p.id === 'pt_town_to_road');
  assert.deepEqual([guide.x, guide.y, guide.viaPortal, guide.quest], [exit.x, exit.y, true, true]);
  assert.match(getFieldObjective(s).text, /달빛약초.*\(0\/2\)/);

  // 가도에 들어서면 약초 밭, 하나를 캐면 남은 하나
  s.world.mapId = 'windwhisper_road';
  s.world.x = 2 * TILE_SIZE;
  s.world.y = 10 * TILE_SIZE;
  guide = getGuidePoint(s);
  assert.deepEqual([guide.x, guide.y, guide.kind], [12, 6, 'node']);
  s.world.collectedNodes.node_herb_1 = true;
  s.inventory.key_moon_herb = 1;
  s.quests.progress.q_herb_gather = 1;
  guide = getGuidePoint(s);
  assert.deepEqual([guide.x, guide.y], [18, 7]);

  // 다 모았으면 길드장 그레그에게
  s.quests.progress.q_herb_gather = 2;
  s.inventory.key_moon_herb = 2;
  const goal = getQuestObjective(s, 'q_herb_gather');
  assert.equal(goal.report, true);
  assert.equal(goal.mapId, 'elmheart_town');
  assert.equal(getGuidePoint(s).toMapId, 'elmheart_town');

  // 보상을 받으면 안내가 저절로 이야기 목표로 돌아간다
  s.quests.active.q_herb_gather = false;
  s.quests.completed.q_herb_gather = true;
  assert.equal(getTrackedQuestId(s), null);
  assert.equal(getGuidePoint(s)?.quest, undefined);
});

test('quests with several steps move on as the world changes, and locked doors are not shown as a way', () => {
  const s = stateAt('elmheart_town', 20, 20, ALL_OPEN);
  take(s, 'q_mine_heart');
  assert.equal(getQuestObjective(s, 'q_mine_heart').mapId, 'old_mine');
  assert.match(getQuestObjective(s, 'q_mine_heart').text, /쇠문/);
  s.flags.mineDoorOpen = true;
  const golem = getQuestObjective(s, 'q_mine_heart');
  assert.equal(golem.mapId, 'old_mine_deep');
  assert.equal(golem.kind, 'zone');
  assert.ok(golem.zone.w > 1);

  // 숲에서 유적으로 가는 문은 수호목을 쓰러뜨려야 열린다
  const early = { flags: {} };
  assert.equal(findPortalToward('sylphid_woods', 'ashen_ruins', early), null);
  assert.ok(findPortalToward('sylphid_woods', 'ashen_ruins', { flags: { treantDefeated: true } }));
  assert.ok(findPortalToward('sylphid_woods', 'ashen_ruins'), 'without a state every door counts as a way');
});

test('when every spot is resting or every target has been beaten, the guide says why instead of going quiet', () => {
  const s = stateAt('old_mine', 18, 28, ALL_OPEN);
  take(s, 'q_iron_ore');
  s.stats.battlesWon = 10;
  s.world.nodeUses = Object.fromEntries(['ev_ore_1', 'ev_ore_2', 'ev_ore_3', 'ev_ore_4', 'ev_ore_5'].map((id) => [id, 10]));
  const ore = getQuestObjective(s, 'q_iron_ore');
  assert.equal(ore.waiting, true);
  assert.match(ore.waitText, /다시 캐자/);
  assert.ok(Number.isFinite(ore.x), 'still points at a vein');
  s.stats.battlesWon = 14;
  assert.equal(getQuestObjective(s, 'q_iron_ore').waiting, false);

  const road = stateAt('windwhisper_road', 2, 10, ALL_OPEN);
  take(road, 'q_slime_hunt');
  for (const sym of MAPS.windwhisper_road.symbols) road.world.defeatedSymbols[sym.id] = true;
  for (const sym of MAPS.moon_lake.symbols) road.world.defeatedSymbols[sym.id] = true;
  const slime = getQuestObjective(road, 'q_slime_hunt');
  assert.equal(slime.waiting, true);
  assert.match(slime.waitText, /다시 나타난다/);
});

test('the quest screen shows the place and the way there, and can switch the guide on and off', () => {
  const s = stateAt('elmheart_town', 20, 20, ALL_OPEN);
  const place = describeQuestPlace(s, QUESTS.q_ancient_tablets);
  assert.equal(place.mapName, MAPS.ashen_ruins.name);
  assert.deepEqual(place.route, ['elmheart_town', 'windwhisper_road', 'sylphid_woods', 'ashen_ruins'].map((id) => MAPS[id].name));

  s.quests.active.q_lost_lockbox = true;
  s.quests.progress.q_lost_lockbox = 0;
  const ui = new MenuUI(null);
  ui._setTab(4, s);
  const quests = ui.questIndex;
  ui._syncPauseButtons(s, null, {});
  const at = { x: QUEST_ACTION.x + 10, y: QUEST_ACTION.y + 10 };
  assert.ok(ui.buttons.hitTest(at.x, at.y), 'the guide button is there for a quest in progress');
  assert.equal(quests, ui.questIndex);
  ui.buttons.clickAt(at.x, at.y);
  assert.equal(getTrackedQuestId(s), 'q_lost_lockbox');
  ui._syncPauseButtons(s, null, {});
  ui.buttons.clickAt(at.x, at.y);
  assert.equal(getTrackedQuestId(s), null, 'pressing again goes back to the story goal');

  // 길드에서 맡으면 바로 그 의뢰로 안내한다
  ui._acceptOrClaimQuest(QUESTS.q_gold_slime, s, null);
  assert.equal(getTrackedQuestId(s), 'q_gold_slime');

  const canvas = createMockCanvas(1280, 720);
  assert.doesNotThrow(() => ui.renderPauseMenu?.(canvas.getContext('2d'), s, null, null));
});

test('saves keep the guided quest, and old saves without it simply follow the story', () => {
  const s = stateAt('elmheart_town', 20, 20, ALL_OPEN);
  take(s, 'q_red_mane');
  const back = normalizeLoadedState(JSON.parse(JSON.stringify(s)));
  assert.equal(getTrackedQuestId(back), 'q_red_mane');

  const old = JSON.parse(JSON.stringify(s));
  delete old.quests.tracked;
  const loaded = normalizeLoadedState(old);
  assert.equal(getTrackedQuestId(loaded), null);
  assert.equal(getGuidePoint(loaded)?.quest, undefined);

  // 지운 의뢰나 모르는 id는 무시한다
  loaded.quests.tracked = 'q_no_such_quest';
  assert.equal(getTrackedQuestId(loaded), null);
});

// ---------------------------------------------------------------------------
// 실제 게임으로 걸어 본다
// ---------------------------------------------------------------------------
function play(fn) {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(1280, 720), { seed: 3 });
    app.startNewGame({ skipIntro: true });
    app.dialogueUI.close?.();
    app.gameState.scene = SCENES.FIELD;
    Object.assign(app.gameState.flags, ALL_OPEN);
    fn(app);
  } finally {
    uninstallMockSurfaces();
  }
}

/** 이 지도들의 몬스터를 모두 쉬게 해 길에서 싸움이 나지 않게 한다. */
function quiet(app, ...mapIds) {
  const w = app.gameState.world;
  w.defeatedAt = w.defeatedAt || {};
  for (const id of mapIds) {
    for (const sym of MAPS[id].symbols || []) {
      w.defeatedSymbols[sym.id] = true;
      w.defeatedAt[sym.id] = app.gameState.playTimeSec || 0;
    }
  }
  app.worldEngine.resetForState(app.gameState);
}

function run(app, frames, until) {
  for (let i = 0; i < frames; i += 1) {
    app.step(1 / 60);
    if (until(app)) return i;
  }
  return -1;
}

test('one press walks out of town, across the road, and picks the moon herb', () => {
  play((app) => {
    const s = app.gameState;
    quiet(app, 'windwhisper_road');
    take(s, 'q_herb_gather');
    assert.equal(app.toggleGuideWalk(), true);
    assert.ok(app.guideWalk);
    const done = run(app, 60 * 90, (a) => a.gameState.scene !== SCENES.FIELD || !a.guideWalk);
    assert.ok(done >= 0, 'the walk should end');
    assert.equal(s.world.mapId, 'windwhisper_road', 'crossed into the road');
    assert.equal(s.scene, SCENES.DIALOGUE, 'reached the herb and looked at it');
    assert.ok(s.world.collectedNodes.node_herb_1 || s.world.collectedNodes.node_herb_2);
    assert.equal(app.guideWalk, null);
  });
});

test('the walk stops two steps before a boss waits, and never starts the fight by itself', () => {
  play((app) => {
    const s = app.gameState;
    app.worldEngine.initMap(s, 'mist_swamp', 'default');
    s.flags.swampLanternsLit = true;
    quiet(app, 'mist_swamp');
    take(s, 'q_swamp_hag');
    const zone = MAPS.mist_swamp.triggers.find((t) => t.id === 'trg_swamp_hag');
    assert.equal(app.toggleGuideWalk(), true);
    const done = run(app, 60 * 90, (a) => !a.guideWalk);
    assert.ok(done >= 0, 'the walk should end');
    assert.equal(s.scene, SCENES.FIELD, 'no fight, no talk');
    assert.ok(!s.flags.hagDefeated);
    const tx = Math.floor((s.world.x + TILE_SIZE / 2) / TILE_SIZE);
    const ty = Math.floor((s.world.y + TILE_SIZE / 2) / TILE_SIZE);
    const inside = tx >= zone.x && tx < zone.x + zone.w && ty >= zone.y && ty < zone.y + zone.h;
    assert.equal(inside, false);
    const gap = Math.max(zone.x - tx, tx - (zone.x + zone.w - 1), zone.y - ty, ty - (zone.y + zone.h - 1));
    assert.ok(gap <= 3, `stopped ${gap} tiles away`);
    assert.match(app.noticeText, /강한 적/);
  });
});

test('moving by hand, the G key and the objective plaque all control the walk', () => {
  play((app) => {
    const s = app.gameState;
    quiet(app, 'windwhisper_road');
    take(s, 'q_lost_lockbox');

    app.input.tapKey('KeyG');
    app.step(1 / 60);
    assert.ok(app.guideWalk, 'G starts the walk');
    run(app, 20, () => false);
    app.input.pressKey('ArrowLeft');
    app.step(1 / 60);
    app.input.releaseKey('ArrowLeft');
    app.step(1 / 60);
    assert.equal(app.guideWalk, null, 'moving by hand stops it');

    // 손가락으로 목표 상자를 누른다
    app.input.simulateClick(120, 60);
    app.step(1 / 60);
    assert.ok(app.guideWalk, 'tapping the plaque starts it');
    app.input.simulateClick(120, 60);
    app.step(1 / 60);
    assert.equal(app.guideWalk, null, 'tapping it again stops it');

    // 따라갈 곳이 없으면 걷지 않고 까닭을 알린다
    setTrackedQuest(s, null);
    Object.assign(s.flags, { cultCaptainDefeated: true, valenDefeated: true, postGame: false });
    assert.equal(app.toggleGuideWalk(), false);
    assert.match(app.noticeText, /따라갈 목표/);
  });
});
