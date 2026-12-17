import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TILE_SIZE,
  SAVE_SLOTS,
  QUEST_IDS,
  SCENES,
} from '../src/core/constants.mjs';
import { createInitialGameState } from '../src/core/contracts.mjs';
import { InputManager } from '../src/core/input.mjs';
import { SaveManager } from '../src/core/save.mjs';
import { getStarterParty, createRecruitHero } from '../src/data/heroes.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { WorldEngine } from '../src/world/worldEngine.mjs';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('WorldEngine smooth movement, corner-sliding collision, and caterpillar follower trail spacing', () => {
  const world = new WorldEngine();
  const state = createInitialGameState([
    ...getStarterParty(),
    createRecruitHero('raven', 3),
    createRecruitHero('aira', 5),
  ]);
  world.initMap(state, 'elmheart_town', 'default');
  assert.equal(state.world.trail.length, 12);

  // Move right in open cobble plaza long enough to record real caterpillar trail (> 3 * 14 = 42px)
  const input = new InputManager();
  const startX = state.world.x;
  input.pressKey('ArrowRight');
  for (let i = 0; i < 35; i += 1) {
    world.update(1 / 60, input, state);
  }
  input.releaseKey('ArrowRight');
  assert.ok(state.world.x > startX + 45);

  // Verify caterpillar follower positions exist for all 3 followers and maintain ~14px spacing
  const followers = world.getFollowerPositions(state);
  assert.equal(followers.length, 3);
  const pts = [{ x: state.world.x, y: state.world.y }, ...followers];
  for (let i = 1; i < pts.length; i += 1) {
    const dist = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    assert.ok(dist >= 12 && dist <= 16, `Expected ~14px spacing between follower ${i - 1} and ${i}, got ${dist}`);
  }

  // Corner-sliding: stand just below-left of fountain solid tiles (12..13, 9..10) and push diagonally
  state.world.x = 11 * TILE_SIZE;
  state.world.y = 11 * TILE_SIZE;
  const preSlideX = state.world.x;
  const preSlideY = state.world.y;
  input.pressKey('ArrowUp');
  input.pressKey('ArrowRight');
  for (let i = 0; i < 12; i += 1) {
    world.update(1 / 60, input, state);
  }
  input.releaseKey('ArrowUp');
  input.releaseKey('ArrowRight');
  assert.ok(state.world.x > preSlideX || state.world.y < preSlideY, 'Player should slide along obstacles');
});

test('WorldEngine symbol enemy patrol and preemptive/ambush detection', () => {
  const world = new WorldEngine();
  const state = createInitialGameState(getStarterParty());
  world.initMap(state, 'windwhisper_road', 'from_town');

  const symbols = world.getActiveSymbols(state);
  assert.equal(symbols.length, 3);
  const slimeSym = symbols.find((s) => s.id === 'sym_road_slime_1');
  assert.ok(slimeSym);

  // Patrol updates symbol position when player is far away
  state.world.x = 2 * TILE_SIZE;
  state.world.y = 10 * TILE_SIZE;
  const initialSymX = slimeSym.x;
  world.update(0.4, new InputManager(), state);
  assert.notEqual(slimeSym.x, initialSymX);

  // Direct advantage detection: preemptive (player behind enemy) & ambush (enemy behind player)
  slimeSym.dir = 'right';
  slimeSym.x = 10 * TILE_SIZE;
  slimeSym.y = 10 * TILE_SIZE;
  state.world.x = slimeSym.x - 16;
  state.world.y = slimeSym.y;
  state.world.dir = 'right';
  assert.equal(world._computeEncounterAdvantage(state, slimeSym), 'preemptive');

  state.world.x = slimeSym.x + 16;
  state.world.dir = 'right';
  assert.equal(world._computeEncounterAdvantage(state, slimeSym), 'ambush');

  // Sneaking up behind a symbol during world.update() must NOT trigger aggro flip and MUST yield 'preemptive'
  slimeSym.chasing = false;
  slimeSym.patrolIdx = 1; // patrolling right toward (11, 10)
  slimeSym.dir = 'right';
  slimeSym.x = 9 * TILE_SIZE;
  slimeSym.y = 10 * TILE_SIZE;
  state.world.x = slimeSym.x - 16;
  state.world.y = slimeSym.y;
  state.world.dir = 'right';
  let preemptiveEnc = null;
  world.update(0.016, new InputManager(), state, {
    onEncounter: (enc) => { preemptiveEnc = enc; },
  });
  assert.ok(preemptiveEnc);
  assert.equal(preemptiveEnc.advantage, 'preemptive');

  // Ambush via world.update() when enemy approaches player from behind
  slimeSym.chasing = false;
  slimeSym.dir = 'right';
  state.world.x = slimeSym.x + 16;
  state.world.dir = 'right';
  let encounter = null;
  world.update(0.016, new InputManager(), state, {
    onEncounter: (enc) => { encounter = enc; },
  });
  assert.ok(encounter);
  assert.equal(encounter.advantage, 'ambush');
  assert.equal(encounter.symbolId, 'sym_road_slime_1');
  assert.equal(encounter.groupId, 'grp_road_slimes');
  assert.equal(encounter.advantage, 'ambush');
});

