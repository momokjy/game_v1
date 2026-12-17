import { TILE_SIZE, DIR_VECTORS } from '../core/constants.mjs';
import { nextLevelXp, createHeroInstance } from '../core/contracts.mjs';
import { getMap } from '../data/maps.mjs';
import { getQuest } from '../data/quests.mjs';
import { HERO_DEFS } from '../data/heroes.mjs';

const WALK_SPEED = 135;
const SPRINT_SPEED = 210;
const SYMBOL_PATROL_SPEED = 56;
const SYMBOL_CHASE_SPEED = 94;
const NPC_WANDER_SPEED = 26;
const FOLLOWER_SPACING_PX = 14;
const MAX_TRAIL_POINTS = 48;
const PLAYER_HALF_W = 10;
const PLAYER_HALF_H = 10;

const IDLE_LOOK_CYCLES = Object.freeze({
  down: ['down', 'left', 'down', 'right'],
  up: ['up', 'left', 'up', 'right'],
  left: ['left', 'up', 'left', 'down'],
  right: ['right', 'up', 'right', 'down'],
});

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
    this.npcStates = new Map();
    this._npcMapId = null;
    this.postBattleGraceTimer = 0;
    this.isMoving = false;
    this._blockedPortalCooldown = 0;
    this._activeTriggerCooldown = 0;
    this._firedTriggers = new Set();
    this._stepAccum = 0;
  }

  grantPostBattleGrace(seconds = 2.0) {
    this.postBattleGraceTimer = Math.max(this.postBattleGraceTimer, seconds);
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
    this._initNpcsForMap(map);
    this._ensureRuinsResonanceInit(state, map);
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
        alertJump: 0,
        emote: null,
        pauseTimer: 0,
        animTime: 0,
      });
    }
  }

  _initNpcsForMap(map) {
    this.npcStates.clear();
    this._npcMapId = map.id;
    const npcs = map.npcs || [];
    for (let idx = 0; idx < npcs.length; idx += 1) {
      const npc = npcs[idx];
      const homeX = npc.x * TILE_SIZE;
      const homeY = npc.y * TILE_SIZE;
      this.npcStates.set(npc.id, {
        id: npc.id,
        npc,
        homeX,
        homeY,
        px: homeX,
        py: homeY,
        dir: npc.dir || 'down',
        baseDir: npc.dir || 'down',
        moving: false,
        animTime: 0,
        walkFrame: 1,
        pauseTimer: 1.0 + (idx % 3) * 0.7,
        lookTimer: 2.2 + (idx % 4) * 0.8,
        lookStep: 0,
        targetPx: null,
        targetPy: null,
      });
    }
  }

  _ensureRuinsResonanceInit(state, map) {
    if (!state?.world || !map?.switches?.length) return;
    const hasResonance = map.switches.some((sw) => sw.puzzleGroup === 'ruins_resonance');
    if (!hasResonance) return;
    if (!state.world.switches) state.world.switches = {};
    if (!state.world.switches._resInit) {
      for (const sw of map.switches) {
        if (sw.puzzleGroup === 'ruins_resonance') {
          state.world.switches[sw.id] = Boolean(sw.defaultOn);
        }
      }
      state.world.switches._resInit = true;
    }
  }

  ensureNpcsInitialized(state) {
    const map = this.getMapForState(state);
    if (!map) return;
    const npcs = map.npcs || [];
    if (this._npcMapId !== map.id || (this.npcStates.size === 0 && npcs.length > 0)) {
      this._initNpcsForMap(map);
    }
  }

  getActiveNpcs(state) {
    this.ensureNpcsInitialized(state);
    const flags = state?.flags || {};
    const list = [];
    for (const st of this.npcStates.values()) {
      const npc = st.npc;
      if (!npc || npc.visible === false) continue;
      if (npc.requireFlag && !flags[npc.requireFlag]) continue;
      if (npc.hideFlag && flags[npc.hideFlag]) continue;
      list.push({
        ...npc,
        px: st.px,
        py: st.py,
        dir: st.dir,
        moving: st.moving,
        animFrame: st.walkFrame,
        animTime: st.animTime,
      });
    }
    return list;
  }

  ensureSymbolsInitialized(state) {
    const map = this.getMapForState(state);
    if (!map) return;
    this.ensureNpcsInitialized(state);
    this._ensureRuinsResonanceInit(state, map);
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
    const activeNpcs = this.getActiveNpcs(state);
    for (const npc of activeNpcs) {
      const ex = (npc.px ?? npc.x * TILE_SIZE) + TILE_SIZE / 2;
      const ey = (npc.py ?? npc.y * TILE_SIZE) + TILE_SIZE / 2 + 2;
      if (Math.abs(cx - ex) < 18 && Math.abs(cy - ey) < 16) {
        return false;
      }
    }
    const blockEntities = [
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
    if (this.postBattleGraceTimer > 0) {
      this.postBattleGraceTimer = Math.max(0, this.postBattleGraceTimer - dt);
    }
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

    // 4. Update NPC wandering & idle animations
    this._updateNpcs(dt, state, map);

    // 5. Update symbol enemies (patrol + sight chase + preemptive/ambush check)
    this._updateSymbols(dt, state, map, callbacks);
  }

  _canNpcMoveTo(state, map, st, nextPx, nextPy) {
    const cx = nextPx + TILE_SIZE / 2;
    const cy = nextPy + TILE_SIZE / 2 + 4;
    const leftTile = Math.floor((cx - PLAYER_HALF_W) / TILE_SIZE);
    const rightTile = Math.floor((cx + PLAYER_HALF_W) / TILE_SIZE);
    const topTile = Math.floor((cy - PLAYER_HALF_H) / TILE_SIZE);
    const bottomTile = Math.floor((cy + PLAYER_HALF_H) / TILE_SIZE);

    for (let ty = topTile; ty <= bottomTile; ty += 1) {
      for (let tx = leftTile; tx <= rightTile; tx += 1) {
        if (this.isTileSolid(state, map, tx, ty)) return false;
      }
    }

    if (Math.hypot(nextPx - state.world.x, nextPy - state.world.y) < 22) {
      return false;
    }

    const centerCy = nextPy + TILE_SIZE / 2;
    const centerTx = Math.floor(cx / TILE_SIZE);
    const centerTy = Math.floor(centerCy / TILE_SIZE);
    const blockers = [
      ...(map.portals || []),
      ...(map.chests || []),
      ...(map.switches || []),
      ...(map.nodes || []),
      ...Object.values(map.spawns || {}),
    ];
    for (const ent of blockers) {
      if (ent.x === centerTx && ent.y === centerTy) return false;
      const ex = ent.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = ent.y * TILE_SIZE + TILE_SIZE / 2;
      if (Math.abs(cx - ex) < 20 && Math.abs(centerCy - ey) < 20) {
        return false;
      }
    }

    for (const other of this.npcStates.values()) {
      if (other.id === st.id) continue;
      if (Math.hypot(nextPx - other.px, nextPy - other.py) < 22) {
        return false;
      }
    }
    return true;
  }

  _updateNpcs(dt, state, map) {
    const flags = state?.flags || {};
    for (const st of this.npcStates.values()) {
      const npc = st.npc;
      if (!npc || npc.visible === false) continue;
      if (npc.requireFlag && !flags[npc.requireFlag]) continue;
      if (npc.hideFlag && flags[npc.hideFlag]) continue;

      st.animTime += dt;
      const wanderRadius = npc.wanderRadius || 0;

      if (wanderRadius > 0) {
        if (st.targetPx !== null && st.targetPy !== null) {
          const dx = st.targetPx - st.px;
          const dy = st.targetPy - st.py;
          const dist = Math.hypot(dx, dy);
          if (dist < 2) {
            st.px = st.targetPx;
            st.py = st.targetPy;
            st.targetPx = null;
            st.targetPy = null;
            st.moving = false;
            st.walkFrame = 1;
            st.pauseTimer = 1.5 + Math.abs(Math.sin(st.animTime * 13.7 + st.homeX)) * 1.5;
          } else {
            const step = Math.min(dist, NPC_WANDER_SPEED * dt);
            const nextPx = st.px + (dx / dist) * step;
            const nextPy = st.py + (dy / dist) * step;
            if (this._canNpcMoveTo(state, map, st, nextPx, nextPy)) {
              st.px = nextPx;
              st.py = nextPy;
              st.dir = dirFromDelta(dx, dy, st.dir);
              st.moving = true;
              st.walkFrame = [0, 1, 2, 1][Math.floor(st.animTime * 6) % 4];
            } else {
              st.targetPx = null;
              st.targetPy = null;
              st.moving = false;
              st.walkFrame = 1;
              st.pauseTimer = 1.5;
            }
          }
        } else {
          st.moving = false;
          st.walkFrame = 1;
          st.pauseTimer -= dt;
          if (st.pauseTimer <= 0) {
            const radiusPx = wanderRadius * TILE_SIZE;
            const seed = st.animTime * 1.7 + st.homeX * 0.13 + st.homeY * 0.29;
            for (let k = 0; k < 6; k += 1) {
              const angle = (seed + k * 1.047) * 2.3;
              const distFactor = 0.45 + 0.55 * Math.abs(Math.sin(seed * 1.9 + k * 2.1));
              const tx = st.homeX + Math.cos(angle) * radiusPx * distFactor;
              const ty = st.homeY + Math.sin(angle) * radiusPx * distFactor;
              if (this._canNpcMoveTo(state, map, st, tx, ty)) {
                st.targetPx = tx;
                st.targetPy = ty;
                break;
              }
            }
            if (st.targetPx === null) {
              st.pauseTimer = 1.5;
            }
          }
        }
      } else {
        st.moving = false;
        st.walkFrame = 1;
        if (npc.idleLook && !npc.isHealStatue && !npc.id?.startsWith('statue_')) {
          st.lookTimer -= dt;
          if (st.lookTimer <= 0) {
            st.lookStep = (st.lookStep + 1) % 4;
            const cycle = IDLE_LOOK_CYCLES[st.baseDir] || IDLE_LOOK_CYCLES.down;
            st.dir = cycle[st.lookStep];
            st.lookTimer = 2.4 + ((st.homeX + st.homeY) % 3) * 0.6;
          }
        }
      }
    }
  }

  _updateSymbols(dt, state, map, callbacks) {
    const playerCx = state.world.x + TILE_SIZE / 2;
    const playerCy = state.world.y + TILE_SIZE / 2;

    for (const sym of this.symbolStates.values()) {
      if (state.world.defeatedSymbols?.[sym.id]) continue;

      sym.animTime = (sym.animTime || 0) + dt;
      sym.alertJump = Math.max(0, (sym.alertJump || 0) - dt);
      sym.pauseTimer = Math.max(0, (sym.pauseTimer || 0) - dt);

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

      if (this.postBattleGraceTimer <= 0 && !sym.chasing && distToPlayer <= sightPx * 0.82 && facingDot > 0.22) {
        sym.chasing = true;
        sym.alertTimer = 0.85;
        sym.alertJump = 0.32;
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
        if (sym.pauseTimer <= 0) {
          const target = sym.patrol[sym.patrolIdx % sym.patrol.length];
          const tx = target.x * TILE_SIZE;
          const ty = target.y * TILE_SIZE;
          const dx = tx - sym.x;
          const dy = ty - sym.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 3) {
            sym.patrolIdx = (sym.patrolIdx + 1) % sym.patrol.length;
            sym.pauseTimer = 0.45;
          } else {
            sym.dir = dirFromDelta(dx, dy, sym.dir);
            const step = Math.min(dist, SYMBOL_PATROL_SPEED * dt);
            const ux = dx / dist;
            const uy = dy / dist;
            const weave = Math.sin(sym.animTime * 2.6) * 6 * dt;
            const wx = sym.x + ux * step - uy * weave;
            const wy = sym.y + uy * step + ux * weave;
            if (!this._isSymbolTileBlocked(state, map, wx, wy)) {
              sym.x = wx;
              sym.y = wy;
            } else {
              const bx = sym.x + ux * step;
              const by = sym.y + uy * step;
              if (!this._isSymbolTileBlocked(state, map, bx, sym.y)) sym.x = bx;
              if (!this._isSymbolTileBlocked(state, map, sym.x, by)) sym.y = by;
            }
          }
        }
      }

      // Encounter check
      if (this.postBattleGraceTimer <= 0) {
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

  _findFacingTarget(state, map) {
    if (!map) return null;
    this.ensureNpcsInitialized(state);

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

    for (const npc of this.getActiveNpcs(state)) {
      const liveDist = Math.hypot(probeX - (npc.px + TILE_SIZE / 2), probeY - (npc.py + TILE_SIZE / 2));
      if (matchesTile(npc) || liveDist <= 26) {
        return { kind: 'npc', entity: npc, playerCx, playerCy };
      }
    }
    for (const chest of map.chests || []) {
      if (matchesTile(chest)) {
        return { kind: 'chest', entity: chest, playerCx, playerCy };
      }
    }
    for (const sw of map.switches || []) {
      if (matchesTile(sw)) {
        return { kind: 'switch', entity: sw, playerCx, playerCy };
      }
    }
    for (const node of map.nodes || []) {
      if (matchesTile(node)) {
        return { kind: 'node', entity: node, playerCx, playerCy };
      }
    }
    return null;
  }

  getFacingInteraction(state) {
    const map = this.getMapForState(state);
    const hit = this._findFacingTarget(state, map);
    if (!hit) return null;

    const { kind, entity } = hit;
    if (kind === 'npc') {
      if (entity.isGuild) {
        return { kind: 'guild', actionLabel: '길드 의뢰', targetName: entity.name, x: entity.x, y: entity.y, px: entity.px, py: entity.py };
      }
      if (entity.shopType) {
        return {
          kind: 'shop',
          actionLabel: entity.shopType === 'weapon' ? '대장간' : '도구점',
          targetName: entity.name,
          x: entity.x,
          y: entity.y,
          px: entity.px,
          py: entity.py,
        };
      }
      if (entity.isHealStatue) {
        return { kind: 'heal', actionLabel: '기도·치유', targetName: entity.name, x: entity.x, y: entity.y, px: entity.px, py: entity.py };
      }
      return { kind: 'npc', actionLabel: '대화', targetName: entity.name, x: entity.x, y: entity.y, px: entity.px, py: entity.py };
    }

    if (kind === 'chest') {
      if (state.world.openedChests?.[entity.id]) return null;
      return { kind: 'chest', actionLabel: '보물상자 열기', targetName: '보물상자', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
    }

    if (kind === 'switch') {
      if (entity.puzzleGroup === 'woods_spirit_trio') {
        if (state.flags?.woodsSpiritPuzzleSolved || state.world.switches?.[entity.id]) return null;
        return { kind: 'switch', actionLabel: '정령석 깨우기', targetName: entity.name || '고대 장치', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
      }
      if (entity.puzzleGroup === 'ruins_resonance') {
        if (state.flags?.ruinsResonanceSolved) return null;
        return { kind: 'switch', actionLabel: '공명석 반전', targetName: entity.name || '고대 장치', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
      }
      if (state.world.switches?.[entity.id]) return null;
      return { kind: 'switch', actionLabel: '장치 작동', targetName: entity.name || '고대 장치', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
    }

    if (kind === 'node') {
      if (entity.kind === 'tablet') {
        return { kind: 'tablet', actionLabel: '비문 읽기', targetName: entity.name || '고대 비문', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
      }
      if (state.world.collectedNodes?.[entity.id]) return null;
      return {
        kind: 'node',
        actionLabel: entity.kind === 'herb' ? '약초 채집' : '조사·회수',
        targetName: entity.name || '조사 지점',
        x: entity.x,
        y: entity.y,
        px: entity.x * TILE_SIZE,
        py: entity.y * TILE_SIZE,
      };
    }

    return null;
  }

  _interactSwitch(state, map, sw, callbacks) {
    if (sw.puzzleGroup === 'woods_spirit_trio') {
      if (state.flags?.woodsSpiritPuzzleSolved) {
        callbacks.onNotice?.('세 정령석이 조화로운 빛으로 공명하고 있다.');
        return true;
      }
      const trioStones = (map.switches || []).filter((s) => s.puzzleGroup === 'woods_spirit_trio');
      if (state.world.switches?.[sw.id]) {
        callbacks.onNotice?.('이미 깨어난 정령석이다.');
        return true;
      }
      const activeCount = trioStones.filter((s) => Boolean(state.world.switches?.[s.id])).length;
      if (sw.puzzleOrder === activeCount + 1) {
        state.world.switches[sw.id] = true;
        callbacks.onSwitchFlipped?.(sw);
        if (sw.puzzleOrder < 3) {
          callbacks.onNotice?.(`정령석이 맑은 음색으로 깨어났다! (${sw.puzzleOrder}/3)`);
        } else {
          state.flags.woodsSpiritPuzzleSolved = true;
          for (const h of state.party || []) {
            h.maxHp += 18;
            h.hp = h.maxHp;
            h.maxMp += 10;
            h.mp = h.maxMp;
          }
          state.inventory.it_ether_high = (state.inventory.it_ether_high || 0) + 1;
          state.gold = (state.gold || 0) + 150;
          callbacks.onDialogue?.('dlg_woods_spirit_solved', { switchObj: sw });
        }
      } else {
        for (const s of trioStones) {
          state.world.switches[s.id] = false;
        }
        callbacks.onSwitchFlipped?.(sw);
        callbacks.onNotice?.('순서가 어긋나 정령석의 빛이 모두 흩어졌다! (비석의 순서를 확인하세요)');
      }
      return true;
    }

    if (sw.puzzleGroup === 'ruins_resonance') {
      this._ensureRuinsResonanceInit(state, map);
      if (state.flags?.ruinsResonanceSolved) {
        callbacks.onNotice?.('사방 공명진이 완성되어 성흔의 빛으로 맥동하고 있다.');
        return true;
      }
      const resStones = (map.switches || [])
        .filter((s) => s.puzzleGroup === 'ruins_resonance')
        .sort((a, b) => (a.puzzleIndex ?? 0) - (b.puzzleIndex ?? 0));
      const idx = sw.puzzleIndex ?? 0;
      for (const stone of resStones) {
        if (Math.abs((stone.puzzleIndex ?? 0) - idx) <= 1) {
          state.world.switches[stone.id] = !Boolean(state.world.switches?.[stone.id]);
        }
      }
      callbacks.onSwitchFlipped?.(sw);

      const pattern = resStones.map((s) => Boolean(state.world.switches?.[s.id]));
      const solved = pattern.length === 4 && pattern[0] && !pattern[1] && !pattern[2] && pattern[3];
      if (solved) {
        state.flags.ruinsResonanceSolved = true;
        for (const h of state.party || []) {
          h.atk = (h.atk || 0) + 3;
          h.mag = (h.mag || 0) + 3;
        }
        state.inventory.eq_astral_tome = (state.inventory.eq_astral_tome || 0) + 1;
        callbacks.onDialogue?.('dlg_ruins_resonance_solved', { switchObj: sw });
      } else {
        const labels = pattern.map((on) => (on ? '홍연' : '창공')).join('·');
        callbacks.onNotice?.(`공명석 위상: [${labels}] (목표: 홍연·창공·창공·홍연)`);
      }
      return true;
    }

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

  interact(state, callbacks = {}) {
    const map = this.getMapForState(state);
    const hit = this._findFacingTarget(state, map);
    if (!hit) return false;

    const { kind, entity, playerCx, playerCy } = hit;

    if (kind === 'npc') {
      const st = this.npcStates.get(entity.id);
      if (st && !entity.isHealStatue && !entity.id?.startsWith('statue_')) {
        const npcCx = st.px + TILE_SIZE / 2;
        const npcCy = st.py + TILE_SIZE / 2;
        st.dir = dirFromDelta(playerCx - npcCx, playerCy - npcCy, st.dir);
        st.moving = false;
        st.walkFrame = 1;
        st.targetPx = null;
        st.targetPy = null;
        st.pauseTimer = Math.max(st.pauseTimer, 2.0);
      }
      if (entity.dialogueId) {
        callbacks.onDialogue?.(entity.dialogueId, { npc: entity });
      } else if (entity.isHealStatue) {
        this.healParty(state);
        callbacks.onHeal?.(entity);
      } else if (entity.shopType) {
        callbacks.onOpenShop?.(entity.shopType, entity);
      } else if (entity.isGuild) {
        callbacks.onOpenGuild?.(entity);
      }
      return true;
    }

    if (kind === 'chest') {
      if (state.world.openedChests?.[entity.id]) {
        callbacks.onNotice?.('이미 비어 있는 보물상자다.');
        return true;
      }
      state.world.openedChests[entity.id] = true;
      if (entity.itemId) {
        const qty = entity.qty || 1;
        state.inventory[entity.itemId] = (state.inventory[entity.itemId] || 0) + qty;
        this.recordQuestCollect(state, entity.itemId, qty);
      }
      if (entity.gold) {
        state.gold = (state.gold || 0) + entity.gold;
      }
      callbacks.onChestOpened?.(entity);
      return true;
    }

    if (kind === 'switch') {
      return this._interactSwitch(state, map, entity, callbacks);
    }

    if (kind === 'node') {
      if (entity.kind === 'tablet') {
        state.world.readTablets[entity.id] = true;
        this.recordQuestInteract(state, entity.id);
        callbacks.onNodeCollected?.(entity);
        if (entity.dialogueId) {
          callbacks.onDialogue?.(entity.dialogueId, { node: entity });
        }
        return true;
      }
      if (state.world.collectedNodes?.[entity.id]) {
        callbacks.onNotice?.('이미 조사한 장소다.');
        return true;
      }
      state.world.collectedNodes[entity.id] = true;
      if (entity.itemId) {
        const qty = entity.qty || 1;
        state.inventory[entity.itemId] = (state.inventory[entity.itemId] || 0) + qty;
        this.recordQuestCollect(state, entity.itemId, qty);
      }
      callbacks.onNodeCollected?.(entity);
      if (entity.dialogueId) {
        callbacks.onDialogue?.(entity.dialogueId, { node: entity });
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
