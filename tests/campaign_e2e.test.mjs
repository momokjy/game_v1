import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SCENES,
  TILE_SIZE,
  QUEST_IDS,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
} from '../src/core/constants.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { manhattan } from '../src/combat/grid.mjs';
import { GameApp } from '../src/main.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => mapDelete(store, k),
  };
}
function mapDelete(m, k) {
  m.delete(k);
}

function advanceDialogue(app, maxSteps = 40) {
  let guard = 0;
  while (app.gameState.scene === SCENES.DIALOGUE && guard < maxSteps) {
    guard += 1;
    app.input.tapKey('Enter');
    app.step(1 / 60);
  }
  assert.notEqual(app.gameState.scene, SCENES.DIALOGUE, 'Dialogue did not finish in time');
}

function walkToTile(app, targetTx, targetTy, { stopBefore = false, avoidTriggers = false, stopOnDialogue = false, maxAttempts = 8 } = {}) {
  const state = app.gameState;
  const world = app.worldEngine;
  const startMapId = state.world.mapId;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (state.scene === SCENES.DIALOGUE && stopOnDialogue) {
      return;
    }
    if (state.scene === SCENES.BATTLE || state.scene === SCENES.DIALOGUE) {
      resolveCurrentBattle(app);
    }
    if (state.world.mapId !== startMapId || state.scene !== SCENES.FIELD) {
      return;
    }

    const map = world.getMapForState(state);
    const startTx = Math.floor((state.world.x + TILE_SIZE / 2) / TILE_SIZE);
    const startTy = Math.floor((state.world.y + TILE_SIZE / 2) / TILE_SIZE);

    if (stopBefore && Math.abs(startTx - targetTx) + Math.abs(startTy - targetTy) === 1) {
      break;
    }
    if (!stopBefore && startTx === targetTx && startTy === targetTy) {
      return;
    }

    // Build blocked entity set (NPCs, chests, switches, nodes)
    const blockedEnts = new Set();
    for (const list of [map.npcs, map.chests, map.switches, map.nodes]) {
      for (const ent of list || []) {
        blockedEnts.add(`${ent.x},${ent.y}`);
      }
    }
    if (avoidTriggers) {
      for (const trg of map.triggers || []) {
        if (trg.onceFlag && state.flags?.[trg.onceFlag]) continue;
        for (let ty = trg.y; ty < trg.y + (trg.h || 1); ty += 1) {
          for (let tx = trg.x; tx < trg.x + (trg.w || 1); tx += 1) {
            blockedEnts.add(`${tx},${ty}`);
          }
        }
      }
    }

    // BFS on tile grid
    const key = (x, y) => `${x},${y}`;
    const goalKey = key(targetTx, targetTy);
    const queue = [[startTx, startTy]];
    const visited = new Set([key(startTx, startTy)]);
    const parent = new Map();
    let foundGoal = null;
    let head = 0;

    while (head < queue.length) {
      const [cx, cy] = queue[head++];
      if (stopBefore ? (Math.abs(cx - targetTx) + Math.abs(cy - targetTy) === 1) : (cx === targetTx && cy === targetTy)) {
        foundGoal = [cx, cy];
        break;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        const nk = key(nx, ny);
        if (visited.has(nk)) continue;
        if (world.isTileSolid(state, map, nx, ny)) continue;
        if (blockedEnts.has(nk)) continue;
        visited.add(nk);
        parent.set(nk, key(cx, cy));
        queue.push([nx, ny]);
      }
    }

    assert.ok(foundGoal, `No walkable path from (${startTx},${startTy}) to (${targetTx},${targetTy}) on ${map.id}`);

    const path = [];
    let cur = key(foundGoal[0], foundGoal[1]);
    while (cur && cur !== key(startTx, startTy)) {
      const [px, py] = cur.split(',').map(Number);
      path.push({ tx: px, ty: py });
      cur = parent.get(cur);
    }
    path.reverse();

    let interrupted = false;
    for (const wp of path) {
      const wx = wp.tx * TILE_SIZE;
      const wy = wp.ty * TILE_SIZE;
      let frames = 0;
      while (frames < 80 && state.scene === SCENES.FIELD && state.world.mapId === startMapId) {
        frames += 1;
        const dx = wx - state.world.x;
        const dy = wy - state.world.y;
        if (Math.hypot(dx, dy) <= 2.5) break;

        app.input.clearAll();
        app.input.pressKey('ShiftLeft');
        if (dx > 1.5) app.input.pressKey('ArrowRight');
        else if (dx < -1.5) app.input.pressKey('ArrowLeft');
        if (dy > 1.5) app.input.pressKey('ArrowDown');
        else if (dy < -1.5) app.input.pressKey('ArrowUp');

        app.step(1 / 60);
      }
      app.input.clearAll();
      if (state.world.mapId !== startMapId) {
        return;
      }
      if (state.scene !== SCENES.FIELD) {
        if (stopOnDialogue && state.scene === SCENES.DIALOGUE) {
          return;
        }
        // If we stepped onto a story trigger while walking directly to a trigger/portal, return
        if (!stopBefore && path[path.length - 1]?.tx === targetTx && path[path.length - 1]?.ty === targetTy && wp === path[path.length - 1]) {
          return;
        }
        interrupted = true;
        break;
      }
    }

    if (!interrupted) break;
  }

  // Face target if stopBefore
  if (stopBefore && state.scene === SCENES.FIELD) {
    const curTx = Math.floor((state.world.x + TILE_SIZE / 2) / TILE_SIZE);
    const curTy = Math.floor((state.world.y + TILE_SIZE / 2) / TILE_SIZE);
    const dx = targetTx - curTx;
    const dy = targetTy - curTy;
    if (Math.abs(dx) >= Math.abs(dy)) {
      state.world.dir = dx >= 0 ? 'right' : 'left';
    } else {
      state.world.dir = dy >= 0 ? 'down' : 'up';
    }
  }
}