test('WorldEngine interact(): chest, switch, herb, tablet, and heal-statue', () => {
  const world = new WorldEngine();
  const state = createInitialGameState(getStarterParty());

  // 1. Heal statue & chest in elmheart_town
  world.initMap(state, 'elmheart_town', 'default');
  state.party[0].hp = 10;
  state.party[0].mp = 1;
  state.world.x = 13 * TILE_SIZE;
  state.world.y = 13 * TILE_SIZE;
  state.world.dir = 'down'; // faces statue_town at (13, 14)
  let dlgTriggered = null;
  assert.equal(world.interact(state, { onDialogue: (id) => { dlgTriggered = id; } }), true);
  assert.equal(dlgTriggered, 'dlg_heal_statue');
  world.healParty(state);
  assert.equal(state.party[0].hp, state.party[0].maxHp);
  assert.equal(state.party[0].mp, state.party[0].maxMp);

  // Chest chest_town_1 at (25, 16)
  state.world.x = 24 * TILE_SIZE;
  state.world.y = 16 * TILE_SIZE;
  state.world.dir = 'right';
  const goldBefore = state.gold;
  const herbsBefore = state.inventory.it_herb_small || 0;
  let openedChest = null;
  assert.equal(world.interact(state, { onChestOpened: (c) => { openedChest = c; } }), true);
  assert.equal(openedChest.id, 'chest_town_1');
  assert.equal(state.world.openedChests.chest_town_1, true);
  assert.equal(state.gold, goldBefore + 80);
  assert.equal(state.inventory.it_herb_small, herbsBefore + 3);

  // 2. Herb in windwhisper_road
  world.initMap(state, 'windwhisper_road', 'from_town');
  state.world.x = 12 * TILE_SIZE;
  state.world.y = 5 * TILE_SIZE;
  state.world.dir = 'down'; // faces node_herb_1 at (12, 6)
  assert.equal(world.interact(state, {}), true);
  assert.equal(state.world.collectedNodes.node_herb_1, true);
  assert.equal(state.inventory.key_moon_herb, 1);

  // 3. Switch in sylphid_woods opens vine bridge
  world.initMap(state, 'sylphid_woods', 'from_road');
  const woodsMap = MAPS.sylphid_woods;
  assert.equal(world.isTileSolid(state, woodsMap, 16, 11), true);
  state.world.x = 6 * TILE_SIZE;
  state.world.y = 14 * TILE_SIZE;
  state.world.dir = 'up'; // faces sw_woods_vine at (6, 13)
  assert.equal(world.interact(state, {}), true);
  assert.equal(state.world.switches.sw_woods_vine, true);
  assert.equal(world.isTileSolid(state, woodsMap, 16, 11), false);

  // 4. Tablet in ashen_ruins
  world.initMap(state, 'ashen_ruins', 'from_woods');
  state.world.x = 17 * TILE_SIZE;
  state.world.y = 17 * TILE_SIZE;
  state.world.dir = 'up'; // faces node_tablet_1 at (17, 16)
  assert.equal(world.interact(state, {}), true);
  assert.equal(state.world.readTablets.node_tablet_1, true);
});

