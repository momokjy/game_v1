/** v9 세계: 갈래길·마을·사건·동료 영입이 끝까지 이어지는지 확인한다. */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialGameState } from '../src/core/contracts.mjs';
import { applyEffects } from '../src/core/effects.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { SCENES, TILE_SIZE } from '../src/core/constants.mjs';
import { CAMP_TALKS } from '../src/data/campTalks.mjs';
import { COMPANION_DEFS } from '../src/data/companions.mjs';
import { DIALOGUES } from '../src/data/dialogues.mjs';
import { ENEMIES, getEnemyGroup } from '../src/data/enemies.mjs';
import { EVENTS, TOWER_FIRST_PRIZES, buildEvent, towerFloorReward } from '../src/data/events.mjs';
import { createRecruitHero, getStarterParty } from '../src/data/heroes.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { QUESTS, getQuestProgress } from '../src/data/quests.mjs';
import { fixJosa } from '../src/core/korean.mjs';
import { SYMBOL_RESPAWN_SEC, WorldEngine } from '../src/world/worldEngine.mjs';
import { GameApp } from '../src/main.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

const COMPANIONS = Object.keys(COMPANION_DEFS);

function makeState(partyIds = ['seria'], flags = {}, inventory = {}) {
  const state = createInitialGameState(getStarterParty().slice(0, 1));
  for (const id of partyIds) state.party.push(createRecruitHero(id, 5));
  state.gold = 2000;
  Object.assign(state.flags, flags);
  Object.assign(state.inventory, inventory);
  return state;
}

const ctxFor = (state, seed, node = null) => ({ rng: createRNG(seed), node: node || { id: 'n_test', name: '시험', rich: seed % 2 === 0 }, bondLevel: () => 5, defaultLines: DIALOGUES.dlg_npc_guard, defaultDialogueId: 'dlg_npc_guard' });

function checkEffects(list, where) {
  for (const e of list) {
    if (e.item) assert.ok(ITEMS[e.item], `${where}: item ${e.item}`);
    if (e.take) assert.ok(ITEMS[e.take], `${where}: take ${e.take}`);
    if (e.battle) assert.ok(getEnemyGroup(e.battle)?.members.every((m) => ENEMIES[m.enemyId]), `${where}: battle ${e.battle}`);
    if (e.after) assert.ok(EVENTS[e.after], `${where}: after ${e.after}`);
    if (e.recruit) assert.ok(createRecruitHero(e.recruit, 1), `${where}: recruit ${e.recruit}`);
  }
}

/** 대화 나무의 모든 가지를 걷는다. */
function walk(steps, where, seen = { steps: 0, choices: 0 }, depth = 0) {
  assert.ok(depth < 14, `${where}: too deep`);
  assert.ok(Array.isArray(steps) && steps.length > 0, `${where}: empty`);
  for (const s of steps) {
    seen.steps += 1;
    assert.ok(typeof s.text === 'string' && s.text.length > 0 && !/undefined|NaN|null/.test(s.text), `${where}: text "${s.text}"`);
    assert.ok(s.speaker, `${where}: speaker`);
    for (const a of [s.action, s.onEnter]) if (a?.type === 'effects') checkEffects(a.list, where);
    if (s.choices) {
      assert.ok(s.choices.length >= 1 && s.choices.length <= 7, `${where}: ${s.choices.length} choices`);
      assert.ok(s.choices.some((c) => !c.disabled), `${where}: every choice is disabled`);
      for (const c of s.choices) {
        seen.choices += 1;
        assert.ok(c.label && !/undefined|NaN/.test(c.label), `${where}: label ${c.label}`);
        if (c.action?.type === 'effects') checkEffects(c.action.list, where);
        if (c.nextDialogueId) walk(typeof c.nextDialogueId === 'string' ? DIALOGUES[c.nextDialogueId] : c.nextDialogueId, where, seen, depth + 1);
      }
    }
  }
  return seen;
}

