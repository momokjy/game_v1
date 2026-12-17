import {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  TILE_SIZE,
  BATTLE_COLS,
  BATTLE_ROWS,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
} from '../core/constants.mjs';
import { PALETTE } from './palette.mjs';
import { createSurface, safeNum, safeInt } from './surface.mjs';
import { getSpriteSheet, getEmoteSurface } from './spriteGenerator.mjs';
import {
  getTileSurface,
  getOverheadSurface,
  normalizeTileName,
  OVERHEAD_ONLY_IDS,
} from './tileGenerator.mjs';
import { ParticleSystem } from './particles.mjs';

const HD_SCALE = 2;
const snapHd = (v) => Math.round(safeNum(v, 0) * HD_SCALE) / HD_SCALE;

const FLYING_SPRITES = new Set([
  'cult_mage',
  'stone_gargoyle',
  'abyssal_crystal',
  'boss_valen_p2',
]);

const SLIME_SPRITES = new Set([
  'slime_azure',
  'slime_king',
]);

const STATUS_BADGE_COLORS = Object.freeze({
  poison: '#a84ce6',
  burn: '#ff5d2e',
  slow: '#56a8ff',
  stun: '#ffe14c',
  atk_up: '#ff7066',
  def_up: '#68b6ff',
  mag_up: '#c27dff',
  shield: '#76f2b4',
});

const PROP_BASE_DECOR = new Set([
  'house_wall',
  'house_door',
  'house_window',
  'cathedral_wall',
  'cathedral_glass',
  'torch_wall',
  'stairs_up',
  'stairs_down',
  'gate_closed',
  'gate_open',
  'vine_barrier',
  'vine_bridge',
]);

const SOLID_SHADOW_GROUNDS = new Set([
  'wall_stone',
  'stone_wall',
  'wall_wood',
  'wall_ruins',
  'ruin_wall',
  'wall_sanctum',
  'cliff',
  'tree_base',
  'hedge',
]);

const SOLID_SHADOW_DECORS = new Set([
  'house_wall',
  'house_door',
  'house_window',
  'cathedral_wall',
  'cathedral_glass',
  'pillar',
  'pillar_base',
  'gate_closed',
]);

const SOLID_SHADOW_OVERHEADS = new Set([
  'roof_red',
  'roof_blue',
  'roof_gold',
]);

const BRIDGE_OR_WATER = new Set([
  'water',
  'bridge',
  'wood_bridge',
  'vine_bridge',
  'void',
]);

const STONE_BANK_GROUNDS = new Set([
  'cobble',
  'stone_floor',
  'cathedral_floor',
  'wall_stone',
  'stone_wall',
  'wall_wood',
  'ruins_floor',
  'wall_ruins',
  'ruin_wall',
  'sanctum_floor',
  'wall_sanctum',
]);

const ANIMATED_DECOR_SET = new Set([
  'torch_wall',
  'fountain',
  'barrier_seal',
  'brazier',
]);

const PORTRAIT_ALIASES = Object.freeze({
  boss_valen: 'valen',
  boss_valen_p2: 'valen',
  valen_p2: 'valen',
  npc_blacksmith: 'npc_smith',
  npc_villager_f: 'npc_girl',
  goddess_statue: 'statue_goddess',
  statue_fairy: 'statue_goddess',
});

const SPRITE_ALIASES = Object.freeze({
  valen: 'boss_valen',
  valen_p2: 'boss_valen_p2',
});

function readGridCell(layer, tx, ty, cols) {
  if (!layer) return null;
  if (Array.isArray(layer[ty])) {
    return layer[ty][tx] ?? null;
  }
  if (Array.isArray(layer)) {
    return layer[ty * cols + tx] ?? null;
  }
  return null;
}

function normalizeBattleTheme(rawTheme) {
  const s = String(rawTheme || 'road').toLowerCase();
  if (s.includes('sanctum')) return 'sanctum';
  if (s.includes('ruin')) return 'ruins';
  if (s.includes('wood') || s.includes('forest')) return 'woods';
  return 'road';
}

function normalizeCellList(collection) {
  const out = [];
  if (!collection) return out;
  const items = collection instanceof Set || Array.isArray(collection)
    ? Array.from(collection)
    : collection instanceof Map
      ? Array.from(collection.values())
      : typeof collection === 'object'
        ? Object.values(collection)
        : [];

  for (const item of items) {
    if (typeof item === 'string' && item.includes(',')) {
      const [xs, ys] = item.split(',');
      const x = Number(xs);
      const y = Number(ys);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        out.push({ x: Math.round(x), y: Math.round(y) });
      }
    } else if (item && typeof item === 'object') {
      const x = safeNum(item.gx ?? item.col ?? item.x, NaN);
      const y = safeNum(item.gy ?? item.row ?? item.y, NaN);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        out.push({ x: Math.round(x), y: Math.round(y) });
      }
    }
  }
  return out;
}

export class Renderer {
  constructor(displayCanvas, assets = globalThis.__GAME_ASSETS__) {
    this.displayCanvas = displayCanvas || null;
    this.displayCtx =
      this.displayCanvas && typeof this.displayCanvas.getContext === 'function'
        ? this.displayCanvas.getContext('2d')
        : null;

    this.hdScale = HD_SCALE;
    this.virtualSurface = createSurface(VIRTUAL_WIDTH * HD_SCALE, VIRTUAL_HEIGHT * HD_SCALE);
    this.virtualCtx =
      this.virtualSurface && typeof this.virtualSurface.getContext === 'function'
        ? this.virtualSurface.getContext('2d')
        : null;

    this.displayWidth = DISPLAY_WIDTH;
    this.displayHeight = DISPLAY_HEIGHT;
    this.uiOffsetX = 0;
    this.fieldViewWidth = VIRTUAL_WIDTH;
    this.fieldViewHeight = VIRTUAL_HEIGHT;
    this.fieldSurface = this.virtualSurface;
    this.fieldCtx = this.virtualCtx;
    this._lastRenderKind = 'field';
    this._lastBattleTheme = 'road';

    if (this.displayCtx && 'imageSmoothingEnabled' in this.displayCtx) {
      this.displayCtx.imageSmoothingEnabled = false;
    }
    if (this.virtualCtx && 'imageSmoothingEnabled' in this.virtualCtx) {
      this.virtualCtx.imageSmoothingEnabled = false;
    }

    this.assets = assets || globalThis.__GAME_ASSETS__ || {};
    this.particles = new ParticleSystem();
    this._imageCache = new Map();
    this._backdropCache = new Map();
  }

  setViewportLayout({
    displayWidth = DISPLAY_WIDTH,
    displayHeight = DISPLAY_HEIGHT,
    fieldViewWidth = VIRTUAL_WIDTH,
    fieldViewHeight = VIRTUAL_HEIGHT,
  } = {}) {
    const dw = Math.max(DISPLAY_WIDTH, safeInt(displayWidth, DISPLAY_WIDTH));
    const dh = Math.max(DISPLAY_HEIGHT, safeInt(displayHeight, DISPLAY_HEIGHT));
    const fvw = Math.max(320, Math.min(896, safeInt(fieldViewWidth, VIRTUAL_WIDTH)));
    const fvh = Math.max(180, Math.min(540, safeInt(fieldViewHeight, VIRTUAL_HEIGHT)));

    this.displayWidth = dw;
    this.displayHeight = dh;
    this.uiOffsetX = Math.floor((dw - DISPLAY_WIDTH) * 0.5);
    this.fieldViewWidth = fvw;
    this.fieldViewHeight = fvh;

    if (this.displayCanvas && (this.displayCanvas.width !== dw || this.displayCanvas.height !== dh)) {
      this.displayCanvas.width = dw;
      this.displayCanvas.height = dh;
      if (this.displayCtx && 'imageSmoothingEnabled' in this.displayCtx) {
        this.displayCtx.imageSmoothingEnabled = false;
      }
    }

    if (fvw === VIRTUAL_WIDTH && fvh === VIRTUAL_HEIGHT) {
      this.fieldSurface = this.virtualSurface;
      this.fieldCtx = this.virtualCtx;
    } else if (
      !this.fieldSurface ||
      this.fieldSurface === this.virtualSurface ||
      this.fieldSurface.width !== fvw * HD_SCALE ||
      this.fieldSurface.height !== fvh * HD_SCALE
    ) {
      this.fieldSurface = createSurface(fvw * HD_SCALE, fvh * HD_SCALE);
      this.fieldCtx =
        this.fieldSurface && typeof this.fieldSurface.getContext === 'function'
          ? this.fieldSurface.getContext('2d')
          : null;
      if (this.fieldCtx && 'imageSmoothingEnabled' in this.fieldCtx) {
        this.fieldCtx.imageSmoothingEnabled = false;
      }
    }

    return {
      displayWidth: dw,
      displayHeight: dh,
      uiOffsetX: this.uiOffsetX,
      fieldViewWidth: fvw,
      fieldViewHeight: fvh,
    };
  }

  getDisplayContext() {
    return this.displayCtx;
  }

  getVirtualContext() {
    return this.virtualCtx;
  }

  getParticleSystem() {
    return this.particles;
  }

  _getAssetStore() {
    if (this.assets && (this.assets.tiles || this.assets.portraits || this.assets.sprites || this.assets.itemIcons)) {
      return this.assets;
    }
    return globalThis.__GAME_ASSETS__ || this.assets || {};
  }

  _loadCachedImage(cacheKey, dataUri) {
    if (!dataUri || typeof Image === 'undefined') {
      return null;
    }
    if (this._imageCache.has(cacheKey)) {
      return this._imageCache.get(cacheKey);
    }
    const img = new Image();
    img.onerror = () => {
      this._imageCache.set(cacheKey, null);
    };
    img.src = dataUri;
    this._imageCache.set(cacheKey, img);
    return img;
  }

  _resolveBakedImage(cacheKey, dataUri) {
    const img = this._loadCachedImage(cacheKey, dataUri);
    if (img && img.complete === true && safeNum(img.naturalWidth, 0) > 0) {
      return img;
    }
    return null;
  }

  getPortraitImage(portraitId) {
    if (!portraitId) return null;
    const normalizedId = PORTRAIT_ALIASES[portraitId] || portraitId;
    const store = this._getAssetStore();
    const uri = store?.portraits?.[normalizedId];
    return this._loadCachedImage(`portrait:${normalizedId}`, uri);
  }

  getItemIconImage(itemId) {
    if (!itemId) return null;
    const store = this._getAssetStore();
    const uri = store?.itemIcons?.[itemId];
    return this._loadCachedImage(`itemicon:${itemId}`, uri);
  }

  getTitleBgImage() {
    const store = this._getAssetStore();
    const uri = store?.titleBg;
    return this._loadCachedImage('titleBg', uri);
  }

  _resolveGroundDrawable(tileId, animFrame, variant) {
    const normName = normalizeTileName(tileId);
    const isAnim = normName === 'water' || normName === 'abyss_chasm';
    const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
    const v = isAnim ? f : (((Math.floor(variant) || 0) % 4) + 4) % 4;
    const store = this._getAssetStore();
    const uri = store?.tiles?.[`${normName}_${v}`] || store?.tiles?.[normName];
    const baked = this._resolveBakedImage(`tile:${normName}:${v}`, uri);
    if (baked) return baked;
    return getTileSurface(tileId ?? 0, animFrame, variant);
  }

