/**
 * 원화를 그대로 두고, 불러온 그림을 실행 중에 다시 칠해 새 몬스터를 만든다.
 * 결과는 원본 그림별로 한 번만 계산해 둔다.
 *
 * hue    채도가 있는 부분의 색상을 이 각도로 바꾼다        shift  색상을 이만큼 돌린다
 * sat    채도 배율    light  밝기 배율    tint/amount  섞을 색과 정도    scale  크기 배율
 * detail 다시 칠한 뒤 덧그리는 무늬    keepSkin  살갗과 나무·가죽 색은 그대로 둔다(주민의 옷만 바꿀 때)
 * robe   머리 아래의 크림색·흰 천을 이 색으로 물들인다(흰 옷은 색상을 돌려도 그대로라서)
 */
import { createSurface } from './surface.mjs';

export const SPRITE_VARIANTS = Object.freeze({
  // 초원과 호수
  slime_moss: { base: 'slime_azure', hue: 105, sat: 0.85, light: 0.92 },
  slime_ember: { base: 'slime_azure', hue: 18, sat: 1.15, light: 1.02 },
  slime_gold: { base: 'slime_azure', hue: 46, sat: 1.1, light: 1.14, detail: 'sparkle' },
  slime_pudding: { base: 'slime_azure', hue: 338, sat: 0.72, light: 1.12 },
  lake_queen: { base: 'slime_king', hue: 285, sat: 0.8, light: 1.06, scale: 1.22 },
  wolf_frost: { base: 'wolf_wild', tint: [150, 206, 255], amount: 0.42, light: 1.18 },
  wolf_alpha: { base: 'wolf_wild', tint: [72, 20, 30], amount: 0.46, light: 0.82, scale: 1.24 },
  // 폐광
  goblin_miner: { base: 'goblin_raider', shift: -40, sat: 0.7, light: 0.95 },
  goblin_shaman: { base: 'goblin_raider', shift: 160, sat: 0.85 },
  mine_golem: { base: 'stone_gargoyle', tint: [176, 118, 60], amount: 0.5, light: 1.02, scale: 1.4 },
  crystal_shard: { base: 'abyssal_crystal', hue: 188, sat: 0.9, light: 1.16, scale: 0.78 },
  mimic: { base: 'chest_closed', detail: 'mimic', scale: 1.5 },
  // 숲과 늪
  bandit_archer: { base: 'bandit_scout', shift: 95, sat: 0.8, keepSkin: true },
  treant_bog: { base: 'treant_wild', shift: 70, sat: 0.7, light: 0.78 },
  cursed_sapling: { base: 'treant_wild', shift: 200, sat: 1.15, light: 1.18, scale: 0.74 },
  swamp_hag: { base: 'cult_mage', hue: 128, sat: 0.75, light: 0.9 },
  // 묘역과 성소
  skeleton_frost: { base: 'skeleton_knight', tint: [110, 180, 255], amount: 0.36, light: 1.08 },
  skeleton_king: { base: 'skeleton_knight', tint: [255, 188, 70], amount: 0.36, light: 1.0, scale: 1.42 },
  gargoyle_obsidian: { base: 'stone_gargoyle', tint: [46, 24, 84], amount: 0.58, light: 0.86, scale: 1.08 },
  cult_zealot: { base: 'cult_mage', hue: 358, sat: 1.1, light: 0.92 },
  // 시련의 탑
  shadow_knight: { base: 'kaien', tint: [34, 12, 70], amount: 0.74, light: 0.7, detail: 'ghostEyes' },
  shadow_archer: { base: 'raven', tint: [34, 12, 70], amount: 0.74, light: 0.7, detail: 'ghostEyes' },
  shadow_mage: { base: 'aira', tint: [34, 12, 70], amount: 0.74, light: 0.7, detail: 'ghostEyes' },
  // 주민: 같은 원화에 다른 옷을 입힌다
  folk_baker: { base: 'npc_merchant', shift: 215, sat: 0.9, light: 1.06, keepSkin: true },
  folk_innkeeper: { base: 'npc_merchant', shift: 150, sat: 0.85, keepSkin: true },
  folk_lupo: { base: 'npc_merchant', shift: 95, sat: 1.1, light: 0.82, keepSkin: true },
  // 사제·장로 원화는 남자라서, 젊은 여성 주민은 마리나 원화에 옷만 바꿔 입힌다
  folk_wife: { base: 'npc_merchant', hue: 352, sat: 1.3, light: 1.02, keepSkin: true },
  // 마르코의 어머니 몫. 얼굴은 art_extra/portraits/folk_mother.png이고, 옷은 그 적갈색 원피스에 맞춘다
  folk_mother: { base: 'npc_merchant', hue: 16, sat: 2.2, light: 0.86, keepSkin: true },
  folk_nun: { base: 'npc_merchant', hue: 230, sat: 0.3, light: 0.6, keepSkin: true },
  folk_scholar_lady: { base: 'npc_merchant', hue: 220, sat: 0.8, light: 0.72, keepSkin: true },
  folk_girl_green: { base: 'npc_girl', shift: 130, sat: 0.9, keepSkin: true },
  folk_girl_red: { base: 'npc_girl', shift: 250, sat: 1.05, keepSkin: true },
  // 뜨개질하는 할머니 몫. 얼굴은 art_extra/portraits/folk_granny.png이고, 옷은 그 연보라 숄에 맞춘다
  folk_granny: { base: 'npc_elder', hue: 275, sat: 0.5, light: 1.12, keepSkin: true, scale: 0.94 },
  folk_grandpa: { base: 'npc_elder', shift: 300, sat: 0.75, keepSkin: true },
  folk_keeper: { base: 'npc_elder', shift: 120, sat: 1.1, light: 0.9, keepSkin: true },
  // 사제 옷은 크림색이라 살갗처럼 남는다. robe로 머리 아래의 연한 천만 물들인다
  // 헬가 몫. 얼굴은 art_extra/portraits/folk_sister.png이고, 옷은 그 포도주색 드레스에 맞춘다
  folk_sister: { base: 'npc_priest', robe: [146, 46, 58], hue: 350, sat: 0.8, light: 0.9, keepSkin: true },
  folk_scholar: { base: 'npc_priest', robe: [96, 116, 178], shift: 90, sat: 0.8, light: 0.86, keepSkin: true },
  folk_pilgrim: { base: 'npc_priest', robe: [168, 136, 96], shift: 40, sat: 0.55, light: 0.78, keepSkin: true },
  folk_captain: { base: 'npc_guild', shift: 200, sat: 0.85, light: 0.96, keepSkin: true },
  folk_barkeep: { base: 'npc_guild', shift: 110, sat: 0.75, keepSkin: true },
  folk_sailor: { base: 'npc_smith', shift: 200, sat: 0.95, keepSkin: true },
  folk_dockhand: { base: 'npc_smith', shift: 120, sat: 0.7, light: 0.95, keepSkin: true },
  folk_apprentice: { base: 'npc_smith', shift: 40, sat: 1.05, light: 1.1, keepSkin: true, scale: 0.86 },
  folk_guard_red: { base: 'npc_guard', shift: 150, sat: 0.95, keepSkin: true },
  // 베르타 몫. 얼굴은 art_extra/portraits/folk_guard_lady.png이고, 초록 목도리가 필드 그림과 같다
  folk_guard_lady: { base: 'npc_guard', shift: -75, sat: 0.9, keepSkin: true },
  // 주정뱅이 시인 몫. 엘렌 이야기를 하는 사람이라 엘렌 원화를 쓰지 않는다
  folk_poet: { base: 'npc_priest', robe: [64, 112, 118], hue: 188, sat: 0.6, light: 0.88, keepSkin: true },
  folk_swordsman: { base: 'kaien', shift: 205, sat: 0.6, light: 0.92, keepSkin: true },
  folk_ranger: { base: 'aira', shift: 190, sat: 0.7, light: 0.95, keepSkin: true },
  folk_traveler: { base: 'raven', shift: 140, sat: 0.6, light: 1.08, keepSkin: true },
});

