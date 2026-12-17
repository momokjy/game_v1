import { TILE_SIZE, DIR_VECTORS } from '../core/constants.mjs';
import { nextLevelXp, createHeroInstance } from '../core/contracts.mjs';
import { getMap } from '../data/maps.mjs';
import { getQuest } from '../data/quests.mjs';
import { HERO_DEFS } from '../data/heroes.mjs';

const WALK_SPEED = 135;
const SPRINT_SPEED = 210;
const SYMBOL_PATROL_SPEED = 56;
const SYMBOL_CHASE_SPEED = 94;
const FOLLOWER_SPACING_PX = 14;
const MAX_TRAIL_POINTS = 48;
const PLAYER_HALF_W = 10;
const PLAYER_HALF_H = 10;

function dirFromDelta(dx, dy, fallback = 'down') {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class WorldEngine {
  constructor() {
    this.symbolStates = new Map();
    this.isMoving = false;
    this._blockedPortalCooldown = 0;
    this._activeTriggerCooldown = 0;
    this._firedTriggers = new Set();
    this._stepAccum = 0;
  }

  getMapForState(state) {
    return getMap(state?.world?.mapId || 'elmheart_town');
  }

  initMap(state, mapId = null, spawnKey = 'default') {
    const targetId = mapId || state.world.mapId;
    const map = getMap(targetId);
    if (!map) {
      throw new Error(`Unknown mapId: ${targetId}`);
    }
    const spawn = map.spawns?.[spawnKey] || map.spawns?.default || { x: 2, y: 2, dir: 'down' };
    state.world.mapId = map.id;
    state.world.x = spawn.x * TILE_SIZE;
    state.world.y = spawn.y * TILE_SIZE;
    state.world.dir = spawn.dir || 'down';
    state.world.trail = this._buildInitialTrail(state.world.x, state.world.y, state.world.dir);
    this._firedTriggers.clear();
    this._blockedPortalCooldown = 0;
    this._initSymbolsForMap(map, state);
    return map;
  }

  _buildInitialTrail(x, y, dir) {
    const vec = DIR_VECTORS[dir] || DIR_VECTORS.down;
    const trail = [];
    for (let i = 0; i < 12; i++) {
      trail.push({
        x: x - vec.dx * i * 4,
        y: y - vec.dy * i * 4,
        dir,
      });
    }
    return trail;
  }

  _initSymbolsForMap(map, state) {
    this.symbolStates.clear();
    for (const sym of map.symbols || []) {
      if (state.world.defeatedSymbols?.[sym.id]) continue;
      this.symbolStates.set(sym.id, {
        id: sym.id,
        groupId: sym.groupId,
        enemySpriteId: sym.enemySpriteId,
        x: sym.x * TILE_SIZE,
        y: sym.y * TILE_SIZE,
        dir: 'down',
        patrol: sym.patrol || [{ x: sym.x, y: sym.y }],
        patrolIdx: 0,
        sightRange: sym.sightRange ?? 4,
        chasing: false,
        alertTimer: 0,
        emote: null,
        pauseTimer: 0,
      });
    }
  }

  ensureSymbolsInitialized(state) {
    const map = this.getMapForState(state);
    if (!map) return;
    const expectedIds = (map.symbols || []).filter((s) => !state.world.defeatedSymbols?.[s.id]);
    if (this.symbolStates.size === 0 && expectedIds.length > 0) {
      this._initSymbolsForMap(map, state);
    }
  }

  getActiveSymbols(state) {
    this.ensureSymbolsInitialized(state);
    const list = [];
    for (const sym of this.symbolStates.values()) {
      if (!state.world.defeatedSymbols?.[sym.id]) {
        list.push(sym);
      }
    }
    return list;
  }

  isTileSolid(state, map, tx, ty) {
    if (!map) return true;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    let solid = Boolean(map.collision?.[ty]?.[tx]);
    if (solid && map.switches?.length) {
      for (const sw of map.switches) {
        if (!state.world.switches?.[sw.id] || !sw.opensTiles) continue;
        for (const tile of sw.opensTiles) {
          if (tile.x === tx && tile.y === ty) {
            solid = Boolean(tile.solid);
          }
        }
      }
    }
    return solid;
  }

  getEffectiveTile(state, map, tx, ty) {
    if (!map || tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) {
      return { ground: 'void', decor: null, overhead: null, solid: true };
    }
    let ground = map.ground[ty][tx];
    let decor = map.decor[ty][tx];
    let overhead = map.overhead[ty][tx];
    let solid = Boolean(map.collision[ty][tx]);

    if (map.switches?.length) {
      for (const sw of map.switches) {
        if (!state.world.switches?.[sw.id] || !sw.opensTiles) continue;
        for (const tile of sw.opensTiles) {
          if (tile.x === tx && tile.y === ty) {
            if (tile.ground !== undefined) ground = tile.ground;
            if (tile.decor !== undefined) decor = tile.decor;
            if (tile.overhead !== undefined) overhead = tile.overhead;
            solid = Boolean(tile.solid);
          }
        }
      }
    }

    return { ground, decor, overhead, solid };
  }

  _isRectWalkable(state, map, px, py) {
    const cx = px + TILE_SIZE / 2;
    const cy = py + TILE_SIZE / 2 + 4;
    const minX = cx - PLAYER_HALF_W;
    const maxX = cx + PLAYER_HALF_W;
    const minY = cy - PLAYER_HALF_H;
    const maxY = cy + PLAYER_HALF_H;

    const leftTile = Math.floor(minX / TILE_SIZE);
    const rightTile = Math.floor(maxX / TILE_SIZE);
    const topTile = Math.floor(minY / TILE_SIZE);
    const bottomTile = Math.floor(maxY / TILE_SIZE);

    for (let ty = topTile; ty <= bottomTile; ty++) {
      for (let tx = leftTile; tx <= rightTile; tx++) {
        if (this.isTileSolid(state, map, tx, ty)) return false;
      }
    }

    // Collide lightly with NPCs and solid world objects (unopened/opened chests, switches, nodes)
    const blockEntities = [
      ...(map.npcs || []),
      ...(map.chests || []),
      ...(map.switches || []),
      ...(map.nodes || []),
    ];
    for (const ent of blockEntities) {
      const ex = ent.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = ent.y * TILE_SIZE + TILE_SIZE / 2 + 2;
      if (Math.abs(cx - ex) < 18 && Math.abs(cy - ey) < 16) {
        return false;
      }
    }
    return true;
  }

  _recordTrail(state, x, y, dir) {
    if (!Array.isArray(state.world.trail)) {
      state.world.trail = [];
    }
    const trail = state.world.trail;
    const head = trail[0];
    if (!head) {
      trail.unshift({ x, y, dir });
      return;
    }
    const dist = Math.hypot(x - head.x, y - head.y);
    if (dist >= 3.5) {
      trail.unshift({ x, y, dir });
      if (trail.length > MAX_TRAIL_POINTS) {
        trail.length = MAX_TRAIL_POINTS;
      }
    } else {
      head.dir = dir;
    }
  }

  getFollowerPositions(state) {
    const partyLen = state.party?.length || 1;
    const positions = [];
    const trail = state.world.trail || [];
    const leaderPt = {
      x: state.world.x,
      y: state.world.y,
      dir: state.world.dir || 'down',
    };

    for (let idx = 1; idx < partyLen; idx++) {
      const targetDist = idx * FOLLOWER_SPACING_PX;
      let accumulated = 0;
      let prev = leaderPt;
      let chosen = null;

      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i];
        const seg = Math.hypot(pt.x - prev.x, pt.y - prev.y);
        if (accumulated + seg >= targetDist && seg > 0.001) {
          const t = (targetDist - accumulated) / seg;
          chosen = {
            x: prev.x + (pt.x - prev.x) * t,
            y: prev.y + (pt.y - prev.y) * t,
            dir: pt.dir || prev.dir,
          };
          break;
        }
        accumulated += seg;
        prev = pt;
      }

      if (!chosen) {
        const tail = trail[trail.length - 1] || leaderPt;
        const vec = DIR_VECTORS[tail.dir || 'down'] || DIR_VECTORS.down;
        chosen = {
          x: tail.x - vec.dx * Math.max(0, targetDist - accumulated),
          y: tail.y - vec.dy * Math.max(0, targetDist - accumulated),
          dir: tail.dir || leaderPt.dir,
        };
      }
      positions.push(chosen);
    }
    return positions;
  }

  update(dt, input, state, callbacks = {}) {
    const map = this.getMapForState(state);
    if (!map) return;

    this.ensureSymbolsInitialized(state);
    if (this._blockedPortalCooldown > 0) {
      this._blockedPortalCooldown = Math.max(0, this._blockedPortalCooldown - dt);
    }
    if (this._activeTriggerCooldown > 0) {
      this._activeTriggerCooldown = Math.max(0, this._activeTriggerCooldown - dt);
    }

    // 1. Player movement with corner-sliding AABB
    this.isMoving = false;
    const move = input ? input.getMoveVector() : { dx: 0, dy: 0 };
    let dx = move.dx;
    let dy = move.dy;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      const speed = input?.isSprintHeld?.() ? SPRINT_SPEED : WALK_SPEED;
      const stepX = dx * speed * dt;
      const stepY = dy * speed * dt;

      state.world.dir = dirFromDelta(dx, dy, state.world.dir);

      let moved = false;
      const nextX = clamp(state.world.x + stepX, 0, (map.width - 1) * TILE_SIZE);
      if (this._isRectWalkable(state, map, nextX, state.world.y)) {
        state.world.x = nextX;
        moved = true;
      }

      const nextY = clamp(state.world.y + stepY, 0, (map.height - 1) * TILE_SIZE);
      if (this._isRectWalkable(state, map, state.world.x, nextY)) {
        state.world.y = nextY;
        moved = true;
      }

      this.isMoving = moved;
      if (moved) {
        this._recordTrail(state, state.world.x, state.world.y, state.world.dir);
        this._stepAccum += speed * dt;
        if (this._stepAccum >= 26) {
          this._stepAccum = 0;
          callbacks.onStep?.();
        }
      }
    }

    // 2. Check portal step-in
    const pTileX = Math.floor((state.world.x + TILE_SIZE / 2) / TILE_SIZE);
    const pTileY = Math.floor((state.world.y + TILE_SIZE / 2) / TILE_SIZE);

    for (const portal of map.portals || []) {
      if (portal.x === pTileX && portal.y === pTileY) {
        if (portal.requiresFlag && !state.flags?.[portal.requiresFlag]) {
          if (this._blockedPortalCooldown <= 0) {
            this._blockedPortalCooldown = 1.4;
            if (portal.blockedDialogueId) {
              callbacks.onDialogue?.(portal.blockedDialogueId, { portal });
            }
          }
          return;
        }
        const nextMap = this.initMap(state, portal.targetMap, portal.targetSpawn || 'default');
        callbacks.onMapChanged?.(nextMap, portal);
        return;
      }
    }

    // 3. Check zone triggers
    if (this._activeTriggerCooldown <= 0) {
      for (const trg of map.triggers || []) {
        if (trg.onceFlag && state.flags?.[trg.onceFlag]) continue;
        if (this._firedTriggers.has(trg.id)) continue;
        const w = trg.w || 1;
        const h = trg.h || 1;
        if (pTileX >= trg.x && pTileX < trg.x + w && pTileY >= trg.y && pTileY < trg.y + h) {
          this._firedTriggers.add(trg.id);
          this._activeTriggerCooldown = 0.6;
          callbacks.onTrigger?.(trg);
          return;
        }
      }
    }

    // 4. Update symbol enemies (patrol + sight chase + preemptive/ambush check)
    this._updateSymbols(dt, state, map, callbacks);
  }

  _updateSymbols(dt, state, map, callbacks) {
    const playerCx = state.world.x + TILE_SIZE / 2;
    const playerCy = state.world.y + TILE_SIZE / 2;

    for (const sym of this.symbolStates.values()) {
      if (state.world.defeatedSymbols?.[sym.id]) continue;

      if (sym.alertTimer > 0) {
        sym.alertTimer = Math.max(0, sym.alertTimer - dt);
        if (sym.alertTimer === 0) sym.emote = null;
      }

      const symCx = sym.x + TILE_SIZE / 2;
      const symCy = sym.y + TILE_SIZE / 2;
      const toPx = playerCx - symCx;
      const toPy = playerCy - symCy;
      const distToPlayer = Math.hypot(toPx, toPy);
      const sightPx = (sym.sightRange || 4) * TILE_SIZE;
      const eVec = DIR_VECTORS[sym.dir || 'down'] || DIR_VECTORS.down;
      const dLen = Math.max(0.001, distToPlayer);
      const facingDot = eVec.dx * (toPx / dLen) + eVec.dy * (toPy / dLen);

      if (!sym.chasing && distToPlayer <= sightPx && facingDot >= -0.2) {
        sym.chasing = true;
        sym.alertTimer = 0.75;
        sym.emote = '!';
        callbacks.onSymbolAlert?.(sym);
      } else if (sym.chasing && distToPlayer > sightPx * 1.6) {
        sym.chasing = false;
        sym.emote = null;
      }

      if (sym.chasing) {
        const dx = playerCx - symCx;
        const dy = playerCy - symCy;
        const len = Math.max(0.001, Math.hypot(dx, dy));
        const vx = (dx / len) * SYMBOL_CHASE_SPEED * dt;
        const vy = (dy / len) * SYMBOL_CHASE_SPEED * dt;
        sym.dir = dirFromDelta(dx, dy, sym.dir);

        const nx = sym.x + vx;
        const ny = sym.y + vy;
        if (!this._isSymbolTileBlocked(state, map, nx, sym.y)) sym.x = nx;
        if (!this._isSymbolTileBlocked(state, map, sym.x, ny)) sym.y = ny;
      } else if (sym.patrol && sym.patrol.length > 1) {
        const target = sym.patrol[sym.patrolIdx % sym.patrol.length];
        const tx = target.x * TILE_SIZE;
        const ty = target.y * TILE_SIZE;
        const dx = tx - sym.x;
        const dy = ty - sym.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 3) {
          sym.patrolIdx = (sym.patrolIdx + 1) % sym.patrol.length;
        } else {
          sym.dir = dirFromDelta(dx, dy, sym.dir);
          const step = Math.min(dist, SYMBOL_PATROL_SPEED * dt);
          sym.x += (dx / dist) * step;
          sym.y += (dy / dist) * step;
        }
      }

      // Encounter check
      const afterDist = Math.hypot(playerCx - (sym.x + TILE_SIZE / 2), playerCy - (sym.y + TILE_SIZE / 2));
      if (afterDist <= 22) {
        const advantage = this._computeEncounterAdvantage(state, sym);
        callbacks.onEncounter?.({
          symbolId: sym.id,
          groupId: sym.groupId,
          advantage,
        });
        return;
      }
    }
  }

  _isSymbolTileBlocked(state, map, px, py) {
    const tx = Math.floor((px + TILE_SIZE / 2) / TILE_SIZE);
    const ty = Math.floor((py + TILE_SIZE / 2) / TILE_SIZE);
    return this.isTileSolid(state, map, tx, ty);
  }

  _computeEncounterAdvantage(state, sym) {
    const pVec = DIR_VECTORS[state.world.dir || 'down'] || DIR_VECTORS.down;
    const eVec = DIR_VECTORS[sym.dir || 'down'] || DIR_VECTORS.down;

    const toPlayerX = state.world.x - sym.x;
    const toPlayerY = state.world.y - sym.y;
    const len = Math.max(0.001, Math.hypot(toPlayerX, toPlayerY));
    const nx = toPlayerX / len;
    const ny = toPlayerY / len;

    // Player is behind enemy if enemy facing dot vector-to-player < -0.35
    const enemyFacingDot = eVec.dx * nx + eVec.dy * ny;
    if (enemyFacingDot < -0.35) {
      return 'preemptive';
    }
    // Enemy is behind player if player facing dot vector-to-enemy (= -nx, -ny) < -0.35
    const playerFacingDot = pVec.dx * -nx + pVec.dy * -ny;
    if (playerFacingDot < -0.35) {
      return 'ambush';
    }
    return 'normal';
  }

  interact(state, callbacks = {}) {
    const map = this.getMapForState(state);
    if (!map) return false;

    const dirVec = DIR_VECTORS[state.world.dir || 'down'] || DIR_VECTORS.down;
    const playerCx = state.world.x + TILE_SIZE / 2;
    const playerCy = state.world.y + TILE_SIZE / 2;
    const probeX = playerCx + dirVec.dx * 26;
    const probeY = playerCy + dirVec.dy * 26;
    const targetTileX = Math.floor(probeX / TILE_SIZE);
    const targetTileY = Math.floor(probeY / TILE_SIZE);

    const matchesTile = (ent) => {
      if (ent.x === targetTileX && ent.y === targetTileY) return true;
      const ex = ent.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = ent.y * TILE_SIZE + TILE_SIZE / 2;
      return Math.hypot(probeX - ex, probeY - ey) <= 24;
    };

    // 1. NPCs & Statues
    for (const npc of map.npcs || []) {
      if (!matchesTile(npc)) continue;
      if (npc.dialogueId) {
        callbacks.onDialogue?.(npc.dialogueId, { npc });
      } else if (npc.isHealStatue) {
        this.healParty(state);
        callbacks.onHeal?.(npc);
      } else if (npc.shopType) {
        callbacks.onOpenShop?.(npc.shopType, npc);
      } else if (npc.isGuild) {
        callbacks.onOpenGuild?.(npc);
      }
      return true;
    }

    // 2. Chests
    for (const chest of map.chests || []) {
      if (!matchesTile(chest)) continue;
      if (state.world.openedChests?.[chest.id]) {
        callbacks.onNotice?.('이미 비어 있는 보물상자다.');
        return true;
      }
      state.world.openedChests[chest.id] = true;
      if (chest.itemId) {
        const qty = chest.qty || 1;
        state.inventory[chest.itemId] = (state.inventory[chest.itemId] || 0) + qty;
        this.recordQuestCollect(state, chest.itemId, qty);
      }
      if (chest.gold) {
        state.gold = (state.gold || 0) + chest.gold;
      }
      callbacks.onChestOpened?.(chest);
      return true;
    }

    // 3. Switches
    for (const sw of map.switches || []) {
      if (!matchesTile(sw)) continue;
      if (state.world.switches?.[sw.id]) {
        callbacks.onNotice?.('이미 작동시킨 장치다.');
        return true;
      }
      state.world.switches[sw.id] = true;
      if (sw.setsFlag) {
        const reqs = sw.requiresAllSwitches || [sw.id];
        if (reqs.every((id) => Boolean(state.world.switches?.[id]))) {
          state.flags[sw.setsFlag] = true;
        }
      }
      callbacks.onSwitchFlipped?.(sw);
      if (sw.dialogueId) {
        callbacks.onDialogue?.(sw.dialogueId, { switchObj: sw });
      }
      return true;
    }

    // 4. Interactive Nodes (herbs, lockbox, tablets)
    for (const node of map.nodes || []) {
      if (!matchesTile(node)) continue;
      if (node.kind === 'tablet') {
        state.world.readTablets[node.id] = true;
        this.recordQuestInteract(state, node.id);
        callbacks.onNodeCollected?.(node);
        if (node.dialogueId) {
          callbacks.onDialogue?.(node.dialogueId, { node });
        }
        return true;
      }
      if (state.world.collectedNodes?.[node.id]) {
        callbacks.onNotice?.('이미 조사한 장소다.');
        return true;
      }
      state.world.collectedNodes[node.id] = true;
      if (node.itemId) {
        const qty = node.qty || 1;
        state.inventory[node.itemId] = (state.inventory[node.itemId] || 0) + qty;
        this.recordQuestCollect(state, node.itemId, qty);
      }
      callbacks.onNodeCollected?.(node);
      if (node.dialogueId) {
        callbacks.onDialogue?.(node.dialogueId, { node });
      }
      return true;
    }

    return false;
  }

  healParty(state) {
    for (const hero of state.party || []) {
      hero.hp = hero.maxHp;
      hero.mp = hero.maxMp;
      hero.statuses = [];
    }
  }

  // =========================================================================
  // Quest Management
  // =========================================================================
  acceptQuest(state, questId) {
    const q = getQuest(questId);
    if (!q) return false;
    if (state.quests.completed?.[questId] || state.quests.active?.[questId]) {
      return false;
    }
    state.quests.active[questId] = true;
    if (state.quests.progress[questId] === undefined) {
      state.quests.progress[questId] = 0;
    }

    // Sync existing inventory / readTablets if already collected before accepting
    if (q.type === 'collect' && q.targetId) {
      const owned = state.inventory?.[q.targetId] || 0;
      state.quests.progress[questId] = Math.min(q.requiredCount, Math.max(state.quests.progress[questId], owned));
    } else if (q.type === 'interact' && Array.isArray(q.targetIds)) {
      const done = q.targetIds.filter((tid) => Boolean(state.world.readTablets?.[tid])).length;
      state.quests.progress[questId] = Math.min(q.requiredCount, Math.max(state.quests.progress[questId], done));
    }
    return true;
  }

  recordQuestKill(state, enemyId, count = 1) {
    if (!state?.quests?.active) return;
    for (const questId of Object.keys(state.quests.active)) {
      if (!state.quests.active[questId] || state.quests.completed?.[questId]) continue;
      const q = getQuest(questId);
      if (!q || q.type !== 'kill' || q.targetId !== enemyId) continue;
      const cur = state.quests.progress[questId] || 0;
      state.quests.progress[questId] = Math.min(q.requiredCount, cur + count);
    }
  }

  recordQuestCollect(state, itemId, count = 1) {
    if (!state?.quests) return;
    for (const questId of Object.keys(state.quests.active || {})) {
      if (!state.quests.active[questId] || state.quests.completed?.[questId]) continue;
      const q = getQuest(questId);
      if (!q || q.type !== 'collect' || q.targetId !== itemId) continue;
      const cur = state.quests.progress[questId] || 0;
      state.quests.progress[questId] = Math.min(q.requiredCount, cur + count);
    }
  }

  recordQuestInteract(state, targetId) {
    if (!state?.quests) return;
    for (const questId of Object.keys(state.quests.active || {})) {
      if (!state.quests.active[questId] || state.quests.completed?.[questId]) continue;
      const q = getQuest(questId);
      if (!q || q.type !== 'interact' || !Array.isArray(q.targetIds)) continue;
      if (!q.targetIds.includes(targetId)) continue;
      const done = q.targetIds.filter((tid) => Boolean(state.world.readTablets?.[tid])).length;
      state.quests.progress[questId] = Math.min(q.requiredCount, Math.max(state.quests.progress[questId] || 0, done));
    }
  }

  canTurnInQuest(state, questId) {
    const q = getQuest(questId);
    if (!q) return false;
    if (!state.quests.active?.[questId] || state.quests.completed?.[questId]) return false;
    return (state.quests.progress?.[questId] || 0) >= q.requiredCount;
  }

  claimQuestReward(state, questId) {
    if (!this.canTurnInQuest(state, questId)) return null;
    const q = getQuest(questId);
    state.quests.active[questId] = false;
    state.quests.completed[questId] = true;

    if (q.type === 'collect' && q.targetId && state.inventory?.[q.targetId]) {
      state.inventory[q.targetId] = Math.max(0, state.inventory[q.targetId] - q.requiredCount);
      if (state.inventory[q.targetId] === 0) {
        delete state.inventory[q.targetId];
      }
    }

    if (q.rewardGold) {
      state.gold = (state.gold || 0) + q.rewardGold;
    }
    for (const reward of q.rewardItems || []) {
      state.inventory[reward.itemId] = (state.inventory[reward.itemId] || 0) + (reward.qty || 1);
    }
    const levelUps = [];
    if (q.rewardXp && Array.isArray(state.party)) {
      for (const hero of state.party) {
        const ups = this._applyHeroXp(hero, q.rewardXp);
        if (ups > 0) levelUps.push({ heroId: hero.id, level: hero.level });
      }
    }

    return {
      quest: q,
      gold: q.rewardGold || 0,
      xp: q.rewardXp || 0,
      items: q.rewardItems || [],
      levelUps,
    };
  }

  _applyHeroXp(hero, xp) {
    hero.xp = (hero.xp || 0) + xp;
    let ups = 0;
    const def = HERO_DEFS[hero.id];
    while (hero.xp >= nextLevelXp(hero.level)) {
      hero.xp -= nextLevelXp(hero.level);
      hero.level += 1;
      ups += 1;
      if (def) {
        const rebuilt = createHeroInstance(def, hero.level);
        const hpGain = Math.max(0, rebuilt.maxHp - hero.maxHp);
        const mpGain = Math.max(0, rebuilt.maxMp - hero.maxMp);
        hero.maxHp = rebuilt.maxHp;
        hero.maxMp = rebuilt.maxMp;
        hero.hp = Math.min(hero.maxHp, (hero.hp || 0) + hpGain);
        hero.mp = Math.min(hero.maxMp, (hero.mp || 0) + mpGain);
        hero.atk = rebuilt.atk;
        hero.def = rebuilt.def;
        hero.mag = rebuilt.mag;
        hero.spd = rebuilt.spd;
        hero.skills = rebuilt.skills;
      }
    }
    return ups;
  }
}