  _getAssetScale() {
    const store = this._getAssetStore();
    return Math.max(1, safeInt(store?.hdScale, 1));
  }

  _resolveDecorDrawable(decorId, animFrame) {
    const isAnim = ANIMATED_DECOR_SET.has(decorId);
    const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
    const fallback = getOverheadSurface(decorId, animFrame);
    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const uri = isAnim
      ? (store?.decors?.[`${decorId}_${f}`] || store?.decors?.[decorId])
      : store?.decors?.[decorId];
    const baked = this._resolveBakedImage(`decor:${decorId}:${f}`, uri);
    if (baked) {
      return {
        drawSrc: baked,
        width: Math.max(1, Math.round(safeNum(baked.naturalWidth, fallback.width * assetScale) / assetScale)),
        height: Math.max(1, Math.round(safeNum(baked.naturalHeight, fallback.height * assetScale) / assetScale)),
      };
    }
    return {
      drawSrc: fallback,
      width: fallback.width,
      height: fallback.height,
    };
  }

  _resolveSpriteFieldDrawable(spriteId, dir, frameIdx) {
    const sheet = getSpriteSheet(spriteId);
    const resolvedId = SPRITE_ALIASES[spriteId] || sheet.id;
    const frameArr = sheet.frames[dir] || sheet.frames.down;
    const fIdx = safeInt(frameIdx, 1) % frameArr.length;
    const fallback = frameArr[fIdx];

    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const entry = store?.sprites?.[resolvedId];
    const dirArr = entry?.frames?.[dir] || entry?.frames?.down;
    const uri = Array.isArray(dirArr) && dirArr.length > 0 ? dirArr[fIdx % dirArr.length] : null;
    const baked = this._resolveBakedImage(`sprite:${resolvedId}:${dir}:${fIdx}`, uri);
    if (baked) {
      return {
        sheet,
        drawSrc: baked,
        width: Math.max(1, Math.round(safeNum(baked.naturalWidth, (entry?.width ?? fallback.width) * assetScale) / assetScale)),
        height: Math.max(1, Math.round(safeNum(baked.naturalHeight, (entry?.height ?? fallback.height) * assetScale) / assetScale)),
      };
    }
    return {
      sheet,
      drawSrc: fallback,
      width: fallback.width,
      height: fallback.height,
    };
  }

  _resolveSpriteBattleDrawable(spriteId, poseKey) {
    const sheet = getSpriteSheet(spriteId);
    const resolvedId = SPRITE_ALIASES[spriteId] || sheet.id;
    const fallback = sheet.battle[poseKey] || sheet.battle.idle;

    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const entry = store?.sprites?.[resolvedId];
    const uri = entry?.battle?.[poseKey] || entry?.battle?.idle;
    const baked = this._resolveBakedImage(`sprite:${resolvedId}:battle:${poseKey}`, uri);
    if (baked) {
      return {
        sheet,
        drawSrc: baked,
        width: Math.max(1, Math.round(safeNum(baked.naturalWidth, (entry?.width ?? fallback.width) * assetScale) / assetScale)),
        height: Math.max(1, Math.round(safeNum(baked.naturalHeight, (entry?.height ?? fallback.height) * assetScale) / assetScale)),
      };
    }
    return {
      sheet,
      drawSrc: fallback,
      width: fallback.width,
      height: fallback.height,
    };
  }

  beginFrame() {
    if (this.virtualCtx) {
      if ('imageSmoothingEnabled' in this.virtualCtx) {
        this.virtualCtx.imageSmoothingEnabled = false;
      }
      if (typeof this.virtualCtx.clearRect === 'function') {
        this.virtualCtx.clearRect(0, 0, VIRTUAL_WIDTH * HD_SCALE, VIRTUAL_HEIGHT * HD_SCALE);
      }
    }
    if (this.fieldCtx && this.fieldCtx !== this.virtualCtx) {
      if ('imageSmoothingEnabled' in this.fieldCtx) {
        this.fieldCtx.imageSmoothingEnabled = false;
      }
      if (typeof this.fieldCtx.clearRect === 'function') {
        this.fieldCtx.clearRect(0, 0, this.fieldViewWidth * HD_SCALE, this.fieldViewHeight * HD_SCALE);
      }
    }
    if (this.displayCtx) {
      if ('imageSmoothingEnabled' in this.displayCtx) {
        this.displayCtx.imageSmoothingEnabled = false;
      }
      if (typeof this.displayCtx.clearRect === 'function') {
        this.displayCtx.clearRect(0, 0, this.displayWidth, this.displayHeight);
      }
    }
  }

  // ---------- Field Renderer ----------

  _resolveFieldCamera(worldEngine, gameState, mapCols, mapRows, viewW = this.fieldViewWidth, viewH = this.fieldViewHeight) {
    const vw = Math.max(160, safeInt(viewW, VIRTUAL_WIDTH));
    const vh = Math.max(120, safeInt(viewH, VIRTUAL_HEIGHT));
    const worldW = Math.max(vw, mapCols * TILE_SIZE);
    const worldH = Math.max(vh, mapRows * TILE_SIZE);
    const camFromEngine =
      typeof worldEngine?.getCamera === 'function'
        ? worldEngine.getCamera()
        : worldEngine?.camera;

    let camX = safeNum(camFromEngine?.x ?? worldEngine?.camX, NaN);
    let camY = safeNum(camFromEngine?.y ?? worldEngine?.camY, NaN);

    if (!Number.isFinite(camX) || !Number.isFinite(camY)) {
      const px = safeNum(gameState?.world?.x, 0);
      const py = safeNum(gameState?.world?.y, 0);
      camX = px + TILE_SIZE * 0.5 - vw * 0.5;
      camY = py + TILE_SIZE * 0.5 - vh * 0.5;
    }

    const shake = this.particles.getShakeOffset();
    camX = Math.max(0, Math.min(worldW - vw, snapHd(camX))) + shake.x;
    camY = Math.max(0, Math.min(worldH - vh, snapHd(camY))) + shake.y;
    return { camX: snapHd(camX), camY: snapHd(camY) };
  }

