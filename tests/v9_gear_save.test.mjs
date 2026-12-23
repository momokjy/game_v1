/** v9 장비·대장간·상점, 음악, 엔딩 평가, 저장 파일, 새 그림 자리. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { ALL_HERO_IDS, BGM_IDS, EQUIPMENT_SLOTS, SAVE_SLOTS, SCENES } from '../src/core/constants.mjs';
import { computeHeroTotalStats, createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { SaveManager } from '../src/core/save.mjs';
import { craftGear, enhanceGear, getForgeGear, getMeltGear, getRecipeEntries, meltAll, meltGear } from '../src/core/forge.mjs';
import { grantItem, rollBattleLoot, rollGear } from '../src/core/loot.mjs';
import { computeClearRank, normalizeLoadedState } from '../src/core/progression.mjs';
import { swapIn } from '../src/core/partyOps.mjs';
import { createBattleGrid } from '../src/combat/grid.mjs';
import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { AREA_TRACKS } from '../src/audio/areaTracks.mjs';
import { AFFIXES, GEAR_SETS, MAX_ENHANCE, NEW_EQUIPMENT, RARITIES, buildGearVariant, collectGearFx, describeFx, getSetProgress, getSetStats, makeGearId, parseGearId } from '../src/data/equipment.mjs';
import { DIFFICULTIES } from '../src/data/difficulty.mjs';
import { ENEMIES } from '../src/data/enemies.mjs';
import { getEpilogue } from '../src/data/epilogues.mjs';
import { createRecruitHero } from '../src/data/heroes.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { RECIPES, getEnhanceCost } from '../src/data/recipes.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { getShopStock } from '../src/data/shops.mjs';
import { GameApp } from '../src/main.mjs';
import { Renderer } from '../src/gfx/renderer.mjs';
import { collectArt, writeArtBundle } from '../tools/pack_extra_art.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

const party = (ids, level = 7) => ids.map((id) => createHeroInstance(ALL_HERO_DEFS[id], level));
const GEAR = Object.values(ITEMS).filter((i) => i.type === 'equipment');

// ---------------------------------------------------------------------------
// 장비
// ---------------------------------------------------------------------------

test('v9 gear: plenty of it, each piece does something, and everyone has choices in every slot', () => {
  assert.ok(GEAR.length >= 100, `${GEAR.length} pieces`);
  for (const item of GEAR) {
    assert.ok(RARITIES[item.rarity] && item.tier >= 1 && item.tier <= 6, item.id);
    assert.ok(EQUIPMENT_SLOTS.includes(item.slot) && item.desc, item.id);
    assert.ok(Object.values(item.stats).some(Boolean) || Object.keys(item.fx).length > 0, `${item.id} does nothing`);
    if (RARITIES[item.rarity].rank >= 3) assert.ok(describeFx(item.fx).length > 0 || item.set, `${item.id} is precious but plain`);
  }
  for (const id of ALL_HERO_IDS) {
    for (const slot of EQUIPMENT_SLOTS) {
      const n = GEAR.filter((i) => i.slot === slot && i.allowedHeroes.includes(id)).length;
      assert.ok(n >= 5, `${id} has only ${n} choices for ${slot}`);
    }
  }
  for (const [id, set] of Object.entries(GEAR_SETS)) for (const p of set.pieces) assert.ok(ITEMS[p], `${id}: ${p}`);
});

test('v9 gear: affixes and enhancement make real items whose numbers only go up', () => {
  for (const base of Object.values(NEW_EQUIPMENT)) {
    let last = 0;
    for (let plus = 0; plus <= MAX_ENHANCE; plus += 1) {
      const id = makeGearId(base.id, null, plus);
      const item = ITEMS[id];
      assert.equal(item?.id, id);
      assert.deepEqual(parseGearId(id), { baseId: base.id, affix: null, plus });
      const sum = ['atk', 'mag', 'def', 'maxHp', 'maxMp'].reduce((s, k) => s + Math.max(0, item.stats[k] || 0), 0);
      assert.ok(plus === 0 || sum > last, `${id} did not get stronger`);
      last = sum;
    }
  }
  for (const [id, affix] of Object.entries(AFFIXES)) {
    const base = Object.values(NEW_EQUIPMENT).find((i) => affix.slots.includes(i.slot) && !(affix.not && i.fx[affix.not]));
    const item = buildGearVariant(base, id, 2);
    assert.ok(item.name.startsWith(affix.name) && item.name.endsWith('+2'), item.name);
  }
  assert.equal(buildGearVariant(NEW_EQUIPMENT.eq_wolf_hood, 'keen', 0), null, 'a hood cannot be keen');
  assert.equal(ITEMS['eq_wolf_hood~nonsense'], undefined);
});

test('v9 gear: sets switch on piece by piece and reach the battlefield', () => {
  const [kaien] = party(['kaien'], 8);
  const two = { weapon: 'eq_oathkeeper', head: 'eq_border_helm+2', armor: null, accessory: null, relic: null };
  const three = { ...two, armor: 'eq_border_plate' };
  assert.equal(getSetProgress(two)[0].active.length, 1);
  assert.equal(getSetStats(two).def, 8);
  const counter = (equipment) => collectGearFx(equipment, ITEMS).counter || 0;
  assert.ok(counter(three) >= counter(two) + 0.25, 'the third piece brings the counter');

  kaien.equipment = {};
  const bare = computeHeroTotalStats(kaien, ITEMS).def;
  kaien.equipment = three;
  assert.ok(computeHeroTotalStats(kaien, ITEMS).def >= bare + 8);
  const engine = new BattleEngine(createInitialGameState([kaien]), 'grp_road_slimes', { rng: createRNG(3), instant: true });
  assert.equal(engine.units[0].gear.counter, counter(three));
});

test('v9 gear: effects do what the description says', () => {
  const engine = new BattleEngine(createInitialGameState(party(['kaien', 'raven'])), 'grp_sanctum_captain', { rng: createRNG(7), instant: true });
  const [kaien] = engine.units;
  const foe = engine.units.find((u) => u.isBoss);
  const place = (gear) => {
    for (const u of engine.units) if (u !== kaien && u !== foe) Object.assign(u, { hp: 0, alive: false });
    Object.assign(kaien, { col: 5, row: 2, statuses: [], gear, eva: 0, hp: kaien.maxHp, hasActed: false, cp: 100 });
    Object.assign(foe, { col: 6, row: 2, dir: 'left', statuses: [], eva: 0 });
    engine.grid = createBattleGrid([], []);
    engine.activeUnit = kaien;
    engine.phase = 'PLAYER_COMMAND';
    return engine._computeStrikePreview(kaien, foe).amount;
  };
  const plain = place({});
  assert.ok(place({ allDmg: 0.2 }) > plain * 1.1);
  assert.ok(place({ bossDmg: 0.3 }) > plain * 1.2);
  place({ lifesteal: 0.3 });
  kaien.hp = 20;
  engine.executeAttack(6, 2);
  assert.ok(kaien.hp > 20, 'lifesteal heals');
  place({ thorns: 0.5 });
  const before = foe.hp;
  for (let i = 0; i < 6 && kaien.hp === kaien.maxHp; i += 1) engine._resolveOffensiveStrike(foe, kaien);
  assert.ok(kaien.hp < kaien.maxHp && foe.hp < before, 'thorns hurt back');
});

test('v9 loot: bosses always drop gear, drops suit the party, and bad luck runs out', () => {
  const ids = ['kaien', 'garret'];
  const state = createInitialGameState(party(ids));
  const boss = { isBoss: true, level: 6, gearPool: ENEMIES.mine_golem.gearPool };
  assert.ok(boss.gearPool.length > 0);
  for (let seed = 1; seed <= 30; seed += 1) {
    const got = rollBattleLoot(createRNG(seed), { killed: [boss], gameState: state });
    assert.ok(got.length >= 1);
    for (const id of got) assert.equal(ITEMS[id]?.type, 'equipment', id);
    const any = rollGear(createRNG(seed), { tier: 3, heroIds: ids });
    assert.ok(ITEMS[any].allowedHeroes.some((h) => ids.includes(h)), any);
  }
  const rng = createRNG(99);
  let dry = 0;
  let worst = 0;
  for (let i = 0; i < 400; i += 1) {
    dry = rollBattleLoot(rng, { killed: [{ level: 3 }], gameState: state }).length ? 0 : dry + 1;
    worst = Math.max(worst, dry);
  }
  assert.ok(worst <= 12, `${worst} fights in a row without gear`);
});

test('v9 forge: enhancing, crafting and melting trade fairly', () => {
  const state = createInitialGameState(party(['kaien']));
  state.gold = 99999;
  Object.assign(state.inventory, { mat_iron_ore: 99, mat_mana_shard: 99, mat_star_ore: 99, mat_beast_hide: 99, mat_beast_fang: 99 });
  const [kaien] = state.party;
  const base = kaien.equipment.weapon;
  const weapon = () => getForgeGear(state).find((e) => e.hero === kaien && e.slot === 'weapon');
  for (let plus = 1; plus <= MAX_ENHANCE; plus += 1) {
    const { gold } = state;
    const entry = weapon();
    const cost = getEnhanceCost(entry.def);
    assert.equal(enhanceGear(state, entry), makeGearId(base, null, plus));
    assert.equal(state.gold, gold - cost.gold);
  }
  assert.equal(enhanceGear(state, weapon()), null, 'there is a ceiling');

  for (const r of RECIPES) for (const id of [r.id, ...Object.keys(r.mats)]) assert.ok(ITEMS[id], `${r.id}: ${id}`);
  const pick = getRecipeEntries(state).find((e) => e.ready && e.known);
  assert.equal(craftGear(state, pick), pick.id);
  assert.equal(state.inventory[pick.id], 1);

  grantItem(state, 'eq_rusty_dirk', 2);
  const got = meltGear(state, getMeltGear(state).find((e) => e.id === 'eq_rusty_dirk'), 1);
  assert.ok(Object.values(got).some((n) => n > 0));
  assert.equal(state.inventory.eq_rusty_dirk, 1);
  const worn = { ...kaien.equipment };
  meltAll(state);
  assert.deepEqual(kaien.equipment, worn, 'melting never touches what is worn');
});

test('v9 shops: every shelf sells real things, and more of them as the story moves on', () => {
  const fresh = createInitialGameState(party(['kaien']));
  const later = createInitialGameState(party(['kaien'], 9));
  Object.assign(later.flags, { ravenJoined: true, treantDefeated: true, cultCaptainDefeated: true, valenDefeated: true });
  const types = new Set(Object.values(MAPS).flatMap((m) => m.npcs || []).map((n) => n.shopType).filter(Boolean));
  for (const type of ['item', 'weapon', ...types]) {
    const stock = getShopStock(type, fresh);
    assert.ok(stock.length > 0, type);
    for (const id of getShopStock(type, later)) assert.ok(ITEMS[id]?.price > 0, `${type}: ${id}`);
  }
  assert.ok(getShopStock('weapon', later).length > getShopStock('weapon', fresh).length);
});

// ---------------------------------------------------------------------------
// 소리 · 엔딩 · 저장
// ---------------------------------------------------------------------------

test('v9 music: new tracks are well-formed and every map plays a known one', () => {
  for (const [id, t] of Object.entries(AREA_TRACKS)) {
    assert.ok(BGM_IDS.includes(id), id);
    assert.ok(t.lead.length >= t.barLen * 8, `${id} is too short`);
    for (const voice of ['pad', 'bass', 'drums']) assert.equal(t[voice].length, t.lead.length, `${id} ${voice}`);
    for (const n of [...t.lead, ...t.bass]) assert.ok(n === null || (Number.isInteger(n) && n >= 24 && n <= 100), `${id}: ${n}`);
  }
  for (const [id, m] of Object.entries(MAPS)) assert.ok(BGM_IDS.includes(m.bgm), `${id}: ${m.bgm}`);
});

test('v9 ending: the rank rewards the road taken, and every companion has two closing stories', () => {
  const state = createInitialGameState(party(['kaien', 'seria', 'raven', 'aira']));
  assert.equal(computeClearRank(state), 'B');
  state.quests.completed = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`q${i}`, true]));
  state.reserve = party(['marco', 'ellen', 'bron', 'garret', 'mongle']);
  assert.equal(computeClearRank(state), 'S');
  for (const id of ALL_HERO_IDS) {
    const plain = getEpilogue(id, 1);
    const close = getEpilogue(id, 5);
    assert.ok(plain && close, id);
    assert.notDeepEqual(plain, close, id);
  }
});

test('v9 save: new places, gear and reserves survive a round trip, and play goes on after the ending', () => {
  installMockSurfaces();
  try {
    const app = new GameApp(createMockCanvas(1280, 720));
    app.startNewGame({ skipIntro: true, difficulty: 'hard' });
    const s = app.gameState;
    s.party = [s.party[0], ...['marco', 'mongle', 'ellen'].map((id) => createRecruitHero(id, 6))];
    s.reserve = [createRecruitHero('garret', 6)];
    s.party[0].equipment.weapon = 'eq_steel_sword~keen+4';
    for (const mapId of Object.keys(MAPS)) {
      const cur = app.gameState;
      app.worldEngine.initMap(cur, mapId, 'default');
      const { x, y } = cur.world;
      app.saveManager.save(SAVE_SLOTS.SLOT_2, cur, MAPS[mapId].name);
      app.worldEngine.initMap(cur, 'elmheart_town', 'default');
      assert.equal(app.loadFromSlot(SAVE_SLOTS.SLOT_2), true, mapId);
      assert.deepEqual([app.gameState.world.mapId, app.gameState.world.x, app.gameState.world.y], [mapId, x, y]);
      app.render();
      assert.equal(app.gameState.scene, SCENES.FIELD, mapId);
    }
    const back = app.gameState;
    assert.notEqual(back, s, 'loading makes a new state');
    assert.equal(back.party[0].equipment.weapon, 'eq_steel_sword~keen+4');
    assert.deepEqual(back.party.map((h) => h.id), ['kaien', 'marco', 'mongle', 'ellen']);
    assert.equal(back.options.difficulty, 'hard');
    swapIn(back, 'garret', 1);
    assert.equal(back.party[1].id, 'garret');
    assert.equal(back.reserve[0].id, 'marco');

    back.options.battleSpeed = 2;
    app.startBattle('grp_road_slimes');
    assert.equal(app.battleEngine.battleSpeed, 2);
    app.battleEngine.toggleBattleSpeed();
    assert.equal(back.options.battleSpeed, 1, 'the speed picked in battle is remembered');
    app.battleEngine = null;

    back.flags.gameCleared = true;
    back.scene = SCENES.ENDING;
    app._continueAfterEnding();
    assert.equal(app.gameState.scene, SCENES.FIELD);
    assert.equal(app.gameState.world.mapId, 'elmheart_town');
    assert.equal(app.gameState.flags.postGame, true);
  } finally {
    uninstallMockSurfaces();
  }
});

test('v9 save: a v8 save opens with nothing lost', () => {
  const store = new Map();
  const saves = new SaveManager({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) });
  const old = createInitialGameState(party(['kaien', 'seria', 'raven', 'aira'], 8));
  for (const key of ['reserve', 'bonds', 'codex', 'options', 'tower']) delete old[key];
  for (const h of old.party) h.equipment = { weapon: h.equipment.weapon, armor: 'eq_saint_robe', accessory: 'eq_removed_thing' };
  old.inventory = { it_herb_small: 4, eq_crimson_sword: 1 };
  old.flags = { treantDefeated: true, gameCleared: true };
  old.world.defeatedSymbols = { sym_road_slime_1: true };
  delete old.world.defeatedAt;
  saves.save(SAVE_SLOTS.SLOT_1, old);

  const s = normalizeLoadedState(saves.load(SAVE_SLOTS.SLOT_1).state);
  assert.deepEqual(s.reserve, []);
  for (const h of s.party) {
    assert.deepEqual(EQUIPMENT_SLOTS.filter((slot) => h.equipment[slot] === undefined), []);
    assert.equal(h.equipment.armor, 'eq_saint_robe');
    assert.equal(h.equipment.accessory, null, 'unknown gear is taken off, not crashed on');
  }
  assert.equal(s.inventory.it_herb_small, 4);
  assert.ok(s.codex.items.eq_crimson_sword, 'things already owned are in the codex');
  const engine = new BattleEngine(s, 'grp_sanctum_valen', { rng: createRNG(1), instant: true });
  assert.equal(engine.difficulty, DIFFICULTIES.normal);
});

test('v9 save: a save that still uses the old ultimate field name and ids keeps every ultimate', () => {
  const store = new Map();
  const saves = new SaveManager({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) });
  const old = createInitialGameState(party(['kaien', 'seria', 'raven', 'aira'], 8));
  old.reserve = ['marco', 'mongle'].map((id) => createRecruitHero(id, 6));
  const want = {};
  for (const h of [...old.party, ...old.reserve]) {
    want[h.id] = h.ultId;
    assert.ok(h.ultId?.startsWith('ult_'), `${h.id} has an ultimate to begin with`);
    h.sCraftId = h.ultId.replace(/^ult_/, 'sc_'); // 2026-12-23 전 세이브는 이 필드 이름과 접두어로 저장했다
    delete h.ultId;
  }
  old.party[0].skills.push('sc_crimson_dawn');
  saves.save(SAVE_SLOTS.SLOT_1, old);

  const s = normalizeLoadedState(saves.load(SAVE_SLOTS.SLOT_1).state);
  for (const h of [...s.party, ...s.reserve]) {
    assert.equal(h.ultId, want[h.id]);
    assert.ok(SKILLS[h.ultId], `${h.ultId} is a known skill`);
    assert.equal('sCraftId' in h, false, 'the old field is gone after loading');
    assert.equal(h.skills.some((id) => id.startsWith('sc_')), false, 'no old ids are left in the skill list');
  }
  const engine = new BattleEngine(s, 'grp_sanctum_valen', { rng: createRNG(1), instant: true });
  assert.equal(engine.units.find((u) => u.id === 'kaien')?.ultId, 'ult_crimson_dawn');
});

// ---------------------------------------------------------------------------
// 새 그림 넣는 자리
// ---------------------------------------------------------------------------

test('v9 extra art: new pictures are packed without touching the originals, and wrong files are explained', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'estellia-art-'));
  const png = (w, h, type = 6) => {
    const b = Buffer.alloc(40);
    b.writeUInt32BE(0x89504e47, 0);
    b.writeUInt32BE(w, 16);
    b.writeUInt32BE(h, 20);
    b[25] = type;
    return b;
  };
  const put = (file, data) => {
    fs.mkdirSync(path.join(root, 'art_extra', path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(root, 'art_extra', file), data);
  };
  try {
    assert.deepEqual(collectArt(root), { art: {}, notes: [] }, 'an empty project is fine');
    put('cutins/kaien.png', png(1000, 720));
    put('cutins/seria.png', png(1000, 720, 2));
    put('portraits/nobody.png', png(448, 448));
    put('portraits/npc_guard.png', png(448, 300));
    put('battles/lake.png', png(1280, 720));
    put('battles/swamp.png', Buffer.from('not a picture, only words pretending'));
    put('title/title.png', png(1280, 720));
    put('monsters/lake_queen.png', png(512, 512));
    put('monsters/lake_queen_attack.png', png(512, 512));
    put('monsters/slime_azure.png', png(512, 512)); // 원화가 있는 적은 바꾸지 않는다
    const { art, notes } = collectArt(root);
    assert.deepEqual(Object.fromEntries(Object.entries(art).map(([k, v]) => [k, Object.keys(v)])), { portraits: ['npc_guard'], cutins: ['kaien', 'seria'], battles: ['lake'], monsters: ['lake_queen', 'lake_queen_attack'], title: ['title'] });
    const said = (file, word) => notes.some((n) => n.includes(file) && n.includes(word));
    assert.ok(said('nobody.png', '없는 이름'));
    assert.ok(said('npc_guard.png', '정사각형'));
    assert.ok(said('seria.png', '투명'));
    assert.ok(said('slime_azure.png', '없는 이름'));
    assert.ok(said('swamp.png', 'PNG'));
    assert.equal(notes.length, 5, notes.join('\n'));

    const { out } = writeArtBundle(root);
    const sandbox = {};
    new Function('globalThis', fs.readFileSync(out, 'utf8'))(sandbox);
    assert.match(sandbox.__GAME_ART__.cutins.kaien, /^data:image\/png;base64,/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('v9 extra art: the game prefers a new picture and falls back to the original', () => {
  installMockSurfaces();
  const before = { art: globalThis.__GAME_ART__, Image: globalThis.Image };
  try {
    globalThis.Image = class { constructor() { this.complete = true; this.naturalWidth = 100; this.naturalHeight = 100; } };
    const renderer = new Renderer(createMockCanvas(1280, 720), { portraits: { kaien: 'old-kaien', seria: 'old-seria', valen: 'old-valen' }, battleBgs: { road: 'old-road' }, titleBg: 'old-title' });
    globalThis.__GAME_ART__ = { portraits: { kaien: 'new-kaien', valen: 'new-valen' }, cutins: { npc_guard: 'new-marco' }, battles: { road: 'new-road' } };
    assert.equal(renderer.getPortraitImage('kaien').src, 'new-kaien');
    assert.equal(renderer.getPortraitImage('seria').src, 'old-seria');
    assert.equal(renderer.getPortraitImage('boss_valen_p2').src, 'new-valen');
    assert.equal(renderer.getCutInImage('marco', undefined, 'npc_guard').src, 'new-marco');
    assert.equal(renderer.getCutInImage('kaien'), null);
    assert.equal(renderer.getTitleBgImage().src, 'old-title');
    assert.equal(renderer._getBattleBackdrop('road').src, 'new-road');

    // 몬스터: 그림 한 장으로 전투와 필드를 모두 채우고, 자세 그림은 있을 때만 쓴다
    const usual = renderer._resolveSpriteBattleDrawable('lake_queen', 'idle');
    globalThis.__GAME_ART__ = { monsters: { lake_queen: 'new-queen', lake_queen_attack: 'new-queen-attack' } };
    const stand = renderer._resolveSpriteBattleDrawable('lake_queen', 'idle');
    const attack = renderer._resolveSpriteBattleDrawable('lake_queen', 'attack');
    const hit = renderer._resolveSpriteBattleDrawable('lake_queen', 'hit');
    assert.notEqual(stand.drawSrc, usual.drawSrc);
    assert.notEqual(attack.drawSrc, stand.drawSrc);
    assert.equal(stand.sheet.battleFacing, 'left');
    for (const look of [stand, attack, hit]) assert.equal(look.height, usual.height, 'the size on the field does not change');
    assert.equal(renderer._resolveSpriteBattleDrawable('lake_queen', 'idle').drawSrc, stand.drawSrc, 'fitted once');
    assert.notEqual(renderer._resolveSpriteFieldDrawable('lake_queen', 'right', 0).drawSrc, renderer._resolveSpriteFieldDrawable('lake_queen', 'left', 0).drawSrc);

    delete globalThis.__GAME_ART__;
    assert.equal(renderer.getPortraitImage('kaien').src, 'old-kaien');
    assert.equal(renderer._resolveSpriteBattleDrawable('lake_queen', 'idle').drawSrc, usual.drawSrc);
  } finally {
    globalThis.__GAME_ART__ = before.art;
    globalThis.Image = before.Image;
    uninstallMockSurfaces();
  }
});
