/** v9 전투: 오의 장면, 보스 국면, 난이도, 동료 기술. */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ALL_HERO_IDS, BATTLE_COLS, BATTLE_ROWS } from '../src/core/constants.mjs';
import { createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { createBattleGrid, getReachableTiles, tileKey } from '../src/combat/grid.mjs';
import { getPatternPlan } from '../src/combat/bossPatterns.mjs';
import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { BOSS_SCRIPTS } from '../src/data/bossScripts.mjs';
import { COMPANION_DEFS } from '../src/data/companions.mjs';
import { DIFFICULTY_ORDER, getEasierDifficulty } from '../src/data/difficulty.mjs';
import { ENEMIES, ENEMY_GROUPS } from '../src/data/enemies.mjs';
import { getFollowLevel } from '../src/data/enemyTuning.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { ULTIMATES, getUltimate } from '../src/data/ultimates.mjs';
import { drawUltimateBack, drawUltimateFront, getUltimateCamera, hasUltimateScene } from '../src/gfx/ultimateFx.mjs';
import { BattleUI } from '../src/ui/battleUI.mjs';
import { createMockCanvas } from './helpers/mockCanvas.mjs';

function startBattle(groupId = 'grp_road_slimes', { ids = ['kaien', 'seria', 'raven', 'aira'], level = 7, stateOptions = null, ...options } = {}) {
  const state = createInitialGameState(ids.map((id) => createHeroInstance(ALL_HERO_DEFS[id], level)));
  if (stateOptions) Object.assign(state.options, stateOptions);
  const engine = new BattleEngine(state, groupId, { rng: createRNG(7), instant: true, ...options });
  engine.skipIntro();
  return { state, engine };
}

function ready(engine, unit) {
  engine.activeUnit = unit;
  engine.phase = 'PLAYER_COMMAND';
  Object.assign(unit, { hasActed: false, hasMoved: false, cp: 200, mp: 200 });
}

/** 지정한 유닛만 남기고 원하는 칸에 세운 뒤, 한 사람의 차례로 만든다. */
function stage(engine, placements, active) {
  const keep = new Map(placements.map((p) => [p.unit, p]));
  for (const u of engine.units) {
    const p = keep.get(u);
    if (!p) {
      u.hp = 0;
      u.alive = false;
      continue;
    }
    Object.assign(u, { col: p.col, row: p.row, visualX: p.col, visualY: p.row, dir: p.dir || u.dir, statuses: [], defending: false, turnBonus: null, eva: 0 });
  }
  engine.grid = createBattleGrid([], []);
  ready(engine, active);
}

const hero = (engine, id) => engine.units.find((u) => u.team === 'hero' && u.sourceId === id);
const bossOf = (engine) => engine.units.find((u) => u.isBoss);
const has = (u, id) => u.statuses.some((s) => s.id === id);

// ---------------------------------------------------------------------------
// 성흔 오의
// ---------------------------------------------------------------------------

test('v9 ultimates: every hero has a full scene with its own timing, sound and picture', () => {
  for (const id of ALL_HERO_IDS) {
    const skillId = ALL_HERO_DEFS[id].sCraftId;
    const plan = getUltimate(skillId);
    assert.ok(SKILLS[skillId] && plan, `${id}: ${skillId}`);
    assert.ok(hasUltimateScene(skillId), `${skillId} has no drawing`);
    assert.ok(plan.length >= 2.5 && plan.cutIn > 0.5 && plan.shout, `${skillId} is too plain`);
    assert.ok(plan.finalAt < plan.length && plan.hitAt.every((t, i) => t < plan.finalAt && (i === 0 || t > plan.hitAt[i - 1])), `${skillId} timeline`);
  }
  const ctx = createMockCanvas(640, 360).getContext('2d');
  const spot = { col: 2, row: 2 };
  const goal = { col: 7, row: 3 };
  for (const [skillId, plan] of Object.entries(ULTIMATES)) {
    const ult = { ...plan, skillId, name: skillId, element: 'fire', unit: { name: 'x' }, caster: spot, targets: [goal], tiles: [goal], allies: [spot], focusTile: goal, hits: 1, total: 10, hitPulseAt: 0 };
    for (let t = -plan.cutIn; t <= plan.length; t += plan.length / 12) {
      ult.t = t;
      drawUltimateBack(ctx, ult);
      drawUltimateFront(ctx, ult);
      const cam = getUltimateCamera(ult);
      assert.ok(!cam || Object.values(cam).every((v) => typeof v !== 'number' || Number.isFinite(v)), `${skillId} camera at ${t}`);
    }
  }
});

test('v9 ultimates: damage lands on the beat, the total adds up, and skipping changes nothing', () => {
  const run = (skip) => {
    const { engine } = startBattle('grp_sanctum_captain', { instant: false });
    const kaien = hero(engine, 'kaien');
    const boss = bossOf(engine);
    stage(engine, [{ unit: kaien, col: 5, row: 2 }, { unit: boss, col: 6, row: 2, dir: 'left' }], kaien);
    const before = boss.hp;
    assert.equal(engine.executeSkill('sc_crimson_dawn', 6, 2, { animate: true }), true);
    const dealt = before - boss.hp;
    assert.ok(dealt > 0 && engine.ultimate, 'the scene should be running');
    assert.equal(boss.displayHp, before, 'the bar must not fall before the first cut');
    const { ultimate } = engine;
    let ticks = 0;
    while (engine.ultimate && ticks < 2000) {
      if (skip && ticks === 60) engine.skipUltimate();
      engine.update(1 / 60);
      ticks += 1;
    }
    assert.equal(ultimate.total, dealt, 'the running total ends at the real damage');
    assert.equal(ultimate.hits, ULTIMATES.sc_crimson_dawn.hitAt.length + 1);
    return { ticks, hp: boss.hp };
  };
  const full = run(false);
  const quick = run(true);
  assert.equal(quick.hp, full.hp);
  assert.ok(quick.ticks < full.ticks * 0.8, `${quick.ticks} < ${full.ticks}`);
});

// ---------------------------------------------------------------------------
// 보스
// ---------------------------------------------------------------------------

test('v9 bosses: every script is complete and each phase has its own name, text and move list', () => {
  for (const b of Object.values(ENEMIES).filter((e) => e.isBoss)) assert.ok(BOSS_SCRIPTS[b.id], `${b.id} has no script`);
  for (const [id, script] of Object.entries(BOSS_SCRIPTS)) {
    assert.ok(ENEMIES[id], id);
    assert.ok(script.title && script.tagline && script.phases.length >= 2, id);
    script.phases.forEach((p, i) => {
      assert.ok(p.name, `${id} phase ${i}`);
      if (i > 0) assert.ok(p.at < (script.phases[i - 1].at ?? 1), `${id} phase ${i} threshold`);
      if (i > 0 && !p.unique) assert.ok(p.text && p.subtext, `${id} phase ${i} tells the player what changed`);
      for (const step of p.rotation || []) {
        const [kind, arg, n] = step.split(':');
        if (kind === 'cast') assert.ok(SKILLS[arg]?.castHint, `${id}: ${step}`);
        else if (kind === 'summon') assert.ok(ENEMIES[arg] && Number(n) > 0, `${id}: ${step}`);
        else assert.equal(kind, 'strike');
      }
    });
  }
});

test('v9 bosses: board-wide patterns always leave everyone somewhere to go', () => {
  const casts = Object.values(SKILLS).filter((s) => s.pattern);
  assert.ok(casts.length >= 6);
  for (const skill of casts) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const rng = createRNG(seed);
      const taken = new Set();
      const spot = (from, to) => {
        for (;;) {
          const p = { col: from + Math.floor(rng.next() * (to - from + 1)), row: Math.floor(rng.next() * BATTLE_ROWS) };
          const key = tileKey(p.col, p.row);
          if (taken.has(key)) continue;
          taken.add(key);
          return p;
        }
      };
      const heroes = [0, 1, 2, 3].map((i) => ({ id: `h${i}`, team: 'hero', hp: 100, mov: 3 + (i % 2), ...spot(0, 7) }));
      const boss = { id: 'boss', team: 'enemy', isBoss: true, hp: 500, mov: 3, ...spot(6, BATTLE_COLS - 1) };
      const units = [...heroes, boss];
      const grid = createBattleGrid([], []);
      const plan = getPatternPlan(skill.pattern, { boss, heroes, grid, units, rng, skill });
      assert.ok(plan.tiles.length > 0, `${skill.id} seed ${seed} threatens nothing`);
      if (plan.shared) continue;
      const danger = new Set(plan.tiles.map((t) => tileKey(t.col, t.row)));
      for (const h of heroes) {
        const spots = [{ col: h.col, row: h.row }, ...getReachableTiles(grid, h, units)];
        assert.ok(spots.some((t) => !danger.has(tileKey(t.col, t.row))), `${skill.id} seed ${seed}: ${h.id} is trapped`);
      }
    }
  }
});

