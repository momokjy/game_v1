// 전투 균형(세 번째 검토 docs/review/round3/1_gameplay.md의 전투 지적).
// 난이도별 전투당 아이템 한도, 자동 전투의 약 아끼기, 보스에게 절반만 걸리는 기술 기절,
// 곁길 보스 셋의 새 패턴(그리멜다의 '도둑의 손', 골렘의 '갱도 붕락'), 광역기에 몰리지 않는 적 배치.
import test from 'node:test';
import assert from 'node:assert/strict';

import { AUTO_ITEM_HP, autoMayUseItem } from '../src/combat/ai.mjs';
import { BOSS_SKILL_STUN, BattleEngine, statusChanceOn } from '../src/combat/battleEngine.mjs';
import { captureBattle, isBattleSuspendPoint, restoreBattle } from '../src/combat/battleSuspend.mjs';
import { createBattleGrid } from '../src/combat/grid.mjs';
import { createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { DIFFICULTIES, itemLimitLabel } from '../src/data/difficulty.mjs';
import { ENEMIES, ENEMY_GROUPS } from '../src/data/enemies.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { WILD_SCRIPTS } from '../src/data/wildlands.mjs';
import { itemUsesLabel } from '../src/ui/battleUI.mjs';

function startBattle(groupId = 'grp_road_slimes', { ids = ['kaien', 'seria', 'raven', 'aira'], level = 7, difficulty = 'normal', inventory = null } = {}) {
  const state = createInitialGameState(ids.map((id) => createHeroInstance(ALL_HERO_DEFS[id], level)));
  state.options.difficulty = difficulty;
  if (inventory) state.inventory = { ...inventory };
  const engine = new BattleEngine(state, groupId, { rng: createRNG(7), instant: true });
  engine.skipIntro();
  return { state, engine };
}

/** 한 영웅의 차례로 만든다. */
function ready(engine, unit) {
  engine.activeUnit = unit;
  engine.phase = 'PLAYER_COMMAND';
  Object.assign(unit, { hasActed: false, hasMoved: false });
}

const hero = (engine, id) => engine.units.find((u) => u.team === 'hero' && u.sourceId === id);
const BAG = { it_herb_small: 9, it_herb_medium: 9, it_ether_small: 9, it_revive_leaf: 2 };

/** 자동 전투로 끝까지(또는 stop이 참일 때까지) 돌린다. */
function drive(engine, stop = null) {
  for (let guard = 0; guard < 3000; guard += 1) {
    if (engine.phase === 'VICTORY' || engine.phase === 'DEFEAT') return false;
    if (stop && stop(engine)) return true;
    if (engine.phase === 'PLAYER_COMMAND') {
      if (!engine.executeAutoHeroTurn({ animate: false })) engine.waitTurn();
    } else if (engine.phase === 'ENEMY_TURN') engine.stepEnemyTurn();
    else engine.advanceTurn();
  }
  return false;
}

// ---------------------------------------------------------------------------
// 전투당 아이템 한도
// ---------------------------------------------------------------------------

test('balance: each difficulty sets how many items the party may use in one battle', () => {
  assert.equal(DIFFICULTIES.story.itemLimit, undefined, 'story has no limit');
  assert.equal(DIFFICULTIES.normal.itemLimit, 8);
  assert.equal(DIFFICULTIES.hard.itemLimit, 6);
  assert.equal(DIFFICULTIES.nightmare.itemLimit, 4);
  // 한도는 설명 줄이 아니라 이름 줄 오른쪽에 따로 적는다(설명이 칸을 넘지 않게)
  for (const id of ['normal', 'hard', 'nightmare']) {
    assert.equal(itemLimitLabel(DIFFICULTIES[id]), `아이템 전투당 ${DIFFICULTIES[id].itemLimit}번`, id);
    assert.doesNotMatch(DIFFICULTIES[id].desc, /아이템/, `${id} keeps the limit out of the one-line description`);
  }
  assert.equal(itemLimitLabel(DIFFICULTIES.story), '아이템 제한 없음');
  const story = startBattle('grp_road_slimes', { difficulty: 'story' }).engine;
  assert.equal(story.getItemLimit(), null);
  assert.equal(story.getItemUsesLeft(), Infinity);
  const nightmare = startBattle('grp_road_slimes', { difficulty: 'nightmare' }).engine;
  assert.equal(nightmare.getItemLimit(), 4);
  assert.equal(nightmare.getItemUsesLeft(), 4);
});

test('balance: every item use counts, and the bag closes once the limit is spent', () => {
  const { state, engine } = startBattle('grp_road_slimes', { difficulty: 'hard', inventory: BAG });
  const kaien = hero(engine, 'kaien');
  for (let used = 1; used <= 6; used += 1) {
    ready(engine, kaien);
    kaien.hp = 10;
    assert.equal(engine.executeItem('it_herb_small', kaien.col, kaien.row, { animate: false }), true, `use ${used}`);
    assert.equal(engine.itemUses, used);
    assert.equal(engine.getItemUsesLeft(), 6 - used);
  }
  assert.ok(engine.battleLog.some((l) => /모두 썼다/.test(l)), 'says the bag is spent');
  ready(engine, kaien);
  const before = state.inventory.it_herb_small;
  assert.equal(engine.canUseItem('it_herb_small'), false);
  assert.equal(engine.executeItem('it_herb_small', kaien.col, kaien.row, { animate: false }), false);
  assert.equal(engine.beginTargetSelect('item', 'it_herb_small'), false);
  assert.equal(state.inventory.it_herb_small, before, 'nothing spent past the limit');

  const story = startBattle('grp_road_slimes', { difficulty: 'story', inventory: BAG }).engine;
  story.itemUses = 99;
  assert.equal(story.canUseItem('it_herb_small'), true, 'story never runs out');
});

test('balance: the battle menu shows uses left out of the limit', () => {
  const { engine } = startBattle('grp_road_slimes', { difficulty: 'normal', inventory: BAG });
  assert.equal(itemUsesLabel(engine), '8/8');
  engine.itemUses = 3;
  assert.equal(itemUsesLabel(engine), '5/8');
  engine.itemUses = 12;
  assert.equal(itemUsesLabel(engine), '0/8', 'never below zero');
  assert.equal(itemUsesLabel(startBattle('grp_road_slimes', { difficulty: 'story' }).engine), null, 'story shows no count');
});

test('balance: the count of items used survives a mid-battle suspend', () => {
  const gs = createInitialGameState(['kaien', 'seria', 'raven', 'aira'].map((id) => createHeroInstance(ALL_HERO_DEFS[id], 5)));
  gs.options.difficulty = 'hard';
  gs.inventory = { ...BAG };
  const a = new BattleEngine(gs, 'grp_woods_treant', { instant: true, rng: createRNG(4) });
  let n = 0;
  assert.ok(drive(a, (e) => isBattleSuspendPoint(e) && ++n >= 3));
  a.itemUses = 4;
  const snap = JSON.parse(JSON.stringify(captureBattle(a)));
  const b = new BattleEngine(structuredClone(gs), 'grp_woods_treant', { instant: true, resume: true, rng: createRNG(1) });
  restoreBattle(b, snap);
  assert.equal(b.itemUses, 4);
  assert.equal(b.getItemUsesLeft(), 2);
});

// ---------------------------------------------------------------------------
// 자동 전투
// ---------------------------------------------------------------------------

test('balance: auto battle keeps half of the item limit for the player', () => {
  const { engine } = startBattle('grp_road_slimes', { difficulty: 'normal', inventory: BAG });
  assert.equal(AUTO_ITEM_HP, 0.35);
  for (const [uses, ok] of [[0, true], [3, true], [4, false], [7, false]]) {
    engine.itemUses = uses;
    assert.equal(autoMayUseItem(engine), ok, `normal, ${uses} used`);
  }
  const nightmare = startBattle('grp_road_slimes', { difficulty: 'nightmare' }).engine;
  nightmare.itemUses = 1;
  assert.equal(autoMayUseItem(nightmare), true);
  nightmare.itemUses = 2;
  assert.equal(autoMayUseItem(nightmare), false, 'half of 4');
  const story = startBattle('grp_road_slimes', { difficulty: 'story' }).engine;
  story.itemUses = 50;
  assert.equal(autoMayUseItem(story), true, 'story has no limit to halve');
});

test('balance: auto battle drinks only for a badly hurt ally and only within its half', () => {
  const run = (hpRatio, uses) => {
    const { state, engine } = startBattle('grp_road_slimes', { ids: ['kaien'], difficulty: 'normal', inventory: { it_herb_small: 5 } });
    const kaien = hero(engine, 'kaien');
    for (const u of engine.units) if (u.team === 'enemy') Object.assign(u, { col: 9, row: 5, visualX: 9, visualY: 5 });
    engine.units.filter((u) => u.team === 'enemy').forEach((u, i) => Object.assign(u, { row: i * 2, visualY: i * 2 }));
    Object.assign(kaien, { col: 0, row: 2, visualX: 0, visualY: 2, statuses: [] });
    engine.grid = createBattleGrid([], []);
    kaien.hp = Math.max(1, Math.floor(kaien.maxHp * hpRatio));
    engine.itemUses = uses;
    ready(engine, kaien);
    engine.executeAutoHeroTurn({ animate: false });
    return 5 - (state.inventory.it_herb_small || 0);
  };
  assert.equal(run(0.2, 0), 1, 'badly hurt: drinks (aiming at the tile it stepped to, not the one it left)');
  assert.equal(run(0.2, 4), 0, 'half of the limit already spent: keeps the rest');
  assert.equal(run(0.6, 0), 0, 'a scratch is not worth a potion');
});

// ---------------------------------------------------------------------------
// 보스와 기절
// ---------------------------------------------------------------------------

test('balance: skill stuns land half as often on bosses; other statuses are unchanged', () => {
  assert.equal(BOSS_SKILL_STUN, 0.5);
  const stun = { id: 'stun', chance: 0.45 };
  assert.equal(statusChanceOn(stun, { isBoss: true }), 0.225);
  assert.equal(statusChanceOn(stun, { isBoss: false }), 0.45);
  assert.equal(statusChanceOn({ id: 'slow', chance: 0.6 }, { isBoss: true }), 0.6);
  assert.equal(statusChanceOn({ id: 'stun' }, { isBoss: true }), 0.5, 'a sure stun becomes a coin flip');

  const { engine } = startBattle('grp_mine_golem', { level: 6 });
  const golem = engine.units.find((u) => u.isBoss);
  const aira = hero(engine, 'aira');
  let stunned = 0;
  const tries = 400;
  for (let i = 0; i < tries; i += 1) {
    golem.statuses = [];
    golem.hp = golem.maxHp;
    engine._resolveOffensiveStrike(aira, golem, SKILLS.sk_thunder_arc, {});
    if (golem.statuses.some((s) => s.id === 'stun')) stunned += 1;
  }
  const expected = (SKILLS.sk_thunder_arc.statusEffect.chance ?? 1) * BOSS_SKILL_STUN;
  assert.ok(Math.abs(stunned / tries - expected) < 0.08, `stunned ${stunned}/${tries}, expected about ${expected}`);
});

// ---------------------------------------------------------------------------
// 곁길 보스
// ---------------------------------------------------------------------------

test('balance: Grimelda is a scripted boss whose grasp steals one item use per hero hit', () => {
  const hag = ENEMIES.swamp_hag;
  assert.equal(hag.isBoss, true);
  assert.equal(ENEMY_GROUPS.grp_swamp_hag.isBoss, true);
  assert.equal(ENEMY_GROUPS.grp_swamp_hag.canFlee, false);
  const script = WILD_SCRIPTS.swamp_hag;
  assert.equal(script.phases.length, 3);
  assert.ok(script.phases.every((p) => p.rotation.includes('cast:sk_hag_grasp')), 'every phase grabs at the bag');
  assert.equal(SKILLS.sk_hag_grasp.stealItemUse, true);
  assert.equal(SKILLS.sk_hag_grasp.pattern, 'marks');

  const { engine } = startBattle('grp_swamp_hag', { difficulty: 'hard', inventory: BAG });
  const boss = engine.units.find((u) => u.isBoss);
  assert.equal(boss.enemyId, 'swamp_hag');
  assert.ok(boss.script?.phases?.length, 'script attached');
  const seria = hero(engine, 'seria');
  engine._resolveOffensiveStrike(boss, seria, SKILLS.sk_hag_grasp, {});
  assert.equal(engine.itemUses, 1, 'one use stolen');
  assert.equal(engine.getItemUsesLeft(), 5);
  assert.ok(engine.battleLog.some((l) => /가방을 뒤졌다/.test(l)));
  engine.itemUses = 6;
  assert.equal(engine._stealItemUse(boss, seria), false, 'nothing left to steal');
  assert.equal(engine.itemUses, 6);

  const story = startBattle('grp_swamp_hag', { difficulty: 'story', inventory: BAG }).engine;
  assert.equal(story._stealItemUse(story.units.find((u) => u.isBoss), hero(story, 'seria')), false, 'story keeps its bag');
  assert.equal(story.itemUses, 0);
});

test('balance: the golem caves in the far tunnels, so its last phase alternates in and out', () => {
  const golem = ENEMIES.mine_golem;
  assert.ok(golem.skills.includes('sk_rock_throw'), 'has an answer to the back row');
  assert.equal(SKILLS.sk_golem_cavein.pattern, 'far');
  assert.equal(SKILLS.sk_golem_quake.pattern, 'near');
  const last = WILD_SCRIPTS.mine_golem.phases.at(-1).rotation;
  assert.ok(last.includes('cast:sk_golem_cavein') && last.includes('cast:sk_golem_quake'));
  assert.ok(SKILLS.sk_tidal_rows.poise >= 96 && SKILLS.sk_moonlit_court.poise >= 104, 'Melune holds her casts longer');
});

// ---------------------------------------------------------------------------
// 광역기에 몰리지 않는 배치
// ---------------------------------------------------------------------------

test('balance: from level 5 on, no normal fight starts with three foes inside one 3x3', () => {
  const crowded = [];
  for (const [id, g] of Object.entries(ENEMY_GROUPS)) {
    const m = g.members || [];
    if (g.isBoss || m.length < 3) continue;
    const level = Math.max(...m.map((x) => ENEMIES[x.enemyId]?.level || 0));
    if (level < 5) continue;
    for (let c = 0; c < 10; c += 1) {
      for (let r = 0; r < 6; r += 1) {
        const n = m.filter((x) => Math.abs(x.col - c) <= 1 && Math.abs(x.row - r) <= 1).length;
        if (n >= 3) crowded.push(`${id}@${c},${r}`);
      }
    }
  }
  assert.deepEqual(crowded, []);
});
