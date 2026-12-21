import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HERO_IDS,
  ALL_HERO_IDS,
  MAP_IDS,
  QUEST_IDS,
  ELEMENTS,
  AOE_SHAPES,
  STATUS_IDS,
  EQUIPMENT_SLOTS,
  BATTLE_COLS,
  BATTLE_ROWS,
} from '../src/core/constants.mjs';
import { HERO_DEFS, getStarterParty, createRecruitHero } from '../src/data/heroes.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { ITEMS, SHOP_STOCK } from '../src/data/items.mjs';
import { ENEMIES, ENEMY_GROUPS } from '../src/data/enemies.mjs';
import { QUESTS } from '../src/data/quests.mjs';
import { DIALOGUES } from '../src/data/dialogues.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { KNOWN_GROUND_IDS, KNOWN_DECOR_IDS } from '../src/gfx/tileGenerator.mjs';
import { SPRITE_IDS } from '../src/gfx/spriteGenerator.mjs';
import { getVariantBase } from '../src/gfx/spriteVariants.mjs';

const ORTHO_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function bfsReachable(map, startX, startY, openedTiles = new Set()) {
  const visited = new Set();
  const key = (x, y) => `${x},${y}`;
  const isWalkable = (x, y) => {
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
    if (openedTiles.has(key(x, y))) return true;
    return map.collision[y][x] === false;
  };

  if (!isWalkable(startX, startY)) {
    return visited;
  }

  const queue = [[startX, startY]];
  visited.add(key(startX, startY));
  let head = 0;

  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    for (const [dx, dy] of ORTHO_DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      const nk = key(nx, ny);
      if (visited.has(nk) || !isWalkable(nx, ny)) continue;
      visited.add(nk);
      queue.push([nx, ny]);
    }
  }
  return visited;
}

function isTileOrNeighborVisited(visited, x, y) {
  if (visited.has(`${x},${y}`)) return true;
  return ORTHO_DIRS.some(([dx, dy]) => visited.has(`${x + dx},${y + dy}`));
}

test('HERO_IDS and HERO_DEFS integrity', () => {
  assert.deepEqual(HERO_IDS, ['kaien', 'seria', 'raven', 'aira']);
  for (const heroId of HERO_IDS) {
    const def = HERO_DEFS[heroId];
    assert.ok(def, `Missing hero definition for ${heroId}`);
    assert.equal(def.id, heroId);
    assert.ok(def.name && def.name.length > 0);
    assert.ok(ELEMENTS.includes(def.element), `Invalid hero element: ${def.element}`);
    assert.ok(SKILLS[def.sCraftId], `Missing S-Craft skill ${def.sCraftId} for ${heroId}`);
    for (const sid of def.skills) {
      assert.ok(SKILLS[sid], `Missing starter skill ${sid} for ${heroId}`);
    }
    for (const entry of def.skillProgression || []) {
      assert.ok(SKILLS[entry.skillId], `Missing progression skill ${entry.skillId} for ${heroId}`);
      assert.ok(entry.unlockLevel >= 1);
    }
    for (const slot of EQUIPMENT_SLOTS) {
      const eqId = def.startEquip?.[slot];
      if (eqId) {
        assert.ok(ITEMS[eqId], `Missing startEquip ${eqId} for ${heroId}`);
        assert.equal(ITEMS[eqId].slot, slot);
      }
    }
  }
  assert.equal(getStarterParty().length, 2);
  assert.equal(createRecruitHero('raven', 3).level, 3);
  assert.equal(createRecruitHero('aira', 5).level, 5);
});

test('SKILLS and ITEMS integrity', () => {
  const skillEntries = Object.values(SKILLS);
  assert.ok(skillEntries.length >= 20);
  for (const sk of skillEntries) {
    assert.ok(sk.id && sk.name);
    assert.ok(ELEMENTS.includes(sk.element), `Invalid skill element ${sk.element} on ${sk.id}`);
    assert.ok(AOE_SHAPES.includes(sk.shape), `Invalid skill shape ${sk.shape} on ${sk.id}`);
    if (sk.statusEffect) {
      assert.ok(STATUS_IDS.includes(sk.statusEffect.id), `Invalid statusEffect ${sk.statusEffect.id} on ${sk.id}`);
    }
    if (sk.buffEffect) {
      assert.ok(STATUS_IDS.includes(sk.buffEffect.id), `Invalid buffEffect ${sk.buffEffect.id} on ${sk.id}`);
    }
  }

  const itemEntries = Object.values(ITEMS);
  assert.ok(itemEntries.length >= 25);
  for (const item of itemEntries) {
    assert.ok(item.id && item.name);
    assert.ok(['consumable', 'equipment', 'key', 'material'].includes(item.type), `Invalid item type on ${item.id}`);
    if (item.type === 'equipment') {
      assert.ok(EQUIPMENT_SLOTS.includes(item.slot), `Invalid equip slot on ${item.id}`);
      assert.ok(Array.isArray(item.allowedHeroes) && item.allowedHeroes.length > 0);
      for (const hid of item.allowedHeroes) {
        assert.ok(ALL_HERO_IDS.includes(hid), `Invalid allowedHero ${hid} on ${item.id}`);
      }
    }
    if (item.shape) {
      assert.ok(AOE_SHAPES.includes(item.shape), `Invalid item shape ${item.shape} on ${item.id}`);
    }
  }

  for (const stockList of [SHOP_STOCK.weapon, SHOP_STOCK.item]) {
    assert.ok(stockList.length > 0);
    for (const itemId of stockList) {
      assert.ok(ITEMS[itemId], `Missing shop stock item ${itemId}`);
    }
  }
});

