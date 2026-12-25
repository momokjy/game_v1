/**
 * 전투 지형·장애물 그림 (art_extra/terrain/).
 * 그림이 있으면 battlefieldFx 와 렌더러가 칸 위에 얹고, 없으면 지금처럼 코드로 그린다.
 * 크기는 모두 640×360 가상 픽셀 기준이다.
 */
import { createSurface } from './surface.mjs';

/** 장소별 지형 묶음. 칸마다 고지대·엄폐물·물웅덩이·수풀 네 조각이 있다. */
export const TERRAIN_SETS = Object.freeze(['road', 'woods', 'ruins', 'sanctum']);
export const TERRAIN_PIECES = Object.freeze(['high', 'cover', 'water', 'grass']);
/** 모든 장소가 같이 쓰는 조각. */
export const HAZARD_ART_IDS = Object.freeze(['ember', 'thorn']);
export const OBSTACLE_ART_IDS = Object.freeze(['rock', 'bush', 'pillar_base', 'tree_trunk', 'crate', 'barrel']);
export const TERRAIN_ART_IDS = Object.freeze([
  ...TERRAIN_SETS.flatMap((set) => TERRAIN_PIECES.map((piece) => `${set}_${piece}`)),
  ...HAZARD_ART_IDS,
  ...OBSTACLE_ART_IDS,
]);

/**
 * 전투 장소(battleEngine.backdrop)마다 쓰는 지형 묶음.
 * 은월 호수의 바닥은 회색 돌이라 풀밭인 가도보다 유적 조각이 어울린다.
 * 시련의 탑은 바닥이 밝은 대리석이라, 검은 돌로 된 성소 조각보다 밝은 회색 돌인 유적 조각이 어울린다.
 */
export const TERRAIN_SET_BY_BACKDROP = Object.freeze({
  field: 'road',
  road: 'road',
  lake: 'ruins',
  woods: 'woods',
  swamp: 'woods',
  ruins: 'ruins',
  mine: 'ruins',
  crypt: 'ruins',
  sanctum: 'sanctum',
  tower: 'ruins',
});

export function getTerrainSet(backdrop, theme) {
  return TERRAIN_SET_BY_BACKDROP[backdrop] || (TERRAIN_SETS.includes(theme) ? theme : 'road');
}

/** 지형 종류(grid.terrain 의 type) → 그림 조각. 마법진(sigil)은 빛나는 선이라 코드로 그린다. */
export const PIECE_FOR_TYPE = Object.freeze({
  high: 'high',
  cover: 'cover',
  water: 'water',
  thicket: 'grass',
  ember: 'ember',
  thorn: 'thorn',
});

/**
 * 칸(48×38)에 얹는 크기.
 *  w / h      그릴 폭 또는 높이. 다른 쪽은 그림 비율을 따른다
 *  ratio      그림이 이보다 납작하면(가로:세로가 크면) 세로로 늘려 이 비율에 가깝게 한다
 *  maxStretch 세로로 늘리는 한도. 그림이 상하지 않을 만큼만 늘린다
 *  maxH       이보다 높으면 통째로 줄인다 (엄폐물이 인물을 너무 가리지 않게)
 *  drop       칸 아래 변에서 얼마나 내려 그릴지
 *  front      인물 앞에 다시 그리는 아랫부분의 비율 (수풀·가시덤불이 발을 가린다)
 */
export const PIECE_FIT = Object.freeze({
  high: Object.freeze({ w: 52, ratio: 1.3, maxStretch: 1.35, drop: 2 }),
  cover: Object.freeze({ w: 50, maxH: 26, drop: 1 }),
  water: Object.freeze({ w: 50, ratio: 1.4, maxStretch: 1.45, drop: 0 }),
  grass: Object.freeze({ w: 54, ratio: 1.55, maxStretch: 1.2, drop: 1, front: 0.45 }),
  ember: Object.freeze({ w: 52, ratio: 1.45, maxStretch: 1.3, drop: 0 }),
  thorn: Object.freeze({ w: 52, ratio: 1.6, maxStretch: 1.2, drop: 1, front: 0.45 }),
});

/** 장애물은 지금 그림(32×32)보다 조금 크게, 바닥에 발을 딛게 그린다. */
export const OBSTACLE_FIT = Object.freeze({
  rock: Object.freeze({ w: 38 }),
  bush: Object.freeze({ w: 42 }),
  pillar_base: Object.freeze({ h: 46 }),
  tree_trunk: Object.freeze({ w: 46 }),
  crate: Object.freeze({ w: 34 }),
  barrel: Object.freeze({ h: 36 }),
});

/**
 * 조각 위에 덮는 색. 가도의 수풀은 풀밭 바닥과 색이 비슷해 조금 어둡고 진한 풀색을 덮는다.
 * (canvas 의 filter 는 오래된 사파리에 없어서, 어디서나 되는 source-atop 칠하기를 쓴다)
 */
