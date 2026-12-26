// 세 번째 검토(docs/review/round3/1_gameplay.md)에서 고친 것.
// 타이틀 창과 커서, 의뢰 화면의 가는 길, 퍼즐 비석 뒤의 길 안내, 세트를 깨지 않는 추천 장비,
// 앱을 내릴 때와 싸움 앞뒤의 자동 저장, 들판 싸움 뒤에 이어 가는 자동 이동.
import test from 'node:test';
import assert from 'node:assert/strict';

import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { createBattleGrid } from '../src/combat/grid.mjs';
import { SAVE_SLOTS, SCENES } from '../src/core/constants.mjs';
import { createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { InputManager } from '../src/core/input.mjs';
import { SaveManager } from '../src/core/save.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { QUESTS } from '../src/data/quests.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { GameApp } from '../src/main.mjs';
import { equipBest, getCandidates, loadoutGain, scoreGear, scoreLoadout } from '../src/ui/gearView.mjs';
import { MenuUI, formatSavedAt } from '../src/ui/menuUI.mjs';
import { getQuestList, renderQuestList } from '../src/ui/panels/questPanel.mjs';
import { describeQuestPlace, getLocalObjective, getQuestObjective, setTrackedQuest } from '../src/world/objective.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

function memoryStorage() {
  const store = new Map();
  return { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
}

/** 그린 글자를 모은다. */
function recordText(ctx) {
  const texts = [];
  const orig = ctx.fillText;
  ctx.fillText = (t, ...rest) => {
    texts.push(String(t));
    return orig?.call(ctx, t, ...rest);
  };
  return texts;
}

function play(fn) {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(1280, 720), { storage: memoryStorage(), seed: 5 });
    app.startNewGame({ skipIntro: true });
    app.dialogueUI.close?.();
    app.gameState.scene = SCENES.FIELD;
    Object.assign(app.gameState.flags, { introDone: true, ravenJoined: true, treantDefeated: true, mineKeyGiven: true });
    fn(app);
  } finally {
    uninstallMockSurfaces();
  }
}

function take(s, id) {
  s.quests.active[id] = true;
  s.quests.progress[id] = 0;
  setTrackedQuest(s, id);
}

// ---------------------------------------------------------------------------
// 타이틀
// ---------------------------------------------------------------------------
test('with a save the title cursor starts on [continue]; without one it starts on [new game]', () => {
  const input = new InputManager(null);
  const empty = new SaveManager(memoryStorage());
  const fresh = new MenuUI(null);
  fresh.updateTitle(0.016, input, {}, empty, {});
  assert.equal(fresh.titleIndex, 0);

  const storage = memoryStorage();
  const saves = new SaveManager(storage);
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(1280, 720), { storage, seed: 1 });
    app.startNewGame({ skipIntro: true });
  } finally {
    uninstallMockSurfaces();
  }
  assert.ok(saves.hasAnySave());
  const menu = new MenuUI(null);
  menu.updateTitle(0.016, input, {}, saves, {});
  assert.equal(menu.titleIndex, 1, 'continue is the second row');
  // 사람이 커서를 옮기면 그대로 둔다
  menu.titleIndex = 2;
  menu.updateTitle(0.016, input, {}, saves, {});
  assert.equal(menu.titleIndex, 2);
  // 타이틀로 돌아오면 다시 [이어하기]
  menu.resetTitleCursor();
  menu.updateTitle(0.016, input, {}, saves, {});
  assert.equal(menu.titleIndex, 1);
});

test('an open title window hides the title plaque and the buttons behind it', () => {
  const menu = new MenuUI(null);
  const saves = new SaveManager(memoryStorage());
  const ctx = createMockCanvas(1280, 720).getContext('2d');
  const texts = recordText(ctx);
  menu.renderTitle(ctx, {}, null, saves, 0);
  assert.ok(texts.some((t) => t.includes('홍연의 성흔')), 'plaque drawn on the bare title');
  texts.length = 0;
  menu.titleModal = 'difficulty';
  menu.renderTitle(ctx, {}, null, saves, 0);
  assert.ok(texts.some((t) => t.includes('난이도를 골라')), 'the window is drawn');
  assert.ok(!texts.some((t) => t.includes('홍연의 성흔')), 'no half-hidden title behind the window');
  assert.ok(!texts.includes('새 게임'), 'no title buttons behind the window');
});