test('v9 events: every branch of every event is complete, whoever is in the party', () => {
  const parties = [['seria'], ['seria', 'raven', 'aira'], ['garret', 'mongle', 'ellen'], ['bron', 'marco', 'ellen']];
  const worlds = [
    [{}, {}],
    [{ ravenJoined: true }, { mat_slime_jelly: 3 }],
    [{ ravenJoined: true, ellenAsked: true, mineKeyGiven: true, garretMet: true, garretDebt: 120 }, { key_mine_key: 1, key_song_sheet: 1, key_pudding: 1 }],
    [{ ravenJoined: true, ellenAsked: true, mineKeyGiven: true, golemDefeated: true, garretMet: true, garretBeaten: true, garretDebt: 120, riddles: 3, starMapFound: true }, { key_old_locket: 1 }],
    [{ ravenJoined: true, marcoJoined: true, ellenJoined: true, bronJoined: true, garretJoined: true, mongleJoined: true, riddles: 5, lakeQueenDefeated: true, treantDefeated: true }, {}],
  ];
  const opened = new Set();
  let choices = 0;
  for (const party of parties) {
    for (const [flags, inv] of worlds) {
      for (let seed = 1; seed <= 12; seed += 1) {
        for (const id of Object.keys(EVENTS)) {
          const state = makeState(party, flags, inv);
          if (id === 'tower_next') state.world.tower = { best: seed, floor: seed * 2, pot: { gold: 10, items: {} } };
          const steps = buildEvent(id, state, ctxFor(state, seed));
          if (!steps) continue;
          opened.add(id);
          choices += walk(steps, `${id}/${party}/${seed}`).choices;
        }
      }
    }
  }
  assert.deepEqual([...opened].sort(), Object.keys(EVENTS).sort());
  assert.ok(choices > 2000);
});

test('v9 events: every event and trigger placed on a map exists, and every map is reachable from town', () => {
  for (const map of Object.values(MAPS)) {
    for (const ent of [...map.npcs, ...map.nodes, ...map.triggers]) if (ent.eventId) assert.ok(EVENTS[ent.eventId], `${map.id}/${ent.id}: ${ent.eventId}`);
    for (const sym of map.symbols) assert.ok(getEnemyGroup(sym.groupId), `${map.id}/${sym.id}`);
    for (const p of map.portals) assert.ok(MAPS[p.targetMap].portals.some((q) => q.targetMap === map.id), `${map.id} -> ${p.targetMap} is one-way`);
  }
  const seen = new Set(['elmheart_town']);
  const queue = ['elmheart_town'];
  while (queue.length) for (const p of MAPS[queue.shift()].portals) if (!seen.has(p.targetMap)) { seen.add(p.targetMap); queue.push(p.targetMap); }
  assert.equal(seen.size, Object.keys(MAPS).length);
});

test('v9 events: choices pay their price, and nothing can be taken twice', () => {
  const state = makeState(['seria', 'mongle']);
  const before = state.gold;
  const res = applyEffects(state, [{ gold: -200 }, { item: 'it_elixir', qty: 2 }, { hurt: 0.5 }, { doneNode: 'x' }, { flag: 'f1' }, { bond: 'all', amount: 45 }]);
  assert.equal(state.gold, before - 200);
  assert.equal(state.inventory.it_elixir, 2);
  assert.equal(state.world.collectedNodes.x, true);
  assert.equal(state.flags.f1, true);
  assert.equal(res.loot.length, 1);
  assert.ok(res.bondUps.some((b) => b.heroId === 'seria' && b.level === 2));
  assert.ok(state.party.every((h) => h.hp >= 1));
  applyEffects(state, [{ hurt: 5 }]);
  assert.ok(state.party.every((h) => h.hp === 1), 'an event never kills');
  applyEffects(state, [{ rest: 1 }]);
  assert.ok(state.party.every((h) => h.hp >= h.maxHp));
  applyEffects(state, [{ gold: -99999 }]);
  assert.equal(state.gold, 0);
  applyEffects(state, [{ take: 'it_elixir', qty: 2 }]);
  assert.equal(state.inventory.it_elixir, undefined);
});