test('v9 bosses: crossing a threshold shifts the phase, breaks the cast, and changes the fight', () => {
  const { engine } = startBattle('grp_woods_treant');
  const boss = bossOf(engine);
  const kaien = hero(engine, 'kaien');
  engine._beginCast(boss, { kind: 'charge', skillId: 'sk_root_wave', tiles: [{ col: 1, row: 1 }], poise: 90 });
  boss.statuses.push({ id: 'poison', duration: 3 });
  engine._applyDamage(kaien, boss, Math.ceil(boss.maxHp * 0.4));
  assert.equal(boss.phaseIndex, 1);
  assert.equal(boss.casting, null);
  assert.equal(has(boss, 'poison'), false);
  assert.ok(has(boss, 'def_up'));
  assert.equal(engine.phaseCard?.index, 2);
  const { atk } = boss;
  boss.phaseGuard = false;
  engine._applyDamage(kaien, boss, Math.ceil(boss.maxHp * 0.5));
  assert.equal(boss.phaseIndex, 2);
  assert.ok(boss.atk > atk, 'the last phase hits harder');
  assert.equal(engine._nextPhase(boss), null);
});

test('v9 bosses: one enormous blow cannot skip the next phase', () => {
  for (const [groupId, group] of Object.entries(ENEMY_GROUPS)) {
    if (!group.isBoss) continue;
    const { engine } = startBattle(groupId);
    const boss = bossOf(engine);
    if (!boss?.script) continue;
    engine._applyDamage(hero(engine, 'kaien'), boss, boss.maxHp * 10);
    assert.ok(boss.hp > 0, `${groupId}: the boss died without its second phase`);
    assert.equal(boss.phaseIndex, 1, groupId);
  }
});