test('the continue list says when each save was made', () => {
  const now = new Date(2026, 11, 26, 18, 0);
  assert.equal(formatSavedAt(new Date(2026, 11, 26, 15, 4).toISOString(), now), '오늘 15:04');
  assert.equal(formatSavedAt(new Date(2026, 11, 24, 8, 30).toISOString(), now), '12월 24일 08:30');
  assert.equal(formatSavedAt('not a date', now), '');
  assert.equal(formatSavedAt(null, now), '');
});

// ---------------------------------------------------------------------------
// 의뢰 화면과 길 안내
// ---------------------------------------------------------------------------
test('a quest next door shows the way from here, not the same place name twice', () => {
  play((app) => {
    const s = app.gameState;
    const place = describeQuestPlace(s, QUESTS.q_slime_hunt);
    assert.deepEqual(place.route, ['엘름하트 변경 마을', '바람결 가도']);
    take(s, 'q_slime_hunt');
    const list = getQuestList(s, (q) => app.worldEngine.getQuestStatus?.(s, q.id) || '진행 중');
    const index = list.findIndex((e) => e.quest.id === 'q_slime_hunt');
    const ctx = createMockCanvas(1280, 720).getContext('2d');
    const texts = recordText(ctx);
    renderQuestList(app.menuUI, ctx, s, list, index, null);
    assert.ok(texts.includes('장소  바람결 가도'));
    assert.ok(texts.includes('가는 길  엘름하트 변경 마을 → 바람결 가도'), texts.filter((t) => t.startsWith('가는 길')).join(' | '));
  });
});

test('after the clue stone is read, the guide points at a device not yet lit, never back at the stone', () => {
  play((app) => {
    const s = app.gameState;
    app.worldEngine.initMap(s, 'mist_swamp', 'default');
    take(s, 'q_swamp_hag');
    const grave = MAPS.mist_swamp.nodes.find((n) => n.id === 'node_swamp_grave');
    const lanterns = MAPS.mist_swamp.switches.filter((sw) => sw.puzzleGroup === 'swamp_lanterns');

    let goal = getQuestObjective(s, 'q_swamp_hag');
    assert.equal(goal.x, grave.x);
    assert.equal(goal.y, grave.y);
    assert.match(goal.text, /묘비/);

    s.world.readTablets.node_swamp_grave = true;
    goal = getQuestObjective(s, 'q_swamp_hag');
    assert.ok(lanterns.some((l) => l.x === goal.x && l.y === goal.y), 'points at a lantern');
    assert.match(goal.text, /실마리대로/);

    // 켠 등불은 건너뛴다
    const first = lanterns.find((l) => l.x === goal.x && l.y === goal.y);
    s.world.switches[first.id] = true;
    goal = getQuestObjective(s, 'q_swamp_hag');
    assert.ok(!(goal.x === first.x && goal.y === first.y));
    assert.ok(lanterns.some((l) => l.x === goal.x && l.y === goal.y));

    // 풀리면 마녀의 집으로
    s.flags.swampLanternsLit = true;
    goal = getQuestObjective(s, 'q_swamp_hag');
    assert.equal(goal.kind, 'zone');
  });
});

test('the crypt runes and the side-road hints also move on from their clue stones once read', () => {
  play((app) => {
    const s = app.gameState;
    s.flags.postGame = true;
    take(s, 'q_crypt_king');
    app.worldEngine.initMap(s, 'ashen_crypt', 'default');
    const runes = MAPS.ashen_crypt.switches.filter((sw) => sw.puzzleGroup === 'crypt_runes');
    s.world.readTablets.node_crypt_poem = true;
    const goal = getQuestObjective(s, 'q_crypt_king');
    assert.ok(runes.some((r) => r.x === goal.x && r.y === goal.y));

    // 의뢰 없이 들른 늪: 곁길 안내도 비석 다음엔 등불을 가리킨다
    setTrackedQuest(s, null);
    app.worldEngine.initMap(s, 'mist_swamp', 'default');
    const before = getLocalObjective(s);
    const grave = MAPS.mist_swamp.nodes.find((n) => n.id === 'node_swamp_grave');
    assert.equal(before.x, grave.x);
    s.world.readTablets.node_swamp_grave = true;
    const after = getLocalObjective(s);
    const lanterns = MAPS.mist_swamp.switches.filter((sw) => sw.puzzleGroup === 'swamp_lanterns');
    assert.ok(lanterns.some((l) => l.x === after.x && l.y === after.y));
  });
});

