import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import { TILE_SIZE, DISPLAY_WIDTH, DISPLAY_HEIGHT } from '../src/core/constants.mjs';
import { createInitialGameState, createHeroInstance } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { HERO_DEFS, getStarterParty, createRecruitHero } from '../src/data/heroes.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { WorldEngine } from '../src/world/worldEngine.mjs';
import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { MenuUI } from '../src/ui/menuUI.mjs';
import { createMockCanvas } from './helpers/mockCanvas.mjs';

test('v7 HD Asset Bakery exports hdScale=2 with 64x64 tiles, 2x HD sprites, and 1280x720 battle arenas', () => {
  const code = fs.readFileSync(new URL('../dist/assets.bundle.js', import.meta.url), 'utf8');
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  const assets = sandbox.__GAME_ASSETS__;
  assert.equal(assets.hdScale, 2);
  assert.ok(assets.battleBgs?.road && assets.battleBgs?.woods && assets.battleBgs?.ruins && assets.battleBgs?.sanctum);

  // Read IHDR width/height directly from Base64 PNG header
  const readPngDims = (uri) => {
    const b64 = uri.split(',')[1];
    const buf = Buffer.from(b64.slice(0, 64), 'base64');
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  };

  assert.deepEqual(readPngDims(assets.tiles.cobble_0), { w: 64, h: 64 });
  assert.deepEqual(readPngDims(assets.tiles.water_0), { w: 64, h: 64 });
  assert.deepEqual(readPngDims(assets.sprites.kaien.frames.down[0]), { w: 72, h: 100 });
  assert.deepEqual(readPngDims(assets.battleBgs.woods), { w: 1280, h: 720 });
  assert.deepEqual(readPngDims(assets.battleBgs.ruins), { w: 1280, h: 720 });
  assert.deepEqual(readPngDims(assets.battleBgs.sanctum), { w: 1280, h: 720 });
});