const cache = new WeakMap();

function rgbToHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 1e-6) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1) || 1);
  let h;
  if (max === r) h = ((g - b) / d + 6) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, Math.min(1, s), l];
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  return [r + m, g + m, b + m];
}

// robe가 물들이기 시작하는 높이(그림 높이에 대한 비율). 그 위는 머리라서 머리칼과 눈흰자를 건드리지 않는다
const ROBE_FROM = { portrait: 0.6, sprite: 0.37 };

/**
 * 크림색이나 흰 천. 살갗(색상 30도 아래, 색 차이가 큼)과 가른다.
 * 아주 밝은 픽셀은 HSL 채도가 부풀려지므로 채도 대신 가장 밝은 채널과 어두운 채널의 차이로 본다.
 */
function isPaleCloth(h, s, l) {
  const chroma = s * (1 - Math.abs(2 * l - 1));
  return l > 0.35 && (chroma < 0.16 || (h >= 28 && h <= 62 && chroma < 0.3));
}

/**
 * RGBA 배열을 제자리에서 다시 칠한다. 화면 없이도 시험할 수 있도록 따로 둔다.
 * robe를 쓰려면 그림 너비와 초상(portrait)인지 서 있는 그림(sprite)인지를 함께 넘긴다.
 */
export function recolorPixels(data, v, width = 0, part = 'sprite') {
  const tint = v.tint ? v.tint.map((c) => c / 255) : null;
  const robe = v.robe && width > 0 ? v.robe.map((c) => c / 255) : null;
  const robeStart = robe ? Math.floor((data.length / 4 / width) * (ROBE_FROM[part] ?? ROBE_FROM.sprite)) * width * 4 : Infinity;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    let [h, s, l] = rgbToHsl(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
    if (i >= robeStart && isPaleCloth(h, s, l)) {
      // 밝기에 비례해 물들여 주름과 테두리의 명암을 남긴다
      const k = 0.18 + l * 0.95;
      for (let n = 0; n < 3; n += 1) data[i + n] = Math.max(0, Math.min(255, Math.round(robe[n] * k * 255)));
      continue;
    }
    if (v.keepSkin && h >= 8 && h <= 48 && l > 0.2) continue;
    if (s > 0.1) {
      if (v.hue !== undefined) h = v.hue;
      if (v.shift) h += v.shift;
    }
    s = Math.max(0, Math.min(1, s * (v.sat ?? 1)));
    const lit = Math.max(0, Math.min(1, l * (v.light ?? 1)));
    let rgb = hslToRgb(h, s, lit);
    if (tint) {
      // 윤곽선은 어둡게 남기고 밝은 면일수록 색을 강하게 먹인다
      const k = v.amount ?? 0.5;
      rgb = rgb.map((c, n) => c * (1 - k) + tint[n] * (0.35 + lit * 1.3) * k);
    }
    for (let n = 0; n < 3; n += 1) data[i + n] = Math.max(0, Math.min(255, Math.round(rgb[n] * 255)));
  }
  return data;
}