// ---------------------------------------------------------------------------
// 추천 장비
// ---------------------------------------------------------------------------
test('the outfit score counts set bonuses, so [best gear] does not break a worn set for a slightly better piece', () => {
  const hero = createHeroInstance(ALL_HERO_DEFS.kaien, 8);
  hero.equipment = { weapon: null, head: 'eq_wolf_hood', armor: 'eq_wolf_coat', accessory: 'eq_wolf_fang', relic: null };
  const state = { inventory: { eq_horned_helm: 1 } };
  // 따로 보면 뿔 투구가 낫다
  assert.ok(scoreGear(hero, ITEMS.eq_horned_helm) > scoreGear(hero, ITEMS.eq_wolf_hood));
  // 세트까지 셈하면 바꾸면 손해다
  const sum = ['eq_wolf_hood', 'eq_wolf_coat', 'eq_wolf_fang'].reduce((t, id) => t + scoreGear(hero, ITEMS[id]), 0);
  assert.ok(scoreLoadout(hero, hero.equipment) > sum, 'set bonus adds to the outfit');
  assert.ok(loadoutGain(hero, 'head', 'eq_horned_helm') < 0);
  assert.ok(getCandidates(state, hero, 'head')[0].gain < 0, 'no ▲ on the head slot');
  const swaps = [];
  equipBest(state, hero, (slot, cand) => swaps.push([slot, cand.id]));
  assert.deepEqual(swaps, []);

  // 세트 조각이 가방에 있으면 맞춰 입는다
  const two = createHeroInstance(ALL_HERO_DEFS.kaien, 8);
  two.equipment = { weapon: null, head: 'eq_wolf_hood', armor: 'eq_wolf_coat', accessory: 'eq_power_crest', relic: null };
  const bag = { inventory: { eq_wolf_fang: 1 } };
  assert.ok(scoreGear(two, ITEMS.eq_wolf_fang) < scoreGear(two, ITEMS.eq_power_crest), 'alone the fang looks worse');
  assert.ok(loadoutGain(two, 'accessory', 'eq_wolf_fang') > 0, 'but it completes the set');
});

// ---------------------------------------------------------------------------
// 자동 저장
// ---------------------------------------------------------------------------
test('putting the app away saves the field, but never in the middle of a fight or a talk', () => {
  play((app) => {
    const s = app.gameState;
    app.worldEngine.initMap(s, 'windwhisper_road', 'default');
    s.gold = 4321;
    s.scene = SCENES.MENU;
    assert.equal(app.saveOnLeave(), true);
    assert.equal(app.saveManager.load(SAVE_SLOTS.AUTO).state.gold, 4321);
    assert.equal(app.saveManager.load(SAVE_SLOTS.AUTO).state.scene, SCENES.FIELD);

    s.gold = 1;
    for (const scene of [SCENES.BATTLE, SCENES.DIALOGUE, SCENES.TITLE, SCENES.ENDING]) {
      s.scene = scene;
      assert.equal(app.saveOnLeave(), false, scene);
    }
    assert.equal(app.saveManager.load(SAVE_SLOTS.AUTO).state.gold, 4321);
  });
});

test('a field fight saves just before it starts and again once the party is back in the field', () => {
  play((app) => {
    const s = app.gameState;
    app.worldEngine.initMap(s, 'windwhisper_road', 'default');
    const sym = MAPS.windwhisper_road.symbols[0];
    s.gold = 777;
    app._buildWorldCallbacks().onEncounter({ groupId: sym.groupId, symbolId: sym.id });
    assert.equal(s.scene, SCENES.BATTLE);
    assert.equal(app.saveManager.load(SAVE_SLOTS.AUTO).state.gold, 777, 'saved before the fight');

    s.gold = 900;
    app._finalizeBattleVictory();
    assert.equal(s.scene, SCENES.FIELD);
    app.step(1 / 60);
    const saved = app.saveManager.load(SAVE_SLOTS.AUTO).state;
    assert.equal(saved.gold, 900, 'saved after the win');
    assert.equal(saved.world.defeatedSymbols[sym.id], true);
  });
});

