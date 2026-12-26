import { SPRITE_VARIANTS, fitMonsterArt, getVariantBase, getVariantImage } from './spriteVariants.mjs';
import { BATTLE_SCENES, FIELD_GRADES, PROP_LIGHTS, drawFieldGrade, getSceneBackdrop, getWildProp, isWildProp } from './wildFx.mjs';
import { drawUltimateBack, drawUltimateFront, getUltimateCamera, getUltimateSilhouette } from './ultimateFx.mjs';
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
import { getBaseItemId } from '../data/equipment.mjs';
import { getHeroDef } from '../data/roster.mjs';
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
import {
  drawBattleFloor,
  drawTerrainBase,
  drawTerrainFront,
  drawThreatTiles,
  getDefeatAlpha,
  getTerrainLift,
  getTintedSprite,
} from './battlefieldFx.mjs';
import { createTerrainArt } from './terrainArt.mjs';
import { FOLLOWER_DRAW_SPACING_PX } from '../world/worldEngine.mjs';
import {
  EDGE,
  drawCloudShadows,
  drawContactShadow,
  drawDarkness,
  drawGlow,
  drawGroundShadow,
  drawGuideMarker,
  drawGuidePointer,
  drawMeadowDetail,
  drawMoveMarker,
  drawTalkBubble,
  drawWallRims,
  drawWallSigil,
  drawWaterGlints,
  getBrazier,
  getBush,
  getCarpet,
  getEdgeOverlay,
  getMoonHerb,
  getMutedTile,
  getPillar,
  getRockRidge,
  getShoreFoam,
  getStoneLantern,
  getVineBarrier,
  getWallFace,
  getWallTop,
  getWallTorch,
  hash2,
} from './fieldFx.mjs';

const HD_SCALE = 2;
const snapHd = (v) => Math.round(safeNum(v, 0) * HD_SCALE) / HD_SCALE;

const FLYING_SPRITES = new Set([
  'cult_mage',
  'stone_gargoyle',
  'abyssal_crystal',
  'boss_valen_p2',
]);

/** 칠한 영웅 그림을 자세 그림 없이 기울이는 각도(라디안, 오른쪽을 볼 때 시계 방향이 앞). */
const PAINTED_LEAN = Object.freeze({ attack: 0.1, cast: 0.04, hit: -0.09 });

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
  regen: '#8cf09a',
  taunt: '#ffb648',
  blind: '#8a8298',
  armor_break: '#c48a5a',
  mark: '#ff4a86',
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
  'ladder',
  'crypt_stairs',
  'cave_mouth',
  'tower_gate',
  'rune_door',
]);

const SOLID_SHADOW_GROUNDS = new Set([
  'wall_stone',
  'stone_wall',
  'wall_wood',
  'wall_ruins',
  'ruin_wall',
  'wall_sanctum',
]);

const SOLID_SHADOW_DECORS = new Set([
  'house_wall',
  'house_door',
  'house_window',
  'cathedral_wall',
  'cathedral_glass',
  'gate_closed',
]);

const WALL_THEME_BY_GROUND = Object.freeze({
  wall_ruins: 'ruins',
  ruin_wall: 'ruins',
  wall_sanctum: 'sanctum',
});

const GRASSY_GROUNDS = new Set(['grass', 'grass_flower', 'tree_base', 'hedge', 'cliff']);

const ANIMATED_GROUNDS = new Set(['water', 'abyss_chasm']);

const PAVED_GROUNDS = new Set(['cobble', 'stone_floor', 'ruins_floor', 'cathedral_floor']);

// 소품 하나 때문에 깔린 바닥이라 주변과 어울리지 않으면 바꿔 그려도 되는 바닥
const BLENDABLE_PROP_GROUNDS = new Set(['cobble', 'stone_floor', 'wood_floor']);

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
  statue_fairy: 'statue_goddess',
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