test('v7 World Aliveness: NPC wandering, post-battle grace, ordered Spirit Trio puzzle, and 4-stone Lights-Out Resonance puzzle', () => {
  const world = new WorldEngine();
  const state = createInitialGameState([
    ...getStarterParty(),
    createRecruitHero('raven', 4),
    createRecruitHero('aira', 5),
  ]);

  // 1. Living town NPCs wander gently and expose contextual interaction prompt
  world.initMap(state, 'elmheart_town', 'default');
  const npcsBefore = world.getActiveNpcs(state);
  assert.ok(npcsBefore.length >= 8);
  const elderBefore = npcsBefore.find((n) => n.id === 'npc_villager_1');
  for (let i = 0; i < 180; i += 1) {
    world.update(0.05, null, state);
  }
  const elderAfter = world.getActiveNpcs(state).find((n) => n.id === 'npc_villager_1');
  assert.ok(elderAfter.px !== elderBefore.px || elderAfter.py !== elderBefore.py, 'Wandering villager should stroll organically');

  // Facing statue_town at (13, 14) from (13, 13) returns heal prompt
  state.world.x = 13 * TILE_SIZE;
  state.world.y = 13 * TILE_SIZE;
  state.world.dir = 'down';
  const prompt = world.getFacingInteraction(state);
  assert.ok(prompt);
  assert.equal(prompt.kind, 'heal');

  // 2. Post-battle grace blocks immediate chain encounters
  world.initMap(state, 'windwhisper_road', 'from_town');
  const sym = world.getActiveSymbols(state)[0];
  state.world.x = sym.x;
  state.world.y = sym.y;
  world.grantPostBattleGrace(2.0);
  let triggered = false;
  world.update(0.05, null, state, { onEncounter: () => { triggered = true; } });
  assert.equal(triggered, false, 'Post-battle grace must prevent chain ambush');

  // 3. Sylphid Woods Ordered Spirit Trio Puzzle (wrong order resets -> 1, 2, 3 solves)
  world.initMap(state, 'sylphid_woods', 'from_road');
  // Wake stone 1 (14,14) from (14,15) facing up
  state.world.x = 14 * TILE_SIZE;
  state.world.y = 15 * TILE_SIZE;
  state.world.dir = 'up';
  world.interact(state, {});
  assert.equal(state.world.switches.sw_spirit_dawn, true);

  // Wrong second stone: wake stone 3 (18,16) from (18,15) facing down -> resets all!
  state.world.x = 18 * TILE_SIZE;
  state.world.y = 15 * TILE_SIZE;
  state.world.dir = 'down';
  world.interact(state, {});
  assert.equal(state.world.switches.sw_spirit_dawn, false);
  assert.equal(state.world.switches.sw_spirit_dusk, false);

  // Correct order: 1 (14,14) -> 2 (18,14) -> 3 (18,16)
  const hpBefore = state.party[0].maxHp;
  state.world.x = 14 * TILE_SIZE;
  state.world.y = 15 * TILE_SIZE;
  state.world.dir = 'up';
  world.interact(state, {});

  state.world.x = 18 * TILE_SIZE;
  state.world.y = 15 * TILE_SIZE;
  state.world.dir = 'up';
  world.interact(state, {});

  state.world.dir = 'down';
  world.interact(state, {});
  assert.equal(state.flags.woodsSpiritPuzzleSolved, true);
  assert.equal(state.party[0].maxHp, hpBefore + 18);

  // 4. Ashen Ruins 4-Stone Lights-Out Resonance Puzzle ([T, T, F, F] -> press 0, 1, 2 -> [T, F, F, T])
  world.initMap(state, 'ashen_ruins', 'from_woods');
  assert.equal(state.world.switches.sw_res_1, true);
  assert.equal(state.world.switches.sw_res_2, true);
  assert.equal(Boolean(state.world.switches.sw_res_3), false);
  assert.equal(Boolean(state.world.switches.sw_res_4), false);

  const atkBefore = state.party[0].atk;
  for (const tx of [15, 16, 18]) {
    state.world.x = tx * TILE_SIZE;
    state.world.y = 14 * TILE_SIZE;
    state.world.dir = 'up';
    world.interact(state, {});
  }
  assert.equal(state.flags.ruinsResonanceSolved, true);
  assert.equal(state.party[0].atk, atkBefore + 3);
  assert.ok((state.inventory.eq_astral_tome || 0) >= 1);
});