test('v9 camp: each companion has three stories that open with the bond and are told once', () => {
  for (const id of ['seria', 'raven', 'aira', ...COMPANIONS]) assert.equal(CAMP_TALKS[id].length, 3, id);
  const state = makeState(['raven']);
  const open = (level) => buildEvent('hearth_talk', state, { ...ctxFor(state, 3), bondLevel: () => level })[0].choices[0];
  assert.match(open(1).label, /새 이야기/);
  applyEffects(state, [{ campTalk: 'raven' }]);
  assert.doesNotMatch(open(1).label, /새 이야기/, 'the next story waits for a deeper bond');
  assert.match(open(2).label, /새 이야기/);
});

test('v9 tower: rewards grow, milestones are real gear, and floors scale without end', () => {
  for (const [floor, id] of Object.entries(TOWER_FIRST_PRIZES)) assert.equal(ITEMS[id]?.type, 'equipment', `${floor}: ${id}`);
  for (let f = 1; f < 60; f += 1) {
    const r = towerFloorReward(f);
    assert.ok(r.gold > 0 && Object.keys(r.items).every((i) => ITEMS[i]));
    const g = getEnemyGroup(`grp_tower_${f}`);
    assert.ok(g.members.length > 0 && g.targetLevel >= 5);
    assert.equal(g.isBoss, f % 5 === 0);
  }
});

test('v9 world: flag gates open, sequence puzzles reset on a wrong step, monsters return after a while', () => {
  const world = new WorldEngine();
  const state = makeState();
  const notices = [];
  const cb = { onNotice: (t) => notices.push(t), onDialogue: () => {}, onSwitchFlipped: () => {} };
  const swamp = world.initMap(state, 'mist_swamp', 'default');
  assert.equal(world.isTileSolid(state, swamp, 10, 7), true);
  const order = [...swamp.switches].sort((a, b) => a.puzzleOrder - b.puzzleOrder);
  world._interactSwitch(state, swamp, order[0], cb);
  world._interactSwitch(state, swamp, order[2], cb);
  assert.equal(order.some((s) => state.world.switches[s.id]), false, 'a wrong lantern puts them all out');
  for (const sw of order) world._interactSwitch(state, swamp, sw, cb);
  assert.equal(state.flags.swampLanternsLit, true);
  assert.equal(world.isTileSolid(state, swamp, 10, 7), false);

  state.world.defeatedSymbols.sym_swamp_1 = true;
  state.world.defeatedAt = { sym_swamp_1: 100 };
  state.playTimeSec = 100 + SYMBOL_RESPAWN_SEC - 5;
  world.initMap(state, 'mist_swamp', 'default');
  assert.equal(world.symbolStates.has('sym_swamp_1'), false);
  state.playTimeSec += 10;
  world.initMap(state, 'mist_swamp', 'default');
  assert.equal(world.symbolStates.has('sym_swamp_1'), true);

  world.initMap(state, 'liberne_harbor', 'default');
  assert.equal(state.world.lastTown, 'liberne_harbor');
  world.initMap(state, 'lib_home', 'default');
  assert.equal(state.world.lastTown, 'liberne_harbor', 'houses are not towns');
});