test('v9 bosses: everyone gets a turn before a cast goes off, and helpers arrive on free tiles', () => {
  const { engine } = startBattle('grp_sanctum_captain');
  const boss = bossOf(engine);
  for (const h of engine.getHeroes()) h.actionGauge = 10;
  boss.actionGauge = 95;
  engine._beginCast(boss, { kind: 'charge', skillId: 'sk_stigma_inferno', tiles: [{ col: 1, row: 1 }], poise: 90 });
  engine._grantReaction(boss);
  const ticksToAct = (u) => Math.ceil((100 - u.actionGauge) / engine.getEffectiveSpd(u));
  const slowest = Math.max(...engine.getHeroes().map(ticksToAct));
  assert.ok(ticksToAct(boss) >= slowest, `boss in ${ticksToAct(boss)}, slowest hero in ${slowest}`);

  const count = engine.units.length;
  const added = engine._summonEnemies(boss, 'skeleton_knight', 2);
  assert.equal(added.length, 2);
  assert.equal(engine.units.length, count + 2);
  assert.ok(added.every((u) => u.summoned && u.xp === 0 && u.drops.length === 0), 'helpers must not be farmed');
  const alive = engine.getAliveUnits();
  assert.equal(new Set(alive.map((u) => tileKey(u.col, u.row))).size, alive.length, 'no two units share a tile');
});