test('a boss trigger saves the spot before the talk and the fight begin', () => {
  play((app) => {
    const s = app.gameState;
    app.worldEngine.initMap(s, 'mist_swamp', 'default');
    s.flags.swampLanternsLit = true;
    s.gold = 555;
    const trg = MAPS.mist_swamp.triggers.find((t) => t.id === 'trg_swamp_hag');
    app._buildWorldCallbacks().onTrigger(trg);
    assert.notEqual(s.scene, SCENES.FIELD);
    assert.equal(app.saveManager.load(SAVE_SLOTS.AUTO).state.gold, 555);
  });
});

// ---------------------------------------------------------------------------
// 자동 이동
// ---------------------------------------------------------------------------
test('auto-walk picks up again after a field fight on the way, but not after a story fight', () => {
  play((app) => {
    const s = app.gameState;
    take(s, 'q_herb_gather');
    assert.equal(app.toggleGuideWalk(), true);
    const sym = MAPS.windwhisper_road.symbols[0];
    app._buildWorldCallbacks().onEncounter({ groupId: sym.groupId, symbolId: sym.id });
    app.step(1 / 60);
    assert.equal(app.guideWalk, null, 'no walking during the fight');
    app._finalizeBattleVictory();
    assert.ok(app.guideWalk, 'walking again');
    assert.match(app.noticeText || '', /이어 갑니다/);

    // 이야기 속 싸움(대화에서 시작)은 이어 걷지 않는다
    app.toggleGuideWalk();
    assert.equal(app.guideWalk, null);
    assert.equal(app.toggleGuideWalk(), true);
    app.startBattle('grp_road_slimes', 'normal', {});
    app.step(1 / 60);
    app._finalizeBattleVictory();
    assert.equal(s.scene, SCENES.FIELD);
    assert.equal(app.guideWalk, null);
  });
});

test('every quest step still names places that exist', () => {
  for (const quest of Object.values(QUESTS)) {
    for (const step of [quest.where].flat().filter(Boolean)) {
      if (step.untilRead) {
        const owner = (step.maps || []).some((m) => (MAPS[m]?.nodes || []).some((n) => n.id === step.untilRead && n.kind === 'tablet'));
        assert.ok(owner, `${quest.id}: ${step.untilRead} is a readable stone`);
      }
      for (const id of step.nodes || []) {
        const found = (step.maps || []).some((m) => [...(MAPS[m]?.nodes || []), ...(MAPS[m]?.switches || [])].some((n) => n.id === id));
        assert.ok(found, `${quest.id}: ${id}`);
      }
    }
  }
});

// ---------------------------------------------------------------------------
// 공격 예고 (docs/review/round3/3_recheck.md)
// ---------------------------------------------------------------------------
function battle(groupId, ids, level) {
  const state = createInitialGameState(ids.map((id) => createHeroInstance(ALL_HERO_DEFS[id], level)));
  state.options.difficulty = 'normal';
  const engine = new BattleEngine(state, groupId, { rng: createRNG(7), instant: true });
  engine.skipIntro();
  return { engine, unit: (id) => engine.units.find((u) => u.sourceId === id) };
}
const place = (u, col, row, dir = u.dir) => Object.assign(u, { col, row, visualX: col, visualY: row, dir, statuses: [], defending: false, turnBonus: null });

/** 마르코가 정면에서 적을 치고, 카이엔이 그 적 곁에 붙은 판. */
function besideBoard(groupId = 'grp_road_slimes') {
  const { engine, unit } = battle(groupId, ['kaien', 'marco', 'seria'], 6);
  const kaien = unit('kaien');
  const marco = unit('marco');
  const foes = engine.units.filter((u) => u.team === 'enemy');
  const foe = foes.find((u) => u.isBoss) || foes[0];
  const other = foes.find((u) => u !== foe);
  for (const u of engine.units) if (![kaien, marco, foe, other].includes(u)) Object.assign(u, { hp: 0, alive: false });
  engine.grid = createBattleGrid([], []);
  place(marco, 4, 2, 'right');
  place(kaien, 5, 3, 'up');
  place(foe, 5, 2, 'left');
  if (other) place(other, 9, 5);
  Object.assign(foe, { eva: 0, gear: {} });
  return { engine, kaien, marco, foe, other };
}