test('v9 quests: every requirement can be met, and bag, flag and tower quests count what is true now', () => {
  const placed = new Set(Object.values(MAPS).flatMap((m) => [...m.symbols, ...m.triggers]).map((e) => getEnemyGroup(e.groupId)).filter(Boolean).flatMap((g) => g.members.map((m) => m.enemyId)));
  const setFlags = new Set(Object.values(MAPS).flatMap((m) => m.triggers.map((t) => t.onceFlag)));
  for (const q of Object.values(QUESTS)) {
    if (q.type === 'kill') assert.ok(placed.has(q.targetId), `${q.id}: ${q.targetId} never appears`);
    if (q.type === 'flag') assert.ok(setFlags.has(q.flag) || q.flag === 'alphaDefeated', `${q.id}: ${q.flag}`);
  }
  const world = new WorldEngine();
  const state = makeState(['seria'], { golemDefeated: true, mineKeyGiven: true }, { mat_iron_ore: 7 });
  world.acceptQuest(state, 'q_iron_ore');
  assert.equal(world.canTurnInQuest(state, 'q_iron_ore'), true);
  state.inventory.mat_iron_ore = 2;
  assert.equal(world.canTurnInQuest(state, 'q_iron_ore'), false, 'ore that was spent no longer counts');
  state.inventory.mat_iron_ore = 7;
  world.claimQuestReward(state, 'q_iron_ore');
  assert.equal(state.inventory.mat_iron_ore, 1);
  world.acceptQuest(state, 'q_mine_heart');
  assert.equal(world.canTurnInQuest(state, 'q_mine_heart'), true, 'a deed already done can be reported');
  state.world.tower = { best: 4, floor: 0, pot: { gold: 0, items: {} } };
  assert.equal(getQuestProgress(state, 'q_tower_ten'), 4);
});

test('v9 text: particles follow the final consonant', () => {
  assert.equal(fixJosa('카이엔이(가) 약초을(를) 썼다'), '카이엔이 약초를 썼다');
  assert.equal(fixJosa('세리아은(는) 검을(를)'), '세리아는 검을');
  assert.equal(fixJosa('【심연의 파동】을(를) 몽글이와(과)'), '【심연의 파동】을 몽글이와');
  assert.equal(fixJosa('강철검 +3을(를) 물(으)로 벽(으)로 바다(으)로'), '강철검 +3을 물로 벽으로 바다로');
});

// ---------------------------------------------------------------------------
// 실제 게임으로 동료 다섯을 모두 만나 본다
// ---------------------------------------------------------------------------
function play(fn) {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(1280, 720));
    app.startNewGame({ skipIntro: true });
    fn(app);
  } finally {
    uninstallMockSurfaces();
  }
}

/** 대화를 끝까지 넘긴다. picks에 적힌 글이 보이면 그 선택지를 고른다. */
function talkThrough(app, picks = []) {
  for (let i = 0; i < 400 && app.gameState.scene === SCENES.DIALOGUE; i += 1) {
    const step = app.dialogueUI.getCurrentStep();
    if (step?.choices) {
      const at = step.choices.findIndex((c) => picks.some((p) => c.label.includes(p)));
      const cancel = step.choices.findIndex((c) => c.isCancel);
      app.dialogueUI._selectChoice(at >= 0 ? at : cancel >= 0 ? cancel : 0);
    } else app.input.tapKey('Enter');
    app.step(1 / 60);
  }
  assert.notEqual(app.gameState.scene, SCENES.DIALOGUE, 'dialogue never ended');
}

function winBattle(app) {
  const eng = app.battleEngine;
  assert.ok(eng, 'a battle should be running');
  eng.skipIntro?.();
  for (const e of eng.getEnemies(true)) {
    e.isBoss = false;
    e.script = null;
    eng._applyDamage ? (e.hp = 0) : (e.hp = 0);
    e.alive = false;
  }
  app._settleVictory({ xpGained: 0, isBoss: false });
  app._finalizeBattleVictory();
}

const meet = (app, mapId, npcId, picks) => {
  const npc = MAPS[mapId].npcs.find((n) => n.id === npcId);
  app.worldEngine.initMap(app.gameState, mapId, 'default');
  app.gameState.world.x = npc.x * TILE_SIZE;
  app.gameState.world.y = (npc.y + 1) * TILE_SIZE;
  app.gameState.world.dir = 'up';
  app.gameState.scene = SCENES.FIELD;
  assert.equal(app.worldEngine.interact(app.gameState, app._buildWorldCallbacks()), true, `${npcId} should answer`);
  talkThrough(app, picks);
};