test('ENEMIES and ENEMY_GROUPS integrity', () => {
  for (const enemy of Object.values(ENEMIES)) {
    assert.ok(enemy.id && enemy.name);
    assert.ok(enemy.hp > 0 && enemy.spd > 0);
    for (const w of enemy.weaknesses || []) {
      assert.ok(ELEMENTS.includes(w), `Invalid weakness ${w} on ${enemy.id}`);
    }
    for (const r of enemy.resistances || []) {
      assert.ok(ELEMENTS.includes(r), `Invalid resistance ${r} on ${enemy.id}`);
    }
    for (const sid of enemy.skills || []) {
      assert.ok(SKILLS[sid], `Missing enemy skill ${sid} on ${enemy.id}`);
    }
    for (const drop of enemy.drops || []) {
      assert.ok(ITEMS[drop.itemId], `Missing drop item ${drop.itemId} on ${enemy.id}`);
    }
  }

  for (const group of Object.values(ENEMY_GROUPS)) {
    assert.ok(group.id && group.name);
    assert.ok(Array.isArray(group.members) && group.members.length > 0);
    for (const m of group.members) {
      assert.ok(ENEMIES[m.enemyId], `Missing enemyId ${m.enemyId} in group ${group.id}`);
      assert.ok(m.col >= 0 && m.col < BATTLE_COLS, `Out of bounds col in ${group.id}`);
      assert.ok(m.row >= 0 && m.row < BATTLE_ROWS, `Out of bounds row in ${group.id}`);
    }
  }
});

test('QUEST_IDS, QUESTS, and DIALOGUES integrity', () => {
  assert.deepEqual(QUEST_IDS, ['q_slime_hunt', 'q_herb_gather', 'q_lost_lockbox', 'q_ancient_tablets']);
  assert.deepEqual(Object.keys(QUESTS).slice(0, 4), [...QUEST_IDS], 'the classic quests stay on top of the board');
  for (const qid of Object.keys(QUESTS)) {
    const q = QUESTS[qid];
    assert.ok(q, `Missing quest ${qid}`);
    assert.equal(q.id, qid);
    assert.ok(q.requiredCount >= 1);
    if (q.type === 'kill') assert.ok(ENEMIES[q.targetId], `Missing target enemy ${q.targetId}`);
    if (q.type === 'collect') assert.ok(ITEMS[q.targetId], `Missing target item ${q.targetId}`);
    if (q.type === 'interact') assert.ok(Array.isArray(q.targetIds) && q.targetIds.length === q.requiredCount);
    for (const rw of q.rewardItems || []) {
      assert.ok(ITEMS[rw.itemId], `Missing reward item ${rw.itemId} in ${qid}`);
    }
  }

  const dlgEntries = Object.entries(DIALOGUES);
  assert.ok(dlgEntries.length >= 15);
  for (const [dlgId, steps] of dlgEntries) {
    assert.ok(Array.isArray(steps) && steps.length > 0, `Empty dialogue ${dlgId}`);
    for (const step of steps) {
      assert.ok(step.speaker && step.text, `Missing speaker/text in ${dlgId}`);
      if (step.action?.type === 'start_battle') {
        assert.ok(ENEMY_GROUPS[step.action.groupId], `Missing groupId ${step.action.groupId} in ${dlgId}`);
      }
      if (step.action?.type === 'recruit') {
        assert.ok(HERO_IDS.includes(step.action.heroId), `Invalid recruit hero ${step.action.heroId} in ${dlgId}`);
      }
    }
  }
});