  _drawRadialLight(ctx, cx, cy, radius, colorCore, colorMid) {
    const x = safeInt(cx, 0);
    const y = safeInt(cy, 0);
    const r = Math.max(8, safeInt(radius, 32));
    if (typeof ctx.createRadialGradient === 'function' && typeof ctx.arc === 'function') {
      ctx.save();
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, colorCore);
      grad.addColorStop(0.5, colorMid);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = colorMid;
      ctx.fillRect(x - Math.floor(r * 0.5), y - Math.floor(r * 0.5), r, r);
    }
  }

  _getEffectiveCell(
    worldEngine,
    gameState,
    map,
    groundLayer,
    decorLayer,
    overheadLayer,
    tx,
    ty,
    mapCols,
    mapRows
  ) {
    if (tx < 0 || ty < 0 || tx >= mapCols || ty >= mapRows) {
      return { ground: 'void', decor: null, overhead: null, solid: true };
    }
    if (typeof worldEngine?.getEffectiveTile === 'function') {
      const eff = worldEngine.getEffectiveTile(gameState, map, tx, ty);
      if (eff && typeof eff === 'object') {
        return {
          ground: eff.ground ?? readGridCell(groundLayer, tx, ty, mapCols) ?? 'grass',
          decor: eff.decor !== undefined ? eff.decor : readGridCell(decorLayer, tx, ty, mapCols),
          overhead: eff.overhead !== undefined ? eff.overhead : readGridCell(overheadLayer, tx, ty, mapCols),
          solid: Boolean(eff.solid),
        };
      }
      return {
        ground: eff ?? 'grass',
        decor: readGridCell(decorLayer, tx, ty, mapCols),
        overhead: readGridCell(overheadLayer, tx, ty, mapCols),
        solid: Boolean(readGridCell(map.collision, tx, ty, mapCols)),
      };
    }
    return {
      ground: readGridCell(groundLayer, tx, ty, mapCols) ?? 'grass',
      decor: readGridCell(decorLayer, tx, ty, mapCols),
      overhead: readGridCell(overheadLayer, tx, ty, mapCols),
      solid: Boolean(readGridCell(map.collision, tx, ty, mapCols)),
    };
  }

  _isShadowCaster(cell) {
    if (!cell || cell.ground === 'void') return false;
    return (
      SOLID_SHADOW_GROUNDS.has(cell.ground) ||
      SOLID_SHADOW_DECORS.has(cell.decor) ||
      SOLID_SHADOW_OVERHEADS.has(cell.overhead)
    );
  }

  _drawTileTransitions(ctx, cell, north, south, west, east, sx, sy) {
    const g = cell.ground;

    // 1. Water shorelines (LoH4 2.5D recessed stone canal masonry wall & riverbank lip)
    if (g === 'water') {
      if (!BRIDGE_OR_WATER.has(north.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(north.ground);
        if (isStone) {
          // Deep 3D stone canal retaining wall (coping + masonry face + water cast shadow)
          ctx.fillStyle = PALETTE.stone[0];
          ctx.fillRect(sx, sy, TILE_SIZE, 1.5);
          ctx.fillStyle = PALETTE.stone[2];
          ctx.fillRect(sx, sy + 1.5, TILE_SIZE, 4.5);
          ctx.fillStyle = PALETTE.stone[4];
          ctx.fillRect(sx, sy + 6, TILE_SIZE, 1);
          ctx.fillStyle = PALETTE.stone[3];
          ctx.fillRect(sx + 8, sy + 1.5, 1, 4.5);
          ctx.fillRect(sx + 22, sy + 1.5, 1, 4.5);
          ctx.fillStyle = 'rgba(6, 16, 40, 0.46)';
          ctx.fillRect(sx, sy + 7, TILE_SIZE, 3.5);
        } else {
          ctx.fillStyle = PALETTE.grass[2];
          ctx.fillRect(sx, sy, TILE_SIZE, 1.5);
          ctx.fillStyle = PALETTE.dirt[2];
          ctx.fillRect(sx, sy + 1.5, TILE_SIZE, 3);
          ctx.fillStyle = PALETTE.dirt[4];
          ctx.fillRect(sx, sy + 4.5, TILE_SIZE, 1);
          ctx.fillStyle = 'rgba(8, 18, 42, 0.38)';
          ctx.fillRect(sx, sy + 5.5, TILE_SIZE, 3);
        }
      }
      if (!BRIDGE_OR_WATER.has(south.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(south.ground);
        ctx.fillStyle = isStone ? PALETTE.stone[2] : PALETTE.dirt[3];
        ctx.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);
        ctx.fillStyle = PALETTE.water[1];
        ctx.fillRect(sx + 2, sy + TILE_SIZE - 3, TILE_SIZE - 4, 1);
      }
      if (!BRIDGE_OR_WATER.has(west.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(west.ground);
        ctx.fillStyle = isStone ? PALETTE.stone[2] : PALETTE.dirt[2];
        ctx.fillRect(sx, sy, 2, TILE_SIZE);
        ctx.fillStyle = 'rgba(8, 18, 42, 0.25)';
        ctx.fillRect(sx + 2, sy, 2, TILE_SIZE);
      }
      if (!BRIDGE_OR_WATER.has(east.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(east.ground);
        ctx.fillStyle = isStone ? PALETTE.stone[2] : PALETTE.dirt[2];
        ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, TILE_SIZE);
      }
      return;
    }

    // 2. Organic meadow fringe along dirt paths (staggered grass tufts)
    if (g === 'dirt_path' || g === 'dirt') {
      const isGrass = (c) => c.ground === 'grass' || c.ground === 'grass_flower';
      if (isGrass(north)) {
        ctx.fillStyle = PALETTE.grass[2];
        ctx.fillRect(sx + 1, sy, 8, 3);
        ctx.fillRect(sx + 11, sy, 6, 2);
        ctx.fillRect(sx + 19, sy, 11, 3);
        ctx.fillStyle = PALETTE.grass[1];
        ctx.fillRect(sx + 3, sy, 4, 2);
        ctx.fillRect(sx + 22, sy, 5, 2);
      }
      if (isGrass(south)) {
        ctx.fillStyle = PALETTE.grass[3];
        ctx.fillRect(sx + 2, sy + TILE_SIZE - 3, 9, 3);
        ctx.fillRect(sx + 14, sy + TILE_SIZE - 2, 5, 2);
        ctx.fillRect(sx + 20, sy + TILE_SIZE - 3, 10, 3);
        ctx.fillStyle = PALETTE.grass[2];
        ctx.fillRect(sx + 4, sy + TILE_SIZE - 2, 5, 1);
      }
      if (isGrass(west)) {
        ctx.fillStyle = PALETTE.grass[2];
        ctx.fillRect(sx, sy + 2, 3, 9);
        ctx.fillRect(sx, sy + 14, 2, 5);
        ctx.fillRect(sx, sy + 21, 3, 9);
      }
      if (isGrass(east)) {
        ctx.fillStyle = PALETTE.grass[3];
        ctx.fillRect(sx + TILE_SIZE - 3, sy + 3, 3, 10);
        ctx.fillRect(sx + TILE_SIZE - 2, sy + 16, 2, 4);
        ctx.fillRect(sx + TILE_SIZE - 3, sy + 21, 3, 8);
      }
    }

    // 3. Stone curb trim along cobble courtyard borders
    if (g === 'cobble') {
      const isSoft = (c) => c.ground === 'grass' || c.ground === 'grass_flower' || c.ground === 'dirt_path';
      if (isSoft(north)) {
        ctx.fillStyle = PALETTE.cobble[0];
        ctx.fillRect(sx, sy, TILE_SIZE, 2);
      }
      if (isSoft(south)) {
        ctx.fillStyle = PALETTE.cobble[3];
        ctx.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);
      }
      if (isSoft(west)) {
        ctx.fillStyle = PALETTE.cobble[0];
        ctx.fillRect(sx, sy, 2, TILE_SIZE);
      }
      if (isSoft(east)) {
        ctx.fillStyle = PALETTE.cobble[3];
        ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, TILE_SIZE);
      }
    }
  }

  _buildFollowers(worldEngine, gameState) {
    if (typeof worldEngine?.getFollowerPositions === 'function') {
      const res = worldEngine.getFollowerPositions(gameState);
      if (Array.isArray(res)) {
        const party = gameState?.party || [];
        return res.map((f, idx) => ({
          id: f.heroId || f.id || party[idx + 1]?.id,
          spriteId: f.spriteId || f.heroId || f.id || party[idx + 1]?.spriteId || party[idx + 1]?.id,
          x: safeNum(f.x, 0),
          y: safeNum(f.y, 0),
          dir: f.dir || 'down',
        }));
      }
    }
    if (typeof worldEngine?.getFollowers === 'function') {
      const res = worldEngine.getFollowers(gameState);
      if (Array.isArray(res)) return res;
    }
    if (Array.isArray(worldEngine?.followers)) {
      return worldEngine.followers;
    }
    const party = gameState?.party;
    if (!Array.isArray(party) || party.length <= 1) return [];
    const trail = Array.isArray(gameState?.world?.trail) ? gameState.world.trail : [];
    const out = [];
    for (let i = 1; i < party.length; i += 1) {
      const hero = party[i];
      const trailIdx = Math.min(trail.length - 1, i * 12);
      const pt = trail[trailIdx] || gameState?.world;
      if (!pt) continue;
      out.push({
        id: hero.id,
        spriteId: hero.spriteId || hero.id,
        x: safeNum(pt.x, gameState?.world?.x ?? 0),
        y: safeNum(pt.y, gameState?.world?.y ?? 0),
        dir: pt.dir || gameState?.world?.dir || 'down',
      });
    }
    return out;
  }

  renderField(worldEngine, gameState, time = 0) {
    this._lastRenderKind = 'field';
    const ctx = this.fieldCtx || this.virtualCtx;
    if (!ctx) return;

    const viewW = this.fieldViewWidth;
    const viewH = this.fieldViewHeight;
    const safeTime = safeNum(time, 0);
    const map =
      (typeof worldEngine?.getMapForState === 'function' ? worldEngine.getMapForState(gameState) : null) ||
      (typeof worldEngine?.getCurrentMap === 'function' ? worldEngine.getCurrentMap() : null) ||
      (typeof worldEngine?.getMap === 'function' ? worldEngine.getMap() : null) ||
      worldEngine?.currentMap ||
      worldEngine?.activeMap ||
      worldEngine?.map ||
      null;

    if (typeof ctx.save === 'function') ctx.save();
    if (typeof ctx.scale === 'function') ctx.scale(HD_SCALE, HD_SCALE);

    if (!map) {
      ctx.fillStyle = PALETTE.navy[4];
      ctx.fillRect(0, 0, viewW, viewH);
      this.particles.render(ctx, 0, 0);
      this.particles.renderScreenOverlays(ctx);
      if (typeof ctx.restore === 'function') ctx.restore();
      return;
    }

    const groundLayer = map.ground || map.tiles || map.layers?.ground || [];
    const decorLayer = map.decor || map.layers?.decor || null;
    const overheadLayer = map.overhead || map.layers?.overhead || null;

    const mapRows = safeInt(map.height ?? map.rows, Array.isArray(groundLayer) ? groundLayer.length : 12);
    const mapCols = safeInt(
      map.width ?? map.cols,
      Array.isArray(groundLayer[0]) ? groundLayer[0].length : 20
    );

    const { camX, camY } = this._resolveFieldCamera(worldEngine, gameState, mapCols, mapRows, viewW, viewH);
    const animFrame = Math.floor(safeTime * 4) % 3;

    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endCol = Math.min(mapCols - 1, Math.floor((camX + viewW - 1) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endRow = Math.min(mapRows - 1, Math.floor((camY + viewH - 1) / TILE_SIZE));

    ctx.fillStyle = PALETTE.slate[4];
    ctx.fillRect(0, 0, viewW, viewH);

    const cellAt = (tx, ty) =>
      this._getEffectiveCell(
        worldEngine,
        gameState,
        map,
        groundLayer,
        decorLayer,
        overheadLayer,
        tx,
        ty,
        mapCols,
        mapRows
      );

    const ySortList = [];
    const overheadDraws = [];
    const torchPositions = [];
    const lampPositions = [];
    const gateOpen = Boolean(gameState?.flags?.sanctumGateOpen);

    // 1. Ground tiles, edge transitions, 3/4 cast shadows & decor/overhead collection
    for (let ty = startRow; ty <= endRow; ty += 1) {
      for (let tx = startCol; tx <= endCol; tx += 1) {
        const cell = cellAt(tx, ty);
        const north = cellAt(tx, ty - 1);
        const south = cellAt(tx, ty + 1);
        const west = cellAt(tx - 1, ty);
        const east = cellAt(tx + 1, ty);

        const variant = ((tx * 7 + ty * 13) & 3);
        const tileDrawable = this._resolveGroundDrawable(cell.ground, animFrame, variant);
        const sx = snapHd(tx * TILE_SIZE - camX);
        const sy = snapHd(ty * TILE_SIZE - camY);
        if (tileDrawable && typeof ctx.drawImage === 'function') {
          ctx.drawImage(tileDrawable, sx, sy, TILE_SIZE, TILE_SIZE);
        }

        // Auto edge transitions & water canal/riverbank coping
        this._drawTileTransitions(ctx, cell, north, south, west, east, sx, sy);

        // 3/4 cast drop-shadows onto adjacent walkable tiles (7px South, 5px East)
        const selfIsCastReceiver =
          !this._isShadowCaster(cell) &&
          cell.ground !== 'water' &&
          cell.ground !== 'abyss_chasm' &&
          cell.ground !== 'void';
        if (selfIsCastReceiver) {
          const nCaster = this._isShadowCaster(north);
          const wCaster = this._isShadowCaster(west);
          if (nCaster) {
            ctx.fillStyle = PALETTE.castShadow;
            ctx.fillRect(sx, sy, TILE_SIZE, 7);
          }
          if (wCaster) {
            ctx.fillStyle = 'rgba(10, 12, 24, 0.24)';
            const topOff = nCaster ? 7 : 0;
            ctx.fillRect(sx, sy + topOff, 5, TILE_SIZE - topOff);
          }
        }

        if (cell.ground === 13 || cell.ground === 'ruin_wall' || cell.ground === 'wall_ruins') {
          torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 12 });
        }

        const decorId = cell.decor;
        if (decorId && decorId !== 'none' && decorId !== 'empty') {
          if (decorId === 'barrier_seal' && gateOpen) {
            // Barrier seal opens when Sanctum Gate flag is set
          } else if (decorId === 'fountain') {
            // Handled in unified 2x2 fountain cluster pass below so 2x2 plazas don't double-draw
          } else if (OVERHEAD_ONLY_IDS.has(decorId)) {
            overheadDraws.push({ decorId, tx, ty });
          } else if (PROP_BASE_DECOR.has(decorId)) {
            const dec = this._resolveDecorDrawable(decorId, animFrame);
            if (dec.drawSrc && typeof ctx.drawImage === 'function') {
              const dx = snapHd(tx * TILE_SIZE + (TILE_SIZE - dec.width) * 0.5 - camX);
              const dy = snapHd((ty + 1) * TILE_SIZE - dec.height - camY);
              ctx.drawImage(dec.drawSrc, dx, dy, dec.width, dec.height);
            }
            if (decorId === 'torch_wall') {
              torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 10 });
            }
          } else {
            const dec = this._resolveDecorDrawable(decorId, animFrame);
            ySortList.push({
              kind: 'decor',
              drawSrc: dec.drawSrc,
              width: dec.width,
              height: dec.height,
              x: tx * TILE_SIZE,
              y: ty * TILE_SIZE,
              sortY: (ty + 1) * TILE_SIZE,
            });
            if (decorId === 'brazier' || decorId === 'altar') {
              torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 10 });
            } else if (decorId === 'lamp') {
              lampPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 7 });
            }
          }
        }

        const overId = cell.overhead;
        if (overId && overId !== 'none' && overId !== 'empty') {
          overheadDraws.push({ decorId: overId, tx, ty });
        }
      }
    }

    // Unified fountain handling (supports both 2x2 fountain clusters and standalone fountains)
    const visitedFountains = new Set();
    for (let ty = Math.max(0, startRow - 1); ty <= endRow; ty += 1) {
      for (let tx = Math.max(0, startCol - 1); tx <= endCol; tx += 1) {
        const key = `${tx},${ty}`;
        if (visitedFountains.has(key)) continue;
        if (cellAt(tx, ty).decor !== 'fountain') continue;

        const is2x2 =
          cellAt(tx + 1, ty).decor === 'fountain' &&
          cellAt(tx, ty + 1).decor === 'fountain' &&
          cellAt(tx + 1, ty + 1).decor === 'fountain';

        if (is2x2) {
          visitedFountains.add(key);
          visitedFountains.add(`${tx + 1},${ty}`);
          visitedFountains.add(`${tx},${ty + 1}`);
          visitedFountains.add(`${tx + 1},${ty + 1}`);
          const dec = this._resolveDecorDrawable('fountain', animFrame);
          // Subtle octagonal stone rim under 2x2 fountain cluster (keeps diamond cobble visible!)
          const px0 = safeInt(tx * TILE_SIZE + 8 - camX, 0);
          const py0 = safeInt(ty * TILE_SIZE + 10 - camY, 0);
          ctx.fillStyle = 'rgba(14, 10, 20, 0.28)';
          ctx.fillRect(px0 + 4, py0 + 2, 40, 44);
          ctx.fillRect(px0, py0 + 6, 48, 36);
          ySortList.push({
            kind: 'decor',
            drawSrc: dec.drawSrc,
            width: dec.width,
            height: dec.height,
            x: tx * TILE_SIZE + Math.floor(TILE_SIZE * 0.5),
            y: ty * TILE_SIZE + Math.floor(TILE_SIZE * 0.75),
            sortY: (ty + 2) * TILE_SIZE,
          });
        } else if (tx >= startCol && ty >= startRow) {
          visitedFountains.add(key);
          const dec = this._resolveDecorDrawable('fountain', animFrame);
          ySortList.push({
            kind: 'decor',
            drawSrc: dec.drawSrc,
            width: dec.width,
            height: dec.height,
            x: tx * TILE_SIZE,
            y: ty * TILE_SIZE,
            sortY: (ty + 1) * TILE_SIZE,
          });
        }
      }
    }

    // 2. Collect Y-sorted interactive props, NPCs, symbol enemies, followers & leader
    const openedChests = gameState?.world?.openedChests || {};
    const switches = gameState?.world?.switches || {};
    const collectedNodes = gameState?.world?.collectedNodes || {};
    const defeatedSymbols = gameState?.world?.defeatedSymbols || {};
    const flags = gameState?.flags || {};

    const chests = map.chests || worldEngine?.chests || [];
    for (const ch of chests) {
      if (!ch) continue;
      const x = safeNum(ch.px, safeNum(ch.x, safeNum(ch.tx, 0)) * TILE_SIZE);
      const y = safeNum(ch.py, safeNum(ch.y, safeNum(ch.ty, 0)) * TILE_SIZE);
      const isOpen = Boolean(ch.opened || openedChests[ch.id]);
      const sp = this._resolveSpriteFieldDrawable(isOpen ? 'chest_open' : 'chest_closed', 'down', 0);
      ySortList.push({ kind: 'prop', drawSrc: sp.drawSrc, width: sp.width, height: sp.height, x, y, sortY: y + TILE_SIZE });
    }

    const switchList = map.switches || worldEngine?.switches || [];
    for (const sw of switchList) {
      if (!sw) continue;
      const x = safeNum(sw.px, safeNum(sw.x, safeNum(sw.tx, 0)) * TILE_SIZE);
      const y = safeNum(sw.py, safeNum(sw.y, safeNum(sw.ty, 0)) * TILE_SIZE);
      const isOn = Boolean(sw.active || sw.on || switches[sw.id]);
      const sp = this._resolveSpriteFieldDrawable(isOn ? 'switch_on' : 'switch_off', 'down', 0);
      let orbTint = null;
      if (sw.puzzleGroup === 'ruins_resonance') {
        orbTint = isOn ? 'rgba(255, 68, 96, 0.72)' : 'rgba(72, 180, 255, 0.62)';
      } else if (sw.puzzleGroup === 'woods_spirit_trio' && isOn) {
        orbTint = sw.tone === 'dawn'
          ? 'rgba(110, 232, 255, 0.72)'
          : sw.tone === 'noon'
            ? 'rgba(255, 220, 96, 0.76)'
            : 'rgba(216, 128, 255, 0.72)';
      }
      ySortList.push({
        kind: 'prop',
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        sortY: y + TILE_SIZE,
        orbTint,
      });
    }

    const NODE_SPRITE_ALIASES = {
      herb: 'herb_node',
      tablet: 'tablet_node',
      lockbox: 'lockbox_node',
    };
    const nodes = [...(map.nodes || []), ...(map.tablets || []), ...(worldEngine?.nodes || [])];
    for (const node of nodes) {
      if (!node) continue;
      const rawKind = node.spriteId || node.kind || 'herb_node';
      const spriteId = NODE_SPRITE_ALIASES[rawKind] || rawKind;
      if (spriteId !== 'tablet_node' && (node.collected || collectedNodes[node.id])) continue;
      const x = safeNum(node.px, safeNum(node.x, safeNum(node.tx, 0)) * TILE_SIZE);
      const y = safeNum(node.py, safeNum(node.y, safeNum(node.ty, 0)) * TILE_SIZE);
      const sp = this._resolveSpriteFieldDrawable(spriteId, 'down', 0);
      ySortList.push({ kind: 'prop', drawSrc: sp.drawSrc, width: sp.width, height: sp.height, x, y, sortY: y + TILE_SIZE });
    }

    const liveNpcs =
      typeof worldEngine?.getActiveNpcs === 'function'
        ? worldEngine.getActiveNpcs(gameState)
        : null;
    const npcs = liveNpcs || map.npcs || worldEngine?.npcs || [];
    for (const npc of npcs) {
      if (!npc || npc.visible === false) continue;
      if (npc.requireFlag && !flags[npc.requireFlag]) continue;
      if (npc.hideFlag && flags[npc.hideFlag]) continue;
      if (!liveNpcs && typeof worldEngine?.isEntityVisible === 'function' && !worldEngine.isEntityVisible(npc, gameState)) {
        continue;
      }
      const x = safeNum(npc.px, safeNum(npc.x, safeNum(npc.tx, 0)) * TILE_SIZE);
      const y = safeNum(npc.py, safeNum(npc.y, safeNum(npc.ty, 0)) * TILE_SIZE);
      const dir = npc.dir || 'down';
      const spId = npc.spriteId || npc.id;
      const frame = npc.moving ? safeInt(npc.animFrame, 1) : 1;
      const breathBob = !npc.moving && !String(spId).includes('statue')
        ? (Math.sin(safeTime * 2.8 + (x + y) * 0.05) > 0.65 ? -0.5 : 0)
        : 0;
      const sp = this._resolveSpriteFieldDrawable(spId, dir, frame);
      ySortList.push({
        kind: 'actor',
        id: npc.id,
        spriteId: spId,
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        bobY: breathBob,
        sortY: y + TILE_SIZE,
        emote: npc.emote || null,
      });
    }

    const leaderX = safeNum(gameState?.world?.x, 0);
    const leaderY = safeNum(gameState?.world?.y, 0);
    const graceActive = safeNum(worldEngine?.postBattleGraceTimer, 0) > 0;

    const liveSymbols =
      typeof worldEngine?.getActiveSymbols === 'function'
        ? worldEngine.getActiveSymbols(gameState)
        : null;
    const symbols = liveSymbols || map.symbols || map.enemies || worldEngine?.symbols || [];
    const symbolsArePixelCoords = Boolean(liveSymbols);
    for (const sym of symbols) {
      if (!sym || sym.defeated || defeatedSymbols[sym.id]) continue;
      if (sym.requireFlag && !flags[sym.requireFlag]) continue;
      if (sym.hideFlag && flags[sym.hideFlag]) continue;
      const x = symbolsArePixelCoords
        ? safeNum(sym.x, 0)
        : safeNum(sym.px, safeNum(sym.x, safeNum(sym.tx, 0)) * TILE_SIZE);
      const y = symbolsArePixelCoords
        ? safeNum(sym.y, 0)
        : safeNum(sym.py, safeNum(sym.y, safeNum(sym.ty, 0)) * TILE_SIZE);
      const dir = sym.dir || 'down';
      const animRate = sym.chasing ? 7.5 : (safeNum(sym.pauseTimer, 0) > 0 ? 2.0 : 4.5);
      const stepIdx = [0, 1, 2, 1][Math.floor(safeTime * animRate) % 4];
      const symSpriteId = sym.spriteId || sym.enemySpriteId || sym.enemyId || 'slime_azure';
      const sp = this._resolveSpriteFieldDrawable(symSpriteId, dir, stepIdx);
      const emote = sym.emote || (sym.alertState === 'chase' || sym.alert || sym.chasing ? '!' : null);

      // Draw subtle 154-degree forward stealth vision cone when patrolling near player
      const distToLeader = Math.hypot(x - leaderX, y - leaderY);
      if (!sym.chasing && !graceActive && distToLeader < TILE_SIZE * 7.5 && typeof ctx.arc === 'function') {
        const cx = snapHd(x + TILE_SIZE * 0.5 - camX);
        const cy = snapHd(y + TILE_SIZE * 0.65 - camY);
        const sightR = (safeNum(sym.sightRange, 4) * TILE_SIZE) * 0.80;
        const baseAng = dir === 'right' ? 0 : dir === 'down' ? Math.PI * 0.5 : dir === 'left' ? Math.PI : -Math.PI * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, sightR, baseAng - 1.32, baseAng + 1.32);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 164, 72, 0.11)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 196, 108, 0.24)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
        ctx.restore();
      }

      // Species-specific organic micro-motion (flying sine float, slime squash/stretch, alert jump)
      const phase = (x * 0.07 + y * 0.11);
      let bobY = 0;
      let squashX = 1;
      let squashY = 1;
      if (safeNum(sym.alertJump, 0) > 0) {
        bobY -= Math.sin(Math.min(1, sym.alertJump / 0.32) * Math.PI) * 7;
      } else if (FLYING_SPRITES.has(symSpriteId)) {
        bobY = -3 + Math.sin(safeTime * 3.8 + phase) * 2.2;
      } else if (SLIME_SPRITES.has(symSpriteId)) {
        const jelly = Math.sin(safeTime * (sym.chasing ? 9.0 : 5.2) + phase) * 0.075;
        squashX = 1 + jelly;
        squashY = 1 - jelly;
      }

      ySortList.push({
        kind: 'actor',
        id: sym.id,
        spriteId: symSpriteId,
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        bobY,
        squashX,
        squashY,
        sortY: y + TILE_SIZE,
        emote,
      });
    }

    const activeEmote = worldEngine?.activeEmote || gameState?.activeEmote || null;
    const isMoving = Boolean(worldEngine?.isMoving || worldEngine?.moving);
    const walkStep = isMoving ? [0, 1, 2, 1][Math.floor(safeTime * 8) % 4] : 1;
    const heroAlpha = graceActive ? (0.62 + 0.32 * Math.sin(safeTime * 22)) : 1;
    const idleHeroBob = !isMoving && Math.sin(safeTime * 3.2) > 0.65 ? -0.5 : 0;

    const followers = this._buildFollowers(worldEngine, gameState);
    for (const fol of followers) {
      const dir = fol.dir || 'down';
      const frame = safeInt(fol.animFrame, walkStep);
      const sp = this._resolveSpriteFieldDrawable(fol.spriteId || fol.id, dir, frame);
      const x = safeNum(fol.x, 0);
      const y = safeNum(fol.y, 0);
      const emote = activeEmote && activeEmote.targetId === fol.id ? activeEmote.type : fol.emote || null;
      ySortList.push({
        kind: 'actor',
        id: fol.id,
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        bobY: idleHeroBob,
        alpha: heroAlpha,
        sortY: y + TILE_SIZE,
        emote,
      });
    }

    // Leader (Kaien)
    const leader = gameState?.party?.[0];
    const leaderDir = gameState?.world?.dir || 'down';
    const leaderFrame = safeInt(worldEngine?.walkFrame, walkStep);
    const leaderSp = this._resolveSpriteFieldDrawable(leader?.spriteId || leader?.id || 'kaien', leaderDir, leaderFrame);
    const leaderEmote =
      activeEmote && (activeEmote.targetId === 'player' || activeEmote.targetId === leader?.id)
        ? activeEmote.type
        : null;

    ySortList.push({
      kind: 'actor',
      id: leader?.id || 'kaien',
      drawSrc: leaderSp.drawSrc,
      width: leaderSp.width,
      height: leaderSp.height,
      x: leaderX,
      y: leaderY,
      bobY: idleHeroBob,
      alpha: heroAlpha,
      sortY: leaderY + TILE_SIZE,
      emote: leaderEmote,
    });

    // 3. Y-Sorted Entity Pass
    ySortList.sort((a, b) => a.sortY - b.sortY);
    for (const item of ySortList) {
      if (!item.drawSrc || typeof ctx.drawImage !== 'function') continue;
      const w = safeNum(item.width, TILE_SIZE) * safeNum(item.squashX, 1);
      const h = safeNum(item.height, TILE_SIZE) * safeNum(item.squashY, 1);
      const drawX = snapHd(item.x + (TILE_SIZE - w) * 0.5 - camX);
      const drawY = snapHd(item.y + TILE_SIZE - h + safeNum(item.bobY, 0) - camY);
      const useAlpha = item.alpha !== undefined && item.alpha < 0.999;
      if (useAlpha && typeof ctx.save === 'function') {
        ctx.save();
        ctx.globalAlpha = Math.max(0.25, Math.min(1, item.alpha));
      }
      ctx.drawImage(item.drawSrc, drawX, drawY, w, h);
      if (useAlpha && typeof ctx.restore === 'function') {
        ctx.restore();
      }

      if (item.orbTint) {
        this._drawRadialLight(
          ctx,
          drawX + w * 0.5,
          drawY + h * 0.24,
          18 + Math.sin(safeTime * 4.5 + item.x) * 2,
          item.orbTint,
          'rgba(255, 255, 255, 0.05)'
        );
      }

      if (item.emote) {
        const emoteSurf = getEmoteSurface(item.emote);
        if (emoteSurf) {
          const bob = Math.round(Math.sin(safeTime * 6) * 2);
          const ex = snapHd(item.x + (TILE_SIZE - emoteSurf.width) * 0.5 - camX);
          const ey = snapHd(drawY - emoteSurf.height + 2 + bob);
          ctx.drawImage(emoteSurf, ex, ey, emoteSurf.width, emoteSurf.height);
        }
      }
    }

    // 4. Overhead Canopy / Roof Pass (with canopy fade when party walks underneath & subtle wind sway)
    const overStartCol = Math.max(0, startCol - 1);
    const overEndCol = Math.min(mapCols - 1, endCol + 1);
    const overStartRow = Math.max(0, startRow - 1);
    const overEndRow = Math.min(mapRows - 1, endRow + 1);
    for (let ty = overStartRow; ty <= overEndRow; ty += 1) {
      for (let tx = overStartCol; tx <= overEndCol; tx += 1) {
        if (ty >= startRow && ty <= endRow && tx >= startCol && tx <= endCol) continue;
        const c = cellAt(tx, ty);
        if (c.decor && OVERHEAD_ONLY_IDS.has(c.decor)) {
          overheadDraws.push({ decorId: c.decor, tx, ty });
        }
        if (c.overhead && c.overhead !== 'none' && c.overhead !== 'empty') {
          overheadDraws.push({ decorId: c.overhead, tx, ty });
        }
      }
    }

    const playerCenterPxX = leaderX + TILE_SIZE * 0.5;
    const playerCenterPxY = leaderY + TILE_SIZE * 0.5;
    for (const ov of overheadDraws) {
      const dec = this._resolveDecorDrawable(ov.decorId, animFrame);
      if (!dec.drawSrc || typeof ctx.drawImage !== 'function') continue;
      const isCanopy = ov.decorId === 'tree_canopy' || ov.decorId === 'pine_canopy';
      const sway = isCanopy ? Math.sin(safeTime * 1.6 + ov.tx * 0.8 + ov.ty * 0.5) * 0.75 : 0;
      const worldBoxX = ov.tx * TILE_SIZE + (TILE_SIZE - dec.width) * 0.5;
      const worldBoxY = (ov.ty + 1) * TILE_SIZE - dec.height;
      const playerUnderThis =
        isCanopy &&
        playerCenterPxX >= worldBoxX + 4 &&
        playerCenterPxX <= worldBoxX + dec.width - 4 &&
        playerCenterPxY >= worldBoxY + 6 &&
        playerCenterPxY <= worldBoxY + dec.height + 6;

      const dx = snapHd(worldBoxX + sway - camX);
      const dy = snapHd(worldBoxY - camY);
      if (playerUnderThis && typeof ctx.save === 'function') {
        ctx.save();
        ctx.globalAlpha = 0.50;
        ctx.drawImage(dec.drawSrc, dx, dy, dec.width, dec.height);
        ctx.restore();
      } else {
        ctx.drawImage(dec.drawSrc, dx, dy, dec.width, dec.height);
      }

      // Roof eave & ridge trim polish where roof borders non-roof
      if (ov.decorId.startsWith('roof_')) {
        const southOver = cellAt(ov.tx, ov.ty + 1).overhead;
        const northOver = cellAt(ov.tx, ov.ty - 1).overhead;
        if (!southOver || !String(southOver).startsWith('roof_')) {
          ctx.fillStyle = PALETTE.wood[4];
          ctx.fillRect(dx, dy + dec.height - 2, dec.width, 2);
        }
        if (!northOver || !String(northOver).startsWith('roof_')) {
          ctx.fillStyle = PALETTE.gold[0];
          ctx.fillRect(dx, dy, dec.width, 1);
        }
      }
    }

    // 5. Atmospheric Lighting Pass (warm town sunlight, forest sunbeams, dungeon torchlight)
    const mapIdStr = String(map.id || gameState?.world?.mapId || '').toLowerCase();
    const themeStr = String(map.theme || '').toLowerCase();
    const isWoods = mapIdStr.includes('wood') || themeStr === 'woods';
    const isRuins = mapIdStr.includes('ruin') || themeStr === 'ruins';
    const isSanctum = mapIdStr.includes('sanctum') || themeStr === 'sanctum';

    if (isWoods) {
      // Diagonal dappled sunbeams drifting gently across Sylphid Woods
      const drift = Math.sin(safeTime * 0.6) * 14;
      if (typeof ctx.beginPath === 'function' && typeof ctx.moveTo === 'function') {
        ctx.save();
        ctx.fillStyle = 'rgba(210, 255, 175, 0.08)';
        for (let baseX = 90; baseX < viewW; baseX += 195) {
          const bx = safeInt(baseX + drift, 0);
          ctx.beginPath();
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx + 54, 0);
          ctx.lineTo(bx + 150, viewH);
          ctx.lineTo(bx + 84, viewH);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (isRuins || isSanctum) {
      ctx.fillStyle = isSanctum ? 'rgba(18, 4, 22, 0.28)' : 'rgba(10, 8, 22, 0.24)';
      ctx.fillRect(0, 0, viewW, viewH);

      const extraLights = map.torches || map.lights || [];
      for (const l of extraLights) {
        if (!l) continue;
        torchPositions.push({
          x: safeNum(l.x, safeNum(l.tx, 0) * TILE_SIZE + 16),
          y: safeNum(l.y, safeNum(l.ty, 0) * TILE_SIZE + 16),
        });
      }

      const flicker = Math.sin(safeTime * 11) * 4 + Math.cos(safeTime * 17) * 2;
      for (const tp of torchPositions) {
        const lx = tp.x - camX;
        const ly = tp.y - camY;
        if (lx < -80 || lx > viewW + 80 || ly < -80 || ly > viewH + 80) continue;
        this._drawRadialLight(
          ctx,
          lx,
          ly,
          56 + flicker,
          isSanctum ? 'rgba(255, 114, 96, 0.28)' : 'rgba(255, 192, 92, 0.28)',
          isSanctum ? 'rgba(200, 46, 82, 0.12)' : 'rgba(255, 124, 36, 0.12)'
        );
      }

      this._drawRadialLight(
        ctx,
        leaderX + 16 - camX,
        leaderY + 12 - camY,
        68,
        'rgba(255, 226, 168, 0.16)',
        'rgba(180, 196, 255, 0.06)'
      );
    } else {
      // Warm golden sunlight wash + glowing streetlamps in town / road
      ctx.fillStyle = 'rgba(255, 224, 148, 0.04)';
      ctx.fillRect(0, 0, viewW, viewH);
      for (const lp of lampPositions) {
        const lx = lp.x - camX;
        const ly = lp.y - camY;
        if (lx < -60 || lx > viewW + 60 || ly < -60 || ly > viewH + 60) continue;
        this._drawRadialLight(
          ctx,
          lx,
          ly,
          44,
          'rgba(255, 234, 148, 0.20)',
          'rgba(255, 186, 76, 0.07)'
        );
      }
    }

    // 6. World Particles & Screen Overlays
    this.particles.render(ctx, camX, camY);
    this.particles.renderScreenOverlays(ctx);
    if (typeof ctx.restore === 'function') ctx.restore();
  }

  // ---------- Battle Renderer (10x6 Pixel-Art Tactical Battlefield) ----------

  _paintTileFieldBlock(ctx, tileId, x0, y0, w, h, animFrame = 0) {
    for (let py = y0; py < y0 + h; py += TILE_SIZE) {
      for (let px = x0; px < x0 + w; px += TILE_SIZE) {
        const tx = Math.floor(px / TILE_SIZE);
        const ty = Math.floor(py / TILE_SIZE);
        const v = (tx * 7 + ty * 13) & 3;
        const surf = getTileSurface(tileId, animFrame, v);
        if (surf && typeof ctx.drawImage === 'function') {
          ctx.drawImage(surf, safeInt(px, 0), safeInt(py, 0));
        }
      }
    }
  }

  _getBattleBackdrop(theme) {
    const store = this._getAssetStore();
    const bakedBg = this._resolveBakedImage(`battleBg:${theme}`, store?.battleBgs?.[theme]);
    if (bakedBg) {
      return bakedBg;
    }
    if (this._backdropCache.has(theme)) {
      return this._backdropCache.get(theme);
    }
    const surf = createSurface(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    const ctx = surf.getContext('2d');

    const gridW = BATTLE_COLS * BATTLE_CELL_W;
    const gridH = BATTLE_ROWS * BATTLE_CELL_H;

    if (theme === 'woods') {
      // Enchanted Sylphid forest clearing
      this._paintTileFieldBlock(ctx, 'grass', 0, 60, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 60);
      this._paintTileFieldBlock(ctx, 'grass_flower', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'dirt_path', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'grass_flower', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 4, gridW, BATTLE_CELL_H * 2);

      // Forest backdrop horizon
      ctx.fillStyle = '#13281d';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 68);
      ctx.fillStyle = '#1e422c';
      ctx.fillRect(0, 18, VIRTUAL_WIDTH, 50);
      for (let x = 20; x < VIRTUAL_WIDTH; x += 68) {
        const treeSurf = getTileSurface('tree_base', 0, (x >> 3) & 3);
        const canopy = getOverheadSurface('tree_canopy', 0);
        if (treeSurf && typeof ctx.drawImage === 'function') {
          ctx.drawImage(treeSurf, x, 36);
        }
        if (canopy && typeof ctx.drawImage === 'function') {
          ctx.drawImage(canopy, x - 12, 2);
        }
      }
      // Side giant canopy border & spirit rocks
      const rock = getOverheadSurface('rock', 0);
      const bush = getOverheadSurface('bush', 0);
      if (rock && typeof ctx.drawImage === 'function') {
        ctx.drawImage(rock, 24, 156);
        ctx.drawImage(rock, 586, 210);
      }
      if (bush && typeof ctx.drawImage === 'function') {
        ctx.drawImage(bush, 28, 248);
        ctx.drawImage(bush, 580, 128);
      }
      // Sunbeam shafts
      ctx.fillStyle = 'rgba(186, 255, 168, 0.08)';
      ctx.fillRect(140, 0, 52, VIRTUAL_HEIGHT);
      ctx.fillRect(420, 0, 64, VIRTUAL_HEIGHT);
    } else if (theme === 'ruins') {
      // Ashen ancient dungeon colonnade
      this._paintTileFieldBlock(ctx, 'ruins_floor', 0, 64, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 64);
      this._paintTileFieldBlock(ctx, 'carpet_red', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);

      ctx.fillStyle = '#141522';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 68);
      for (let x = 0; x < VIRTUAL_WIDTH; x += TILE_SIZE) {
        const wTile = getTileSurface('wall_ruins', 0, (x >> 5) & 3);
        if (wTile && typeof ctx.drawImage === 'function') {
          ctx.drawImage(wTile, x, 34);
        }
      }
      for (let x = 44; x < VIRTUAL_WIDTH; x += 116) {
        const pBase = getOverheadSurface('pillar_base', 0);
        const pTop = getOverheadSurface('pillar_top', 0);
        if (pBase && typeof ctx.drawImage === 'function') ctx.drawImage(pBase, x, 38);
        if (pTop && typeof ctx.drawImage === 'function') ctx.drawImage(pTop, x, 8);
      }
    } else if (theme === 'sanctum') {
      // Obsidian abyssal altar & crimson rift chasm
      this._paintTileFieldBlock(ctx, 'sanctum_floor', 0, 64, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 64);
      this._paintTileFieldBlock(ctx, 'carpet_red', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);

      ctx.fillStyle = '#120714';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 68);
      for (let x = 0; x < VIRTUAL_WIDTH; x += TILE_SIZE) {
        const isRift = x >= 224 && x < 416;
        const tile = getTileSurface(isRift ? 'abyss_chasm' : 'wall_sanctum', 1, 0);
        if (tile && typeof ctx.drawImage === 'function') {
          ctx.drawImage(tile, x, 34);
        }
      }
      const brazier = getOverheadSurface('brazier', 1);
      if (brazier && typeof ctx.drawImage === 'function') {
        for (const bx of [32, 128, 480, 576]) {
          ctx.drawImage(brazier, bx, 44);
        }
      }
    } else {
      // 'road': Sunlit horizon, distant mountains, meadow grass & gravel roadway
      ctx.fillStyle = '#233b68';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 26);
      ctx.fillStyle = '#3a629c';
      ctx.fillRect(0, 24, VIRTUAL_WIDTH, 22);
      ctx.fillStyle = '#74a8dc';
      ctx.fillRect(0, 44, VIRTUAL_WIDTH, 24);
      // Distant mountain silhouettes & cloud wisps
      ctx.fillStyle = '#e8f4ff';
      ctx.fillRect(92, 18, 64, 7);
      ctx.fillRect(388, 14, 84, 8);
      for (let x = 0; x < VIRTUAL_WIDTH; x += 84) {
        ctx.fillStyle = '#31446c';
        ctx.fillRect(x + 8, 38, 60, 28);
        ctx.fillRect(x + 22, 28, 30, 12);
      }

      // Riverbank along top border & meadow/roadway across tactical grid
      this._paintTileFieldBlock(ctx, 'grass', 0, 64, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 64);
      this._paintTileFieldBlock(ctx, 'water', 0, 56, VIRTUAL_WIDTH, 24);
      this._paintTileFieldBlock(ctx, 'grass_flower', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'dirt_path', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'grass', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 4, gridW, BATTLE_CELL_H * 2);

      // Roadside oak trees & bushes framing sidelines
      for (const [tx, ty] of [[16, 110], [592, 110], [20, 232], [588, 232]]) {
        const tree = getTileSurface('tree_base', 0, 0);
        const canopy = getOverheadSurface('tree_canopy', 0);
        if (tree && typeof ctx.drawImage === 'function') ctx.drawImage(tree, tx, ty);
        if (canopy && typeof ctx.drawImage === 'function') ctx.drawImage(canopy, tx - 12, ty - 26);
      }
    }

    this._backdropCache.set(theme, surf);
    return surf;
  }

  _drawBattleGrid(ctx, theme, battleEngine, hoverState, units, time) {
    const gridW = BATTLE_COLS * BATTLE_CELL_W;
    const gridH = BATTLE_ROWS * BATTLE_CELL_H;

    // Subtle carved tactical frame around pixel-art arena
    ctx.fillStyle = PALETTE.outlineDark;
    ctx.fillRect(BATTLE_ORIGIN_X - 3, BATTLE_ORIGIN_Y - 3, gridW + 6, gridH + 6);
    ctx.fillStyle = theme === 'sanctum' ? PALETTE.abyss[2] : PALETTE.gold[2];
    ctx.fillRect(BATTLE_ORIGIN_X - 2, BATTLE_ORIGIN_Y - 2, gridW + 4, gridH + 4);

    // Redraw backdrop inside frame or paint crisp translucent checkerboard + grid lines over the real terrain
    const bgSurf = this._getBattleBackdrop(theme);
    if (bgSurf && typeof ctx.drawImage === 'function') {
      ctx.drawImage(
        bgSurf,
        BATTLE_ORIGIN_X,
        BATTLE_ORIGIN_Y,
        gridW,
        gridH,
        BATTLE_ORIGIN_X,
        BATTLE_ORIGIN_Y,
        gridW,
        gridH
      );
    }

    // Subtle translucent grid modulation so real pixel-art ground shines through
    for (let r = 0; r < BATTLE_ROWS; r += 1) {
      for (let c = 0; c < BATTLE_COLS; c += 1) {
        const cx = BATTLE_ORIGIN_X + c * BATTLE_CELL_W;
        const cy = BATTLE_ORIGIN_Y + r * BATTLE_CELL_H;
        const isAlt = (r + c) % 2 === 0;
        ctx.fillStyle = isAlt ? 'rgba(255, 255, 255, 0.04)' : 'rgba(8, 10, 20, 0.08)';
        ctx.fillRect(cx, cy, BATTLE_CELL_W, BATTLE_CELL_H);
        ctx.fillStyle = 'rgba(255, 242, 204, 0.22)';
        ctx.fillRect(cx + BATTLE_CELL_W - 1, cy, 1, BATTLE_CELL_H);
        ctx.fillRect(cx, cy + BATTLE_CELL_H - 1, BATTLE_CELL_W, 1);
      }
    }

    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    const drawCellHighlight = (gx, gy, fill, border) => {
      if (gx < 0 || gx >= BATTLE_COLS || gy < 0 || gy >= BATTLE_ROWS) return;
      const cx = BATTLE_ORIGIN_X + gx * BATTLE_CELL_W;
      const cy = BATTLE_ORIGIN_Y + gy * BATTLE_CELL_H;
      ctx.fillStyle = fill;
      ctx.fillRect(cx + 1, cy + 1, BATTLE_CELL_W - 2, BATTLE_CELL_H - 2);
      ctx.fillStyle = border;
      ctx.fillRect(cx + 1, cy + 1, BATTLE_CELL_W - 2, 2);
      ctx.fillRect(cx + 1, cy + BATTLE_CELL_H - 3, BATTLE_CELL_W - 2, 2);
      ctx.fillRect(cx + 1, cy + 1, 2, BATTLE_CELL_H - 2);
      ctx.fillRect(cx + BATTLE_CELL_W - 3, cy + 1, 2, BATTLE_CELL_H - 2);
    };

    const moveCells = normalizeCellList(
      battleEngine?.reachableTiles ||
        battleEngine?.moveTiles ||
        battleEngine?.highlights?.move
    );
    for (const cell of moveCells) {
      drawCellHighlight(cell.x, cell.y, PALETTE.uiMove, PALETTE.uiMoveBorder);
    }

    const movePath = Array.isArray(battleEngine?.previewMovePath) ? battleEngine.previewMovePath : [];
    if (movePath.length > 0 && battleEngine?.activeUnit) {
      const pts = [{ col: battleEngine.activeUnit.col, row: battleEngine.activeUnit.row }, ...movePath];
      for (let i = 0; i < pts.length; i += 1) {
        const pt = pts[i];
        const px0 = BATTLE_ORIGIN_X + (pt.col + 0.5) * BATTLE_CELL_W;
        const py0 = BATTLE_ORIGIN_Y + (pt.row + 0.58) * BATTLE_CELL_H;
        if (i + 1 < pts.length) {
          const nxt = pts[i + 1];
          const px1 = BATTLE_ORIGIN_X + (nxt.col + 0.5) * BATTLE_CELL_W;
          const py1 = BATTLE_ORIGIN_Y + (nxt.row + 0.58) * BATTLE_CELL_H;
          for (let s = 1; s <= 3; s += 1) {
            const u = s / 4;
            const dx = Math.round(px0 + (px1 - px0) * u);
            const dy = Math.round(py0 + (py1 - py0) * u);
            ctx.fillStyle = PALETTE.outlineDark;
            ctx.fillRect(dx - 2, dy - 2, 4, 4);
            ctx.fillStyle = '#9cf8ff';
            ctx.fillRect(dx - 1, dy - 1, 2, 2);
          }
        }
        ctx.fillStyle = PALETTE.outlineDark;
        ctx.fillRect(Math.round(px0) - 3, Math.round(py0) - 3, 6, 6);
        ctx.fillStyle = i === pts.length - 1 ? '#ffe875' : '#ffffff';
        ctx.fillRect(Math.round(px0) - 2, Math.round(py0) - 2, 4, 4);
      }
    }

    const attackCells = normalizeCellList(
      battleEngine?.attackableTiles ||
        battleEngine?.attackTiles ||
        battleEngine?.skillTiles ||
        battleEngine?.highlights?.attack
    );
    for (const cell of attackCells) {
      drawCellHighlight(cell.x, cell.y, PALETTE.uiAttack, PALETTE.uiAttackBorder);
    }

    const dangerCells = normalizeCellList(
      battleEngine?.telegraphedTiles ||
        battleEngine?.dangerTiles ||
        battleEngine?.pendingAoE ||
        battleEngine?.warnings ||
        battleEngine?.telegraphs ||
        battleEngine?.dangerZones ||
        battleEngine?.highlights?.danger
    );
    const dangerFill = `rgba(235, 28, 60, ${(0.32 + pulse * 0.28).toFixed(2)})`;
    for (const cell of dangerCells) {
      drawCellHighlight(cell.x, cell.y, dangerFill, PALETTE.uiDangerBorder);
      const cx = BATTLE_ORIGIN_X + cell.x * BATTLE_CELL_W + Math.floor(BATTLE_CELL_W * 0.5);
      const cy = BATTLE_ORIGIN_Y + cell.y * BATTLE_CELL_H + Math.floor(BATTLE_CELL_H * 0.5);
      ctx.fillStyle = '#ffe6ec';
      ctx.fillRect(cx - 1, cy - 6, 2, 7);
      ctx.fillRect(cx - 1, cy + 3, 2, 2);
    }

    const aoeCells = normalizeCellList(
      hoverState?.aoeTiles ||
        hoverState?.previewTiles ||
        hoverState?.aoe ||
        battleEngine?.previewAoETiles ||
        battleEngine?.aoePreviewTiles ||
        battleEngine?.previewTiles ||
        battleEngine?.highlights?.aoe
    );
    const aoeFill = `rgba(255, 118, 48, ${(0.34 + pulse * 0.26).toFixed(2)})`;
    for (const cell of aoeCells) {
      drawCellHighlight(cell.x, cell.y, aoeFill, PALETTE.uiAoeBorder);
    }

    const hoverCell = hoverState?.cell || hoverState?.hoverCell || hoverState;
    const hx = safeNum(hoverCell?.gx ?? hoverCell?.col ?? hoverCell?.x, NaN);
    const hy = safeNum(hoverCell?.gy ?? hoverCell?.row ?? hoverCell?.y, NaN);
    if (Number.isFinite(hx) && Number.isFinite(hy)) {
      const gx = Math.round(hx);
      const gy = Math.round(hy);
      if (gx >= 0 && gx < BATTLE_COLS && gy >= 0 && gy < BATTLE_ROWS) {
        const cx = BATTLE_ORIGIN_X + gx * BATTLE_CELL_W;
        const cy = BATTLE_ORIGIN_Y + gy * BATTLE_CELL_H;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + 1, cy + 1, 7, 2);
        ctx.fillRect(cx + 1, cy + 1, 2, 7);
        ctx.fillRect(cx + BATTLE_CELL_W - 8, cy + 1, 7, 2);
        ctx.fillRect(cx + BATTLE_CELL_W - 3, cy + 1, 2, 7);
        ctx.fillRect(cx + 1, cy + BATTLE_CELL_H - 3, 7, 2);
        ctx.fillRect(cx + 1, cy + BATTLE_CELL_H - 8, 2, 7);
        ctx.fillRect(cx + BATTLE_CELL_W - 8, cy + BATTLE_CELL_H - 3, 7, 2);
        ctx.fillRect(cx + BATTLE_CELL_W - 3, cy + BATTLE_CELL_H - 8, 2, 7);
      }
    }

    const activeUnit =
      (typeof battleEngine?.getActiveUnit === 'function' ? battleEngine.getActiveUnit() : null) ||
      battleEngine?.activeUnit ||
      (battleEngine?.activeUnitId ? units.find((u) => u && u.id === battleEngine.activeUnitId) : null);
    if (activeUnit) {
      const ax = safeNum(activeUnit.gx ?? activeUnit.col ?? activeUnit.x, NaN);
      const ay = safeNum(activeUnit.gy ?? activeUnit.row ?? activeUnit.y, NaN);
      if (Number.isFinite(ax) && Number.isFinite(ay)) {
        drawCellHighlight(
          Math.round(ax),
          Math.round(ay),
          `rgba(255, 224, 88, ${(0.22 + pulse * 0.16).toFixed(2)})`,
          PALETTE.uiActive
        );
      }
    }
  }

  renderBattle(battleEngine, hoverState = null, time = 0) {
    this._lastRenderKind = 'battle';
    const ctx = this.virtualCtx;
    if (!ctx) return;

    const safeTime = safeNum(time, 0);
    const theme = normalizeBattleTheme(
      battleEngine?.theme || battleEngine?.backdrop || battleEngine?.mapTheme
    );
    this._lastBattleTheme = theme;
    const shake = this.particles.getShakeOffset();

    if (typeof ctx.save === 'function') ctx.save();
    if (typeof ctx.scale === 'function') ctx.scale(HD_SCALE, HD_SCALE);
    if (typeof ctx.translate === 'function' && (shake.x !== 0 || shake.y !== 0)) {
      ctx.translate(shake.x, shake.y);
    }

    let units = [];
    if (typeof battleEngine?.getUnits === 'function') {
      units = battleEngine.getUnits() || [];
    } else if (Array.isArray(battleEngine?.units)) {
      units = battleEngine.units;
    } else if (battleEngine) {
      units = [...(battleEngine.allies || []), ...(battleEngine.enemies || [])];
    }

    // 1. Pixel-Art Battle Backdrop (1280x720 HD drawn across 640x360 logical = 1:1 physical pixels!)
    const bgSurf = this._getBattleBackdrop(theme);
    if (bgSurf && typeof ctx.drawImage === 'function') {
      ctx.drawImage(bgSurf, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    // 2. 10x6 Tactical Grid & Highlights over the real terrain
    this._drawBattleGrid(ctx, theme, battleEngine, hoverState, units, safeTime);

    // 3. Collect Obstacles & Units for Y-sorting
    const renderItems = [];
    const animFrame = Math.floor(safeTime * 4) % 3;

    const obstacles = battleEngine?.obstacles || battleEngine?.grid?.obstacleList || [];
    for (const obs of obstacles) {
      if (!obs) continue;
      const gx = safeNum(obs.gx ?? obs.col ?? obs.x, NaN);
      const gy = safeNum(obs.gy ?? obs.row ?? obs.y, NaN);
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) continue;
      const decorId =
        obs.decorId ||
        obs.type ||
        (theme === 'woods' ? 'tree_trunk' : theme === 'sanctum' ? 'pillar_base' : 'rock');
      const dec = this._resolveDecorDrawable(decorId, animFrame);
      renderItems.push({
        kind: 'obstacle',
        gx,
        gy,
        drawSrc: dec.drawSrc,
        width: dec.width,
        height: dec.height,
        sortY: gy * BATTLE_CELL_H + 10,
      });
    }

    for (const unit of units) {
      if (!unit || unit.removed) continue;
      const gx = safeNum(unit.animGx ?? unit.visualX ?? unit.gx ?? unit.col ?? unit.x, NaN);
      const gy = safeNum(unit.animGy ?? unit.visualY ?? unit.gy ?? unit.row ?? unit.y, NaN);
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) continue;

      const isEnemy =
        unit.team === 'enemy' ||
        unit.side === 'enemy' ||
        unit.faction === 'enemy' ||
        Boolean(unit.isEnemy) ||
        unit.isPlayer === false;
      const baseSprite = unit.spriteId || unit.id || (isEnemy ? 'slime_azure' : 'kaien');
      const spriteId =
        baseSprite === 'boss_valen' && (unit.phase === 2 || unit.isPhase2 || battleEngine?.valenPhase2)
          ? 'boss_valen_p2'
          : baseSprite;
      const visibleHp = safeNum(unit.displayHp ?? unit.hp, 0);
      const poseKey = visibleHp <= 0 && safeNum(unit.flashTimer, 0) <= 0 && unit.animPose !== 'hit'
        ? 'down'
        : unit.animPose || unit.pose || 'idle';
      const facing = unit.facing || unit.dir || (isEnemy ? 'left' : 'right');
      const walkDir = facing === 'up' || facing === 'down' || facing === 'left' || facing === 'right'
        ? facing
        : (isEnemy ? 'left' : 'right');
      const useDirectionalFrame =
        poseKey === 'walk' ||
        (poseKey === 'idle' && visibleHp > 0 && (walkDir === 'up' || (!isEnemy && walkDir === 'down')));
      const resolved = useDirectionalFrame
        ? this._resolveSpriteFieldDrawable(spriteId, walkDir, poseKey === 'walk' ? safeInt(unit.walkFrame, 1) : 1)
        : this._resolveSpriteBattleDrawable(spriteId, poseKey);

      renderItems.push({
        kind: 'unit',
        unit,
        isEnemy,
        spriteId,
        poseKey,
        useDirectionalFrame,
        visibleHp,
        sheet: resolved.sheet,
        drawSrc: resolved.drawSrc,
        width: resolved.width,
        height: resolved.height,
        facing: walkDir,
        gx,
        gy,
        sortY: gy * BATTLE_CELL_H + (visibleHp <= 0 ? 5 : 20),
      });
    }

    renderItems.sort((a, b) => a.sortY - b.sortY);

    // 4. Draw Y-sorted Obstacles and Battle Units
    for (const item of renderItems) {
      const centerX = BATTLE_ORIGIN_X + (item.gx + 0.5) * BATTLE_CELL_W;
      const footY = BATTLE_ORIGIN_Y + (item.gy + 0.88) * BATTLE_CELL_H;

      if (item.kind === 'obstacle') {
        if (item.drawSrc && typeof ctx.drawImage === 'function') {
          const dx = snapHd(centerX - item.width * 0.5);
          const dy = snapHd(footY - item.height + 2);
          ctx.drawImage(item.drawSrc, dx, dy, item.width, item.height);
        }
        continue;
      }

      const { unit, isEnemy, spriteId, poseKey, useDirectionalFrame, visibleHp, sheet, drawSrc, width, height, facing } = item;

      // Tactical 4-Way Facing Ring & Directional Arrowhead under alive units (makes front/side/back unmistakable!)
      if (visibleHp > 0 && typeof ctx.beginPath === 'function' && typeof ctx.ellipse === 'function') {
        const ringColor = isEnemy ? 'rgba(255, 84, 112, 0.72)' : 'rgba(110, 214, 255, 0.72)';
        const backArcColor = isEnemy ? 'rgba(109, 255, 179, 0.65)' : 'rgba(255, 224, 120, 0.38)';
        const fAng = facing === 'right' ? 0 : facing === 'down' ? Math.PI * 0.5 : facing === 'left' ? Math.PI : -Math.PI * 0.5;
        ctx.save();
        // Exposed back arc indicator on enemies so back-stab opportunities read instantly
        if (isEnemy) {
          ctx.beginPath();
          ctx.ellipse(centerX, footY - 1.5, 14, 5.5, 0, fAng + Math.PI - 0.85, fAng + Math.PI + 0.85);
          ctx.strokeStyle = backArcColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        // Front facing arc
        ctx.beginPath();
        ctx.ellipse(centerX, footY - 1.5, 14, 5.5, 0, fAng - 0.9, fAng + 0.9);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Crisp directional chevron tip pointing in `facing`
        const tipX = centerX + Math.cos(fAng) * 18;
        const tipY = (footY - 1.5) + Math.sin(fAng) * 7.5;
        const perpX = -Math.sin(fAng) * 3.2;
        const perpY = Math.cos(fAng) * 2.2;
        const baseX = centerX + Math.cos(fAng) * 13.5;
        const baseY = (footY - 1.5) + Math.sin(fAng) * 5.2;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(baseX + perpX, baseY + perpY);
        ctx.lineTo(baseX - perpX, baseY - perpY);
        ctx.closePath();
        ctx.fillStyle = isEnemy ? '#ff8ca3' : '#ffe885';
        ctx.fill();
        ctx.strokeStyle = PALETTE.outlineDark;
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }

      // Render stepping path trail behind actively walking units
      if (poseKey === 'walk' && Array.isArray(unit.walkTrail) && unit.walkTrail.length > 0) {
        const pts = [...unit.walkTrail, { col: item.gx, row: item.gy }];
        for (let i = 0; i < pts.length; i += 1) {
          const ptx = BATTLE_ORIGIN_X + (pts[i].col + 0.5) * BATTLE_CELL_W;
          const pty = BATTLE_ORIGIN_Y + (pts[i].row + 0.82) * BATTLE_CELL_H;
          if (i + 1 < pts.length) {
            const nx = BATTLE_ORIGIN_X + (pts[i + 1].col + 0.5) * BATTLE_CELL_W;
            const ny = BATTLE_ORIGIN_Y + (pts[i + 1].row + 0.82) * BATTLE_CELL_H;
            for (let s = 1; s <= 2; s += 1) {
              const u = s / 3;
              const dx = safeInt(ptx + (nx - ptx) * u, 0);
              const dy = safeInt(pty + (ny - pty) * u, 0);
              ctx.fillStyle = PALETTE.outlineDark;
              ctx.fillRect(dx - 2, dy - 2, 4, 4);
              ctx.fillStyle = '#9cf8ff';
              ctx.fillRect(dx - 1, dy - 1, 2, 2);
            }
          }
          ctx.fillStyle = PALETTE.outlineDark;
          ctx.fillRect(safeInt(ptx, 0) - 2, safeInt(pty, 0) - 2, 5, 5);
          ctx.fillStyle = '#ffe875';
          ctx.fillRect(safeInt(ptx, 0) - 1, safeInt(pty, 0) - 1, 3, 3);
        }
      }

      // Render motion afterimages during fast melee lunges / S-Crafts
      if (Array.isArray(unit.afterimages) && unit.afterimages.length > 0 && typeof ctx.drawImage === 'function') {
        for (const ghost of unit.afterimages) {
          const gPose = ghost.poseKey || 'attack';
          const gDir = ghost.facing || facing;
          const gRes = gPose === 'walk'
            ? this._resolveSpriteFieldDrawable(spriteId, gDir, safeInt(ghost.walkFrame, 1))
            : this._resolveSpriteBattleDrawable(spriteId, gPose);
          if (!gRes?.drawSrc) continue;
          const gcx = BATTLE_ORIGIN_X + (safeNum(ghost.gx, item.gx) + 0.5) * BATTLE_CELL_W;
          const gfy = BATTLE_ORIGIN_Y + (safeNum(ghost.gy, item.gy) + 0.88) * BATTLE_CELL_H;
          const gdy = safeInt(gfy - gRes.height + 4 + safeNum(ghost.offsetY, 0), 0);
          const gFlip = gPose !== 'walk' && (
            (gDir === 'left' && gRes.sheet.battleFacing === 'right') ||
            (gDir === 'right' && gRes.sheet.battleFacing === 'left')
          );
          if (typeof ctx.save === 'function') ctx.save();
          ctx.globalAlpha = Math.max(0.08, Math.min(0.65, safeNum(ghost.alpha, 0.35)));
          if (gFlip && typeof ctx.scale === 'function') {
            ctx.translate(snapHd(gcx), 0);
            ctx.scale(-1, 1);
            ctx.drawImage(gRes.drawSrc, snapHd(-gRes.width * 0.5), gdy, gRes.width, gRes.height);
          } else {
            ctx.drawImage(gRes.drawSrc, snapHd(gcx - gRes.width * 0.5), gdy, gRes.width, gRes.height);
          }
          if (typeof ctx.restore === 'function') ctx.restore();
        }
      }

      const idHash = String(unit.id || spriteId).length * 1.37;
      let idleBob = 0;
      let squashX = 1;
      let squashY = 1;
      if (poseKey === 'idle' && visibleHp > 0) {
        if (FLYING_SPRITES.has(spriteId)) {
          idleBob = Math.sin(safeTime * 4.0 + idHash) * 2.2;
        } else if (SLIME_SPRITES.has(spriteId)) {
          const jelly = Math.sin(safeTime * 5.2 + idHash) * 0.065;
          squashX = 1 + jelly;
          squashY = 1 - jelly;
        } else {
          idleBob = Math.sin(safeTime * 3.8 + idHash) > 0.55 ? -0.75 : 0;
        }
      }
      const shakeJitter = unit.shakeTimer > 0 && unit.flashTimer > 0
        ? (Math.sin(safeTime * 95) >= 0 ? 1 : -1)
        : 0;
      const drawW = width * squashX;
      const drawH = height * squashY;
      const yOffset = safeNum(unit.animOffsetY, 0) + idleBob;
      const drawX = snapHd(centerX - drawW * 0.5 + shakeJitter);
      const drawY = snapHd(footY - drawH + 4 + yOffset);

      // Field directional frames already match left/right/up/down facing; battle poses mirror via battleFacing
      const shouldFlip = !useDirectionalFrame && (
        (facing === 'left' && sheet.battleFacing === 'right') ||
        (facing === 'right' && sheet.battleFacing === 'left')
      );

      if (drawSrc && typeof ctx.drawImage === 'function') {
        if (shouldFlip && typeof ctx.save === 'function' && typeof ctx.scale === 'function') {
          ctx.save();
          ctx.translate(snapHd(centerX + shakeJitter), 0);
          ctx.scale(-1, 1);
          ctx.drawImage(drawSrc, snapHd(-drawW * 0.5), drawY, drawW, drawH);
          ctx.restore();
        } else {
          ctx.drawImage(drawSrc, drawX, drawY, drawW, drawH);
        }
      }

      const fx = safeInt(
        facing === 'left'
          ? centerX - 16
          : facing === 'right'
            ? centerX + 13
            : centerX - 1,
        0
      );
      const fy = safeInt(
        facing === 'up' ? footY - 8 : facing === 'down' ? footY + 1 : footY - 3,
        0
      );
      ctx.fillStyle = PALETTE.outlineDark;
      ctx.fillRect(fx - 1, fy - 1, 5, 5);
      ctx.fillStyle = isEnemy ? PALETTE.crimson[0] : PALETTE.gold[0];
      ctx.fillRect(fx, fy, 3, 3);

      if (visibleHp > 0) {
        const maxHp = Math.max(1, safeNum(unit.maxHp, 100));
        const hpRatio = Math.max(0, Math.min(1, visibleHp / maxHp));
        const barW = 34;
        const barX = safeInt(centerX - barW * 0.5, 0);
        const barY = safeInt(Math.max(BATTLE_ORIGIN_Y - 8, drawY - 4), 0);

        ctx.fillStyle = PALETTE.outlineDark;
        ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
        ctx.fillStyle = '#1b1e30';
        ctx.fillRect(barX, barY, barW, 3);
        ctx.fillStyle = isEnemy ? PALETTE.hpEnemy : PALETTE.hpGreen;
        ctx.fillRect(barX, barY, Math.max(1, Math.round(barW * hpRatio)), 3);

        const statuses = Array.isArray(unit.statuses)
          ? unit.statuses
          : unit.statuses && typeof unit.statuses === 'object'
            ? Object.keys(unit.statuses).filter((k) => unit.statuses[k])
            : [];
        for (let i = 0; i < Math.min(4, statuses.length); i += 1) {
          const st = statuses[i];
          const stId = typeof st === 'string' ? st : st?.id;
          const badgeCol = STATUS_BADGE_COLORS[stId] || PALETTE.gold[0];
          const bx = barX + i * 6;
          const by = barY - 6;
          ctx.fillStyle = PALETTE.outlineDark;
          ctx.fillRect(bx, by, 5, 5);
          ctx.fillStyle = badgeCol;
          ctx.fillRect(bx + 1, by + 1, 3, 3);
        }
      }
    }

    // 5. Battle Particles & Banners
    this.particles.render(ctx, 0, 0);
    this.particles.renderScreenOverlays(ctx);

    if (typeof ctx.restore === 'function') ctx.restore();
  }

  // ---------- 2x Nearest-Neighbor Display Blit ----------

  drawWidescreenBackdrop(bgDrawable = null) {
    if (!this.displayCtx || this.uiOffsetX <= 0) return;
    const ctx = this.displayCtx;
    const dw = this.displayWidth;
    const dh = this.displayHeight;
    const ox = this.uiOffsetX;

    ctx.fillStyle = '#120a09';
    ctx.fillRect(0, 0, dw, dh);

    if (bgDrawable && typeof ctx.drawImage === 'function') {
      try {
        ctx.drawImage(bgDrawable, 0, 0, dw, dh);
      } catch {
        // Ignore incomplete drawable
      }
    }

    ctx.fillStyle = 'rgba(10, 6, 5, 0.56)';
    ctx.fillRect(0, 0, ox, dh);
    ctx.fillRect(ox + DISPLAY_WIDTH, 0, Math.max(0, dw - (ox + DISPLAY_WIDTH)), dh);

    ctx.fillStyle = 'rgba(179, 136, 68, 0.35)';
    ctx.fillRect(Math.max(0, ox - 1), 0, 1, dh);
    ctx.fillRect(Math.min(dw - 1, ox + DISPLAY_WIDTH), 0, 1, dh);
  }

  blitToDisplay() {
    if (!this.displayCtx || !this.virtualSurface) return;
    if ('imageSmoothingEnabled' in this.displayCtx) {
      this.displayCtx.imageSmoothingEnabled = false;
    }
    if (typeof this.displayCtx.drawImage !== 'function') return;

    if (this._lastRenderKind === 'field') {
      const src = this.fieldSurface || this.virtualSurface;
      this.displayCtx.drawImage(
        src,
        0,
        0,
        this.fieldViewWidth * HD_SCALE,
        this.fieldViewHeight * HD_SCALE,
        0,
        0,
        this.displayWidth,
        this.displayHeight
      );
      return;
    }

    if (this.uiOffsetX > 0) {
      this.drawWidescreenBackdrop(this._getBattleBackdrop(this._lastBattleTheme));
    }
    this.displayCtx.drawImage(
      this.virtualSurface,
      0,
      0,
      VIRTUAL_WIDTH * HD_SCALE,
      VIRTUAL_HEIGHT * HD_SCALE,
      this.uiOffsetX,
      0,
      DISPLAY_WIDTH,
      DISPLAY_HEIGHT
    );
  }
}