const DETAILS = {
  sparkle(ctx, w, h) {
    ctx.fillStyle = '#ffffff';
    for (const [u, v, s] of [[0.3, 0.42, 3], [0.66, 0.36, 2], [0.52, 0.66, 2]]) {
      const x = Math.round(w * u);
      const y = Math.round(h * v);
      ctx.fillRect(x - s, y, s * 2 + 1, 1);
      ctx.fillRect(x, y - s, 1, s * 2 + 1);
    }
  },
  ghostEyes(ctx, w, h, data) {
    // 얼굴 높이에서 가장 밝았던 자리에 붉은 눈빛을 남긴다
    const y = Math.round(h * 0.34);
    let sum = 0;
    let n = 0;
    for (let x = 0; x < w; x += 1) {
      if (data[(y * w + x) * 4 + 3] > 0) {
        sum += x;
        n += 1;
      }
    }
    if (n === 0) return;
    const cx = Math.round(sum / n);
    ctx.fillStyle = '#ff3a5c';
    ctx.fillRect(cx - 5, y, 3, 2);
    ctx.fillRect(cx + 3, y, 3, 2);
    ctx.fillStyle = '#ffd0da';
    ctx.fillRect(cx - 4, y, 1, 1);
    ctx.fillRect(cx + 4, y, 1, 1);
  },
  mimic(ctx, w, h) {
    // 뚜껑 틈이 입이 된다
    const y = Math.round(h * 0.48);
    const x0 = Math.round(w * 0.14);
    const x1 = Math.round(w * 0.86);
    ctx.fillStyle = '#1a0610';
    ctx.fillRect(x0, y - 3, x1 - x0, 12);
    ctx.fillStyle = '#b02040';
    ctx.fillRect(x0 + 8, y + 3, x1 - x0 - 16, 5);
    ctx.fillStyle = '#fff6dc';
    for (let x = x0 + 1; x < x1 - 4; x += 7) {
      for (let k = 0; k < 4; k += 1) {
        ctx.fillRect(x + k * 0.5, y - 3 + k, 5 - k, 1);
        ctx.fillRect(x + 3 + k * 0.5, y + 8 - k, 5 - k, 1);
      }
    }
    for (const u of [0.32, 0.64]) {
      const ex = Math.round(w * u);
      ctx.fillStyle = '#1a0610';
      ctx.fillRect(ex - 1, y - 14, 10, 8);
      ctx.fillStyle = '#ffe14a';
      ctx.fillRect(ex, y - 13, 8, 6);
      ctx.fillStyle = '#c01030';
      ctx.fillRect(ex + 3, y - 13, 2, 6);
    }
  },
};