// ---------------------------------------------------------------------------
// 난이도
// ---------------------------------------------------------------------------

test('v9 difficulty: numbers rise in order, and a lost battle can be eased from the second try', () => {
  const threat = DIFFICULTY_ORDER.map((difficulty) => {
    const boss = bossOf(startBattle('grp_sanctum_captain', { stateOptions: { difficulty } }).engine);
    return boss.maxHp * boss.atk * boss.spd;
  });
  for (let i = 1; i < threat.length; i += 1) assert.ok(threat[i] > threat[i - 1], DIFFICULTY_ORDER[i]);
  assert.equal(getEasierDifficulty('story'), null);

  const { state, engine } = startBattle('grp_sanctum_captain', { stateOptions: { difficulty: 'hard' } });
  const hardHp = bossOf(engine).maxHp;
  const ui = new BattleUI();
  const choices = () => {
    engine.phase = 'DEFEAT';
    ui.update(1 / 60, { mouse: {} }, engine, {});
    return ui._getDefeatOptions().map((o) => o.id);
  };
  assert.deepEqual(choices(), ['retry', 'title']);
  ui._runDefeatOption('retry', engine, {});
  assert.equal(state.options.difficulty, 'hard', 'a plain retry keeps the challenge');
  assert.deepEqual(choices(), ['retry', 'title', 'ease']);
  assert.match(ui._getDefeatOptions()[2].label, /모험으로/);
  ui._runDefeatOption('ease', engine, {});
  assert.equal(state.options.difficulty, 'normal');
  assert.ok(bossOf(engine).maxHp < hardHp);
  assert.notEqual(engine.phase, 'DEFEAT');
});

test('v9 follow level: early monsters keep up a little, but training still pays off', () => {
  const treant = ENEMIES.boss_corrupted_treant;
  assert.equal(getFollowLevel(treant, 1), treant.level);
  assert.equal(getFollowLevel(treant, treant.level + 4), treant.level + 3);
  assert.equal(getFollowLevel(treant, 99), treant.level + 6);
  const slime = ENEMIES.slime_moss;
  assert.equal(getFollowLevel(slime, slime.level + 3), slime.level);
  const hpAt = (level) => startBattle('grp_road_slimes', { level }).engine.getEnemies()[0].maxHp;
  assert.ok(hpAt(9) > hpAt(2));
});

// ---------------------------------------------------------------------------
// 동료
// ---------------------------------------------------------------------------

test('v9 companions: every skill of every companion can be used and does something', () => {
  for (const [id, def] of Object.entries(COMPANION_DEFS)) {
    const learned = def.skillProgression.map((p) => p.skillId);
    for (const skillId of [...learned, def.sCraftId]) {
      const { engine } = startBattle('grp_sanctum_captain', { ids: [id, 'kaien'], level: 9 });
      const me = hero(engine, id);
      const ally = hero(engine, 'kaien');
      const foe = bossOf(engine);
      assert.deepEqual(learned.filter((s) => !me.skills.includes(s)), [], `${id} should know everything by level 9`);
      stage(engine, [{ unit: me, col: 4, row: 2 }, { unit: ally, col: 4, row: 3 }, { unit: foe, col: 5, row: 2, dir: 'left' }], me);
      Object.assign(ally, { hp: Math.round(ally.maxHp * 0.4), cp: 0, actionGauge: 0 });
      me.hp = Math.round(me.maxHp * 0.6);
      const skill = SKILLS[skillId];
      const onSelf = skill.centerOnSelf || skill.targetType === 'self';
      const aim = onSelf ? me : skill.targetType === 'enemy' ? foe : ally;
      const look = () => JSON.stringify([foe.hp, foe.statuses, ally.hp, ally.cp, ally.actionGauge, ally.statuses, me.hp, me.statuses, me.col, me.row]);
      const before = look();
      const foeHp = foe.hp;
      assert.equal(engine.executeSkill(skillId, aim.col, aim.row), true, `${id} ${skillId}`);
      assert.notEqual(look(), before, `${skillId} did nothing`);
      if (skill.targetType === 'enemy' && skill.power > 0) assert.ok(foe.hp < foeHp, `${skillId} should hurt`);
    }
  }
});