test('All 4 Guild Quests from accept to reward claim', () => {
  const world = new WorldEngine();
  const state = createInitialGameState(getStarterParty());

  for (const qid of QUEST_IDS) {
    assert.equal(world.acceptQuest(state, qid), true);
    assert.equal(state.quests.active[qid], true);
  }

  // q_slime_hunt: kill 3 slime_azure
  world.recordQuestKill(state, 'slime_azure', 2);
  assert.equal(world.canTurnInQuest(state, 'q_slime_hunt'), false);
  world.recordQuestKill(state, 'slime_azure', 1);
  assert.equal(world.canTurnInQuest(state, 'q_slime_hunt'), true);

  // q_herb_gather: collect 2 key_moon_herb via interact
  world.initMap(state, 'windwhisper_road', 'from_town');
  state.world.x = 12 * TILE_SIZE;
  state.world.y = 5 * TILE_SIZE;
  state.world.dir = 'down';
  world.interact(state, {});
  state.world.x = 18 * TILE_SIZE;
  state.world.y = 6 * TILE_SIZE;
  state.world.dir = 'down';
  world.interact(state, {});
  assert.equal(world.canTurnInQuest(state, 'q_herb_gather'), true);

  // q_lost_lockbox: collect key_merchant_lockbox via interact
  world.initMap(state, 'sylphid_woods', 'from_road');
  state.world.x = 26 * TILE_SIZE;
  state.world.y = 14 * TILE_SIZE;
  state.world.dir = 'up'; // faces node_lockbox at (26, 13)
  world.interact(state, {});
  assert.equal(world.canTurnInQuest(state, 'q_lost_lockbox'), true);

  // q_ancient_tablets: inspect all 3 tablets in ashen_ruins
  world.initMap(state, 'ashen_ruins', 'from_woods');
  for (const [tx, ty] of [[17, 17], [6, 15], [27, 15]]) {
    state.world.x = tx * TILE_SIZE;
    state.world.y = ty * TILE_SIZE;
    state.world.dir = 'up';
    world.interact(state, {});
  }
  assert.equal(world.canTurnInQuest(state, 'q_ancient_tablets'), true);

  // Claim all 4 quest rewards
  const goldBefore = state.gold;
  for (const qid of QUEST_IDS) {
    const reward = world.claimQuestReward(state, qid);
    assert.ok(reward);
    assert.equal(state.quests.completed[qid], true);
    assert.equal(state.quests.active[qid], false);
  }
  assert.ok(state.gold > goldBefore + 1400);
  assert.ok(state.inventory.eq_power_crest >= 1);
  assert.ok(state.inventory.eq_crimson_pendant >= 1);
  assert.equal(state.inventory.key_moon_herb, undefined);
  assert.equal(state.inventory.key_merchant_lockbox, undefined);
});

test('SaveManager save/load round-trip across slots', () => {
  const storage = createMemoryStorage();
  const saveMgr = new SaveManager(storage);
  assert.equal(saveMgr.hasAnySave(), false);

  const state = createInitialGameState([...getStarterParty(), createRecruitHero('raven', 4)]);
  state.scene = SCENES.MENU;
  state.gold = 777;
  state.world.mapId = 'sylphid_woods';
  state.flags.ravenJoined = true;

  for (const slot of [SAVE_SLOTS.AUTO, SAVE_SLOTS.SLOT_1, SAVE_SLOTS.SLOT_2, SAVE_SLOTS.SLOT_3]) {
    const saved = saveMgr.save(slot, state, '실피드 정령의 숲');
    assert.equal(saved.slotId, slot);
    assert.equal(saved.partyCount, 3);
    assert.equal(saved.state.scene, SCENES.FIELD);

    const loaded = saveMgr.load(slot);
    assert.ok(loaded);
    assert.equal(loaded.state.gold, 777);
    assert.equal(loaded.state.world.mapId, 'sylphid_woods');
    assert.equal(loaded.state.flags.ravenJoined, true);
    assert.equal(loaded.state.party.length, 3);
  }

  assert.equal(saveMgr.hasAnySave(), true);
  assert.equal(saveMgr.listSlots().filter((s) => s.meta !== null).length, 4);

  saveMgr.deleteSlot(SAVE_SLOTS.SLOT_2);
  assert.equal(saveMgr.load(SAVE_SLOTS.SLOT_2), null);
  assert.equal(saveMgr.listSlots().filter((s) => s.meta !== null).length, 3);
});