/** 동료의 겉모습은 번호와 다를 수 있다 (몽글이 → slime_pudding). */
function heroSprite(heroId, given) {
  return getHeroDef(heroId)?.spriteId || given || heroId;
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

/** 목표가 이 칸 수보다 멀면 주인공 둘레에 방향 표시를 띄운다. */
const GUIDE_POINTER_MIN_TILES = 6;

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
    this._preloadedSprites = new Set();
    this._tilesPreloaded = false;
    this._tilesReady = false;
    this._staticGround = null;
    this._backdropCache = new Map();
    this._hpLag = new WeakMap();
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

  /** art_extra/ 에서 묶어 온 새 그림. 원본과 이름이 같으면 이쪽을 먼저 쓴다. 없으면 null. */
  _getExtraArt(slot, ...ids) {
    const group = globalThis.__GAME_ART__?.[slot];
    if (!group) return null;
    const id = ids.find((i) => i && group[i]);
    return id ? this._loadCachedImage(`art:${slot}:${id}`, group[id]) : null;
  }

  /**
   * 전투 지형·장애물 그림(art_extra/terrain) 찾기. 장소와 바닥 묶음이 같으면 같은 것을 돌려준다.
   * 그림이 없는 조각은 null 을 돌려주어 지금처럼 코드 그림을 쓴다.
   */
  _getBattleTerrainArt(battleEngine, theme) {
    const key = `${battleEngine?.backdrop || ''}|${theme}`;
    if (this._terrainArt?.key !== key) {
      const art = createTerrainArt((id) => this._getExtraArt('terrain', id), battleEngine?.backdrop, theme, this._getAssetScale());
      this._terrainArt = { key, art };
    }
    return this._terrainArt.art;
  }

  /** 오의 컷인에 쓰는 큰 상반신 그림. 다 불러온 뒤에만 돌려준다. */
  getCutInImage(...ids) {
    const img = this._getExtraArt('cutins', ...ids);
    return img?.complete && img.naturalWidth > 0 ? img : null;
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

  /** 이 캐릭터의 방향·걸음·전투 자세 원화를 한꺼번에 불러 둔다. 처음 돌아볼 때 임시 그림이 비치지 않게 한다. */
  _preloadSprite(resolvedId, entry) {
    if (!entry || typeof Image === 'undefined' || this._preloadedSprites.has(resolvedId)) return;
    this._preloadedSprites.add(resolvedId);
    for (const [dir, frames] of Object.entries(entry.frames || {})) {
      frames.forEach((uri, i) => this._loadCachedImage(`sprite:${resolvedId}:${dir}:${i}`, uri));
    }
    for (const [pose, uri] of Object.entries(entry.battle || {})) {
      this._loadCachedImage(`sprite:${resolvedId}:battle:${pose}`, uri);
    }
  }

  /** 필요한 장면이 아직 풀리지 않았으면 같은 인물의 다른 원화라도 쓴다. */
  _anyReadySprite(resolvedId, entry, preferBattle) {
    const field = [];
    for (const [dir, frames] of Object.entries(entry?.frames || {})) {
      frames.forEach((uri, i) => field.push([`sprite:${resolvedId}:${dir}:${i}`, uri]));
    }
    const battle = Object.entries(entry?.battle || {}).map(([pose, uri]) => [`sprite:${resolvedId}:battle:${pose}`, uri]);
    for (const [key, uri] of preferBattle ? [...battle, ...field] : [...field, ...battle]) {
      const baked = this._resolveBakedImage(key, uri);
      if (baked) return baked;
    }
    return null;
  }

  /** 곧 만날 인물과 전투 배경을 미리 풀어 둔다. 임시 그림이 잠깐 비치는 것을 막는다. */
  preloadBattle(spriteIds = [], scenes = []) {
    const store = this._getAssetStore();
    for (const id of new Set(spriteIds.filter(Boolean))) {
      const base = getVariantBase(id);
      const resolvedId = SPRITE_ALIASES[base] || base;
      this._preloadSprite(resolvedId, store?.sprites?.[resolvedId]);
    }
    for (const scene of new Set(scenes.filter(Boolean))) {
      const theme = BATTLE_SCENES[scene]?.base || normalizeBattleTheme(scene);
      for (const key of [scene, theme]) if (store?.battleBgs?.[key]) this._loadCachedImage(`battleBg:${key}`, store.battleBgs[key]);
    }
  }

  /** 바닥·장식 타일은 첫 화면이 뜰 때 미리 풀어 둔다. */
  _preloadTiles() {
    if (this._tilesPreloaded || typeof Image === 'undefined') return;
    const store = this._getAssetStore();
    if (!store?.tiles) return;
    this._tilesPreloaded = true;
    for (const [name, uri] of Object.entries(store.tiles)) {
      const m = /^(.*)_(\d)$/.exec(name);
      if (m) this._loadCachedImage(`tile:${m[1]}:${m[2]}`, uri);
    }
    for (const [name, uri] of Object.entries(store.decors || {})) {
      const m = /^(.*)_(\d)$/.exec(name);
      this._loadCachedImage(m ? `decor:${m[1]}:${m[2]}` : `decor:${name}:0`, uri);
    }
    for (const [id, uri] of Object.entries(store.itemIcons || {})) this._loadCachedImage(`itemicon:${id}`, uri);
    for (const [id, uri] of Object.entries(store.portraits || {})) this._loadCachedImage(`portrait:${id}`, uri);
    for (const [slot, group] of Object.entries(globalThis.__GAME_ART__ || {})) for (const id of Object.keys(group)) this._getExtraArt(slot, id);
  }

  getPortraitImage(portraitId) {
    if (!portraitId) return null;
    const extra = this._getExtraArt('portraits', portraitId, PORTRAIT_ALIASES[portraitId]);
    if (extra) return extra;
    if (SPRITE_VARIANTS[portraitId]) {
      const base = this.getPortraitImage(getVariantBase(portraitId));
      // 초상이 없는 물건(미믹의 상자)은 서 있는 그림을 얼굴로 쓴다
      if (!base) return this._resolveSpriteBattleDrawable(portraitId, 'idle').drawSrc;
      return base?.complete && base.naturalWidth > 0 ? getVariantImage(base, portraitId, 'portrait') : base;
    }
    const normalizedId = PORTRAIT_ALIASES[portraitId] || portraitId;
    const store = this._getAssetStore();
    const uri = store?.portraits?.[normalizedId];
    return this._loadCachedImage(`portrait:${normalizedId}`, uri);
  }

  getItemIconImage(itemId) {
    if (!itemId) return null;
    const store = this._getAssetStore();
    const baseId = getBaseItemId(itemId); // 접두사·강화가 붙어도 그림은 하나
    const uri = store?.itemIcons?.[baseId];
    return this._loadCachedImage(`itemicon:${baseId}`, uri);
  }

  getTitleBgImage() {
    const extra = this._getExtraArt('title', 'title');
    if (extra) return extra;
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

  /** 바탕이 되는 원화를 찾아 다시 칠하고 크기를 맞춘다. */
  _asVariant(spriteId, base) {
    const scale = SPRITE_VARIANTS[spriteId].scale || 1;
    return { ...base, drawSrc: getVariantImage(base.drawSrc, spriteId), width: Math.round(base.width * scale), height: Math.round(base.height * scale) };
  }

  /** art_extra/monsters 의 새 그림. 왼쪽을 보고 선 그림 한 장이면 되고, 자세 그림은 있을 때만 쓴다. */
  _getMonsterArt(spriteId, poseKey, flip = false) {
    if (!globalThis.__GAME_ART__?.monsters?.[spriteId]) return null;
    const ready = (img) => (img?.complete && img.naturalWidth > 0 ? img : null);
    const stand = ready(this._getExtraArt('monsters', spriteId));
    if (!stand) return null;
    const pose = ready(this._getExtraArt('monsters', `${spriteId}_${poseKey}`)) || stand;
    const look = this._asVariant(spriteId, this._resolveSpriteBattleDrawable(getVariantBase(spriteId), 'idle'));
    const key = `${spriteId}:${poseKey}:${flip}`;
    this._monsterArt ||= new Map();
    const kept = this._monsterArt.get(key);
    if (kept && kept.look === look.drawSrc && kept.pose === pose) return kept.art;
    const fitted = fitMonsterArt(pose, stand, look, HD_SCALE, flip);
    const art = fitted && { ...fitted, sheet: { ...look.sheet, battleFacing: 'left' } };
    this._monsterArt.set(key, { look: look.drawSrc, pose, art });
    return art;
  }

  /**
   * art_extra/battlers 의 전투 영웅 그림. 오른쪽을 보고 선 그림 한 장이면 되고, 자세 그림(_attack·_cast·_hit)은 있을 때만 쓴다.
   * 겉모습 번호(npc_guard 등)는 마을 사람·적과 같이 쓰므로 영웅 번호로 찾는다. 키와 발 높이는 지금의 도트 영웅에 맞춘다.
   * 그림이 없거나 아직 불러오지 못했으면 null.
   */
  _getBattlerArt(heroId, spriteId, poseKey) {
    const group = globalThis.__GAME_ART__?.battlers;
    if (!heroId || !group?.[heroId]) return null;
    const ready = (img) => (img?.complete && img.naturalWidth > 0 ? img : null);
    const stand = ready(this._getExtraArt('battlers', heroId));
    if (!stand) return null;
    const want = poseKey === 'attack' || poseKey === 'cast' || poseKey === 'hit' ? poseKey : 'idle';
    const own = want !== 'idle' && group[`${heroId}_${want}`] ? ready(this._getExtraArt('battlers', `${heroId}_${want}`)) : null;
    const pose = own || stand;
    const look = this._resolveSpriteBattleDrawable(spriteId, 'idle');
    const key = `${heroId}:${own ? want : 'idle'}`;
    this._battlerArt ||= new Map();
    const kept = this._battlerArt.get(key);
    if (kept && kept.look === look.drawSrc && kept.pose === pose) return kept.art;
    const fitted = fitMonsterArt(pose, stand, look, HD_SCALE, false, true);
    const art = fitted && { ...fitted, sheet: { ...look.sheet, battleFacing: 'right' }, painted: true, posed: Boolean(own) };
    this._battlerArt.set(key, { look: look.drawSrc, pose, art });
    return art;
  }

  _resolveSpriteFieldDrawable(spriteId, dir, frameIdx) {
    if (SPRITE_VARIANTS[spriteId]) {
      return this._getMonsterArt(spriteId, 'idle', dir === 'right') || this._asVariant(spriteId, this._resolveSpriteFieldDrawable(getVariantBase(spriteId), dir, frameIdx));
    }
    const sheet = getSpriteSheet(spriteId);
    const resolvedId = SPRITE_ALIASES[spriteId] || sheet.id;
    const frameArr = sheet.frames[dir] || sheet.frames.down;
    const fIdx = safeInt(frameIdx, 1) % frameArr.length;
    const fallback = frameArr[fIdx];

    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const entry = store?.sprites?.[resolvedId];
    const dirArr = entry?.frames?.[dir] || entry?.frames?.down;
    this._preloadSprite(resolvedId, entry);
    const uri = Array.isArray(dirArr) && dirArr.length > 0 ? dirArr[fIdx % dirArr.length] : null;
    const baked = this._resolveBakedImage(`sprite:${resolvedId}:${dir}:${fIdx}`, uri) || this._anyReadySprite(resolvedId, entry, false);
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
    if (SPRITE_VARIANTS[spriteId]) {
      return this._getMonsterArt(spriteId, poseKey) || this._asVariant(spriteId, this._resolveSpriteBattleDrawable(getVariantBase(spriteId), poseKey));
    }
    const sheet = getSpriteSheet(spriteId);
    const resolvedId = SPRITE_ALIASES[spriteId] || sheet.id;
    const fallback = sheet.battle[poseKey] || sheet.battle.idle;

    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const entry = store?.sprites?.[resolvedId];
    this._preloadSprite(resolvedId, entry);
    const uri = entry?.battle?.[poseKey] || entry?.battle?.idle;
    const baked = this._resolveBakedImage(`sprite:${resolvedId}:battle:${poseKey}`, uri) || this._anyReadySprite(resolvedId, entry, true);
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
    this._preloadTiles();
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
    // 화면보다 작은 방은 가운데에 놓는다(위쪽 안내 창을 피해 조금 아래로)
    const gapX = vw - mapCols * TILE_SIZE;
    const gapY = vh - mapRows * TILE_SIZE;
    if (gapX > 0) camX = -gapX / 2 + shake.x;
    if (gapY > 0) camY = -Math.min(gapY, gapY / 2 + 14) + shake.y;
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

  /** 화면에 그릴 때만 쓰는 바닥: 화분·통처럼 외톨이 소품 밑의 네모난 바닥을 주변 바닥으로 바꾼다. */
  _resolveVisualGround(raw, rawAt, tx, ty) {
    if (!raw.decor || PROP_BASE_DECOR.has(raw.decor) || !BLENDABLE_PROP_GROUNDS.has(raw.ground)) return raw.ground;
    const votes = new Map();
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
      const n = rawAt(tx + dx, ty + dy);
      if (n.ground === raw.ground) return raw.ground;
      if (n.solid || BRIDGE_OR_WATER.has(n.ground)) continue;
      votes.set(n.ground, (votes.get(n.ground) || 0) + 1);
    }
    let best = raw.ground;
    let bestVotes = 0;
    for (const [ground, count] of votes) {
      if (count > bestVotes) {
        best = ground;
        bestVotes = count;
      }
    }
    return best;
  }

  _neighborMask(cellAt, tx, ty, pred) {
    let mask = 0;
    if (pred(cellAt(tx, ty - 1))) mask |= EDGE.N;
    if (pred(cellAt(tx + 1, ty))) mask |= EDGE.E;
    if (pred(cellAt(tx, ty + 1))) mask |= EDGE.S;
    if (pred(cellAt(tx - 1, ty))) mask |= EDGE.W;
    // 대각선은 양옆 변이 비어 있을 때만 의미가 있다
    if (!(mask & (EDGE.N | EDGE.E)) && pred(cellAt(tx + 1, ty - 1))) mask |= EDGE.NE;
    if (!(mask & (EDGE.S | EDGE.E)) && pred(cellAt(tx + 1, ty + 1))) mask |= EDGE.SE;
    if (!(mask & (EDGE.S | EDGE.W)) && pred(cellAt(tx - 1, ty + 1))) mask |= EDGE.SW;
    if (!(mask & (EDGE.N | EDGE.W)) && pred(cellAt(tx - 1, ty - 1))) mask |= EDGE.NW;
    return mask;
  }

  /** 풀·흙 타일 그림. 유적의 풀은 재에 덮인 색으로 낮춘다. */
  _getEdgeMaterial(id, variant, fieldTheme) {
    let drawable = this._resolveGroundDrawable(id, 0, variant);
    let key = `${id}${variant}${drawable?.naturalWidth ? 'b' : 's'}`;
    if (fieldTheme === 'ruins' && id === 'grass') {
      drawable = getMutedTile(drawable, key, 'rgba(62, 54, 74, 0.46)');
      key += 'm';
    }
    return { drawable, key };
  }

  /** 첫 화면용 타일 이미지가 모두 풀렸는지. 덜 풀린 채로 바닥을 구워 두면 임시 그림이 남는다. */
  _areTilesReady() {
    if (this._tilesReady) return true;
    if (!this._tilesPreloaded) return false;
    for (const [key, img] of this._imageCache) {
      if (img && key.startsWith('tile:') && img.complete !== true) return false;
    }
    this._tilesReady = true;
    return true;
  }

  /**
   * 움직이지 않는 바닥을 지도 한 장으로 구워 둔다. 매 프레임 수백 칸을 다시 그리지 않아도 된다.
   * 장치가 길을 열면 열쇠가 바뀌어 다시 굽는다. 실제 캔버스가 없는 환경에서는 null.
   */
  _getStaticGround(map, cellAt, mapCols, mapRows, fieldTheme, stateKey) {
    if (typeof HTMLCanvasElement === 'undefined' || !this._areTilesReady()) return null;
    const key = `${map.id}|${stateKey}`;
    if (this._staticGround?.key === key) return this._staticGround.surface;
    const surface = createSurface(mapCols * TILE_SIZE * HD_SCALE, mapRows * TILE_SIZE * HD_SCALE);
    const ctx = surface?.getContext?.('2d');
    if (!(surface instanceof HTMLCanvasElement) || !ctx) return null;
    ctx.scale(HD_SCALE, HD_SCALE);
    for (let ty = 0; ty < mapRows; ty += 1) {
      for (let tx = 0; tx < mapCols; tx += 1) {
        if (ANIMATED_GROUNDS.has(cellAt(tx, ty).ground)) continue;
        this._drawGroundCell(ctx, cellAt, tx, ty, tx * TILE_SIZE, ty * TILE_SIZE, 0, 0, fieldTheme);
        this._drawCellContactShadow(ctx, cellAt, tx, ty, tx * TILE_SIZE, ty * TILE_SIZE);
      }
    }
    this._staticGround = { key, surface };
    return surface;
  }

  _drawCellContactShadow(ctx, cellAt, tx, ty, sx, sy) {
    const cell = cellAt(tx, ty);
    if (this._isShadowCaster(cell) || ANIMATED_GROUNDS.has(cell.ground) || cell.ground === 'void') return;
    const north = this._isShadowCaster(cellAt(tx, ty - 1));
    const west = this._isShadowCaster(cellAt(tx - 1, ty));
    if (north || west) {
      drawContactShadow(ctx, sx, sy, { north, west, northWest: this._isShadowCaster(cellAt(tx - 1, ty - 1)) });
    }
  }

  /** 바닥 한 칸: 벽은 앞면·윗면으로, 카펫은 한 장으로, 재질 경계는 물결 모양으로 그린다. */
  _drawGroundCell(ctx, cellAt, tx, ty, sx, sy, animFrame, time, fieldTheme) {
    const cell = cellAt(tx, ty);
    const g = cell.ground;
    const variant = ((tx * 7 + ty * 13) & 3);
    const canDraw = typeof ctx.drawImage === 'function';
    if (!canDraw) return;

    const wallTheme = WALL_THEME_BY_GROUND[g];
    if (wallTheme) {
      const isWall = (c) => WALL_THEME_BY_GROUND[c.ground] === wallTheme || c.ground === 'void';
      const isFace = !isWall(cellAt(tx, ty + 1));
      ctx.drawImage(isFace ? getWallFace(wallTheme, tx, ty) : getWallTop(wallTheme, tx, ty), sx, sy, TILE_SIZE, TILE_SIZE);
      let open = 0;
      if (!isWall(cellAt(tx, ty - 1))) open |= EDGE.N;
      if (!isWall(cellAt(tx + 1, ty))) open |= EDGE.E;
      if (!isWall(cellAt(tx - 1, ty))) open |= EDGE.W;
      drawWallRims(ctx, wallTheme, sx, sy, { isFace, open });
      return;
    }

    const isGrassy = (c) => GRASSY_GROUNDS.has(c.ground);
    if (g === 'cliff') {
      const mat = this._getEdgeMaterial('grass', variant, fieldTheme);
      ctx.drawImage(mat.drawable, sx, sy, TILE_SIZE, TILE_SIZE);
      const ridgeEnd = this._neighborMask(cellAt, tx, ty, (c) => c.ground !== 'cliff' && c.ground !== 'void');
      ctx.drawImage(getRockRidge(ridgeEnd, tx, ty), sx, sy, TILE_SIZE, TILE_SIZE);
      return;
    }

    if (g === 'carpet_red' || g === 'carpet_blue') {
      const edge = this._neighborMask(cellAt, tx, ty, (c) => c.ground !== g);
      ctx.drawImage(getCarpet(g, edge, tx, ty), sx, sy, TILE_SIZE, TILE_SIZE);
      return;
    }

    if (g === 'grass') {
      ctx.drawImage(this._getEdgeMaterial('grass', variant, fieldTheme).drawable, sx, sy, TILE_SIZE, TILE_SIZE);
      return;
    }

    const base = this._resolveGroundDrawable(g, animFrame, variant);
    if (base) ctx.drawImage(base, sx, sy, TILE_SIZE, TILE_SIZE);

    if (g === 'water') {
      drawWaterGlints(ctx, tx, ty, sx, sy, time);
      this._drawStoneBanks(ctx, cellAt, tx, ty, sx, sy);
      const grassMask = this._neighborMask(cellAt, tx, ty, isGrassy);
      const dirtMask = this._neighborMask(cellAt, tx, ty, (c) => c.ground === 'dirt_path' || c.ground === 'dirt');
      const shoreMask = grassMask | dirtMask;
      if (shoreMask) {
        const foam = getShoreFoam(shoreMask, variant, Math.floor(time * 2.2 + tx * 0.5 + ty * 0.3) % 3);
        if (foam) ctx.drawImage(foam, sx, sy, TILE_SIZE, TILE_SIZE);
        for (const [mask, id] of [[dirtMask, 'dirt_path'], [grassMask, 'grass']]) {
          if (!mask) continue;
          const mat = this._getEdgeMaterial(id, variant, fieldTheme);
          const overlay = getEdgeOverlay('shore', mat.drawable, mat.key, mask, variant);
          if (overlay) ctx.drawImage(overlay, sx, sy, TILE_SIZE, TILE_SIZE);
        }
      }
      return;
    }

    const softStyle = g === 'dirt_path' || g === 'dirt' ? 'grass' : PAVED_GROUNDS.has(g) ? 'grassThin' : null;
    if (!softStyle) return;
    if (g === 'cobble') {
      const dirtMask = this._neighborMask(cellAt, tx, ty, (c) => c.ground === 'dirt_path' || c.ground === 'dirt');
      if (dirtMask) {
        const mat = this._getEdgeMaterial('dirt_path', variant, fieldTheme);
        const overlay = getEdgeOverlay('dirtThin', mat.drawable, mat.key, dirtMask, variant);
        if (overlay) ctx.drawImage(overlay, sx, sy, TILE_SIZE, TILE_SIZE);
      }
    }
    const grassMask = this._neighborMask(cellAt, tx, ty, isGrassy);
    if (grassMask) {
      const mat = this._getEdgeMaterial('grass', variant, fieldTheme);
      const overlay = getEdgeOverlay(softStyle, mat.drawable, mat.key, grassMask, variant);
      if (overlay) ctx.drawImage(overlay, sx, sy, TILE_SIZE, TILE_SIZE);
    }
  }

  /** 포장석과 맞닿은 물길의 석축. */
  _drawStoneBanks(ctx, cellAt, tx, ty, sx, sy) {
    if (STONE_BANK_GROUNDS.has(cellAt(tx, ty - 1).ground)) {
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
    }
    if (STONE_BANK_GROUNDS.has(cellAt(tx, ty + 1).ground)) {
      ctx.fillStyle = PALETTE.stone[2];
      ctx.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);
      ctx.fillStyle = PALETTE.water[1];
      ctx.fillRect(sx + 2, sy + TILE_SIZE - 3, TILE_SIZE - 4, 1);
    }
    if (STONE_BANK_GROUNDS.has(cellAt(tx - 1, ty).ground)) {
      ctx.fillStyle = PALETTE.stone[2];
      ctx.fillRect(sx, sy, 2, TILE_SIZE);
      ctx.fillStyle = 'rgba(8, 18, 42, 0.25)';
      ctx.fillRect(sx + 2, sy, 2, TILE_SIZE);
    }
    if (STONE_BANK_GROUNDS.has(cellAt(tx + 1, ty).ground)) {
      ctx.fillStyle = PALETTE.stone[2];
      ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, TILE_SIZE);
    }
  }

  /** 원화가 없는 소품만 입체 조각으로 바꿔 그린다. */
  _resolveFieldProp(decorId, tx, ty, fieldTheme, time) {
    if (decorId === 'pillar') {
      const roll = hash2(tx, ty, 61);
      return getPillar(fieldTheme === 'sanctum' ? 'sanctum' : 'ruins', fieldTheme === 'sanctum' ? (roll < 0.5 ? 0 : 1) : roll < 0.4 ? 0 : roll < 0.75 ? 1 : 2);
    }
    if (decorId === 'brazier') {
      return getBrazier(fieldTheme === 'sanctum' ? 'sanctum' : 'ruins', Math.floor(time * 9 + tx * 1.7) % 4);
    }
    if (decorId === 'bush') return getBush((tx * 3 + ty * 5) & 3);
    if (decorId === 'vine_barrier') return getVineBarrier(tx, ty);
    if (decorId === 'statue') return getStoneLantern(fieldTheme === 'sanctum' ? 'sanctum' : 'ruins');
    if (isWildProp(decorId)) return getWildProp(decorId, tx, ty, time);
    return null;
  }

  _buildFollowers(worldEngine, gameState) {
    if (typeof worldEngine?.getFollowerPositions === 'function') {
      const res = worldEngine.getFollowerPositions(gameState, FOLLOWER_DRAW_SPACING_PX);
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

  /**
   * @param {{guide?:{x:number,y:number}|null, talkIds?:Set<string>}} [hints] 목표 안내 지점과 새 이야기가 있는 주민
   */
  renderField(worldEngine, gameState, time = 0, hints = null) {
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

    ctx.fillStyle = mapCols * TILE_SIZE < viewW || mapRows * TILE_SIZE < viewH ? '#0d0807' : PALETTE.slate[4];
    ctx.fillRect(0, 0, viewW, viewH);

    const mapIdStr = String(map.id || gameState?.world?.mapId || '').toLowerCase();
    const themeStr = String(map.theme || '').toLowerCase();
    const fieldTheme = mapIdStr.includes('wood') || themeStr === 'woods'
      ? 'woods'
      : mapIdStr.includes('ruin') || themeStr === 'ruins'
        ? 'ruins'
        : mapIdStr.includes('sanctum') || themeStr === 'sanctum'
          ? 'sanctum'
          : mapIdStr.includes('town') || themeStr === 'town' || themeStr === 'interior' ? 'town' : 'road';
    const isInterior = themeStr === 'interior';
    const grade = FIELD_GRADES[map.grade] || null;

    // 한 프레임 동안 같은 칸을 여러 번 묻기 때문에 결과를 적어 둔다
    const rawCells = new Map();
    const rawAt = (tx, ty) => {
      const key = (ty + 8) * 4096 + tx + 8;
      let cell = rawCells.get(key);
      if (!cell) {
        cell = this._getEffectiveCell(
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
        rawCells.set(key, cell);
      }
      return cell;
    };
    const cells = new Map();
    const cellAt = (tx, ty) => {
      const key = (ty + 8) * 4096 + tx + 8;
      let cell = cells.get(key);
      if (!cell) {
        const raw = rawAt(tx, ty);
        const ground = this._resolveVisualGround(raw, rawAt, tx, ty);
        cell = ground === raw.ground ? raw : { ...raw, ground };
        cells.set(key, cell);
      }
      return cell;
    };

    const ySortList = [];
    const overheadDraws = [];
    const torchPositions = [];
    const groundDetails = [];
    const wallDecos = [];
    const propShadows = [];
    const lampPositions = [];
    const gateOpen = Boolean(gameState?.flags?.sanctumGateOpen);

    // 1. Ground tiles, edge transitions, 3/4 cast shadows & decor/overhead collection
    const staticGround = this._getStaticGround(
      map,
      cellAt,
      mapCols,
      mapRows,
      fieldTheme,
      `${Object.keys(gameState?.world?.switches || {}).filter((id) => gameState.world.switches[id]).sort().join(',')}`
    );
    if (staticGround) {
      ctx.drawImage(
        staticGround,
        Math.round(camX * HD_SCALE),
        Math.round(camY * HD_SCALE),
        viewW * HD_SCALE,
        viewH * HD_SCALE,
        0,
        0,
        viewW,
        viewH
      );
    }
    for (let ty = startRow; ty <= endRow; ty += 1) {
      for (let tx = startCol; tx <= endCol; tx += 1) {
        const cell = cellAt(tx, ty);
        const sx = snapHd(tx * TILE_SIZE - camX);
        const sy = snapHd(ty * TILE_SIZE - camY);
        if (!staticGround || ANIMATED_GROUNDS.has(cell.ground)) {
          this._drawGroundCell(ctx, cellAt, tx, ty, sx, sy, animFrame, safeTime, fieldTheme);
          this._drawCellContactShadow(ctx, cellAt, tx, ty, sx, sy);
        }

        const wallTheme = WALL_THEME_BY_GROUND[cell.ground];
        if (wallTheme && !WALL_THEME_BY_GROUND[cellAt(tx, ty + 1).ground] && cellAt(tx, ty + 1).ground !== 'void') {
          const flanked = WALL_THEME_BY_GROUND[cellAt(tx - 1, ty).ground] && WALL_THEME_BY_GROUND[cellAt(tx + 1, ty).ground];
          if (wallTheme === 'ruins' && flanked && (tx * 7 + ty * 3) % 5 === 0) {
            wallDecos.push({ kind: 'torch', tx, ty });
            torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 12, r: 78 });
          } else if (wallTheme === 'sanctum' && (tx * 5 + ty * 3) % 4 === 0) {
            wallDecos.push({ kind: 'sigil', tx, ty });
            torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 19, r: 40, power: 0.45, sigil: true });
          }
        }

        if (!cell.solid && !cell.decor && !cell.overhead) {
          if (cell.ground === 'grass' || (fieldTheme === 'ruins' && cell.ground === 'ruins_floor' && hash2(tx, ty, 99) > 0.6)) {
            groundDetails.push({ tx, ty, sx, sy });
          }
        }
        if (cell.ground === 'tree_base') {
          propShadows.push({ cx: sx + 17, cy: sy + 28, rx: 21, ry: 8, a: 0.34 });
        }

        const decorId = cell.decor;
        if (decorId && PROP_LIGHTS[decorId]) {
          const glow = PROP_LIGHTS[decorId];
          torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 12, r: glow.r, rgb: glow.rgb });
        }
        if (decorId && decorId !== 'none' && decorId !== 'empty') {
          if (decorId === 'barrier_seal' && gateOpen) {
            // Barrier seal opens when Sanctum Gate flag is set
          } else if (decorId === 'fountain') {
            // Handled in unified 2x2 fountain cluster pass below so 2x2 plazas don't double-draw
          } else if (OVERHEAD_ONLY_IDS.has(decorId)) {
            overheadDraws.push({ decorId, tx, ty });
          } else if (PROP_BASE_DECOR.has(decorId)) {
            const dec = this._resolveFieldProp(decorId, tx, ty, fieldTheme, safeTime) || this._resolveDecorDrawable(decorId, animFrame);
            if (dec.drawSrc && typeof ctx.drawImage === 'function') {
              const dx = snapHd(tx * TILE_SIZE + (TILE_SIZE - dec.width) * 0.5 - camX);
              const dy = snapHd((ty + 1) * TILE_SIZE - dec.height - camY);
              ctx.drawImage(dec.drawSrc, dx, dy, dec.width, dec.height);
            }
            if (decorId === 'torch_wall') {
              torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 10 });
            }
          } else {
            const custom = this._resolveFieldProp(decorId, tx, ty, fieldTheme, safeTime);
            const dec = custom || this._resolveDecorDrawable(decorId, animFrame);
            ySortList.push({
              kind: 'decor',
              drawSrc: dec.drawSrc,
              width: dec.width,
              height: dec.height,
              x: tx * TILE_SIZE,
              y: ty * TILE_SIZE,
              sortY: (ty + 1) * TILE_SIZE,
            });
            if (custom && decorId !== 'vine_barrier') {
              propShadows.push({ cx: sx + 18, cy: sy + 30, rx: decorId === 'brazier' || decorId === 'statue' ? 12 : 18, ry: 6, a: 0.42 });
            }
            if (decorId === 'brazier' || decorId === 'altar') {
              torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 6, r: decorId === 'brazier' ? 96 : 60 });
            } else if (decorId === 'statue') {
              torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE, r: 56, power: 0.8, soft: true });
              lampPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE });
            } else if (decorId === 'lamp') {
              lampPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 7 });
            }
          }
        }

        const overId = cell.overhead;
        if (overId && overId !== 'none' && overId !== 'empty' && overId !== 'pillar_top') {
          overheadDraws.push({ decorId: overId, tx, ty });
        }
      }
    }

    // 실내는 천장을 걷어 낸 단면으로 보인다: 옆벽과 앞벽은 어두운 테두리가 된다
    if (isInterior) {
      for (let ty = startRow; ty <= endRow; ty += 1) {
        for (let tx = startCol; tx <= endCol; tx += 1) {
          const rim = tx === 0 || ty === 0 || tx === mapCols - 1 || ty === mapRows - 1;
          if (!rim || !cellAt(tx, ty).solid) continue;
          const sx = snapHd(tx * TILE_SIZE - camX);
          const sy = snapHd(ty * TILE_SIZE - camY);
          ctx.fillStyle = '#1b110d';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#7a5634';
          if (tx === 0 && ty > 0 && ty < mapRows - 1) ctx.fillRect(sx + TILE_SIZE - 5, sy, 5, TILE_SIZE);
          if (tx === mapCols - 1 && ty > 0 && ty < mapRows - 1) ctx.fillRect(sx, sy, 5, TILE_SIZE);
          if (ty === 0 && tx > 0 && tx < mapCols - 1) ctx.fillRect(sx, sy + TILE_SIZE - 5, TILE_SIZE, 5);
          if (ty === mapRows - 1) ctx.fillRect(sx + (tx === 0 ? TILE_SIZE - 5 : 0), sy, tx === 0 || tx === mapCols - 1 ? 5 : TILE_SIZE, 5);
        }
      }
    }

    // 바닥이 모두 깔린 뒤에 얹는 것: 벽 장식, 풀포기, 소품 그림자, 이동 표식
    for (const d of wallDecos) {
      const sx = snapHd(d.tx * TILE_SIZE - camX);
      const sy = snapHd(d.ty * TILE_SIZE - camY);
      if (d.kind === 'sigil') {
        drawWallSigil(ctx, sx, sy, safeTime, d.tx);
      } else if (typeof ctx.drawImage === 'function') {
        const torch = getWallTorch(fieldTheme, Math.floor(safeTime * 9 + d.tx * 1.3) % 4);
        ctx.drawImage(torch.drawSrc, snapHd(sx + (TILE_SIZE - torch.width) * 0.5), snapHd(sy + 2), torch.width, torch.height);
      }
    }
    for (const d of groundDetails) drawMeadowDetail(ctx, fieldTheme, d.tx, d.ty, d.sx, d.sy, safeTime);
    for (const s of propShadows) drawGroundShadow(ctx, s.cx, s.cy, s.rx, s.ry, s.a);
    const moveTarget = worldEngine?.moveTarget;
    if (moveTarget?.goal) {
      drawMoveMarker(
        ctx,
        snapHd(moveTarget.goal.x * TILE_SIZE - camX),
        snapHd(moveTarget.goal.y * TILE_SIZE - camY),
        safeTime,
        Boolean(moveTarget.face)
      );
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
          drawGroundShadow(ctx, px0 + 25, py0 + 32, 31, 18, 0.34);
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
      } else if (sw.tone && isOn) {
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
    const activeNodes = typeof worldEngine?.getActiveNodes === 'function' ? worldEngine.getActiveNodes(gameState, map) : map.nodes || [];
    const nodes = [...activeNodes, ...(map.tablets || []), ...(worldEngine?.nodes || [])];
    const glints = [];
    for (const node of nodes) {
      if (!node) continue;
      if (node.kind === 'search' || node.kind === 'event') {
        const done = Boolean(collectedNodes[node.id]);
        const nx = node.x * TILE_SIZE;
        const ny = node.y * TILE_SIZE;
        const used = node.repeat && (gameState?.world?.nodeUses?.[node.id] ?? -99) > (gameState?.stats?.battlesWon || 0) - 2;
        if (node.prop && node.prop !== 'sparkle' && !(done && node.prop === 'chest')) {
          const look = node.prop === 'chest' ? this._resolveSpriteFieldDrawable('chest_closed', 'down', 0) : this._resolveFieldProp(node.prop, node.x, node.y, fieldTheme, safeTime);
          if (look) ySortList.push({ kind: 'prop', drawSrc: look.drawSrc, width: look.width, height: look.height, x: nx, y: ny, sortY: ny + TILE_SIZE, alpha: used ? 0.7 : undefined });
          const glow = PROP_LIGHTS[node.prop];
          if (glow) torchPositions.push({ x: nx + 16, y: ny + 12, r: glow.r, rgb: glow.rgb });
        }
        // 아직 뒤져 볼 것이 남은 자리만 반짝인다
        if (!done && !used && (node.prop === 'sparkle' || (node.kind === 'search' ? node.itemId || node.gold : !node.prop))) glints.push({ tx: node.x, ty: node.y, low: node.prop === 'sparkle' });
        continue;
      }
      const rawKind = node.spriteId || node.kind || 'herb_node';
      const spriteId = NODE_SPRITE_ALIASES[rawKind] || rawKind;
      if (spriteId !== 'tablet_node' && (node.collected || collectedNodes[node.id])) continue;
      const x = safeNum(node.px, safeNum(node.x, safeNum(node.tx, 0)) * TILE_SIZE);
      const y = safeNum(node.py, safeNum(node.y, safeNum(node.ty, 0)) * TILE_SIZE);
      const sp = spriteId === 'herb_node'
        ? getMoonHerb(Math.sin(safeTime * 3 + x) > 0.5 ? 1 : 0)
        : this._resolveSpriteFieldDrawable(spriteId, 'down', 0);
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
        talk: !npc.emote && Boolean(hints?.talkIds?.has(npc.id)),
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
        // 발밑에서 진하고 끝으로 갈수록 옅어지게 해 지면 무늬를 가리지 않는다
        let cone = 'rgba(255, 164, 72, 0.11)';
        if (typeof ctx.createRadialGradient === 'function') {
          cone = ctx.createRadialGradient(cx, cy, 2, cx, cy, sightR);
          cone.addColorStop?.(0, 'rgba(255, 176, 84, 0.26)');
          cone.addColorStop?.(0.6, 'rgba(255, 168, 76, 0.13)');
          cone.addColorStop?.(1, 'rgba(255, 164, 72, 0.02)');
        }
        ctx.fillStyle = cone;
        ctx.fill();
        ctx.restore();
      }

      // Species-specific organic micro-motion (flying sine float, slime squash/stretch, alert jump)
      const phase = (x * 0.07 + y * 0.11);
      let bobY = 0;
      let squashX = 1;
      let squashY = 1;
      if (safeNum(sym.alertJump, 0) > 0) {
        bobY -= Math.sin(Math.min(1, sym.alertJump / 0.32) * Math.PI) * 7;
      } else if (FLYING_SPRITES.has(getVariantBase(symSpriteId))) {
        bobY = -3 + Math.sin(safeTime * 3.8 + phase) * 2.2;
      } else if (SLIME_SPRITES.has(getVariantBase(symSpriteId))) {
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
    const stride = isMoving ? Math.floor(safeTime * (worldEngine?.isSprinting ? 11 : 8)) : 0;
    const stepOf = (offset) => (isMoving ? [0, 1, 2, 1][(stride + offset) % 4] : 1);
    const walkStep = stepOf(0);
    const heroAlpha = graceActive ? (0.62 + 0.32 * Math.sin(safeTime * 22)) : 1;
    const idleHeroBob = !isMoving && Math.sin(safeTime * 3.2) > 0.65 ? -0.5 : 0;

    const followers = this._buildFollowers(worldEngine, gameState);
    for (const [folIdx, fol] of followers.entries()) {
      const dir = fol.dir || 'down';
      // 발걸음이 한 박자씩 어긋나야 같은 그림이 줄지어 움직이는 느낌이 사라진다
      const folStep = stepOf(folIdx + 1);
      const frame = safeInt(fol.animFrame, folStep);
      const sp = this._resolveSpriteFieldDrawable(heroSprite(fol.id, fol.spriteId), dir, frame);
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
        bobY: isMoving ? (folStep === 1 ? 0 : -1) : (Math.sin(safeTime * 3.2 - folIdx * 1.3) > 0.65 ? -0.5 : 0),
        alpha: heroAlpha,
        sortY: y + TILE_SIZE,
        emote,
      });
    }

    // Leader (Kaien)
    const leader = gameState?.party?.[0];
    const leaderDir = gameState?.world?.dir || 'down';
    const leaderFrame = safeInt(worldEngine?.walkFrame, walkStep);
    const leaderSp = this._resolveSpriteFieldDrawable(heroSprite(leader?.id || 'kaien', leader?.spriteId), leaderDir, leaderFrame);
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
      bobY: isMoving ? (walkStep === 1 ? 0 : -1) : idleHeroBob,
      alpha: heroAlpha,
      sortY: leaderY + TILE_SIZE,
      emote: leaderEmote,
    });

    // 3. Y-Sorted Entity Pass
    const talkBubbles = [];
    ySortList.sort((a, b) => a.sortY - b.sortY);
    for (const item of ySortList) {
      if (!item.drawSrc || typeof ctx.drawImage !== 'function') continue;
      const w = safeNum(item.width, TILE_SIZE) * safeNum(item.squashX, 1);
      const h = safeNum(item.height, TILE_SIZE) * safeNum(item.squashY, 1);
      const drawX = snapHd(item.x + (TILE_SIZE - w) * 0.5 - camX);
      const drawY = snapHd(item.y + TILE_SIZE - h + safeNum(item.bobY, 0) - camY);
      if (item.kind === 'actor' && !String(item.spriteId || '').includes('statue')) {
        // 떠 있을수록 그림자가 작고 옅어진다
        const air = Math.min(1, Math.max(0, -safeNum(item.bobY, 0)) / 9);
        const rx = Math.min(17, safeNum(item.width, TILE_SIZE) * 0.34) * (1 - air * 0.3);
        drawGroundShadow(
          ctx,
          item.x + TILE_SIZE * 0.5 + 1 - camX,
          item.y + TILE_SIZE - 1.5 - camY,
          rx,
          rx * 0.36,
          (0.46 - air * 0.18) * Math.max(0.4, safeNum(item.alpha, 1))
        );
      }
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
      if (item.talk) talkBubbles.push({ cx: snapHd(drawX + w * 0.5), y: drawY });
    }

    for (const g of glints) {
      const look = getWildProp('sparkle', g.tx, g.ty, safeTime);
      if (look?.drawSrc && typeof ctx.drawImage === 'function') ctx.drawImage(look.drawSrc, snapHd(g.tx * TILE_SIZE + (TILE_SIZE - look.width) * 0.5 - camX), snapHd(g.ty * TILE_SIZE - (g.low ? 0 : 12) - camY), look.width, look.height);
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
        if (c.overhead && c.overhead !== 'none' && c.overhead !== 'empty' && c.overhead !== 'pillar_top') {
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

    // 5. 빛과 날씨
    const leaderSx = leaderX + 16 - camX;
    const leaderSy = leaderY + 14 - camY;
    if (grade) drawFieldGrade(ctx, grade, viewW, viewH, camX, camY, safeTime);
    if (isInterior) {
      const lights = [{ x: leaderSx, y: leaderSy, r: 170, power: 0.75 }, ...torchPositions.map((tp) => ({ x: tp.x - camX, y: tp.y - camY, r: safeNum(tp.r, 90) + Math.sin(safeTime * 7 + tp.x) * 3, power: 1 }))];
      ctx.save();
      ctx.beginPath();
      ctx.rect?.(-camX, -camY, mapCols * TILE_SIZE, mapRows * TILE_SIZE);
      ctx.clip?.();
      drawDarkness(ctx, viewW, viewH, 'rgba(26, 12, 8, 0.34)', lights, null, safeTime);
      ctx.restore();
      for (const l of lights.slice(1)) drawGlow(ctx, l.x, l.y, l.r * 0.8, '255, 168, 84', 0.24);
    } else if (fieldTheme === 'woods') {
      drawDarkness(ctx, viewW, viewH, 'rgba(8, 26, 30, 0.30)', [{ x: leaderSx, y: leaderSy, r: 150, power: 0.8 }], {
        rgb: '4, 18, 16',
        alpha: 0.42,
      }, safeTime);
    } else if (fieldTheme === 'ruins' || fieldTheme === 'sanctum') {
      const isSanctum = fieldTheme === 'sanctum';
      for (const l of map.torches || map.lights || []) {
        if (!l) continue;
        torchPositions.push({
          x: safeNum(l.x, safeNum(l.tx, 0) * TILE_SIZE + 16),
          y: safeNum(l.y, safeNum(l.ty, 0) * TILE_SIZE + 16),
          r: 78,
        });
      }
      const lights = [{ x: leaderSx, y: leaderSy, r: 108, power: 0.8 }];
      const glows = [];
      for (const tp of torchPositions) {
        // 횃불마다 박자를 달리해 한꺼번에 깜빡이지 않게 한다
        const phase = tp.x * 0.13 + tp.y * 0.07;
        const flicker = tp.sigil || tp.soft
          ? Math.sin(safeTime * 1.8 + phase) * 4
          : Math.sin(safeTime * 9 + phase) * 3 + Math.sin(safeTime * 15.7 + phase * 2) * 2;
        const light = { x: tp.x - camX, y: tp.y - camY, r: safeNum(tp.r, 70) + flicker, power: safeNum(tp.power, 1) };
        lights.push(light);
        glows.push({ ...light, sigil: tp.sigil, soft: tp.soft, rgb: tp.rgb || (tp.sigil ? null : grade?.glow) });
      }
      for (const item of ySortList) {
        if (item.orbTint) lights.push({ x: item.x + 16 - camX, y: item.y + 4 - camY, r: 42, power: 0.7 });
      }
      const drawn = drawDarkness(ctx, viewW, viewH, grade?.dark || (isSanctum ? 'rgba(20, 4, 32, 0.56)' : 'rgba(8, 9, 30, 0.54)'), lights, {
        rgb: isSanctum ? '14, 0, 18' : '4, 4, 16',
        alpha: 0.5,
      });
      if (!drawn) {
        ctx.fillStyle = isSanctum ? 'rgba(18, 4, 22, 0.28)' : 'rgba(10, 8, 22, 0.24)';
        ctx.fillRect(0, 0, viewW, viewH);
      }
      for (const g of glows) {
        if (g.x < -90 || g.x > viewW + 90 || g.y < -90 || g.y > viewH + 90) continue;
        if (g.rgb) drawGlow(ctx, g.x, g.y, g.r * 0.86, g.rgb, 0.26);
        else if (g.sigil) drawGlow(ctx, g.x, g.y, 24, '255, 60, 96', 0.16);
        else if (g.soft) drawGlow(ctx, g.x, g.y, 30, '255, 190, 104', 0.22);
        else drawGlow(ctx, g.x, g.y, g.r * 0.86, isSanctum ? '255, 92, 84' : '255, 150, 62', 0.26);
      }
    } else {
      if (!grade?.stars) drawCloudShadows(ctx, camX, camY, viewW, viewH, safeTime, { rgb: '30, 18, 34', alpha: 0.2 });
      for (const lp of lampPositions) {
        const lx = lp.x - camX;
        const ly = lp.y - camY;
        if (lx < -60 || lx > viewW + 60 || ly < -60 || ly > viewH + 60) continue;
        drawGlow(ctx, lx, ly, 30 + Math.sin(safeTime * 2.3 + lp.x) * 2, '255, 206, 110', 0.26);
      }
    }
    if (!isInterior && fieldTheme !== 'ruins' && fieldTheme !== 'sanctum') {
      for (const tp of torchPositions) if (tp.rgb) drawGlow(ctx, tp.x - camX, tp.y - camY, tp.r * 0.8 + Math.sin(safeTime * 8 + tp.x) * 2, tp.rgb, 0.3);
    }

    // 길잡이는 어둠 위에 그려 언제나 보이게 한다
    for (const bubble of talkBubbles) drawTalkBubble(ctx, bubble.cx, bubble.y, safeTime);
    const guide = hints?.guide;
    if (guide && Number.isFinite(guide.x) && Number.isFinite(guide.y)) {
      const onNpc = (liveNpcs || []).some((n) => Math.round(safeNum(n.px, 0) / TILE_SIZE) === guide.x && Math.round(safeNum(n.py, 0) / TILE_SIZE) === guide.y);
      const onSwitch = switchList.some((s) => s && s.x === guide.x && s.y === guide.y);
      const gx = guide.x * TILE_SIZE - camX;
      const gy = guide.y * TILE_SIZE - camY;
      drawGuideMarker(ctx, snapHd(gx), snapHd(gy), safeTime, onNpc ? 30 : onSwitch ? 20 : 0);
      // 목표가 멀면(화면 밖이거나 창에 가려 안 보일 수 있다) 주인공 둘레에 방향 표시
      const hx = safeNum(gameState?.world?.x, 0) - camX + TILE_SIZE / 2;
      const hy = safeNum(gameState?.world?.y, 0) - camY + TILE_SIZE / 2;
      const ax = gx + TILE_SIZE / 2 - hx;
      const ay = gy + TILE_SIZE / 2 - hy;
      if (Math.hypot(ax, ay) > GUIDE_POINTER_MIN_TILES * TILE_SIZE) drawGuidePointer(ctx, hx, hy, Math.atan2(ay, ax), safeTime);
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
    const scene = this._battleScene && BATTLE_SCENES[this._battleScene].base === theme ? this._battleScene : null;
    const extra = this._getExtraArt('battles', scene || theme);
    if (extra?.complete && extra.naturalWidth > 0) return extra;
    if (scene && store?.battleBgs?.[scene]) {
      const own = this._resolveBakedImage(`battleBg:${scene}`, store.battleBgs[scene]);
      if (own) return own;
    }
    const bakedBg = this._resolveBakedImage(`battleBg:${theme}`, store?.battleBgs?.[theme]);
    if (bakedBg) {
      return scene ? getSceneBackdrop(scene, bakedBg) : bakedBg;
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
      // 구운 원화는 1280×720이므로 640×360 논리 좌표를 원본 픽셀로 환산해야 같은 자리가 잘린다
      const bgScale = safeNum(bgSurf.naturalWidth || bgSurf.width, VIRTUAL_WIDTH) / VIRTUAL_WIDTH || 1;
      ctx.drawImage(
        bgSurf,
        BATTLE_ORIGIN_X * bgScale,
        BATTLE_ORIGIN_Y * bgScale,
        gridW * bgScale,
        gridH * bgScale,
        BATTLE_ORIGIN_X,
        BATTLE_ORIGIN_Y,
        gridW,
        gridH
      );
    }

    // 원화 바닥이 비치는 얇은 발판 + 칸마다 모서리 명암 + 전장 앞턱
    drawBattleFloor(ctx, theme);

    // 지형 밑면(고지·수풀·물·불씨 등)
    const terrain = battleEngine?.grid?.terrain;
    if (terrain instanceof Map) {
      const terrainArt = this._getBattleTerrainArt(battleEngine, theme);
      for (const cell of terrain.values()) drawTerrainBase(ctx, cell, theme, time, terrainArt);
    }

    if (hoverState?.showThreat && typeof battleEngine?.getThreatMap === 'function') {
      drawThreatTiles(ctx, battleEngine.getThreatMap(), time);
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

    // 모여야 하는 칸은 푸르게, 유일하게 안전한 문양은 금빛으로 알린다
    // 위험 칸과 색만 다르면 헷갈린다. 한가운데에 방패를, 둘레에는 가운데를 가리키는 화살표를 그린다
    const gatherCenters = normalizeCellList(battleEngine?.gatherCenters);
    for (const cell of normalizeCellList(battleEngine?.gatherTiles)) {
      drawCellHighlight(cell.x, cell.y, `rgba(60, 170, 255, ${(0.3 + pulse * 0.26).toFixed(2)})`, '#a8e4ff');
      const home = gatherCenters.find((c) => Math.abs(c.x - cell.x) <= 1 && Math.abs(c.y - cell.y) <= 1);
      if (!home || (home.x === cell.x && home.y === cell.y)) continue;
      const dx = Math.sign(home.x - cell.x);
      const dy = Math.sign(home.y - cell.y);
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const cx = BATTLE_ORIGIN_X + (cell.x + 0.5) * BATTLE_CELL_W + ux * (2 + pulse * 3);
      const cy = BATTLE_ORIGIN_Y + (cell.y + 0.5) * BATTLE_CELL_H + uy * (2 + pulse * 3);
      ctx.strokeStyle = '#eaf8ff';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - ux * 6 - uy * 6, cy - uy * 6 + ux * 6);
      ctx.lineTo(cx + ux * 3, cy + uy * 3);
      ctx.lineTo(cx - ux * 6 + uy * 6, cy - uy * 6 - ux * 6);
      ctx.stroke();
    }
    for (const c of gatherCenters) {
      if (c.x < 0 || c.x >= BATTLE_COLS || c.y < 0 || c.y >= BATTLE_ROWS) continue;
      const cx = BATTLE_ORIGIN_X + (c.x + 0.5) * BATTLE_CELL_W;
      const cy = BATTLE_ORIGIN_Y + (c.y + 0.5) * BATTLE_CELL_H;
      const s = 1 + pulse * 0.08;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 13 * s);
      ctx.lineTo(cx + 11 * s, cy - 8 * s);
      ctx.lineTo(cx + 9 * s, cy + 5 * s);
      ctx.lineTo(cx, cy + 13 * s);
      ctx.lineTo(cx - 9 * s, cy + 5 * s);
      ctx.lineTo(cx - 11 * s, cy - 8 * s);
      ctx.closePath();
      ctx.fillStyle = '#1d5f9e';
      ctx.fill();
      ctx.strokeStyle = '#eaf8ff';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 방패 안의 두 사람: 함께 선다는 뜻
      ctx.fillStyle = '#eaf8ff';
      for (const ox of [-4, 4]) {
        ctx.beginPath();
        ctx.arc(cx + ox, cy - 3, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx + ox - 3, cy + 1, 6, 5);
      }
    }
    for (const cell of normalizeCellList(battleEngine?.safeTiles)) {
      drawCellHighlight(cell.x, cell.y, `rgba(255, 220, 110, ${(0.4 + pulse * 0.3).toFixed(2)})`, '#fff3b0');
      const cx = BATTLE_ORIGIN_X + (cell.x + 0.5) * BATTLE_CELL_W;
      const cy = BATTLE_ORIGIN_Y + (cell.y + 0.5) * BATTLE_CELL_H;
      ctx.strokeStyle = '#fff8d8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13 + pulse * 2, 9 + pulse * 1.4, 0, 0, Math.PI * 2);
      ctx.stroke();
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
    const rawScene = battleEngine?.theme || battleEngine?.backdrop || battleEngine?.mapTheme;
    this._battleScene = BATTLE_SCENES[rawScene] ? rawScene : null;
    const theme = this._battleScene ? BATTLE_SCENES[rawScene].base : normalizeBattleTheme(rawScene);
    this._lastBattleTheme = theme;
    const shake = this.particles.getShakeOffset();

    if (typeof ctx.save === 'function') ctx.save();
    if (typeof ctx.scale === 'function') ctx.scale(HD_SCALE, HD_SCALE);
    if (typeof ctx.translate === 'function' && (shake.x !== 0 || shake.y !== 0)) {
      ctx.translate(shake.x, shake.y);
    }

    const ult = battleEngine?.ultimate?.t >= 0 ? battleEngine.ultimate : null;
    const camera = ult ? getUltimateCamera(ult) : null;
    if (camera) {
      ctx.translate(VIRTUAL_WIDTH / 2 + camera.shakeX, VIRTUAL_HEIGHT / 2 + camera.shakeY);
      ctx.scale(camera.scale, camera.scale);
      ctx.translate(-camera.x, -camera.y);
    }
    const punch = camera ? null : battleEngine?.impactPunch;
    if (punch && punch.dur > 0 && typeof ctx.scale === 'function') {
      // 무거운 타격: 맞은 자리 쪽으로 화면을 잠깐 당겼다 놓는다
      const k = Math.max(0, 1 - safeNum(punch.t, 0) / punch.dur);
      const s = 1 + safeNum(punch.strength, 0) * k * k;
      const px = BATTLE_ORIGIN_X + (safeNum(punch.col, 0) + 0.5) * BATTLE_CELL_W;
      const py = BATTLE_ORIGIN_Y + (safeNum(punch.row, 0) + 0.5) * BATTLE_CELL_H;
      ctx.translate(px, py);
      ctx.scale(s, s);
      ctx.translate(-px, -py);
    }

    let units = [];
    if (typeof battleEngine?.getUnits === 'function') {
      units = battleEngine.getUnits() || [];
    } else if (Array.isArray(battleEngine?.units)) {
      units = battleEngine.units;
    } else if (battleEngine) {
      units = [...(battleEngine.allies || []), ...(battleEngine.enemies || [])];
    }
    units = units.filter((u) => !u?.summoning);

    // 1. Pixel-Art Battle Backdrop (1280x720 HD drawn across 640x360 logical = 1:1 physical pixels!)
    const bgSurf = this._getBattleBackdrop(theme);
    if (bgSurf && typeof ctx.drawImage === 'function') {
      ctx.drawImage(bgSurf, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    // 2. 10x6 Tactical Grid & Highlights over the real terrain
    this._drawBattleGrid(ctx, theme, battleEngine, hoverState, units, safeTime);
    if (ult) drawUltimateBack(ctx, ult);
    const silhouette = ult ? getUltimateSilhouette(ult) : null;
    const casterHidden = Boolean(ult?.hideCaster && ult.t >= ult.hideCaster[0] && ult.t < ult.hideCaster[1]);

    // 3. Collect Obstacles & Units for Y-sorting
    const renderItems = [];
    const animFrame = Math.floor(safeTime * 4) % 3;

    const terrainArt = this._getBattleTerrainArt(battleEngine, theme);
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
      const pic = terrainArt.obstacle(decorId);
      const dec = pic ? { drawSrc: pic.src, width: pic.w, height: pic.h } : this._resolveDecorDrawable(decorId, animFrame);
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
      if (!unit || unit.removed || (casterHidden && unit === ult.unit)) continue;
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
      // 칠한 영웅 그림이 있으면 걸을 때도 위·아래를 볼 때도 그 한 장을 쓴다(좌우만 뒤집는다)
      const battlerId = !isEnemy && unit.team === 'hero' ? unit.id : null;
      const painted = battlerId ? this._getBattlerArt(battlerId, spriteId, poseKey) : null;
      const useDirectionalFrame = !painted && (
        poseKey === 'walk' ||
        (poseKey === 'idle' && visibleHp > 0 && (walkDir === 'up' || (!isEnemy && walkDir === 'down'))));
      const resolved = painted || (useDirectionalFrame
        ? this._resolveSpriteFieldDrawable(spriteId, walkDir, poseKey === 'walk' ? safeInt(unit.walkFrame, 1) : 1)
        : this._resolveSpriteBattleDrawable(spriteId, poseKey));
      // 위나 아래를 보는 칠한 영웅은 마지막으로 본 좌우 쪽을 그대로 본다
      this._paintedSide ||= new WeakMap();
      if (painted && (walkDir === 'left' || walkDir === 'right')) this._paintedSide.set(unit, walkDir);
      const drawFacing = painted && (walkDir === 'up' || walkDir === 'down')
        ? (this._paintedSide.get(unit) || 'right')
        : walkDir;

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
        battlerId: painted ? battlerId : null,
        painted: Boolean(painted),
        posed: Boolean(painted?.posed),
        facing: walkDir,
        drawFacing,
        gx,
        gy,
        sortY: gy * BATTLE_CELL_H + (visibleHp <= 0 ? 5 : 20),
      });
    }

    // 유닛 발을 가리는 지형 앞면은 같은 칸 유닛보다 살짝 뒤에 정렬해 나중에 그린다
    const terrainCells = battleEngine?.grid?.terrain instanceof Map ? battleEngine.grid.terrain : null;
    if (terrainCells) {
      for (const cell of terrainCells.values()) {
        renderItems.push({ kind: 'terrainFront', cell, sortY: cell.row * BATTLE_CELL_H + 22 });
      }
    }

    renderItems.sort((a, b) => a.sortY - b.sortY);
    const hpBars = [];

    // 4. Draw Y-sorted Obstacles and Battle Units
    for (const item of renderItems) {
      if (item.kind === 'terrainFront') {
        if (silhouette) continue;
        drawTerrainFront(ctx, item.cell, theme, safeTime, terrainArt);
        continue;
      }
      const centerX = BATTLE_ORIGIN_X + (item.gx + 0.5) * BATTLE_CELL_W;
      const lift = item.kind === 'unit' && terrainCells
        ? getTerrainLift(terrainCells.get(`${Math.round(item.gx)},${Math.round(item.gy)}`))
        : 0;
      const footY = BATTLE_ORIGIN_Y + (item.gy + 0.88) * BATTLE_CELL_H - lift;

      if (item.kind === 'obstacle') {
        if (typeof ctx.ellipse === 'function' && typeof ctx.beginPath === 'function') {
          ctx.fillStyle = 'rgba(4, 4, 12, 0.34)';
          ctx.beginPath();
          ctx.ellipse(centerX + 2, footY, Math.min(22, item.width * 0.48), 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (item.drawSrc && typeof ctx.drawImage === 'function') {
          const dx = snapHd(centerX - item.width * 0.5);
          const dy = snapHd(footY - item.height + 2);
          const src = silhouette ? getTintedSprite(item.drawSrc, item.width, item.height, silhouette) : item.drawSrc;
          ctx.drawImage(src || item.drawSrc, dx, dy, item.width, item.height);
        }
        continue;
      }

      const { unit, isEnemy, spriteId, poseKey, useDirectionalFrame, visibleHp, sheet, drawSrc, width, height, facing } = item;

      // 쓰러진 적은 빛으로 흩어져 사라진다(아군은 일으킬 수 있으므로 남는다)
      const defeatAlpha = getDefeatAlpha(unit);
      if (defeatAlpha <= 0.01) continue;

      // 발밑 그림자: 도약 중이면 옅고 좁아진다
      if (typeof ctx.ellipse === 'function' && typeof ctx.beginPath === 'function') {
        const airborne = Math.min(1, Math.max(0, -safeNum(unit.animOffsetY, 0) / 26));
        ctx.fillStyle = `rgba(4, 4, 14, ${((0.42 - airborne * 0.22) * defeatAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(centerX, footY - 0.5, Math.min(21, Math.max(10, width * 0.30)) * (1 - airborne * 0.3), 4.6 * (1 - airborne * 0.3), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 영창 중인 적의 오라: 저지 게이지가 깎일수록 흔들린다
      if (unit.casting && visibleHp > 0 && typeof ctx.ellipse === 'function') {
        const ratio = Math.max(0, Math.min(1, safeNum(unit.casting.poise, 0) / Math.max(1, safeNum(unit.casting.maxPoise, 1))));
        ctx.save();
        for (let k = 0; k < 3; k += 1) {
          const ph = (safeTime * 1.3 + k / 3) % 1;
          ctx.globalAlpha = (1 - ph) * (0.35 + ratio * 0.45);
          ctx.strokeStyle = k % 2 ? '#ff6a94' : '#ffc46a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(centerX, footY - ph * 34, 20 - ph * 7, 7 - ph * 2.4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Tactical 4-Way Facing Ring & Directional Arrowhead under alive units (makes front/side/back unmistakable!)
      if (visibleHp > 0 && battleEngine?.phase !== 'ANIMATING' && typeof ctx.beginPath === 'function' && typeof ctx.ellipse === 'function') {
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

      // Render motion afterimages during fast melee lunges / ultimates
      if (Array.isArray(unit.afterimages) && unit.afterimages.length > 0 && typeof ctx.drawImage === 'function') {
        for (const ghost of unit.afterimages) {
          const gPose = ghost.poseKey || 'attack';
          const gDir = ghost.facing || facing;
          const gPainted = item.battlerId ? this._getBattlerArt(item.battlerId, spriteId, gPose) : null;
          const gRes = gPainted || (gPose === 'walk'
            ? this._resolveSpriteFieldDrawable(spriteId, gDir, safeInt(ghost.walkFrame, 1))
            : this._resolveSpriteBattleDrawable(spriteId, gPose));
          if (!gRes?.drawSrc) continue;
          const gcx = BATTLE_ORIGIN_X + (safeNum(ghost.gx, item.gx) + 0.5) * BATTLE_CELL_W;
          const gfy = BATTLE_ORIGIN_Y + (safeNum(ghost.gy, item.gy) + 0.88) * BATTLE_CELL_H;
          const gdy = safeInt(gfy - gRes.height + 4 + safeNum(ghost.offsetY, 0), 0);
          const gFlip = (gPose !== 'walk' || gPainted) && (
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
        if (FLYING_SPRITES.has(getVariantBase(spriteId))) {
          idleBob = Math.sin(safeTime * 4.0 + idHash) * 2.2;
        } else if (SLIME_SPRITES.has(getVariantBase(spriteId))) {
          const jelly = Math.sin(safeTime * 5.2 + idHash) * 0.065;
          squashX = 1 + jelly;
          squashY = 1 - jelly;
        } else {
          idleBob = Math.sin(safeTime * 3.8 + idHash) > 0.55 ? -0.75 : 0;
        }
      }
      if (item.painted && poseKey === 'walk') {
        // 칠한 영웅은 걷는 그림이 없으므로 발을 떼듯 가볍게 튀며 미끄러진다
        idleBob = -Math.abs(Math.sin(safeTime * 15 + idHash)) * 2.2;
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
      const sideFacing = item.drawFacing || facing;
      const shouldFlip = !useDirectionalFrame && (
        (sideFacing === 'left' && sheet.battleFacing === 'right') ||
        (sideFacing === 'right' && sheet.battleFacing === 'left')
      );
      // 칠한 영웅 그림 한 장으로 자세를 보여 준다: 쓰러지면 뒤로 눕고, 공격은 앞으로, 맞으면 뒤로 기운다
      const fallen = item.painted && poseKey === 'down';
      const lean = item.painted && !item.posed && !fallen ? PAINTED_LEAN[poseKey] || 0 : 0;

      const paintSprite = (src) => {
        if (!src || typeof ctx.drawImage !== 'function') return;
        if ((fallen || lean) && typeof ctx.save === 'function' && typeof ctx.rotate === 'function') {
          const side = shouldFlip ? -1 : 1;
          ctx.save();
          if (fallen) {
            // 발을 축으로 뒤로 누워, 누운 몸이 제 칸 가운데, 땅 위에 오게 옮긴다(눕힌 몸의 두께는 그림의 폭이다)
            ctx.translate(snapHd(centerX + side * (drawH - 4) * 0.42), snapHd(footY - drawW * 0.38));
          } else {
            ctx.translate(snapHd(centerX + shakeJitter), snapHd(footY + 4 + yOffset));
          }
          if (shouldFlip) ctx.scale(-1, 1);
          ctx.rotate(fallen ? -1.38 : lean);
          ctx.drawImage(src, snapHd(-drawW * 0.5), snapHd(fallen ? -drawH + 4 : -drawH), drawW, drawH);
          ctx.restore();
          return;
        }
        if (shouldFlip && typeof ctx.save === 'function' && typeof ctx.scale === 'function') {
          ctx.save();
          ctx.translate(snapHd(centerX + shakeJitter), 0);
          ctx.scale(-1, 1);
          ctx.drawImage(src, snapHd(-drawW * 0.5), drawY, drawW, drawH);
          ctx.restore();
        } else {
          ctx.drawImage(src, drawX, drawY, drawW, drawH);
        }
      };
      ctx.globalAlpha = defeatAlpha;
      if (silhouette) {
        // 결정적 순간에는 모두가 빛을 등진 그림자가 된다
        paintSprite(getTintedSprite(drawSrc, width, height, silhouette) || drawSrc);
        ctx.globalAlpha = 1;
        continue;
      }
      paintSprite(drawSrc);
      // 명중 순간 실루엣이 하얗게 번쩍이고, 사라질 때는 빛으로 바랜다
      const flashA = Math.max(0, Math.min(1, safeNum(unit.flashTimer, 0) / 0.16)) * (battleEngine?.ultimate ? 0.55 : 0.92);
      const fadeA = defeatAlpha < 1 ? 0.75 : 0;
      const tintA = Math.max(flashA, fadeA);
      if (tintA > 0.02) {
        ctx.globalAlpha = tintA * defeatAlpha;
        paintSprite(getTintedSprite(drawSrc, width, height, fadeA > flashA ? '#ffe6b8' : '#ffffff'));
      } else if (fallen) {
        // 쓰러진 영웅은 어둡게 가라앉힌다(일으키면 돌아온다)
        ctx.globalAlpha = 0.42;
        paintSprite(getTintedSprite(drawSrc, width, height, '#231a2e'));
      }
      ctx.globalAlpha = 1;

      if (visibleHp <= 0 || (ult && unit.team === ult.unit.team)) continue;

      hpBars.push({ unit, isEnemy, visibleHp, centerX, barY: Math.max(BATTLE_ORIGIN_Y - 8, drawY - 4) });
    }

    // 4b. 체력·저지 게이지와 상태 배지는 앞줄 유닛에 가리지 않도록 마지막에 얹는다
    for (const bar of hpBars) {
      const { unit, isEnemy, visibleHp, centerX } = bar;
      const barY = safeInt(bar.barY, 0);
      const maxHp = Math.max(1, safeNum(unit.maxHp, 100));
      const hpRatio = Math.max(0, Math.min(1, visibleHp / maxHp));
      // 잔상 체력: 얼마나 깎였는지 잠깐 남겨 한 방의 무게를 보여 준다
      const prevLag = this._hpLag.get(unit);
      let lag = prevLag ? prevLag.value : hpRatio;
      const lagDt = prevLag ? Math.max(0, Math.min(0.1, safeTime - prevLag.time)) : 0;
      if (lag > hpRatio) lag = safeNum(unit.flashTimer, 0) > 0 ? lag : Math.max(hpRatio, lag - lagDt * 0.7);
      else lag = hpRatio;
      this._hpLag.set(unit, { value: lag, time: safeTime });

      const barW = unit.isBoss ? 46 : 34;
      const barX = safeInt(centerX - barW * 0.5, 0);
      ctx.fillStyle = PALETTE.outlineDark;
      ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
      ctx.fillStyle = '#1b1e30';
      ctx.fillRect(barX, barY, barW, 3);
      if (lag > hpRatio) {
        ctx.fillStyle = '#fff0b8';
        ctx.fillRect(barX, barY, Math.max(1, snapHd(barW * lag)), 3);
      }
      const hpCol = isEnemy ? PALETTE.hpEnemy : hpRatio <= 0.3 ? '#ffb02e' : PALETTE.hpGreen;
      ctx.fillStyle = hpCol;
      ctx.fillRect(barX, barY, Math.max(1, snapHd(barW * hpRatio)), 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(barX, barY, Math.max(1, snapHd(barW * hpRatio)), 0.5);

      if (unit.casting) {
        const poise = Math.max(0, Math.min(1, safeNum(unit.casting.poise, 0) / Math.max(1, safeNum(unit.casting.maxPoise, 1))));
        ctx.fillStyle = PALETTE.outlineDark;
        ctx.fillRect(barX - 1, barY + 3.5, barW + 2, 4);
        ctx.fillStyle = '#2a1530';
        ctx.fillRect(barX, barY + 4.5, barW, 2);
        ctx.fillStyle = Math.sin(safeTime * 10) > 0 ? '#ffd35c' : '#ff9a3c';
        ctx.fillRect(barX, barY + 4.5, Math.max(1, snapHd(barW * poise)), 2);
      }

      const statuses = Array.isArray(unit.statuses)
        ? unit.statuses
        : unit.statuses && typeof unit.statuses === 'object'
          ? Object.keys(unit.statuses).filter((k) => unit.statuses[k])
          : [];
      for (let i = 0; i < Math.min(5, statuses.length); i += 1) {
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

    // 5. Battle Particles & Banners
    if (ult) drawUltimateFront(ctx, ult);
    this.particles.render(ctx, 0, 0);
    this.particles.renderScreenOverlays(ctx);

    if (typeof ctx.restore === 'function') ctx.restore();
  }

  // ---------- 2x Nearest-Neighbor Display Blit ----------

  /**
   * 그림을 아주 작게(너비 smallW) 줄였다가 한 번 키워 둔다. 화면 크기로 늘려 그리면 흐린 배경이 된다.
   * 작을수록 더 흐리다. 한 번에 크게 키우면 네모 무늬가 남아 두 번에 나눈다.
   */
  _getSoftBackdrop(src, smallW = 48) {
    if (this._softBackdrop?.src === src && this._softBackdrop.smallW === smallW) return this._softBackdrop.surface;
    const smallH = Math.round((smallW * 9) / 16);
    const mid = createSurface(192, 108);
    const small = createSurface(smallW, smallH);
    const out = createSurface(192, 108);
    const mctx = mid?.getContext?.('2d');
    const sctx = small?.getContext?.('2d');
    const octx = out?.getContext?.('2d');
    if (!mctx || !sctx || !octx) return null;
    try {
      for (const c of [mctx, sctx, octx]) c.imageSmoothingEnabled = true;
      mctx.drawImage(src, 0, 0, 192, 108);
      sctx.drawImage(mid, 0, 0, smallW, smallH);
      octx.drawImage(small, 0, 0, 192, 108);
    } catch {
      return null;
    }
    this._softBackdrop = { src, smallW, surface: out };
    return out;
  }

  /**
   * 넓은 화면에서 16:9 게임 화면 양옆을 채운다.
   * soft에 너비(예: 48, 96)를 주면 그만큼 줄였다 키운 흐린 그림을 비율을 지켜 깐다. 주지 않으면 그대로 늘린다.
   */
  drawWidescreenBackdrop(bgDrawable = null, { soft = 0 } = {}) {
    if (!this.displayCtx || this.uiOffsetX <= 0) return;
    const ctx = this.displayCtx;
    const dw = this.displayWidth;
    const dh = this.displayHeight;
    const ox = this.uiOffsetX;

    ctx.fillStyle = '#120a09';
    ctx.fillRect(0, 0, dw, dh);

    if (bgDrawable && typeof ctx.drawImage === 'function') {
      try {
        const blurred = soft > 0 ? this._getSoftBackdrop(bgDrawable, soft) : null;
        if (blurred) {
          // 비율을 지킨 채 화면 너비에 맞추고 위아래를 잘라 낸다
          const h = (dw * 108) / 192;
          const smoothing = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(blurred, 0, (dh - h) / 2, dw, h);
          ctx.imageSmoothingEnabled = smoothing;
        } else {
          ctx.drawImage(bgDrawable, 0, 0, dw, dh);
        }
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
      // 늘리면 나무와 울타리가 옆으로 퍼져 보인다. 장면이 이어져 보이도록 타이틀보다 덜 흐리게 깐다
      this.drawWidescreenBackdrop(this._getBattleBackdrop(this._lastBattleTheme), { soft: 96 });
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
