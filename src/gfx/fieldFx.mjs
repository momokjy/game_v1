/**
 * v8 필드 입체 연출.
 * 원화 시트와 구운 타일(dist/assets.bundle.js)은 그대로 두고, 타일이 만나는 경계·벽 구조·그림자·빛을
 * 런타임에서 덧그린다. 좌표는 640×360 가상 픽셀이고, 여기서 만드는 조각은 2배(HD) 해상도로 캐시한다.
 */
import { TILE_SIZE } from '../core/constants.mjs';
import { createSurface, getSurfaceEpoch } from './surface.mjs';

const TAU = Math.PI * 2;
const HD = 2;
const TP = TILE_SIZE * HD; // 타일 한 칸의 실제 픽셀 수(64)

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** 8방향 이웃 비트. 상하좌우 다음에 대각선 순서. */
export const EDGE = Object.freeze({ N: 1, E: 2, S: 4, W: 8, NE: 16, SE: 32, SW: 64, NW: 128 });

// ---------------------------------------------------------------------------
// 공통 도구
// ---------------------------------------------------------------------------

export function hash2(x, y, k = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

/** 부드러운 2차원 값 노이즈(0~1). */
function noise2(x, y, seed = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

function hexRamp(...hex) {
  return hex.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
}

/** 밝기 t(0 어두움~1 밝음)를 팔레트 단계로 끊는다. 격자 디더링으로 도트 질감을 낸다. */
function pick(ramp, t, x, y, dither = 0.55) {
  const n = ramp.length - 1;
  const idx = Math.round(clamp01(t) * n + (BAYER4[(y & 3) * 4 + (x & 3)] - 0.5) * dither);
  return ramp[idx < 0 ? 0 : idx > n ? n : idx];
}

const surfaceCache = new Map();
let cacheEpoch = -1;

function cached(key, make) {
  const epoch = getSurfaceEpoch();
  if (epoch !== cacheEpoch) {
    surfaceCache.clear();
    cacheEpoch = epoch;
  }
  let hit = surfaceCache.get(key);
  if (!hit) {
    hit = make();
    surfaceCache.set(key, hit);
  }
  return hit;
}

/** fn(x, y) → [r,g,b,(a)] 또는 null. 픽셀 하나하나를 칠한 조각을 만든다. */
function paintSurface(w, h, fn) {
  const surface = createSurface(w, h);
  const ctx = surface?.getContext?.('2d');
  if (!ctx || typeof ctx.createImageData !== 'function' || typeof ctx.putImageData !== 'function') return surface;
  const img = ctx.createImageData(w, h);
  const data = img?.data;
  if (!data) return surface;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = fn(x, y);
      if (!c) continue;
      const i = (y * w + x) * 4;
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return surface;
}

// ---------------------------------------------------------------------------
// 1. 유기적 타일 경계
// ---------------------------------------------------------------------------

function smoothMax(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

/** 타일 가장자리를 따라 흔들리는 깊이. 칸의 양 끝에서는 흔들림이 0이라 옆 칸과 이어진다. */
function edgeWobble(t, seed, amp, blade) {
  const window = Math.sin(clamp01(t / TP) * Math.PI);
  const wave = (noise2(t / 11, 3.7, seed) - 0.5) * 2 * amp * window;
  const tuft = blade > 0 ? Math.pow(hash2(Math.floor(t / 3), 5, seed + 31), 2) * blade : 0;
  return wave + tuft;
}

/** 이웃 재질이 (px,py)까지 얼마나 파고들었는지. 양수면 덮인다. */
function encroach(px, py, mask, opt, seed) {
  const { depth, amp, blade } = opt;
  let v = -99;
  const add = (d) => {
    v = v === -99 ? d : smoothMax(v, d, 18);
  };
  if (mask & EDGE.N) add(depth + edgeWobble(px, seed, amp, blade) - py);
  if (mask & EDGE.S) add(depth * 0.8 + edgeWobble(px, seed + 7, amp, blade) - (TP - 1 - py));
  if (mask & EDGE.W) add(depth * 0.9 + edgeWobble(py, seed + 13, amp, blade * 0.5) - px);
  if (mask & EDGE.E) add(depth * 0.9 + edgeWobble(py, seed + 19, amp, blade * 0.5) - (TP - 1 - px));
  const corner = (bit, a, b, cx, cy) => {
    if (!(mask & bit) || (mask & a) || (mask & b)) return;
    const dist = Math.hypot(px - cx, py - cy);
    add(depth * 0.95 + (noise2(px / 6, py / 6, seed + 41) - 0.5) * amp - dist);
  };
  corner(EDGE.NE, EDGE.N, EDGE.E, TP, 0);
  corner(EDGE.SE, EDGE.S, EDGE.E, TP, TP);
  corner(EDGE.SW, EDGE.S, EDGE.W, 0, TP);
  corner(EDGE.NW, EDGE.N, EDGE.W, 0, 0);
  return v;
}

const EDGE_STYLES = Object.freeze({
  // 흙길·돌길 위로 넘어오는 풀
  grass: { depth: 8, amp: 5, blade: 5, lip: [34, 84, 30, 190], light: [150, 214, 88, 130], drop: [46, 28, 8], dropLen: 4 },
  // 포장석 위로는 살짝만
  grassThin: { depth: 4, amp: 4, blade: 5, lip: [34, 84, 30, 190], light: [150, 214, 88, 120], drop: [30, 22, 14], dropLen: 3 },
  // 돌길 가장자리에 흩어진 흙
  dirtThin: { depth: 4, amp: 5, blade: 0, lip: [116, 84, 46, 90], light: null, drop: null, dropLen: 0 },
  // 물가: 흙턱 + 물에 비친 그늘
  shore: { depth: 7, amp: 5, blade: 2, lip: [120, 84, 44, 255], light: null, drop: [8, 22, 54], dropLen: 9, bank: 5 },
});

/**
 * 이웃 재질 그림(drawable)을 물결치는 가장자리 모양으로 오려 낸 조각.
 * @param {string} styleId EDGE_STYLES 이름
 * @param {number} mask 이웃 비트(EDGE)
 */
export function getEdgeOverlay(styleId, drawable, sourceKey, mask, variant) {
  const style = EDGE_STYLES[styleId];
  if (!style || !mask || !drawable) return null;
  return cached(`edge:${styleId}:${sourceKey}:${mask}:${variant}`, () => {
    const seed = variant * 53 + 11;
    const clip = paintSurface(TP, TP, (x, y) => (encroach(x, y, mask, style, seed) > 0 ? [255, 255, 255, 255] : null));
    const out = createSurface(TP, TP);
    const ctx = out?.getContext?.('2d');
    if (!ctx || typeof ctx.drawImage !== 'function') return out;
    ctx.drawImage(drawable, 0, 0, TP, TP);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(clip, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    const trim = paintSurface(TP, TP, (x, y) => {
      const v = encroach(x, y, mask, style, seed);
      if (v > 0) {
        if (style.bank && v < 1.6) return [214, 182, 118, 255];
        if (v < 1.6) return style.lip;
        if (style.light && v < 3.4 && ((x * 3 + y * 5) & 3) < 2) return style.light;
        return null;
      }
      if (style.bank && v > -style.bank) {
        const t = -v / style.bank;
        return pick(BANK_RAMP, 1 - t * 0.9, x, y);
      }
      if (style.drop) {
        const from = style.bank || 0;
        const t = (-v - from) / style.dropLen;
        if (t < 1) return [...style.drop, Math.round(110 * (1 - t))];
      }
      return null;
    });
    ctx.drawImage(trim, 0, 0);
    return out;
  });
}

/** 색을 덮어 채도를 낮춘 타일(잿빛 유적의 풀밭). */
export function getMutedTile(drawable, key, color) {
  return cached(`muted:${key}:${color}`, () => {
    const out = createSurface(TP, TP);
    const ctx = out?.getContext?.('2d');
    if (!ctx || typeof ctx.drawImage !== 'function') return out;
    ctx.drawImage(drawable, 0, 0, TP, TP);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, TP, TP);
    return out;
  });
}

const BANK_RAMP = hexRamp('#4a3219', '#6b4a26', '#8d6535', '#b08449');

/** 물가의 흰 거품. 세 장을 번갈아 보여 주면 잔물결처럼 움직인다. */
export function getShoreFoam(mask, variant, frame) {
  if (!mask) return null;
  return cached(`foam:${mask}:${variant}:${frame}`, () => {
    const style = EDGE_STYLES.shore;
    const seed = variant * 53 + 11;
    const shift = style.bank + 2.4 + frame * 1.2;
    return paintSurface(TP, TP, (x, y) => {
      const v = encroach(x, y, mask, style, seed);
      const d = Math.abs(v + shift);
      if (d > 0.9) return null;
      const gap = noise2(x / 7 + frame * 0.6, y / 7, seed + 5);
      return gap > 0.42 ? [206, 240, 255, 170 - frame * 34] : null;
    });
  });
}

// ---------------------------------------------------------------------------
// 2. 던전 벽: 앞면과 윗면을 나눈다
// ---------------------------------------------------------------------------

const WALL_THEMES = Object.freeze({
  ruins: {
    face: hexRamp('#191a26', '#292b3b', '#3b3e52', '#51556b', '#6b7087', '#8b90a4', '#b0b4c2'),
    top: hexRamp('#0f1019', '#161824', '#1f2130', '#292c3d', '#34384b'),
    rim: '#8d92a8',
    rimDark: '#0a0b12',
    moss: hexRamp('#24401f', '#356029', '#528638', '#79ac4c'),
  },
  sanctum: {
    face: hexRamp('#150b1e', '#23132f', '#341d43', '#482a59', '#5f3a71', '#7d5090', '#a273b0'),
    top: hexRamp('#09050f', '#100919', '#180e24', '#211331', '#2b1a3e'),
    rim: '#85588f',
    rimDark: '#060309',
    moss: null,
  },
});

/** 벽돌 세 단과 갓돌이 있는 벽 앞면. tx를 함께 써서 옆 칸과 벽돌이 이어진다. */
export function getWallFace(theme, tx, ty) {
  const pal = WALL_THEMES[theme] || WALL_THEMES.ruins;
  const vx = tx & 3;
  const vy = ty & 1;
  return cached(`wface:${theme}:${vx}:${vy}`, () =>
    paintSurface(TP, TP, (x, y) => {
      const gx = vx * TP + x;
      // 갓돌
      if (y < 11) {
        const seam = gx % 40 < 1.5;
        let t = y < 2 ? 0.98 : y > 8 ? 0.5 : 0.8;
        t += (noise2(gx / 5, y / 4, 3 + vy) - 0.5) * 0.14;
        return pick(pal.face, seam ? 0.35 : t, x, y);
      }
      if (y < 14) return pal.face[0];
      const row = Math.floor((y - 14) / 17);
      const ly = (y - 14) % 17;
      const off = row % 2 === 0 ? 0 : 16;
      const bx = (gx + off) % 256;
      const brick = Math.floor(bx / 32);
      const lx = bx % 32;
      if (ly >= 15 || lx >= 30) return pal.face[0];
      const tone = hash2(brick, row + vy * 5, 17);
      let t = 0.36 + tone * 0.2 + (noise2(gx / 4, y / 4, 9) - 0.5) * 0.16;
      if (ly < 2 || lx < 2) t += 0.17;
      else if (ly > 12 || lx > 27) t -= 0.15;
      if (tone > 0.86 && Math.abs(lx - 15 - (ly - 7) * 0.8) < 1) t -= 0.3; // 금 간 벽돌
      t -= Math.pow((y - 14) / 50, 2) * 0.16; // 발치로 갈수록 어둡게
      if (pal.moss) {
        const m = noise2(gx / 9, y / 7, 71) + (y - 30) / 110;
        if (m > 0.86) return pick(pal.moss, 0.25 + tone * 0.4 + (ly < 2 ? 0.3 : 0), x, y);
      }
      return pick(pal.face, t, x, y);
    }));
}

/** 벽 윗면: 시선이 바닥으로 가도록 어둡고 잔잔하게. */
export function getWallTop(theme, tx, ty) {
  const pal = WALL_THEMES[theme] || WALL_THEMES.ruins;
  const vx = tx & 3;
  const vy = ty & 3;
  return cached(`wtop:${theme}:${vx}:${vy}`, () =>
    paintSurface(TP, TP, (x, y) => {
      const gx = vx * TP + x;
      const gy = vy * TP + y;
      let f1 = 1e9;
      let f2 = 1e9;
      let id = 0;
      const size = 32;
      const cx = Math.floor(gx / size);
      const cy = Math.floor(gy / size);
      for (let j = -1; j <= 1; j += 1) {
        for (let i = -1; i <= 1; i += 1) {
          const wx = ((cx + i) % 8 + 8) % 8;
          const wy = ((cy + j) % 8 + 8) % 8;
          const qx = (cx + i + 0.2 + hash2(wx, wy, 1) * 0.6) * size;
          const qy = (cy + j + 0.2 + hash2(wx, wy, 2) * 0.6) * size;
          const d = Math.hypot(gx - qx, (gy - qy) * 1.25);
          if (d < f1) {
            f2 = f1;
            f1 = d;
            id = hash2(wx, wy, 3);
          } else if (d < f2) {
            f2 = d;
          }
        }
      }
      const crack = f2 - f1;
      if (crack < 2) return pal.top[0];
      return pick(pal.top, 0.3 + id * 0.42 + (crack < 4.5 ? 0.16 : 0), x, y, 0.4);
    }));
}

/** 벽 윗면·앞면이 통로와 맞닿는 변에 빛나는 모서리와 그늘을 넣는다. */
export function drawWallRims(ctx, theme, sx, sy, { isFace, open }) {
  const pal = WALL_THEMES[theme] || WALL_THEMES.ruins;
  const S = TILE_SIZE;
  if (isFace) {
    if (open & EDGE.W) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(sx, sy + 5.5, 1, S - 5.5);
    }
    if (open & EDGE.E) {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(sx + S - 3, sy + 5.5, 3, S - 5.5);
    }
    if (open & EDGE.N) {
      ctx.fillStyle = pal.rim;
      ctx.fillRect(sx, sy, S, 1);
    }
    return;
  }
  if (open & EDGE.N) {
    ctx.fillStyle = pal.rim;
    ctx.fillRect(sx, sy, S, 2);
    ctx.fillStyle = pal.rimDark;
    ctx.fillRect(sx, sy + 2, S, 1);
  }
  if (open & EDGE.W) {
    ctx.fillStyle = pal.rim;
    ctx.fillRect(sx, sy, 2, S);
    ctx.fillStyle = pal.rimDark;
    ctx.fillRect(sx + 2, sy, 1, S);
  }
  if (open & EDGE.E) {
    ctx.fillStyle = pal.rim;
    ctx.fillRect(sx + S - 2, sy, 2, S);
    ctx.fillStyle = pal.rimDark;
    ctx.fillRect(sx + S - 3, sy, 1, S);
  }
}

/** 성소 벽에 드문드문 새겨진 붉은 문양. */
export function drawWallSigil(ctx, sx, sy, time, phase) {
  const glow = 0.5 + 0.3 * Math.sin(time * 1.8 + phase);
  const cx = sx + TILE_SIZE / 2;
  const cy = sy + 19;
  ctx.fillStyle = `rgba(255, 62, 98, ${(glow * 0.9).toFixed(3)})`;
  ctx.fillRect(cx - 0.5, cy - 7, 1, 14);
  ctx.fillRect(cx - 4, cy - 2.5, 8, 1);
  ctx.fillRect(cx - 2.5, cy + 2, 5, 1);
  ctx.fillRect(cx - 6, cy - 5, 1, 3);
  ctx.fillRect(cx + 5, cy - 5, 1, 3);
  ctx.fillStyle = `rgba(255, 190, 200, ${glow.toFixed(3)})`;
  ctx.fillRect(cx - 0.5, cy - 3, 1, 2);
}

/** 벽·건물 아래로 번지는 접지 그늘. */
export function drawContactShadow(ctx, sx, sy, { north, west, northWest }) {
  const S = TILE_SIZE;
  if (north) {
    const bands = [[0, 3, 0.36], [3, 3, 0.25], [6, 3, 0.15], [9, 3, 0.07]];
    for (const [off, h, a] of bands) {
      ctx.fillStyle = `rgba(8, 8, 22, ${a})`;
      ctx.fillRect(sx, sy + off, S, h);
    }
  }
  if (west) {
    const top = north ? 12 : northWest ? 0 : 3;
    const bands = [[0, 2, 0.28], [2, 2, 0.16], [4, 2, 0.07]];
    for (const [off, w, a] of bands) {
      ctx.fillStyle = `rgba(8, 8, 22, ${a})`;
      ctx.fillRect(sx + off, sy + top, w, S - top);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. 카펫·바위 능선
// ---------------------------------------------------------------------------

const CARPET_THEMES = Object.freeze({
  carpet_red: { base: hexRamp('#4c0b1c', '#6b1126', '#8a1a32', '#a42a40'), gold: hexRamp('#7d5420', '#c08c3a', '#f0cd74') },
  carpet_blue: { base: hexRamp('#12204a', '#1a3068', '#284688', '#3c62a8'), gold: hexRamp('#7d5420', '#c08c3a', '#f0cd74') },
});

/** 칸마다 테두리가 있던 카펫을 한 장으로 잇는다. mask는 카펫이 끝나는 방향. */
export function getCarpet(id, mask, tx, ty) {
  const pal = CARPET_THEMES[id];
  if (!pal) return null;
  const vx = tx & 1;
  const vy = ty & 1;
  return cached(`carpet:${id}:${mask}:${vx}:${vy}`, () =>
    paintSurface(TP, TP, (x, y) => {
      let d = 99;
      if (mask & EDGE.N) d = Math.min(d, y);
      if (mask & EDGE.S) d = Math.min(d, TP - 1 - y);
      if (mask & EDGE.W) d = Math.min(d, x);
      if (mask & EDGE.E) d = Math.min(d, TP - 1 - x);
      if (mask & EDGE.NW) d = Math.min(d, Math.max(x, y));
      if (mask & EDGE.NE) d = Math.min(d, Math.max(TP - 1 - x, y));
      if (mask & EDGE.SW) d = Math.min(d, Math.max(x, TP - 1 - y));
      if (mask & EDGE.SE) d = Math.min(d, Math.max(TP - 1 - x, TP - 1 - y));
      if (d < 2) return pal.base[0];
      if (d >= 5 && d < 8) return pick(pal.gold, d < 6 ? 0.95 : d < 7 ? 0.55 : 0.1, x, y, 0.2);
      if (d >= 10 && d < 11) return pal.gold[0];
      // 두 칸마다 반복되는 마름모 무늬
      const gx = (vx * TP + x) % 64 - 32;
      const gy = (vy * TP + y) % 64 - 32;
      const diamond = Math.abs(gx) + Math.abs(gy);
      let t = 0.46;
      if (d > 11) {
        if (diamond < 4) return pal.gold[1];
        if (Math.abs(diamond - 12) < 1.2) t = 0.86;
        else if (Math.abs(diamond - 30) < 1) t = 0.74;
        else if (diamond < 11) t = 0.6;
      }
      if ((x + y * 2) % 5 === 0) t -= 0.1; // 직물 결
      return pick(pal.base, t, x, y, 0.35);
    }));
}

const ROCK_RAMP = hexRamp('#2b2320', '#443831', '#615146', '#82705f', '#a5937c', '#c8b89c', '#e4d8bc');

function rockHeight(gx, gy, px, py, mask) {
  let best = 0;
  const size = 24;
  const cx = Math.floor(gx / size);
  const cy = Math.floor(gy / size);
  for (let j = -1; j <= 1; j += 1) {
    for (let i = -1; i <= 1; i += 1) {
      const a = cx + i;
      const b = cy + j;
      const r = size * (0.62 + hash2(a, b, 5) * 0.34);
      const d = Math.hypot(gx - (a + 0.25 + hash2(a, b, 6) * 0.5) * size, gy - (b + 0.25 + hash2(a, b, 7) * 0.5) * size) / r;
      const dome = (1 - d * d) * (0.65 + hash2(a, b, 8) * 0.35);
      if (dome > best) best = dome;
    }
  }
  const edge = -encroach(px, py, mask, { depth: 5, amp: 6, blade: 0 }, 23);
  const fall = mask ? clamp01(edge / 11) : 1;
  return best * Math.sqrt(fall);
}

/** 격자로 늘어서던 절벽 칸을 이어진 바위 능선으로. mask는 능선이 끝나는 방향. */
export function getRockRidge(mask, tx, ty) {
  return cached(`rock:${mask}:${tx}:${ty}`, () =>
    paintSurface(TP, TP, (x, y) => {
      const gx = tx * TP + x;
      const gy = ty * TP + y;
      const h = rockHeight(gx, gy, x, y, mask);
      if (h < 0.1) return h > 0.03 ? [24, 18, 12, 120] : null;
      const dx = rockHeight(gx + 1, gy, x + 1, y, mask) - h;
      const dy = rockHeight(gx, gy + 1, x, y + 1, mask) - h;
      let t = 0.46 + (dx * 0.8 + dy * 1.15) * 5.4 + (noise2(gx / 3, gy / 3, 12) - 0.5) * 0.16;
      if (h < 0.17) t = Math.min(t, 0.12);
      return pick(ROCK_RAMP, t, x, y);
    }));
}

// ---------------------------------------------------------------------------
// 4. 절차 생성 소품(원화가 없는 것만): 기둥·화로·덤불·가시덩굴
// ---------------------------------------------------------------------------

const PILLAR_RAMPS = Object.freeze({
  ruins: hexRamp('#232533', '#393d50', '#545a70', '#737990', '#979db0', '#bdc1cc', '#dfe0e2'),
  sanctum: hexRamp('#1a1022', '#2c1c39', '#432c54', '#5e4072', '#7f5b93', '#a681b4', '#cfb0d6'),
});

/** 홈이 파인 돌기둥. variant 2는 중간에서 부러져 있다. */
export function getPillar(theme, variant) {
  const ramp = PILLAR_RAMPS[theme] || PILLAR_RAMPS.ruins;
  const W = 72;
  const H = 128;
  const surface = cached(`pillar:${theme}:${variant}`, () =>
    paintSurface(W, H, (x, y) => {
      const c = x - W / 2 + 0.5;
      const broken = variant === 2;
      const breakY = 62 + Math.round((noise2(x / 5, 1, 44) - 0.5) * 18);
      const inBox = (half, y0, y1) => Math.abs(c) <= half && y >= y0 && y < y1;
      const round = (half) => 1 - Math.pow(Math.abs(c + half * 0.25) / (half * 1.25), 2);
      const grain = (noise2(x / 4, y / 5, 8 + variant) - 0.5) * 0.16;
      // 주춧돌
      if (inBox(29, 112, 126)) return pick(ramp, (y < 114 ? 0.86 : 0.44) + grain - (c > 18 ? 0.16 : 0), x, y);
      if (inBox(25, 104, 112)) return pick(ramp, (y < 106 ? 0.8 : 0.3) + round(25) * 0.22 + grain, x, y);
      if (broken && y < breakY) return null;
      // 머리
      if (!broken) {
        if (inBox(29, 6, 18)) return pick(ramp, (y < 8 ? 0.98 : 0.58) + grain - (c > 18 ? 0.16 : 0), x, y);
        if (inBox(25, 18, 25)) return pick(ramp, 0.22 + round(25) * 0.3 + grain, x, y);
      }
      // 기둥 몸통
      if (Math.abs(c) <= 20 && y < 104) {
        if (broken && y < breakY + 3) return pick(ramp, 0.92, x, y);
        const flute = Math.abs(((x + 2) % 8) - 4) / 4;
        let t = 0.14 + round(20) * 0.55 + (flute - 0.5) * 0.16 + grain;
        if (!broken && y < 32) t -= 0.2;
        const crack = variant === 1 && Math.abs(c - (noise2(y / 7, 2, 60) - 0.5) * 22) < 0.9 && y > 46 && y < 92;
        if (crack) t = 0.05;
        if (theme === 'ruins' && noise2(x / 6, y / 6, 90 + variant) + (y - 70) / 120 > 0.94) {
          return pick(WALL_THEMES.ruins.moss, 0.3 + round(20) * 0.5, x, y);
        }
        return pick(ramp, t, x, y);
      }
      return null;
    }));
  return { drawSrc: surface, width: W / HD, height: H / HD };
}

const IRON_RAMP = hexRamp('#17151c', '#2b2833', '#45414f', '#6a6574', '#9a94a0');
const FIRE_RAMPS = Object.freeze({
  ruins: hexRamp('#a82a12', '#e2591a', '#ff9a2e', '#ffd25e', '#fff6cf'),
  sanctum: hexRamp('#6d0f38', '#b41c48', '#f0475a', '#ff9a78', '#fff0dc'),
});

/** 쇠 화로와 네 장짜리 불꽃. */
export function getBrazier(theme, frame) {
  const fire = FIRE_RAMPS[theme] || FIRE_RAMPS.ruins;
  const W = 64;
  const H = 88;
  const surface = cached(`brazier:${theme}:${frame}`, () =>
    paintSurface(W, H, (x, y) => {
      const c = x - W / 2 + 0.5;
      // 불꽃: 아래는 넓고 위로 갈수록 흔들리며 가늘어진다
      if (y < 50) {
        const up = (50 - y) / 50;
        const sway = (noise2(y / 9 + frame * 1.7, frame, 21) - 0.5) * 18 * up;
        const width = 19 * Math.pow(1 - up, 0.75) * (0.8 + noise2(y / 6 - frame * 2.1, 4, 22) * 0.45);
        const d = Math.abs(c - sway) / Math.max(0.5, width);
        if (d < 1 && up < 0.96) return pick(fire, (1 - d) * 1.25 - up * 0.42, x, y);
      }
      // 그릇
      if (y >= 44 && y < 62) {
        const half = 24 - Math.pow((y - 44) / 18, 2) * 12;
        if (Math.abs(c) <= half) {
          if (y < 47) return pick(IRON_RAMP, 0.9 - Math.abs(c) / 60, x, y);
          return pick(IRON_RAMP, 0.5 - c / 60 - (y - 47) / 50, x, y);
        }
      }
      // 다리
      if (y >= 60 && y < 84) {
        const spread = 5 + (y - 60) * 0.62;
        if (Math.abs(Math.abs(c) - spread) < 2.2) return pick(IRON_RAMP, c < 0 ? 0.6 : 0.3, x, y);
        if (Math.abs(c) < 2.2 && y < 80) return pick(IRON_RAMP, 0.42, x, y);
      }
      return null;
    }));
  return { drawSrc: surface, width: W / HD, height: H / HD };
}

const LEAF_RAMP = hexRamp('#143718', '#1f5424', '#31752f', '#4d9a3c', '#74bf4e', '#a3dd6a');

/** 잎 뭉치가 보이는 덤불. */
export function getBush(variant) {
  const W = 72;
  const H = 60;
  const surface = cached(`bush:${variant}`, () => {
    const clumps = [];
    for (let i = 0; i < 8; i += 1) {
      const a = hash2(i, variant, 1);
      clumps.push({
        x: 14 + (i % 4) * 14.5 + a * 5,
        y: (i < 4 ? 26 : 39) + hash2(i, variant, 2) * 6,
        r: 11.5 + hash2(i, variant, 3) * 4,
      });
    }
    return paintSurface(W, H, (x, y) => {
      let top = -1;
      let light = 0;
      for (const b of clumps) {
        const nx = (x - b.x) / b.r;
        const ny = (y - b.y) / b.r;
        const rag = (hash2(Math.floor(x / 2), Math.floor(y / 2), 7) - 0.5) * 0.3;
        const d = nx * nx + ny * ny + rag;
        if (d < 1) {
          const z = Math.sqrt(1 - Math.max(0, d)) + b.y / 60;
          if (z > top) {
            top = z;
            light = -nx * 0.34 - ny * 0.5 + 0.48;
          }
        }
      }
      if (top < 0 || y > 55) return null;
      const leaf = hash2(Math.floor((x + y) / 3), Math.floor((x - y) / 3), 9);
      if (variant % 2 === 1 && leaf > 0.965) return [236, 92, 108];
      return pick(LEAF_RAMP, light + (leaf - 0.5) * 0.26 - (y > 46 ? 0.16 : 0), x, y);
    });
  });
  return { drawSrc: surface, width: W / HD, height: H / HD };
}

/** 벽에 걸린 횃불. 바탕 판 없이 쇠고리와 불꽃만 그린다. */
export function getWallTorch(theme, frame) {
  const fire = FIRE_RAMPS[theme] || FIRE_RAMPS.ruins;
  const W = 32;
  const H = 56;
  const surface = cached(`wtorch:${theme}:${frame}`, () =>
    paintSurface(W, H, (x, y) => {
      const c = x - W / 2 + 0.5;
      if (y < 30) {
        const up = (30 - y) / 30;
        const sway = (noise2(y / 7 + frame * 1.9, frame, 27) - 0.5) * 10 * up;
        const width = 8.5 * Math.pow(1 - up, 0.6) * (0.8 + noise2(y / 4 - frame * 1.7, 6, 28) * 0.4);
        const d = Math.abs(c - sway) / Math.max(0.5, width);
        if (d < 1 && up < 0.97) return pick(fire, (1 - d) * 1.3 - up * 0.4, x, y);
      }
      if (y >= 27 && y < 31 && Math.abs(c) < 7) return pick(IRON_RAMP, y < 29 ? 0.85 : 0.45, x, y);
      if (y >= 31 && y < 48 && Math.abs(c) < 4.5 - (y - 31) * 0.14) return c < 0 ? [126, 84, 48] : [84, 52, 30];
      if (y >= 37 && y < 40 && Math.abs(c) < 8) return pick(IRON_RAMP, 0.7, x, y);
      return null;
    }));
  return { drawSrc: surface, width: W / HD, height: H / HD };
}

/** 지붕돌을 얹은 석등. 안에서 은은한 빛이 샌다. */
export function getStoneLantern(theme) {
  const ramp = PILLAR_RAMPS[theme] || PILLAR_RAMPS.ruins;
  const W = 56;
  const H = 104;
  const surface = cached(`lantern:${theme}`, () =>
    paintSurface(W, H, (x, y) => {
      const c = x - W / 2 + 0.5;
      const ac = Math.abs(c);
      const grain = (noise2(x / 4, y / 4, 51) - 0.5) * 0.18;
      const side = -c / 60;
      if (y >= 2 && y < 8 && ac < 3.5) return pick(ramp, 0.7 + side, x, y);
      if (y >= 8 && y < 24) {
        // 처마가 살짝 들린 지붕돌
        const half = 5 + Math.pow((y - 8) / 16, 1.5) * 20;
        if (ac < half) return pick(ramp, (y < 11 ? 0.95 : 0.66 - (y - 8) / 40) + side + grain, x, y);
      }
      if (y >= 24 && y < 28 && ac < 24) return pick(ramp, 0.16, x, y);
      if (y >= 28 && y < 48 && ac < 14) {
        const inWindow = ac < 8 && y >= 31 && y < 45;
        if (inWindow) {
          if (ac < 1) return ramp[1];
          const d = Math.hypot(c / 8, (y - 39) / 8);
          return pick(FIRE_RAMPS.ruins, 1.15 - d * 0.7, x, y);
        }
        return pick(ramp, 0.5 + side * 1.6 + grain, x, y);
      }
      if (y >= 48 && y < 54 && ac < 19) return pick(ramp, (y < 50 ? 0.88 : 0.4) + side + grain, x, y);
      if (y >= 54 && y < 88 && ac < 8) return pick(ramp, 0.52 + side * 3 + grain, x, y);
      if (y >= 88 && y < 94 && ac < 15) return pick(ramp, (y < 90 ? 0.85 : 0.42) + side + grain, x, y);
      if (y >= 94 && y < 102 && ac < 22) return pick(ramp, (y < 96 ? 0.8 : 0.36) + side + grain, x, y);
      return null;
    }));
  return { drawSrc: surface, width: W / HD, height: H / HD };
}

/** 푸른 꽃이 핀 달빛약초. frame에 따라 꽃술이 밝아진다. */
export function getMoonHerb(frame) {
  const W = 64;
  const H = 64;
  const surface = cached(`herb:${frame}`, () => {
    const leaves = [];
    for (let i = 0; i < 11; i += 1) {
      const a = -Math.PI * (0.08 + 0.84 * (i / 10));
      leaves.push({ a, len: 17 + hash2(i, 3, 1) * 13, w: 3.4 + hash2(i, 3, 2) * 1.6 });
    }
    const blooms = [{ x: 18, y: 24 }, { x: 33, y: 14 }, { x: 47, y: 25 }, { x: 27, y: 33 }, { x: 41, y: 37 }];
    return paintSurface(W, H, (x, y) => {
      for (const b of blooms) {
        const dx = x - b.x;
        const dy = y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < 1.8) return frame === 1 ? [255, 255, 236] : [255, 236, 158];
        const petal = 4.4 + Math.cos(Math.atan2(dy, dx) * 5) * 1.9;
        if (d < petal) return pick(BLOOM_RAMP, 1 - d / 9 + (dy < 0 ? 0.12 : -0.1), x, y, 0.3);
      }
      let out = null;
      for (const l of leaves) {
        const ox = x - 32;
        const oy = y - 56;
        const along = ox * Math.cos(l.a) + oy * Math.sin(l.a);
        const across = -ox * Math.sin(l.a) + oy * Math.cos(l.a);
        const t = along / l.len;
        if (t < 0 || t > 1) continue;
        const half = l.w * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12));
        if (Math.abs(across) < half) {
          out = pick(LEAF_RAMP, 0.36 + t * 0.4 - (across / half) * 0.22 * Math.sign(Math.cos(l.a) || 1), x, y);
          if (Math.abs(across) < 0.6) out = LEAF_RAMP[5];
        }
      }
      if (out) return out;
      for (const b of blooms) {
        // 꽃대
        const t = (y - b.y) / (54 - b.y);
        if (t > 0 && t < 1 && Math.abs(x - (b.x + (32 - b.x) * t)) < 0.9) return LEAF_RAMP[2];
      }
      return null;
    });
  });
  return { drawSrc: surface, width: W / HD, height: H / HD };
}

const BLOOM_RAMP = hexRamp('#2f5fb8', '#5a96e6', '#93c8ff', '#d4f0ff');

const VINE_RAMP = hexRamp('#12301c', '#1d4d28', '#2e7036', '#4a9646', '#78c05c');

/** 물길을 막은 가시덩굴. 줄기가 옆 칸으로 이어진다. */
export function getVineBarrier(tx, ty) {
  const vx = tx & 3;
  const vy = ty & 1;
  const surface = cached(`vine:${vx}:${vy}`, () =>
    paintSurface(TP, TP, (x, y) => {
      const gx = vx * TP + x;
      let out = null;
      for (let k = 0; k < 4; k += 1) {
        const phase = k * 1.9 + vy * 0.8;
        const cy = 12 + k * 14 + Math.sin(gx / 256 * TAU * (2 + (k % 2)) + phase) * 9;
        const d = y - cy;
        const thick = 4.6 - (k % 2);
        if (Math.abs(d) < thick) {
          out = pick(VINE_RAMP, 0.62 - d / thick * 0.42 + (Math.floor(gx / 5) % 3 === 0 ? -0.12 : 0), x, y);
        } else {
          const t = (gx + k * 9) % 21;
          const rise = thick + 5 - Math.abs(t - 4) * 2;
          if (t < 8 && d < 0 && -d < rise) out = [196, 214, 150];
        }
      }
      if (!out && hash2(Math.floor(gx / 9), Math.floor(y / 9), 33 + vy) > 0.9) {
        const r = Math.hypot((gx % 9) - 4, (y % 9) - 4);
        if (r < 3) out = r < 1.3 ? [255, 236, 150] : [214, 84, 132];
      }
      return out;
    }));
  return { drawSrc: surface, width: TILE_SIZE, height: TILE_SIZE };
}

// ---------------------------------------------------------------------------
// 5. 지면 소품·그림자·날씨
// ---------------------------------------------------------------------------

const FLOWER_TONES = ['#fff4d8', '#ffd45c', '#ff9db4', '#a8c8ff'];

/** 풀밭·숲 바닥에 흩어지는 작은 풀포기, 들꽃, 조약돌. 바람에 천천히 눕는다. */
export function drawMeadowDetail(ctx, theme, tx, ty, sx, sy, time) {
  const roll = hash2(tx, ty, 101);
  if (roll > 0.46) return;
  const ox = sx + 5 + hash2(tx, ty, 102) * 20;
  const oy = sy + 9 + hash2(tx, ty, 103) * 18;
  const sway = Math.sin(time * 1.7 + tx * 0.7 + ty * 0.4) * 1.1;
  if (theme === 'ruins') {
    ctx.fillStyle = 'rgba(16, 18, 14, 0.4)';
    ctx.fillRect(ox - 1, oy + 1.5, 6, 1.5);
    ctx.fillStyle = roll < 0.22 ? '#6f7388' : '#555a6e';
    ctx.fillRect(ox - 0.5, oy - 1.5, 4, 3);
    ctx.fillStyle = '#9498ab';
    ctx.fillRect(ox, oy - 1.5, 2.5, 1);
    return;
  }
  if (roll < 0.26) {
    // 풀포기
    const blades = [[-3, 4], [-1.5, 6.5], [0, 8], [1.5, 6], [3, 4.5]];
    for (const [bx, h] of blades) {
      ctx.fillStyle = '#23601f';
      ctx.fillRect(ox + bx, oy - h * 0.5, 1, h * 0.5);
      ctx.fillStyle = bx === 0 ? '#a0dc5c' : '#63b23c';
      ctx.fillRect(ox + bx + sway * (h / 8), oy - h, 1, h * 0.55);
    }
  } else if (roll < 0.38) {
    // 들꽃 두세 송이
    const tone = FLOWER_TONES[Math.floor(hash2(tx, ty, 104) * FLOWER_TONES.length)];
    for (let i = 0; i < 3; i += 1) {
      const fx = ox + (i - 1) * 4.5 + sway * 0.6;
      const fy = oy - 3 - hash2(tx + i, ty, 105) * 4;
      ctx.fillStyle = '#2c6e26';
      ctx.fillRect(ox + (i - 1) * 4.5 + 0.5, fy + 1.5, 0.5, 4);
      ctx.fillStyle = tone;
      ctx.fillRect(fx - 0.5, fy, 2, 1);
      ctx.fillRect(fx, fy - 0.5, 1, 2);
      ctx.fillStyle = '#e08a2c';
      ctx.fillRect(fx, fy, 1, 1);
    }
  } else if (theme === 'woods') {
    // 버섯
    ctx.fillStyle = '#e9dcc0';
    ctx.fillRect(ox, oy - 2, 1.5, 3);
    ctx.fillStyle = '#b8433c';
    ctx.fillRect(ox - 1.5, oy - 4, 4.5, 2);
    ctx.fillStyle = '#ffe9d6';
    ctx.fillRect(ox - 0.5, oy - 3.5, 1, 0.5);
    ctx.fillRect(ox + 1.5, oy - 3, 0.5, 0.5);
  } else {
    // 조약돌
    ctx.fillStyle = 'rgba(16, 34, 14, 0.4)';
    ctx.fillRect(ox - 0.5, oy + 1, 5, 1);
    ctx.fillStyle = '#8f8a7e';
    ctx.fillRect(ox, oy - 1, 4, 2);
    ctx.fillStyle = '#c4bfb0';
    ctx.fillRect(ox + 0.5, oy - 1, 2, 1);
  }
}

/** 수면에 반짝이는 햇살. */
export function drawWaterGlints(ctx, tx, ty, sx, sy, time) {
  for (let i = 0; i < 2; i += 1) {
    const phase = hash2(tx, ty, 120 + i) * TAU;
    const a = Math.sin(time * (1.1 + i * 0.5) + phase);
    if (a < 0.55) continue;
    const gx = sx + 3 + hash2(tx, ty, 130 + i) * 22 + Math.sin(time * 0.5 + phase) * 2;
    const gy = sy + 5 + hash2(tx, ty, 140 + i) * 22;
    ctx.fillStyle = `rgba(226, 248, 255, ${((a - 0.55) * 1.5).toFixed(3)})`;
    ctx.fillRect(gx, gy, 5, 0.5);
    ctx.fillRect(gx + 1.5, gy - 0.5, 2, 1.5);
  }
}

/** 발밑 타원 그림자. scale이 작을수록 높이 떠 보인다. */
export function drawGroundShadow(ctx, cx, cy, rx, ry, alpha = 0.3) {
  if (typeof ctx.ellipse !== 'function') {
    ctx.fillStyle = `rgba(8, 8, 20, ${alpha})`;
    ctx.fillRect(cx - rx, cy - ry * 0.5, rx * 2, ry);
    return;
  }
  ctx.fillStyle = `rgba(8, 8, 20, ${(alpha * 0.5).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = `rgba(8, 8, 20, ${(alpha * 0.7).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, TAU);
  ctx.fill();
}

function getCloudShadow(index) {
  return cached(`cloud:${index}`, () =>
    paintSurface(120, 64, (x, y) => {
      const nx = (x - 60) / 60;
      const ny = (y - 32) / 32;
      const fall = 1 - (nx * nx + ny * ny);
      if (fall <= 0) return null;
      const v = fall * 0.8 + (noise2(x / 17, y / 13, 200 + index) - 0.5) * 0.9 * Math.min(1, fall * 2.5);
      return v > 0.08 ? [10, 22, 48, Math.round(Math.min(1, (v - 0.08) * 2.4) * 62)] : null;
    }));
}

/** 들판을 천천히 지나는 구름 그림자와 가장자리 그늘. 작은 장에 모아 그린 뒤 한 번에 늘린다. */
export function drawCloudShadows(ctx, camX, camY, viewW, viewH, time, vignette = null) {
  const layer = getScreenLayer('clouds', viewW, viewH);
  if (!layer) return;
  const { lc, w: lw, h: lh } = layer;
  const spanX = viewW + 520;
  const spanY = viewH + 320;
  for (let i = 0; i < 4; i += 1) {
    const w = 300 + i * 46;
    const h = 150 + (i % 2) * 40;
    const wx = hash2(i, 1, 300) * spanX + time * (7 + i * 1.6) - camX;
    const wy = hash2(i, 2, 300) * spanY + time * 2.2 - camY;
    const x = (((wx % spanX) + spanX) % spanX) - 430;
    const y = (((wy % spanY) + spanY) % spanY) - 230;
    lc.drawImage(getCloudShadow(i % 3), x / DARK_SCALE, y / DARK_SCALE, w / DARK_SCALE, h / DARK_SCALE);
  }
  if (vignette) paintVignette(lc, lw, lh, vignette.rgb, vignette.alpha);
  blitLayer(ctx, layer, viewW, viewH);
}

/** 나뭇잎 사이로 비스듬히 내려오는 햇살. 위는 밝고 바닥에서 사라진다. */
function paintSunShafts(lc, viewW, viewH, time) {
  if (typeof lc.createLinearGradient !== 'function' || typeof lc.beginPath !== 'function') return;
  lc.save();
  lc.scale(1 / DARK_SCALE, 1 / DARK_SCALE);
  for (let i = 0; i < 5; i += 1) {
    const base = (i + 0.35) * (viewW / 4.6) + Math.sin(time * 0.32 + i * 1.7) * 16 - 60;
    const breathe = 0.6 + 0.4 * Math.sin(time * 0.55 + i * 2.1);
    const w = 22 + (i % 3) * 13;
    const grad = lc.createLinearGradient(base, 0, base + 80, viewH);
    grad.addColorStop(0, `rgba(196, 236, 140, ${(0.24 * breathe).toFixed(3)})`);
    grad.addColorStop(0.7, `rgba(170, 220, 130, ${(0.10 * breathe).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(160, 210, 130, 0)');
    lc.fillStyle = grad;
    lc.beginPath();
    lc.moveTo(base, 0);
    lc.lineTo(base + w, 0);
    lc.lineTo(base + w * 1.9 + 104, viewH);
    lc.lineTo(base + 84, viewH);
    lc.closePath();
    lc.fill();
  }
  lc.restore();
}

// ---------------------------------------------------------------------------
// 6. 어둠과 빛
// ---------------------------------------------------------------------------

const DARK_SCALE = 4; // 빛은 부드러워서 1/4 크기로 그려 늘려도 티가 나지 않는다
const screenLayers = new Map();

/** 화면 전체에 덮을 빛·그늘을 그리는 1/4 크기 장. 매번 지워서 돌려준다. */
function getScreenLayer(name, viewW, viewH) {
  const w = Math.max(1, Math.round(viewW / DARK_SCALE));
  const h = Math.max(1, Math.round(viewH / DARK_SCALE));
  const key = `${w}x${h}:${getSurfaceEpoch()}`;
  let layer = screenLayers.get(name);
  if (!layer || layer.key !== key) {
    const surface = createSurface(w, h);
    layer = { key, surface, lc: surface?.getContext?.('2d'), w, h };
    screenLayers.set(name, layer);
  }
  const { lc } = layer;
  if (!lc || typeof lc.createRadialGradient !== 'function' || typeof lc.clearRect !== 'function' || typeof lc.drawImage !== 'function') {
    return null;
  }
  lc.globalCompositeOperation = 'source-over';
  lc.imageSmoothingEnabled = true;
  lc.clearRect(0, 0, w, h);
  return layer;
}

function blitLayer(ctx, layer, viewW, viewH) {
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(layer.surface, 0, 0, viewW, viewH);
  ctx.imageSmoothingEnabled = prev;
}

/**
 * 화면을 어둠으로 덮고 광원 자리만 뚫는다. 횃불이 실제로 길을 밝히는 느낌을 만든다.
 * @param {{x:number,y:number,r:number,power?:number}[]} lights 화면 좌표(가상 px)
 * @param {{rgb:string, alpha:number}|null} [vignette] 화면 가장자리 그늘. 같은 장에 함께 그려 합성 횟수를 줄인다
 * @param {number|null} [shaftTime] 주면 비스듬한 햇살도 같은 장에 그린다
 * @returns {boolean} 그렸으면 true
 */
export function drawDarkness(ctx, viewW, viewH, color, lights, vignette = null, shaftTime = null) {
  const layer = getScreenLayer('dark', viewW, viewH);
  if (!layer) return false;
  const { lc: dc, w, h } = layer;
  dc.fillStyle = color;
  dc.fillRect(0, 0, w, h);
  dc.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const x = l.x / DARK_SCALE;
    const y = l.y / DARK_SCALE;
    const r = l.r / DARK_SCALE;
    if (x < -r || y < -r || x > w + r || y > h + r) continue;
    const p = l.power ?? 1;
    const grad = dc.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, `rgba(0,0,0,${(0.95 * p).toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(0,0,0,${(0.62 * p).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    dc.fillStyle = grad;
    dc.fillRect(x - r, y - r, r * 2, r * 2);
  }
  dc.globalCompositeOperation = 'source-over';
  if (shaftTime !== null) paintSunShafts(dc, viewW, viewH, shaftTime);
  if (vignette) paintVignette(dc, w, h, vignette.rgb, vignette.alpha);
  blitLayer(ctx, layer, viewW, viewH);
  return true;
}

/** 빛 색을 더한다(주변이 밝아지는 쪽). */
export function drawGlow(ctx, x, y, r, rgb, alpha) {
  if (typeof ctx.createRadialGradient !== 'function' || typeof ctx.save !== 'function') return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
  grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
  grad.addColorStop(0.4, `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** 화면 가장자리를 눌러 시선을 가운데로 모은다. */
function paintVignette(ctx, w, h, rgb, alpha) {
  const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.46, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  grad.addColorStop(0, `rgba(${rgb}, 0)`);
  grad.addColorStop(1, `rgba(${rgb}, ${alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------------------
// 7. 길잡이 표식
// ---------------------------------------------------------------------------

/** 클릭한 자리에 퍼지는 고리. */
export function drawMoveMarker(ctx, sx, sy, time, isEntity) {
  if (typeof ctx.ellipse !== 'function') return;
  const cx = sx + TILE_SIZE / 2;
  const cy = sy + TILE_SIZE * 0.72;
  const t = (time * 1.6) % 1;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = isEntity ? 'rgba(255, 216, 112, 0.95)' : 'rgba(196, 244, 255, 0.9)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 9, 4.5, 0, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1 - t;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 9 + t * 8, 4.5 + t * 4, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** 목표 지점 위에서 까딱이는 금빛 화살촉. */
export function drawGuideMarker(ctx, sx, sy, time, lift = 0) {
  const cx = sx + TILE_SIZE / 2;
  const bob = Math.round(Math.sin(time * 3.4) * 4) / 2;
  const y = sy - 8 - lift + bob;
  if (typeof ctx.ellipse === 'function') {
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.25 * Math.sin(time * 3.4);
    ctx.strokeStyle = '#ffd870';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, sy + TILE_SIZE * 0.78, 12, 5.5, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 6; i += 1) {
    const w = 11 - i * 2;
    ctx.fillStyle = '#4a2a0c';
    ctx.fillRect(cx - w / 2 - 1, y + i, w + 2, 2);
  }
  for (let i = 0; i < 5; i += 1) {
    const w = 11 - i * 2;
    ctx.fillStyle = i === 0 ? '#fff2b8' : '#ffc94a';
    ctx.fillRect(cx - w / 2, y + i, w, 1);
  }
}

/**
 * 목표가 화면 밖에 있을 때 주인공 둘레에서 그쪽을 가리키는 금빛 갈매기표.
 * 미니맵을 열지 않아도 어느 쪽으로 걸으면 되는지 보이게 한다.
 */
export function drawGuidePointer(ctx, cx, cy, angle, time) {
  const radius = 30 + Math.sin(time * 4) * 2;
  const x = cx + Math.cos(angle) * radius;
  const y = cy + Math.sin(angle) * radius;
  if (typeof ctx.translate !== 'function' || typeof ctx.rotate !== 'function' || typeof ctx.beginPath !== 'function') return;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.globalAlpha = 0.78 + 0.22 * Math.sin(time * 4);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -6);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fillStyle = '#4a2a0c';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#4a2a0c';
  ctx.stroke();
  ctx.fillStyle = '#ffc94a';
  ctx.fill();
  ctx.restore();
}

/** 새 이야기가 있는 주민 머리 위의 작은 말풍선. */
export function drawTalkBubble(ctx, cx, y, time) {
  const bob = Math.round(Math.sin(time * 2.6 + cx) * 2) / 2;
  const top = y - 12 + bob;
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(cx - 8, top + 1, 16, 8);
  ctx.fillRect(cx - 7, top, 14, 10);
  ctx.fillRect(cx - 2, top + 10, 3, 1.5);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(cx - 7, top + 1, 14, 8);
  ctx.fillRect(cx - 1.5, top + 9, 2, 1.5);
  const lit = Math.floor(time * 3) % 4;
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < lit ? '#c2562e' : '#cbb9a4';
    ctx.fillRect(cx - 5 + i * 4, top + 4, 2, 2);
  }
}