test('v9 companions: all five can be recruited through play, and the fifth member waits in reserve', () => {
  play((app) => {
    const s = app.gameState;
    const names = () => [...s.party, ...s.reserve].map((h) => h.id);

    meet(app, 'elmheart_town', 'npc_villager_3', ['함께 가자']);
    assert.ok(!names().includes('marco'), 'Marco waits until the road is safe');
    s.flags.ravenJoined = true;
    meet(app, 'elmheart_town', 'npc_villager_3', ['함께 가자']);
    assert.ok(names().includes('marco'));
    assert.ok(!app.worldEngine.getActiveNpcs(s).some((n) => n.id === 'npc_villager_3'), 'he leaves his post');

    meet(app, 'elmheart_town', 'npc_blacksmith', ['열쇠를 받는다']);
    assert.equal(s.inventory.key_mine_key, 1);
    meet(app, 'elmheart_town', 'npc_villager_4', []);
    assert.equal(s.flags.ellenAsked, true);

    s.inventory.mat_slime_jelly = 3;
    meet(app, 'elm_inn', 'npc_inn_keeper', ['푸딩을 부탁']);
    assert.equal(s.inventory.key_pudding, 1);
    assert.equal(s.inventory.mat_slime_jelly, undefined);
    meet(app, 'moon_lake', 'npc_mongle', ['푸딩을 건넨다']);
    assert.ok(names().includes('mongle'));

    app.startEvent('song_sheet', { node: { id: 'ev_mine_song' } });
    talkThrough(app);
    meet(app, 'elmheart_town', 'npc_villager_4', ['노래가 있는 여행']);
    assert.ok(names().includes('ellen'));
    assert.equal(s.party.length, 4);
    assert.equal(s.reserve.length, 1, 'the party is full, so Ellen waits');

    s.flags.golemDefeated = true;
    meet(app, 'elmheart_town', 'npc_blacksmith', ['망치 한 자루']);
    assert.ok(names().includes('bron'));
    assert.ok(app.worldEngine.getActiveNpcs(s).some((n) => n.id === 'npc_blacksmith_toby'), 'Toby minds the shop');

    const gold = s.gold;
    app.startEvent('garret_meet', {});
    talkThrough(app);
    assert.ok(s.gold < gold);
    meet(app, 'lib_warehouse', 'npc_ware_garret', ['그 조건이면']);
    assert.equal(s.scene, SCENES.BATTLE);
    winBattle(app);
    talkThrough(app);
    assert.equal(s.flags.garretBeaten, true);
    s.inventory.key_old_locket = 1;
    meet(app, 'lib_warehouse', 'npc_ware_garret', ['지갑을 노리지']);
    assert.ok(names().includes('garret'));
    assert.ok(s.gold > gold, 'he pays back double');
    for (const id of COMPANIONS) assert.ok(names().includes(id), id);
    assert.equal(s.party.length, 4);
  });
});

test('v9 tower: a climb chains battles, banks the pot, and keeps the record', () => {
  play((app) => {
    const s = app.gameState;
    app.worldEngine.initMap(s, 'trial_tower', 'default');
    app.startEvent('tower_altar', {});
    talkThrough(app, ['1층부터']);
    assert.equal(s.scene, SCENES.BATTLE);
    for (let floor = 1; floor <= 4; floor += 1) {
      winBattle(app);
      talkThrough(app, floor < 4 ? ['층으로 오른다'] : ['내려간다']);
    }
    assert.equal(s.world.tower.best, 4);
    assert.equal(s.world.tower.floor, 0);
    assert.ok(s.inventory.mat_mana_shard >= 2 && s.inventory.mat_star_ore >= 1 && s.inventory.mat_iron_ore >= 1);
    assert.equal(s.scene, SCENES.FIELD);
  });
});