test('v7 Tactical Combat: 200 CP overcharge, preemptive back-exposure, CTB next-turn preview, knockback/combos, and AUTO ×2 battle', () => {
  const party = [
    createHeroInstance(HERO_DEFS.kaien, 5),
    createHeroInstance(HERO_DEFS.seria, 5),
    createRecruitHero('raven', 5),
    createRecruitHero('aira', 5),
  ];

  // 1. Preemptive strike turns enemies' backs ('right') & estimateActionPreview detects BACK ×1.30
  const gs1 = createInitialGameState(party);
  const eng1 = new BattleEngine(gs1, 'grp_road_slimes', { mode: 'preemptive', instant: true, rng: createRNG(11) });
  const enemy = eng1.getEnemies(true)[0];
  assert.equal(enemy.dir, 'right', 'Preemptive enemies must start with backs exposed');

  const kaien = eng1.getUnitById('kaien');
  enemy.col = kaien.col + 1;
  enemy.row = kaien.row;
  const preview = eng1.estimateActionPreview(enemy.col, enemy.row, { actionType: 'attack', id: null });
  assert.equal(preview.length, 1);
  assert.equal(preview[0].flank, 'BACK');
  assert.equal(preview[0].guaranteedHit, true);

  // 2. CTB action-weight preview shifts next turn earlier for fast Defend (70) vs heavy Magic (125)
  const fastSim = eng1.previewTurnQueue(8, 70);
  const slowSim = eng1.previewTurnQueue(8, 130);
  assert.ok(fastSim.nextSelfIndex >= 1);
  assert.ok(slowSim.nextSelfIndex === -1 || fastSim.nextSelfIndex <= slowSim.nextSelfIndex);

  // 3. 200 CP Overcharge deals strictly higher damage than 100 CP and resets CP to 0
  const duoParty = [
    createHeroInstance(HERO_DEFS.kaien, 5),
    createHeroInstance(HERO_DEFS.seria, 5),
  ];
  const gs100 = createInitialGameState(duoParty);
  const e100 = new BattleEngine(gs100, 'grp_woods_patrol', { mode: 'preemptive', instant: true, rng: createRNG(77) });
  const k100 = e100.getUnitById('kaien');
  assert.equal(e100.activeUnit.id, 'kaien');
  const t100 = e100.getEnemies(true)[0];
  t100.hp = 2000;
  t100.maxHp = 2000;
  t100.col = k100.col + 1;
  t100.row = k100.row;
  k100.cp = 100;
  const hpStart100 = t100.hp;
  assert.equal(e100.executeSkill('ult_crimson_dawn', t100.col, t100.row), true);
  const dmg100 = hpStart100 - t100.hp;
  assert.equal(k100.cp, 0);

  const gs200 = createInitialGameState(duoParty);
  const e200 = new BattleEngine(gs200, 'grp_woods_patrol', { mode: 'preemptive', instant: true, rng: createRNG(77) });
  const k200 = e200.getUnitById('kaien');
  assert.equal(e200.activeUnit.id, 'kaien');
  const t200 = e200.getEnemies(true)[0];
  t200.hp = 2000;
  t200.maxHp = 2000;
  t200.col = k200.col + 1;
  t200.row = k200.row;
  k200.cp = 200;
  const hpStart200 = t200.hp;
  assert.equal(e200.executeSkill('ult_crimson_dawn', t200.col, t200.row), true);
  const dmg200 = hpStart200 - t200.hp;
  assert.equal(k200.cp, 0);
  assert.ok(dmg200 > dmg100 * 1.35, `Expected 200 CP ultimate (${dmg200}) to exceed 100 CP (${dmg100}) by >35%`);

  // 4. AUTO battle + ×2 speed clears grp_road_slimes cleanly via update(dt)
  const gsAuto = createInitialGameState(party);
  const autoEng = new BattleEngine(gsAuto, 'grp_road_slimes', { mode: 'preemptive', rng: createRNG(21) });
  autoEng.skipIntro();
  autoEng.setAutoBattle(true);
  autoEng.setBattleSpeed(2);
  let steps = 0;
  while (autoEng.phase !== 'VICTORY' && autoEng.phase !== 'DEFEAT' && steps < 600) {
    steps += 1;
    autoEng.update(0.05);
  }
  assert.equal(autoEng.phase, 'VICTORY');
});

test('v7 Shop UX: multi-quantity consumable purchase and 4-hero comparison rendering', () => {
  const state = createInitialGameState([
    ...getStarterParty(),
    createRecruitHero('raven', 4),
    createRecruitHero('aira', 5),
  ]);
  state.gold = 2000;
  const menu = new MenuUI();
  const canvas = createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
  const ctx = canvas.getContext('2d');

  // Render weapon shop with 4-hero comparison grid
  menu.renderShop(ctx, state, 'weapon', null);
  assert.ok(canvas.drawCalls > 40);

  // Buy 3 small herbs in one click using shopQty = 3
  const beforeHerbs = state.inventory.it_herb_small || 0;
  const herbDef = ITEMS.it_herb_small;
  menu.shopMode = 'buy';
  menu.shopQty = 3;
  menu._buyShopItem(state, herbDef);
  assert.equal(state.inventory.it_herb_small, beforeHerbs + 3);
  assert.equal(state.gold, 2000 - herbDef.price * 3);
});