function runHeroTurn(engine) {
  const hero = engine.activeUnit;
  const heroes = engine.getHeroes(true);
  const enemies = engine.getEnemies(true);
  if (!hero || enemies.length === 0) return;

  // Heal injured allies (< 70% HP) or revive fallen allies
  const allHeroes = engine.getHeroes(false);
  const fallen = allHeroes.filter((h) => h.hp <= 0);
  if (fallen.length > 0 && hero.sCraftId === 'sc_saint_miracle' && engine.canUseSkill(hero, 'sc_saint_miracle')) {
    engine.executeSkill('sc_saint_miracle', hero.col, hero.row);
    return;
  }
  if (fallen.length > 0 && engine.canUseItem('it_revive_leaf')) {
    const ally = fallen[0];
    const reachable = engine.getReachableForActive();
    const tile = reachable.find((t) => manhattan(t.col, t.row, ally.col, ally.row) <= 2);
    if (tile) {
      if (tile.col !== hero.col || tile.row !== hero.row) engine.moveActiveUnit(tile.col, tile.row);
      engine.executeItem('it_revive_leaf', ally.col, ally.row);
      return;
    }
  }
  const injured = heroes.filter((h) => h.hp / h.maxHp < 0.70).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  if (injured.length > 0 && hero.sCraftId === 'sc_saint_miracle' && engine.canUseSkill(hero, 'sc_saint_miracle')) {
    engine.executeSkill('sc_saint_miracle', hero.col, hero.row);
    return;
  }
  if (injured.length > 0) {
    const healSid = hero.skills.find((sid) => {
      const sk = SKILLS[sid];
      return sk && sk.targetType === 'ally' && (sk.healRatio || 0) > 0 && engine.canUseSkill(hero, sid);
    });
    if (healSid) {
      const sk = SKILLS[healSid];
      const ally = injured[0];
      const reachable = engine.getReachableForActive();
      const tile = reachable.find((t) => sk.shape === 'all_allies' || manhattan(t.col, t.row, ally.col, ally.row) <= (sk.range ?? 3));
      if (tile) {
        if (tile.col !== hero.col || tile.row !== hero.row) engine.moveActiveUnit(tile.col, tile.row);
        engine.executeSkill(healSid, ally.col, ally.row);
        return;
      }
    }
    const healItem = ['it_herb_high', 'it_herb_medium', 'it_herb_small'].find((id) => engine.canUseItem(id));
    if (healItem) {
      const ally = injured[0];
      const reachable = engine.getReachableForActive();
      const tile = reachable.find((t) => manhattan(t.col, t.row, ally.col, ally.row) <= 2);
      if (tile) {
        if (tile.col !== hero.col || tile.row !== hero.row) engine.moveActiveUnit(tile.col, tile.row);
        engine.executeItem(healItem, ally.col, ally.row);
        return;
      }
    }
  }

  // Focus crystals during Valen Phase 2
  const crystals = enemies.filter((e) => e.enemyId === 'abyssal_crystal');
  const targets = (engine.valenPhase2 && crystals.length > 0) ? crystals : enemies;
  const dangerSet = new Set((engine.telegraphedTiles || []).map((t) => `${t.col},${t.row}`));

  const reachable = engine.getReachableForActive();
  const safeReachable = reachable.filter((t) => !dangerSet.has(`${t.col},${t.row}`));
  const moveCandidates = safeReachable.length > 0 ? safeReachable : reachable;

  if (hero.sCraftId && engine.canUseSkill(hero, hero.sCraftId)) {
    const sc = SKILLS[hero.sCraftId];
    if (sc && sc.targetType === 'enemy') {
      if (sc.shape === 'all_enemies') {
        engine.executeSkill(hero.sCraftId, targets[0].col, targets[0].row);
        return;
      }
      for (const tile of moveCandidates) {
        for (const t of targets) {
          const d = manhattan(tile.col, tile.row, t.col, t.row);
          if (d >= (sc.minRange ?? 1) && d <= (sc.range ?? 2)) {
            if (tile.col !== hero.col || tile.row !== hero.row) engine.moveActiveUnit(tile.col, tile.row);
            engine.executeSkill(hero.sCraftId, t.col, t.row);
            return;
          }
        }
      }
    }
  }

  const offSkills = hero.skills
    .map((sid) => SKILLS[sid])
    .filter((sk) => sk && sk.targetType === 'enemy' && engine.canUseSkill(hero, sk.id))
    .sort((a, b) => (b.power || 1) - (a.power || 1));

  let bestPlan = null;
  let bestScore = -Infinity;

  for (const tile of moveCandidates) {
    for (const sk of offSkills) {
      const skMin = sk.minRange ?? 1;
      const skMax = sk.range ?? hero.rng ?? 1;
      for (const t of targets) {
        const d = manhattan(tile.col, tile.row, t.col, t.row);
        if (sk.shape !== 'all_enemies' && (d < skMin || d > skMax)) continue;
        const weakBonus = (t.weaknesses || []).includes(sk.element) ? 35 : 0;
        const score = (sk.power || 1) * 50 + weakBonus - tile.cost * 0.1;
        if (score > bestScore) {
          bestScore = score;
          bestPlan = { moveTo: tile, type: 'skill', skillId: sk.id, target: t };
        }
      }
    }
    for (const t of targets) {
      const d = manhattan(tile.col, tile.row, t.col, t.row);
      if (d < (hero.minRng ?? 1) || d > (hero.rng ?? 1)) continue;
      const score = 40 - tile.cost * 0.1;
      if (score > bestScore) {
        bestScore = score;
        bestPlan = { moveTo: tile, type: 'attack', target: t };
      }
    }
  }

  if (bestPlan) {
    if (bestPlan.moveTo.col !== hero.col || bestPlan.moveTo.row !== hero.row) {
      engine.moveActiveUnit(bestPlan.moveTo.col, bestPlan.moveTo.row);
    }
    if (bestPlan.type === 'skill') {
      engine.executeSkill(bestPlan.skillId, bestPlan.target.col, bestPlan.target.row);
    } else {
      engine.executeAttack(bestPlan.target.col, bestPlan.target.row);
    }
    return;
  }

  const target = targets[0];
  let bestTile = moveCandidates[0];
  let bestDist = Infinity;
  for (const tile of moveCandidates) {
    const d = manhattan(tile.col, tile.row, target.col, target.row);
    if (d < bestDist) {
      bestDist = d;
      bestTile = tile;
    }
  }
  if (bestTile && (bestTile.col !== hero.col || bestTile.row !== hero.row)) {
    engine.moveActiveUnit(bestTile.col, bestTile.row);
  }
  engine.waitTurn();
}