test('a foe whose shield soaks the blow is not counted as surely killed: the counter is warned of, and comes', () => {
  const { engine, marco, foe, kaien } = besideBoard();
  place(kaien, 9, 0);
  Object.assign(foe, { hp: 35, maxHp: 900, mov: 3, isBoss: false, defending: true });
  foe.statuses = [{ id: 'shield', duration: 3, shieldHp: 80 }];
  const p = engine._computeStrikePreview(marco, foe);
  assert.equal(p.counter, true, 'the counter is warned of');
  assert.ok(p.amount < 35, `the shield takes the blow (${p.amount})`);
  const marcoHp = marco.hp;
  engine._resolveOffensiveStrike(marco, foe, null, { allowPincer: true });
  assert.ok(foe.hp > 0, 'the foe lived');
  assert.ok(marco.hp < marcoHp, 'and struck back');
});

test('a last-stand charm keeps a sure kill from being promised', () => {
  const { engine, marco, foe, kaien } = besideBoard();
  place(kaien, 9, 0);
  Object.assign(foe, { hp: 3, maxHp: 900, mov: 3, isBoss: false, defending: true, gear: { lastStand: 1 } });
  const p = engine._computeStrikePreview(marco, foe);
  assert.equal(p.counter, true);
  assert.equal(p.amount, 2, 'it holds on at 1 HP');
});

test('a shove into a wall that kills with the crash promises no follow-up and no counter, and none come', () => {
  const bash = SKILLS.sk_shield_bash;
  const probe = besideBoard();
  place(probe.other, 6, 2);
  Object.assign(probe.foe, { hp: 5000, maxHp: 5000, mov: 3, isBoss: false, defending: true });
  const m = Math.floor(probe.engine._computeStrikePreview(probe.marco, probe.foe, bash).amount * 0.95);
  const crash = Math.max(1, Math.round(m * 0.25));

  const { engine, marco, foe, other, kaien } = besideBoard();
  place(other, 6, 2);
  Object.assign(foe, { hp: m + crash - 2, maxHp: 5000, mov: 3, isBoss: false, defending: true });
  assert.ok(m < foe.hp, 'the blow alone would not kill');
  const p = engine._computeStrikePreview(marco, foe, bash);
  assert.equal(p.knockInto, 'crash');
  assert.equal(p.pincer, null);
  assert.equal(p.counter, false);
  void kaien;
  engine._resolveOffensiveStrike(marco, foe, bash, { allowPincer: true });
  assert.equal(foe.hp, 0, 'the crash finished it');
  assert.equal(engine.tactics.pincers, 0);
  assert.equal(engine.tactics.counters, 0);
});

test('an armor-crushing blow forecasts the follow-up against the broken armor it is likely to leave', () => {
  const crush = SKILLS.sk_armor_crush;
  assert.ok((crush.statusEffect.chance ?? 1) >= 0.75);
  const { engine, marco, foe, kaien } = besideBoard();
  Object.assign(foe, { hp: 5000, maxHp: 5000, mov: 3, isBoss: false, def: 60 });
  const p = engine._computeStrikePreview(marco, foe, crush);
  const broken = { ...foe, statuses: [{ id: 'armor_break', duration: 3 }] };
  assert.equal(p.pincer?.unit, kaien);
  assert.equal(p.pincer.amount, engine._getPincerDamage(kaien, broken, marco, p.pincer.surround));
  assert.ok(p.pincer.amount > engine._getPincerDamage(kaien, foe, marco, p.pincer.surround));
});

test('at a boss phase gate the forecast shows the capped blow and the guarded follow-up that really land', () => {
  const { engine, marco, foe, kaien } = besideBoard('grp_lake_queen');
  assert.ok(foe.isBoss && foe.script?.phases?.length > 1, 'the lake queen has phases');
  const gate = foe.script.phases[(foe.phaseIndex || 0) + 1];
  const floor = Math.ceil(foe.maxHp * gate.at);
  foe.hp = floor + 5;
  Object.assign(foe, { defending: false });
  const p = engine._computeStrikePreview(marco, foe);
  assert.equal(p.amount, 5, 'the blow stops at the gate');
  assert.equal(p.pincer?.unit, kaien);
  const before = foe.hp;
  engine._resolveOffensiveStrike(marco, foe, null, { allowPincer: true });
  assert.equal(before - foe.hp, p.amount + p.pincer.amount, `forecast ${p.amount}+${p.pincer.amount}, real ${before - foe.hp}`);
});