test('v9 bosses of the side roads: talk, fight, and the world remembers', () => {
  play((app) => {
    const s = app.gameState;
    for (const [mapId, trgId, flag] of [['moon_lake', 'trg_lake_queen', 'lakeQueenDefeated'], ['old_mine_deep', 'trg_mine_golem', 'golemDefeated'], ['mist_swamp', 'trg_swamp_hag', 'hagDefeated'], ['ashen_crypt', 'trg_crypt_king', 'cryptKingDefeated']]) {
      app.worldEngine.initMap(s, mapId, 'default');
      s.scene = SCENES.FIELD;
      app._buildWorldCallbacks().onTrigger(MAPS[mapId].triggers.find((t) => t.id === trgId));
      talkThrough(app);
      assert.equal(s.scene, SCENES.BATTLE, trgId);
      winBattle(app);
      talkThrough(app);
      assert.equal(s.flags[flag], true, flag);
    }
    assert.equal(s.inventory.key_old_locket, 1);
  });
});

test('v9 review: side areas say what can be done there, and the story goal stays one line below', async () => {
  const { getFieldObjective, getGuidePoint, getLocalObjective, getObjective } = await import('../src/world/objective.mjs');
  const state = createInitialGameState(getStarterParty());
  Object.assign(state.flags, { introDone: true, ravenJoined: true });
  const go = (mapId) => { state.world.mapId = mapId; state.world.x = 0; state.world.y = 0; };

  // 이야기 목표가 있는 지도에서는 곁 목표를 내세우지 않는다
  go('sylphid_woods');
  assert.equal(getObjective(state).mapId, 'sylphid_woods');
  assert.equal(getLocalObjective(state), null);

  go('liberne_harbor');
  const harbor = getFieldObjective(state);
  assert.equal(harbor.local, true);
  assert.match(harbor.text, /소매치기/);
  assert.equal(harbor.main.text, getObjective(state).text);
  const trg = MAPS.liberne_harbor.triggers.find((t) => t.id === 'trg_lib_pickpocket');
  assert.deepEqual([getGuidePoint(state).x, getGuidePoint(state).y], [trg.x + 1, trg.y]);

  state.flags.garretMet = true;
  const ware = MAPS.liberne_harbor.portals.find((p) => p.id === 'pt_lib_ware');
  assert.deepEqual([getGuidePoint(state).x, getGuidePoint(state).y], [ware.x, ware.y]);

  go('lib_warehouse');
  assert.match(getLocalObjective(state).text, /겨뤄/);
  state.flags.garretBeaten = true;
  assert.equal(getLocalObjective(state).x, null, 'the locket is elsewhere, so only words, no needle');
  assert.equal(getGuidePoint(state).local, undefined, 'the needle goes back to the story');
  state.inventory.key_old_locket = 1;
  assert.match(getLocalObjective(state).text, /로켓/);

  state.flags.garretJoined = true;
  go('liberne_harbor');
  assert.equal(getLocalObjective(state), null, 'nothing left here: the story goal again');
  assert.equal(getFieldObjective(state).local, undefined);

  go('old_mine');
  assert.match(getLocalObjective(state).text, /대장장이/);
  state.inventory.key_mine_key = 1;
  assert.match(getLocalObjective(state).text, /열쇠로/);
  state.flags.mineDoorOpen = true;
  assert.match(getLocalObjective(state).text, /깊은 곳/);
  state.flags.golemDefeated = true;
  assert.equal(getLocalObjective(state), null);

  // 모든 곁 목표 지점은 그 지도 안에 있다
  for (const mapId of ['moon_lake', 'mist_swamp', 'old_mine_deep', 'ashen_ruins']) {
    go(mapId);
    Object.assign(state.flags, { treantDefeated: true, sanctumGateOpen: false });
    const local = getLocalObjective(state);
    if (!local || local.x === null) continue;
    assert.ok(local.x >= 0 && local.y >= 0 && local.x < MAPS[mapId].width && local.y < MAPS[mapId].height, mapId);
  }
});