export const PIECE_TONE = Object.freeze({
  road_grass: 'rgba(18, 52, 14, 0.30)',
});

/** 수풀 밑에 까는 그늘. 바닥과 구별되게 한다. */
export const GRASS_SHADE = 'rgba(14, 40, 12, 0.42)';

const half = (v) => Math.round(v * 2) / 2;

/** 그림의 원래 크기(natW×natH)와 맞춤 규칙으로 그릴 크기(가상 px)를 정한다. */
export function fitPieceSize(fit, natW, natH) {
  if (!fit || !(natW > 0) || !(natH > 0)) return null;
  const aspect = natW / natH;
  let w;
  let h;
  if (fit.h && !fit.w) {
    h = fit.h;
    w = h * aspect;
  } else {
    w = fit.w;
    h = w / aspect;
  }
  if (fit.ratio && aspect > fit.ratio) h = Math.min(w / fit.ratio, h * (fit.maxStretch || 1));
  if (fit.maxH && h > fit.maxH) {
    w *= fit.maxH / h;
    h = fit.maxH;
  }
  return { w: Math.max(1, half(w)), h: Math.max(1, half(h)) };
}

const scaledCache = new WeakMap();

/**
 * 그림을 그릴 크기(가상 px × assetScale)로 한 번만 줄여 둔다.
 * 게임 화면은 점 그림이 번지지 않게 부드럽게 늘이기를 꺼 두었으므로, 붓 그림은 미리 부드럽게 줄여 1:1로 그린다.
 * 그림이 아직 다 불러와지지 않았거나 그릴 판을 만들 수 없으면 null.
 */
export function getScaledPiece(img, id, fit, assetScale = 2) {
  if (!img || !fit) return null;
  const natW = img.naturalWidth || img.width || 0;
  const natH = img.naturalHeight || img.height || 0;
  if (img.complete === false || !(natW > 0) || !(natH > 0)) return null;
  const size = fitPieceSize(fit, natW, natH);
  if (!size) return null;
  const scale = Math.max(1, assetScale || 1);
  const pw = Math.max(1, Math.round(size.w * scale));
  const ph = Math.max(1, Math.round(size.h * scale));
  const tone = PIECE_TONE[id] || '';
  const key = `${pw}x${ph}:${tone}`;
  let byKey = scaledCache.get(img);
  if (!byKey) {
    byKey = new Map();
    scaledCache.set(img, byKey);
  }
  if (byKey.has(key)) return byKey.get(key);

  // 반씩 줄여 가며 계단 없이 줄인다
  let src = img;
  let sw = natW;
  let sh = natH;
  while (sw / 2 >= pw && sh / 2 >= ph) {
    const nw = Math.max(1, Math.round(sw / 2));
    const nh = Math.max(1, Math.round(sh / 2));
    const step = createSurface(nw, nh);
    const sctx = step?.getContext?.('2d');
    if (!sctx || typeof sctx.drawImage !== 'function') break;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(src, 0, 0, nw, nh);
    src = step;
    sw = nw;
    sh = nh;
  }
  const out = createSurface(pw, ph);
  const octx = out?.getContext?.('2d');
  if (!octx || typeof octx.drawImage !== 'function') {
    byKey.set(key, null);
    return null;
  }
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(src, 0, 0, pw, ph);
  if (tone) {
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = tone;
    octx.fillRect(0, 0, pw, ph);
    octx.globalCompositeOperation = 'source-over';
  }
  const piece = { src: out, w: size.w, h: size.h, fit };
  byKey.set(key, piece);
  return piece;
}

/**
 * 렌더러가 한 장면에서 쓰는 지형 그림 찾기.
 * loadImage(id) 는 art_extra/terrain 의 그림(Image)을 돌려준다. 없으면 null.
 */
export function createTerrainArt(loadImage, backdrop, theme, assetScale = 2) {
  const set = getTerrainSet(backdrop, theme);
  const get = (id, fit) => {
    if (!fit) return null;
    const img = loadImage(id);
    return img ? getScaledPiece(img, id, fit, assetScale) : null;
  };
  return {
    set,
    /** 지형 칸의 조각. 그림이 없으면 null (코드로 그린다) */
    piece(type) {
      const key = PIECE_FOR_TYPE[type];
      if (!key) return null;
      const id = HAZARD_ART_IDS.includes(key) ? key : `${set}_${key}`;
      return get(id, PIECE_FIT[key]);
    },
    /** 장애물 그림. 그림이 없으면 null (지금 그림을 쓴다) */
    obstacle(decorId) {
      return OBSTACLE_ART_IDS.includes(decorId) ? get(decorId, OBSTACLE_FIT[decorId]) : null;
    },
  };
}