/** 원본 그림을 다시 칠한 판. 아직 그릴 수 없으면 원본을 돌려준다. part는 'portrait' 또는 'sprite'. */
export function getVariantImage(src, variantId, part = 'sprite') {
  const spec = SPRITE_VARIANTS[variantId];
  if (!spec || !src || typeof src !== 'object') return src;
  let byId = cache.get(src);
  if (!byId) {
    byId = new Map();
    cache.set(src, byId);
  }
  const key = `${variantId}:${part}`;
  if (byId.has(key)) return byId.get(key);
  const w = Math.max(1, Math.round(src.naturalWidth || src.width || 0));
  const h = Math.max(1, Math.round(src.naturalHeight || src.height || 0));
  const surface = createSurface(w, h);
  const ctx = surface?.getContext?.('2d');
  let result = src;
  if (ctx && typeof ctx.getImageData === 'function') {
    try {
      ctx.drawImage(src, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      recolorPixels(img.data, spec, w, part);
      ctx.putImageData(img, 0, 0);
      DETAILS[spec.detail]?.(ctx, w, h, img.data);
      result = surface;
    } catch {
      result = src;
    }
  }
  byId.set(key, result);
  return result;
}

export function getVariantBase(spriteId) {
  return SPRITE_VARIANTS[spriteId]?.base || spriteId;
}

/**
 * 투명하지 않은 부분의 테두리. 읽을 수 없으면 그림 전체를 돌려준다.
 * bodyH는 머리 위로 가늘게 솟은 것(창끝, 지팡이 끝, 왕관 뾰족이)을 제외한 몸의 키다:
 * 가장 넓은 줄의 15%보다 좁은 줄은 위에서부터 건너뛴다.
 */
function findFigure(src) {
  const w = Math.max(1, Math.round(src.naturalWidth || src.width || 1));
  const h = Math.max(1, Math.round(src.naturalHeight || src.height || 1));
  const whole = { x: 0, y: 0, w, h, srcH: h, bodyH: h };
  const ctx = createSurface(w, h)?.getContext?.('2d');
  if (typeof ctx?.getImageData !== 'function') return whole;
  try {
    ctx.drawImage(src, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    let [x0, y0, x1, y1] = [w, h, -1, -1];
    const rows = new Array(h).fill(0);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (data[(y * w + x) * 4 + 3] < 24) continue;
        rows[y] += 1;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 < x0) return whole;
    const wide = Math.max(...rows) * 0.15;
    let top = y0;
    while (top < y1 && rows[top] < wide) top += 1;
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, srcH: h, bodyH: y1 - top + 1 };
  } catch {
    return whole;
  }
}

const figures = new WeakMap();
function figureOf(src) {
  if (!figures.has(src)) figures.set(src, findFigure(src));
  return figures.get(src);
}

/**
 * 새로 그린 큰 몬스터 그림을 지금 모습(look)과 같은 키와 발 위치로 줄인다.
 * 자세 그림(pose)은 선 그림(stand)과 같은 비율로 줄여, 자세가 바뀌어도 몸집이 변하지 않는다.
 * byBody면 머리 위로 든 창·지팡이를 빼고 몸의 키끼리 맞춘다(전투 영웅 그림).
 */
export function fitMonsterArt(pose, stand, look, density, flip = false, byBody = false) {
  const now = figureOf(look.drawSrc);
  const base = figureOf(stand);
  const fig = figureOf(pose);
  const unit = look.height / now.srcH; // 지금 그림 1픽셀의 화면 크기
  const [nowH, baseH] = byBody ? [now.bodyH, base.bodyH] : [now.h, base.h];
  const scale = ((nowH * unit) / baseH) * (base.srcH / fig.srcH);
  const foot = (now.srcH - now.y - now.h) * unit;
  const width = Math.max(1, Math.round(fig.w * scale));
  const tall = Math.max(1, Math.round(fig.h * scale));
  const height = Math.max(1, Math.round(tall + foot));
  const surface = createSurface(width * density, height * density);
  const ctx = surface?.getContext?.('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (flip) {
    ctx.translate(width * density, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(pose, fig.x, fig.y, fig.w, fig.h, 0, 0, width * density, tall * density);
  return { drawSrc: surface, width, height };
}