test('MAPS dimensions, portals, spawns, and BFS reachability across every map', () => {
  assert.deepEqual([...MAP_IDS].sort(), Object.keys(MAPS).sort(), 'every map is registered');
  assert.ok(MAP_IDS.length >= 25, 'the world has branching areas, towns and interiors');
  for (const mapId of MAP_IDS) {
    const map = MAPS[mapId];
    assert.ok(map, `Missing map ${mapId}`);
    assert.equal(map.id, mapId);
    assert.ok(map.width > 0 && map.height > 0);

    // 1. Exact layer dimensions
    for (const layerName of ['ground', 'decor', 'overhead', 'collision']) {
      const layer = map[layerName];
      assert.ok(Array.isArray(layer), `${mapId}.${layerName} must be array`);
      assert.equal(layer.length, map.height, `${mapId}.${layerName} height mismatch`);
      for (let y = 0; y < map.height; y += 1) {
        assert.equal(layer[y].length, map.width, `${mapId}.${layerName}[${y}] width mismatch`);
      }
    }

    // 2. Spawns exist & are walkable
    const defSpawn = map.spawns?.default;
    assert.ok(defSpawn, `${mapId} missing default spawn`);
    for (const [spawnName, sp] of Object.entries(map.spawns)) {
      assert.equal(
        map.collision[sp.y]?.[sp.x],
        false,
        `${mapId}.spawns.${spawnName} (${sp.x},${sp.y}) is not walkable`
      );
    }

    // 3. Portals target valid maps/spawns & valid dialogues
    for (const pt of map.portals || []) {
      const targetMap = MAPS[pt.targetMap];
      assert.ok(targetMap, `${mapId} portal ${pt.id} targets missing map ${pt.targetMap}`);
      const targetSpawn = targetMap.spawns?.[pt.targetSpawn || 'default'];
      assert.ok(targetSpawn, `${mapId} portal ${pt.id} targets missing spawn ${pt.targetSpawn}`);
      assert.equal(
        targetMap.collision[targetSpawn.y][targetSpawn.x],
        false,
        `Target spawn ${pt.targetMap}.${pt.targetSpawn} is not walkable`
      );
      if (pt.blockedDialogueId) {
        assert.ok(DIALOGUES[pt.blockedDialogueId], `Missing blockedDialogueId ${pt.blockedDialogueId}`);
      }
    }

    // 4. Initial BFS without switches must reach all switches
    const initialVisited = bfsReachable(map, defSpawn.x, defSpawn.y);
    const openedTiles = new Set();
    for (const entry of map.flagTiles || []) {
      for (const tile of entry.tiles) if (!tile.solid) openedTiles.add(`${tile.x},${tile.y}`);
    }
    for (const sw of map.switches || []) {
      assert.ok(
        isTileOrNeighborVisited(initialVisited, sw.x, sw.y),
        `${mapId} switch ${sw.id} at (${sw.x},${sw.y}) not reachable before switches`
      );
      if (sw.dialogueId) assert.ok(DIALOGUES[sw.dialogueId]);
      for (const tile of sw.opensTiles || []) {
        if (!tile.solid) {
          openedTiles.add(`${tile.x},${tile.y}`);
        }
      }
    }

    // 5. Full BFS with switches active reaches every portal, NPC, chest, switch, node, symbol, and trigger
    const fullVisited = bfsReachable(map, defSpawn.x, defSpawn.y, openedTiles);

    for (const pt of map.portals || []) {
      assert.ok(
        fullVisited.has(`${pt.x},${pt.y}`),
        `${mapId} portal ${pt.id} at (${pt.x},${pt.y}) not reachable`
      );
    }

    for (const npc of map.npcs || []) {
      assert.ok(
        isTileOrNeighborVisited(fullVisited, npc.x, npc.y),
        `${mapId} npc ${npc.id} at (${npc.x},${npc.y}) not reachable`
      );
      if (npc.dialogueId) assert.ok(DIALOGUES[npc.dialogueId]);
    }

    for (const chest of map.chests || []) {
      assert.ok(
        isTileOrNeighborVisited(fullVisited, chest.x, chest.y),
        `${mapId} chest ${chest.id} at (${chest.x},${chest.y}) not reachable`
      );
      if (chest.itemId) assert.ok(ITEMS[chest.itemId]);
    }

    for (const node of map.nodes || []) {
      assert.ok(
        isTileOrNeighborVisited(fullVisited, node.x, node.y),
        `${mapId} node ${node.id} at (${node.x},${node.y}) not reachable`
      );
      if (node.itemId) assert.ok(ITEMS[node.itemId]);
      if (node.dialogueId) assert.ok(DIALOGUES[node.dialogueId]);
    }

    for (const sym of map.symbols || []) {
      assert.ok(
        fullVisited.has(`${sym.x},${sym.y}`),
        `${mapId} symbol ${sym.id} at (${sym.x},${sym.y}) not reachable`
      );
      assert.ok(ENEMY_GROUPS[sym.groupId], `Missing group ${sym.groupId} on ${sym.id}`);
    }

    for (const trg of map.triggers || []) {
      const w = trg.w || 1;
      const h = trg.h || 1;
      let anyReachable = false;
      for (let ty = trg.y; ty < trg.y + h; ty += 1) {
        for (let tx = trg.x; tx < trg.x + w; tx += 1) {
          if (fullVisited.has(`${tx},${ty}`)) anyReachable = true;
        }
      }
      assert.ok(anyReachable, `${mapId} trigger ${trg.id} not reachable`);
      if (trg.dialogueId) assert.ok(DIALOGUES[trg.dialogueId]);
      if (trg.battleGroupId) assert.ok(ENEMY_GROUPS[trg.battleGroupId]);
      if (trg.afterDialogueId) assert.ok(DIALOGUES[trg.afterDialogueId]);
    }
  }
});