function resolveCurrentBattle(app, maxSteps = 400) {
  let steps = 0;
  while ((app.gameState.scene === SCENES.BATTLE || app.gameState.scene === SCENES.DIALOGUE) && steps < maxSteps) {
    steps += 1;
    if (app.gameState.scene === SCENES.DIALOGUE) {
      advanceDialogue(app);
      continue;
    }
    const eng = app.battleEngine;
    if (!eng) break;

    if (eng.phase === 'INTRO') {
      eng.skipIntro();
    } else if (eng.phase === 'ANIMATING') {
      app.step(1.5);
    } else if (eng.phase === 'PLAYER_COMMAND') {
      runHeroTurn(eng);
    } else if (eng.phase === 'ENEMY_TURN') {
      eng.stepEnemyTurn();
    } else if (eng.phase === 'VICTORY') {
      app.input.tapKey('Enter');
      app.step(1 / 60);
      break;
    } else if (eng.phase === 'DEFEAT') {
      assert.fail(`Hero party defeated in battle ${eng.groupId}`);
    } else {
      app.step(0.3);
    }
  }

  // Handle post-battle dialogue if any
  if (app.gameState.scene === SCENES.DIALOGUE) {
    advanceDialogue(app);
  }
}

function autoEquipBest(party, inventory) {
  for (const hero of party) {
    for (const [itemId, qty] of Object.entries(inventory)) {
      if (!qty || qty <= 0) continue;
      const item = ITEMS[itemId];
      if (!item || item.type !== 'equipment') continue;
      if (!item.allowedHeroes.includes(hero.id)) continue;
      const curId = hero.equipment[item.slot];
      const curScore = curId ? Object.values(ITEMS[curId]?.stats || {}).reduce((a, b) => a + b, 0) : 0;
      const newScore = Object.values(item.stats || {}).reduce((a, b) => a + b, 0);
      if (newScore > curScore) {
        if (curId) inventory[curId] = (inventory[curId] || 0) + 1;
        hero.equipment[item.slot] = itemId;
        if (qty <= 1) delete inventory[itemId];
        else inventory[itemId] -= 1;
      }
    }
  }
}