test('v9 companions: Marco shields the one beside him and draws attacks', () => {
  const { engine } = startBattle('grp_sanctum_captain', { ids: ['marco', 'seria'] });
  const [marco, seria, foe] = [hero(engine, 'marco'), hero(engine, 'seria'), bossOf(engine)];
  const hurt = (row) => {
    stage(engine, [{ unit: marco, col: 2, row }, { unit: seria, col: 2, row: 2 }, { unit: foe, col: 3, row: 2, dir: 'left' }], marco);
    return engine._computeStrikePreview(foe, seria).amount;
  };
  assert.ok(hurt(3) < hurt(5), 'standing next to Marco should help');
  ready(engine, marco);
  engine.executeSkill('sk_provoke', marco.col, marco.row);
  assert.ok(has(marco, 'taunt'));
});

test('v9 companions: Ellen hands her ally the next turn', () => {
  const { engine } = startBattle('grp_sanctum_captain', { ids: ['ellen', 'kaien'] });
  const [ellen, kaien, foe] = [hero(engine, 'ellen'), hero(engine, 'kaien'), bossOf(engine)];
  stage(engine, [{ unit: ellen, col: 2, row: 2 }, { unit: kaien, col: 2, row: 3 }, { unit: foe, col: 8, row: 2 }], ellen);
  Object.assign(kaien, { actionGauge: 5, cp: 10 });
  foe.actionGauge = 20;
  ellen.actionGauge = 0;
  engine.executeSkill('sk_encore', kaien.col, kaien.row);
  assert.equal(engine.activeUnit, kaien);
  assert.ok(kaien.cp > 10, 'resonance shares the will to fight');
});

test('v9 companions: Garret strikes from behind and steals once per enemy', () => {
  const { engine, state } = startBattle('grp_sanctum_captain', { ids: ['garret', 'kaien'] });
  const garret = hero(engine, 'garret');
  const foe = bossOf(engine);
  stage(engine, [{ unit: garret, col: 3, row: 2 }, { unit: foe, col: 6, row: 2, dir: 'left' }], garret);
  engine.executeSkill('sk_shadow_step', 6, 2);
  assert.deepEqual([garret.col, garret.row], [7, 2], 'behind a foe that looks left');
  for (let i = 0; i < 2; i += 1) {
    ready(engine, garret);
    engine.executeSkill('sc_moonless_heist', foe.col, foe.row);
    assert.equal(engine.stolenItems.length, 1, 'one theft per enemy');
  }
  const loot = engine.stolenItems[0];
  assert.ok(ITEMS[loot]);
  engine.retryBattle();
  assert.equal(engine.stolenItems.length, 0, 'a retry gives the goods back');
  assert.equal(state.inventory[loot] || 0, 0);
});

test('v9 companions: Mongle copies whatever the enemy fears most', () => {
  const { engine } = startBattle('grp_sanctum_captain', { ids: ['mongle', 'kaien'] });
  const mongle = hero(engine, 'mongle');
  const foe = bossOf(engine);
  stage(engine, [{ unit: mongle, col: 4, row: 2 }, { unit: foe, col: 6, row: 2 }], mongle);
  const damage = (weaknesses) => {
    Object.assign(foe, { weaknesses, resistances: [] });
    return engine._computeStrikePreview(mongle, foe, SKILLS.sk_copycat).amount;
  };
  assert.ok(damage(['holy']) > damage([]) * 1.3);
});

test('v9 steal: running away keeps what was already taken', () => {
  const { engine } = startBattle('grp_road_slimes', { ids: ['garret', 'kaien'], canFlee: true });
  let result = null;
  engine.onBattleEnd = (r) => { result = r; };
  engine.stolenItems.push('it_herb_small');
  ready(engine, hero(engine, 'garret'));
  assert.equal(engine.flee(), true);
  assert.deepEqual(result, { result: 'fled', stolen: ['it_herb_small'] });
});