test('Zero-fallback asset ID coverage across all MAPS and ENEMIES', () => {
  const groundSet = new Set(KNOWN_GROUND_IDS);
  const decorSet = new Set(KNOWN_DECOR_IDS);
  const spriteSet = new Set(SPRITE_IDS);

  for (const [mapId, map] of Object.entries(MAPS)) {
    for (let y = 0; y < map.height; y += 1) {
      for (let x = 0; x < map.width; x += 1) {
        const g = map.ground[y][x];
        assert.ok(groundSet.has(g), `${mapId} (${x},${y}) unmapped ground '${g}'`);
        const d = map.decor[y][x];
        if (d) assert.ok(decorSet.has(d), `${mapId} (${x},${y}) unmapped decor '${d}'`);
        const o = map.overhead[y][x];
        if (o) assert.ok(decorSet.has(o), `${mapId} (${x},${y}) unmapped overhead '${o}'`);
      }
    }
    for (const npc of map.npcs || []) {
      const sid = getVariantBase(npc.spriteId || npc.id);
      assert.ok(spriteSet.has(sid), `${mapId} npc ${npc.id} unmapped spriteId '${sid}'`);
    }
    for (const sym of map.symbols || []) {
      const sid = getVariantBase(sym.spriteId || sym.enemySpriteId);
      assert.ok(spriteSet.has(sid), `${mapId} symbol ${sym.id} unmapped sprite '${sid}'`);
    }
  }

  for (const [enemyId, enemy] of Object.entries(ENEMIES)) {
    const sid = getVariantBase(enemy.spriteId || enemyId);
    assert.ok(spriteSet.has(sid), `Enemy ${enemyId} unmapped spriteId '${sid}'`);
  }
});

test('Every dialogue portrait, hero portrait, enemy sprite portrait, and item has a baked image', async () => {
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const code = fs.readFileSync(new URL('../dist/assets.bundle.js', import.meta.url), 'utf8');
  const sandbox = { globalThis: null };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  const assets = sandbox.__GAME_ASSETS__;
  assert.ok(assets, 'asset bundle must define __GAME_ASSETS__');

  const aliases = {
    boss_valen: 'valen',
    boss_valen_p2: 'valen',
    valen_p2: 'valen',
    npc_blacksmith: 'npc_smith',
    npc_villager_f: 'npc_girl',
    goddess_statue: 'statue_goddess',
    statue_fairy: 'statue_goddess',
  };
  const isPng = (u) => typeof u === 'string' && u.startsWith('data:image/png;base64,') && u.length > 200;

  const portraitIds = new Set(HERO_IDS);
  for (const steps of Object.values(DIALOGUES)) {
    for (const step of steps) {
      const pid = step.portraitId || step.portrait;
      if (pid) portraitIds.add(pid);
    }
  }
  for (const enemy of Object.values(ENEMIES)) portraitIds.add(enemy.spriteId || enemy.id);
  for (const pid of portraitIds) {
    const base = getVariantBase(pid); // 변형 몬스터는 바탕 원화를 실행 중에 다시 칠한다
    if (base === 'chest_closed') continue; // 미믹은 상자 그림을 얼굴로 쓴다
    const key = aliases[base] || base;
    assert.ok(isPng(assets.portraits?.[key]), `Missing baked portrait for '${pid}' (key '${key}')`);
  }

  for (const itemId of Object.keys(ITEMS)) {
    assert.ok(isPng(assets.itemIcons?.[itemId]), `Missing baked item icon for '${itemId}'`);
  }
  assert.equal(Object.keys(assets.itemIcons).length, Object.keys(ITEMS).length);
});