test('Campaign E2E: Chapter 1 New Game -> Quests, Recruits, Switches, Bosses -> Ending', () => {
  installMockSurfaces();
  try {
    const canvas = createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    const app = new GameApp(canvas, { storage: createMemoryStorage(), seed: 20261216 });

    // 1. Start New Game & finish dlg_intro
    app.startNewGame();
    assert.equal(app.gameState.scene, SCENES.DIALOGUE);
    advanceDialogue(app);
    assert.equal(app.gameState.flags.introDone, true);
    assert.equal(app.gameState.scene, SCENES.FIELD);

    // 2. Accept all 4 Guild Quests in Elmheart Town at npc_guild_greg (12, 6)
    walkToTile(app, 12, 6, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    assert.equal(app.gameState.scene, SCENES.DIALOGUE);
    advanceDialogue(app);
    assert.equal(app.gameState.scene, SCENES.GUILD);

    for (let i = 0; i < QUEST_IDS.length; i += 1) {
      app.menuUI.guildIndex = i;
      app.input.tapKey('Enter');
      app.step(1 / 60);
    }
    app.input.tapKey('Escape');
    app.step(1 / 60);
    assert.equal(app.gameState.scene, SCENES.FIELD);
    for (const qid of QUEST_IDS) {
      assert.equal(app.gameState.quests.active[qid], true, `Quest ${qid} should be active`);
    }

    // Grab Elmheart chests (chest_town_1, chest_town_2)
    for (const [cx, cy] of [[25, 16], [1, 3]]) {
      walkToTile(app, cx, cy, { stopBefore: true });
      app.input.tapKey('Enter');
      app.step(1 / 60);
    }

    // Buy eq_steel_sword from blacksmith npc_blacksmith (5, 5)
    walkToTile(app, 5, 5, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    advanceDialogue(app);
    assert.equal(app.gameState.scene, SCENES.SHOP);
    app.menuUI.shopIndex = 1; // eq_steel_sword
    app.input.tapKey('Enter');
    app.step(1 / 60);
    app.input.tapKey('Escape');
    app.step(1 / 60);
    autoEquipBest(app.gameState.party, app.gameState.inventory);

    // 3. Walk to Windwhisper Road via pt_town_to_road (27, 10)
    walkToTile(app, 27, 10);
    assert.equal(app.gameState.world.mapId, 'windwhisper_road');

    // Fight grp_road_slimes (sym_road_slime_1 & sym_road_slime_2) and grab road chests
    app.startBattle('grp_road_slimes', 'preemptive', { symbolId: 'sym_road_slime_1' });
    resolveCurrentBattle(app);
    assert.equal(app.gameState.world.defeatedSymbols.sym_road_slime_1, true);
    assert.equal(app.gameState.quests.progress.q_slime_hunt, 3);

    app.startBattle('grp_road_slimes', 'preemptive', { symbolId: 'sym_road_slime_2' });
    resolveCurrentBattle(app);

    // Grab chest_road_1 (9,5) & chest_road_2 (19,18: eq_guard_talisman)
    for (const [cx, cy] of [[9, 5], [19, 18]]) {
      walkToTile(app, cx, cy, { stopBefore: true, avoidTriggers: true });
      app.input.tapKey('Enter');
      app.step(1 / 60);
    }
    autoEquipBest(app.gameState.party, app.gameState.inventory);

    // Gather 2 herbs: node_herb_1 (12,6) and node_herb_2 (18,7)
    walkToTile(app, 12, 6, { stopBefore: true, avoidTriggers: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    if (app.gameState.scene === SCENES.DIALOGUE) advanceDialogue(app);

    walkToTile(app, 18, 7, { stopBefore: true, avoidTriggers: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    if (app.gameState.scene === SCENES.DIALOGUE) advanceDialogue(app);
    assert.equal(app.gameState.quests.progress.q_herb_gather, 2);

    // Heal party before ambush
    app.worldEngine.healParty(app.gameState);

    // Trigger trg_raven_ambush -> dlg_raven_ambush -> grp_road_ambush -> dlg_raven_after
    walkToTile(app, 19, 10, { stopOnDialogue: true });
    assert.equal(app.gameState.scene, SCENES.DIALOGUE);
    resolveCurrentBattle(app);
    assert.equal(app.gameState.flags.ravenJoined, true);
    assert.equal(app.gameState.party.length, 3);

    // Fight grp_road_wolves & grab chest_road_3 (29,14) before woods
    app.startBattle('grp_road_wolves', 'preemptive', { symbolId: 'sym_road_wolf_1' });
    resolveCurrentBattle(app);
    walkToTile(app, 29, 14, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);

    // 4. Enter Sylphid Woods via pt_road_to_woods (29, 1)
    walkToTile(app, 29, 1);
    assert.equal(app.gameState.world.mapId, 'sylphid_woods');

    // Flip sw_woods_vine at (6, 13) to open vine bridge
    walkToTile(app, 6, 13, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    if (app.gameState.scene === SCENES.DIALOGUE) advanceDialogue(app);
    assert.equal(app.gameState.world.switches.sw_woods_vine, true);

    // Grab Merchant Lockbox at (26, 13)
    walkToTile(app, 26, 13, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    if (app.gameState.scene === SCENES.DIALOGUE) advanceDialogue(app);
    assert.equal(app.gameState.quests.progress.q_lost_lockbox, 1);

    // Clear a woods patrol for XP
    app.startBattle('grp_woods_patrol', 'preemptive', { symbolId: 'sym_woods_1' });
    resolveCurrentBattle(app);

    // Trigger trg_woods_treant -> dlg_aira_treant -> recruits Aira & fights grp_woods_treant
    walkToTile(app, 16, 6, { stopOnDialogue: true });
    assert.equal(app.gameState.scene, SCENES.DIALOGUE);
    resolveCurrentBattle(app);
    assert.equal(app.gameState.flags.airaJoined, true);
    assert.equal(app.gameState.flags.treantDefeated, true);
    assert.equal(app.gameState.party.length, 4);

    // Open chest_woods_2 (eq_sylph_cloak) now that treant path is clear
    walkToTile(app, 26, 8, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    autoEquipBest(app.gameState.party, app.gameState.inventory);

    // Heal at statue_woods (16, 4)
    walkToTile(app, 16, 4, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    advanceDialogue(app);

    // 5. Enter Ashen Ruins via pt_woods_to_ruins (16, 1)
    walkToTile(app, 16, 1);
    assert.equal(app.gameState.world.mapId, 'ashen_ruins');

    // Inspect 3 Lore Tablets (17,16), (6,14), (27,14)
    for (const [tx, ty] of [[17, 16], [6, 14], [27, 14]]) {
      walkToTile(app, tx, ty, { stopBefore: true });
      app.input.tapKey('Enter');
      app.step(1 / 60);
      advanceDialogue(app);
    }
    assert.equal(app.gameState.quests.progress.q_ancient_tablets, 3);

    // Grab Ruins chests (eq_crimson_sword, eq_saint_robe, eq_gale_boots)
    for (const [cx, cy] of [[17, 18], [3, 5], [30, 5]]) {
      walkToTile(app, cx, cy, { stopBefore: true });
      app.input.tapKey('Enter');
      app.step(1 / 60);
    }
    autoEquipBest(app.gameState.party, app.gameState.inventory);

    // Clear ruins encounters for level scaling
    app.startBattle('grp_ruins_undead', 'preemptive', { symbolId: 'sym_ruins_1' });
    resolveCurrentBattle(app);
    app.startBattle('grp_ruins_cult', 'preemptive', { symbolId: 'sym_ruins_2' });
    resolveCurrentBattle(app);

    // Flip both Rune Seal Switches: sw_seal_crimson (6,7) and sw_seal_azure (27,7)
    walkToTile(app, 6, 7, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    if (app.gameState.scene === SCENES.DIALOGUE) advanceDialogue(app);

    walkToTile(app, 27, 7, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    if (app.gameState.scene === SCENES.DIALOGUE) advanceDialogue(app);
    assert.equal(app.gameState.flags.sanctumGateOpen, true);

    // Claim all 4 Guild Quest rewards before Sanctum (demonstrating full quest turn-in & rewards)
    for (const qid of QUEST_IDS) {
      assert.equal(app.worldEngine.canTurnInQuest(app.gameState, qid), true, `Quest ${qid} should be ready to turn in`);
      const res = app.worldEngine.claimQuestReward(app.gameState, qid);
      assert.ok(res);
      assert.equal(app.gameState.quests.completed[qid], true);
    }
    autoEquipBest(app.gameState.party, app.gameState.inventory);

    // Heal at statue_ruins (17, 6)
    walkToTile(app, 17, 6, { stopBefore: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    advanceDialogue(app);

    // 6. Enter Ashen Sanctum via pt_ruins_to_sanctum (17, 1)
    walkToTile(app, 17, 1);
    assert.equal(app.gameState.world.mapId, 'ashen_sanctum');

    // Trigger trg_sanctum_captain -> grp_sanctum_captain
    walkToTile(app, 14, 15, { stopOnDialogue: true });
    assert.equal(app.gameState.scene, SCENES.DIALOGUE);
    resolveCurrentBattle(app);
    assert.equal(app.gameState.flags.cultCaptainDefeated, true);

    // Grab Sanctum chests (eq_saint_staff, eq_sylph_bow, it_herb_high)
    for (const [cx, cy] of [[14, 12], [5, 12], [22, 12]]) {
      walkToTile(app, cx, cy, { stopBefore: true, avoidTriggers: true });
      app.input.tapKey('Enter');
      app.step(1 / 60);
    }
    autoEquipBest(app.gameState.party, app.gameState.inventory);

    // Heal at statue_sanctum (14, 18)
    walkToTile(app, 14, 18, { stopBefore: true, avoidTriggers: true });
    app.input.tapKey('Enter');
    app.step(1 / 60);
    advanceDialogue(app);

    // Trigger trg_sanctum_valen -> dlg_valen_pre -> grp_sanctum_valen (2-phase boss) -> dlg_epilogue -> ENDING
    walkToTile(app, 14, 6, { stopOnDialogue: true });
    assert.equal(app.gameState.scene, SCENES.DIALOGUE);
    resolveCurrentBattle(app, 600);

    assert.equal(app.gameState.flags.valenDefeated, true);
    assert.equal(app.gameState.flags.gameCleared, true);
    assert.equal(app.gameState.scene, SCENES.ENDING);
    assert.ok(['S', 'A', 'B'].includes(app.gameState.clearRank));

    app.stop();
  } finally {
    uninstallMockSurfaces();
  }
});
