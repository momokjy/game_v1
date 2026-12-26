/**
 * v8 전장 입체 연출.
 * 원화 배경(assets/battle_*.png)은 그대로 두고, 그 위에 얹는 지형·발판·피격 섬광만 런타임에서 그린다.
 * 좌표는 모두 640×360 가상 픽셀 기준이며 0.5px 단위가 실제 1픽셀이다.
 */
import {
  BATTLE_COLS,
  BATTLE_ROWS,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
} from '../core/constants.mjs';
import { createSurface } from './surface.mjs';
import { GRASS_SHADE } from './terrainArt.mjs';

const TAU = Math.PI * 2;

/** 고지대 위 유닛이 떠 보이는 높이(가상 px). */
export const HIGH_GROUND_LIFT = 5;

const THEME_STONE = Object.freeze({
  road: { top: '#8fa657', lip: '#c6d98a', face: '#7a5b3a', faceDark: '#4f3823', seam: '#5f452c' },
  woods: { top: '#6f9a52', lip: '#b4dc86', face: '#5e4a30', faceDark: '#38291a', seam: '#473723' },
  ruins: { top: '#8c8d97', lip: '#d5d7e0', face: '#5d5f6c', faceDark: '#373845', seam: '#474956' },
  sanctum: { top: '#6b5872', lip: '#d8a9c4', face: '#46344f', faceDark: '#261a2e', seam: '#34263c' },
});

function hash2(x, y, k = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function cellRect(col, row) {
  return {
    x: BATTLE_ORIGIN_X + col * BATTLE_CELL_W,
    y: BATTLE_ORIGIN_Y + row * BATTLE_CELL_H,
    w: BATTLE_CELL_W,
    h: BATTLE_CELL_H,
  };
}

/** 네모 칸이 아니라 물웅덩이·그을음처럼 보이도록 가장자리를 둥글고 불규칙하게 훑는다. */
function forBlobRows(rect, col, row, pad, fn) {
  const { x, y, w, h } = rect;
  const y0 = y + pad;
  const rows = Math.floor(h - pad * 2);
  for (let i = 0; i < rows; i += 1) {
    const t = (i + 0.5) / rows * 2 - 1;
    const round = 1 - Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 3.2)));
    const jag = (hash2(col, row, (i >> 1) + 200) - 0.5) * 3;
    const jag2 = (hash2(col, row, (i >> 1) + 300) - 0.5) * 3;
    const left = x + pad + round * w * 0.42 + jag + 1.5;
    const right = x + w - pad - round * w * 0.42 + jag2 - 1.5;
    if (right > left) fn(Math.round(left * 2) / 2, y0 + i, Math.round((right - left) * 2) / 2, i, rows);
  }
}

/**
 * 원화 바닥 위에 얹는 얇은 전술 발판.
 * 칸마다 빛 받는 윗변과 그늘진 아랫변을 넣고, 전장 전체에 앞턱 두께를 준다.
 */
export function drawBattleFloor(ctx, theme) {
  const pal = THEME_STONE[theme] || THEME_STONE.road;
  const gridW = BATTLE_COLS * BATTLE_CELL_W;
  const gridH = BATTLE_ROWS * BATTLE_CELL_H;

  for (let r = 0; r < BATTLE_ROWS; r += 1) {
    for (let c = 0; c < BATTLE_COLS; c += 1) {
      const { x, y, w, h } = cellRect(c, r);
      ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255, 246, 220, 0.055)' : 'rgba(6, 8, 18, 0.10)';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255, 244, 210, 0.16)';
      ctx.fillRect(x + 1, y + 1, w - 2, 0.5);
      ctx.fillRect(x + 1, y + 1, 0.5, h - 2);
      ctx.fillStyle = 'rgba(6, 6, 14, 0.30)';
      ctx.fillRect(x + 1, y + h - 1, w - 1, 1);
      ctx.fillRect(x + w - 1, y + 1, 1, h - 1);
    }
  }

  // 앞턱(두께): 전장이 평면 그림이 아니라 올라선 판으로 보이게 한다
  const fy = BATTLE_ORIGIN_Y + gridH;
  ctx.fillStyle = pal.faceDark;
  ctx.fillRect(BATTLE_ORIGIN_X - 2, fy + 2, gridW + 4, 5);
  ctx.fillStyle = pal.face;
  ctx.fillRect(BATTLE_ORIGIN_X - 2, fy + 2, gridW + 4, 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(BATTLE_ORIGIN_X, fy + 7, gridW, 2);
}

function drawHighGround(ctx, rect, theme, col, row) {
  const pal = THEME_STONE[theme] || THEME_STONE.road;
  const { x, y, w, h } = rect;
  const face = HIGH_GROUND_LIFT + 4;
  const topH = h - face;
  const top = y - 1;
  // 땅에 떨어지는 그림자
  ctx.fillStyle = 'rgba(4, 4, 12, 0.40)';
  ctx.fillRect(x + 4, y + h - 3, w - 2, 5);
  ctx.fillRect(x + w - 1, y + 6, 3, h - 5);
  // 외곽선
  ctx.fillStyle = '#15121c';
  ctx.fillRect(x + 1, top, w - 2, h + 1);
  // 앞면: 벽돌 두 단
  ctx.fillStyle = pal.faceDark;
  ctx.fillRect(x + 2, top + topH, w - 4, face);
  for (let r = 0; r < 2; r += 1) {
    const by = top + topH + 0.5 + r * (face / 2);
    for (let i = -1; i < 5; i += 1) {
      const bx = x + 2 + i * 11 + (r % 2) * 5.5;
      const l = Math.max(x + 2, bx);
      const rr = Math.min(x + w - 2, bx + 10);
      if (rr <= l) continue;
      ctx.fillStyle = hash2(col * 3 + i, row, r) > 0.45 ? pal.face : pal.seam;
      ctx.fillRect(l, by, rr - l, face / 2 - 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(l, by, rr - l, 0.5);
    }
  }
  // 윗면
  ctx.fillStyle = pal.top;
  ctx.fillRect(x + 2, top + 1, w - 4, topH - 1);
  for (let i = 0; i < 16; i += 1) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(20, 16, 30, 0.14)';
    ctx.fillRect(
      x + 4 + hash2(col, row, i + 10) * (w - 14),
      top + 3 + hash2(col, row, i + 20) * (topH - 7),
      2 + hash2(col, row, i + 30) * 5,
      1,
    );
  }
  // 빛 받는 모서리
  ctx.fillStyle = pal.lip;
  ctx.fillRect(x + 2, top + 1, w - 4, 1);
  ctx.fillRect(x + 2, top + topH - 1, w - 4, 1.5);
  ctx.fillRect(x + 2, top + 1, 1, topH - 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(x + w - 4, top + 2, 2, topH - 3);
}

function drawGrassBlades(ctx, rect, time, col, row, { front }) {
  const { x, y, w, h } = rect;
  const n = front ? 11 : 13;
  for (let i = 0; i < n; i += 1) {
    const hx = hash2(col, row, i + (front ? 50 : 0));
    const bx = x + 3 + (i / n) * (w - 6) + hx * 3;
    const base = front ? y + h - 1 : y + h * 0.60;
    const tall = (front ? 10 : 15) + hx * 5;
    const sway = Math.sin(time * 2.1 + bx * 0.16 + row) * 1.6;
    const shade = hash2(col, row, i + 90);
    ctx.fillStyle = front
      ? (shade > 0.5 ? '#79c453' : '#559c3c')
      : (shade > 0.5 ? '#3d7a30' : '#2d6127');
    for (let s = 0; s < 4; s += 1) {
      const t = s / 4;
      ctx.fillRect(bx + sway * t * t * 1.6, base - tall * (t + 0.25), 2 - t * 1.2, tall * 0.27);
    }
    if (front && shade > 0.82) {
      ctx.fillStyle = '#fff2b0';
      ctx.fillRect(bx + sway, base - tall - 1, 1.5, 1.5);
    }
  }
}

function drawWater(ctx, rect, time, col, row) {
  const { x, y, w, h } = rect;
  // 젖은 흙 둔치 → 깊은 물 → 얕은 물 순으로 겹친다
  forBlobRows(rect, col, row, 1, (lx, ly, lw) => {
    ctx.fillStyle = '#4a3a26';
    ctx.fillRect(lx, ly, lw, 1);
  });
  forBlobRows(rect, col, row, 3, (lx, ly, lw, i, n) => {
    const depth = i / n;
    ctx.fillStyle = depth < 0.16 ? '#1c4880' : depth < 0.5 ? '#2a66a8' : '#377fc4';
    ctx.fillRect(lx, ly, lw, 1);
    ctx.fillStyle = 'rgba(190, 232, 255, 0.55)';
    if (depth > 0.5) {
      ctx.fillRect(lx, ly, 1, 1);
      ctx.fillRect(lx + lw - 1, ly, 1, 1);
    }
    // 물결
    if (i % 5 === 2) {
      const off = ((time * (5 + (i % 3) * 3) + hash2(col, row, i) * 40) % (lw + 8)) - 8;
      const len = 5 + hash2(col, row, i + 7) * 9;
      const sx = Math.max(lx + 1, lx + off);
      const ex = Math.min(lx + lw - 1, lx + off + len);
      if (ex > sx) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(206, 238, 255, 0.75)' : 'rgba(130, 196, 244, 0.75)';
        ctx.fillRect(sx, ly, ex - sx, 1);
      }
    }
  });
  const tw = Math.sin(time * 3 + col * 2.1 + row);
  if (tw > 0.55) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 10 + hash2(col, row, 3) * 24, y + 10 + hash2(col, row, 4) * 16, 1.5, 1.5);
  }
}

function drawEmber(ctx, rect, time, col, row) {
  const { x, y, w, h } = rect;
  ctx.fillStyle = 'rgba(26, 10, 8, 0.62)';
  forBlobRows(rect, col, row, 1, (lx, ly, lw) => ctx.fillRect(lx, ly, lw, 1));
  const glow = 0.26 + Math.sin(time * 5 + col + row * 2) * 0.09;
  ctx.fillStyle = `rgba(255, 92, 22, ${glow.toFixed(3)})`;
  forBlobRows(rect, col, row, 6, (lx, ly, lw) => ctx.fillRect(lx, ly, lw, 1));
  for (let i = 0; i < 9; i += 1) {
    const cx = x + 5 + hash2(col, row, i) * (w - 12);
    const cy = y + 6 + hash2(col, row, i + 40) * (h - 13);
    const hot = Math.sin(time * 6 + i * 1.7) > 0;
    ctx.fillStyle = hot ? '#ffd166' : '#ff7a2e';
    ctx.fillRect(cx, cy, 2 + (i % 3), 1);
  }
}

/** 움직이는 불의 빛깔. arcane 은 시련의 탑의 보랏빛 마법의 불 (속은 그림처럼 노랗다). */
const FLAME_PALETTES = Object.freeze({
  fire: Object.freeze({ tip: 'rgba(226, 58, 24, 0.78)', body: 'rgba(255, 112, 32, 0.88)', core: '#fff3bc', inner: '#ffcf52', glow: '255, 110, 36' }),
  arcane: Object.freeze({ tip: 'rgba(150, 82, 226, 0.78)', body: 'rgba(196, 134, 255, 0.86)', core: '#fff3bc', inner: '#ffc768', glow: '176, 108, 255' }),
});

function drawFlames(ctx, rect, time, col, row, { count = 7, alpha = 1, palette = 'fire' } = {}) {
  const { x, y, w, h } = rect;
  const pal = FLAME_PALETTES[palette] || FLAME_PALETTES.fire;
  const prevAlpha = ctx.globalAlpha;
  if (alpha < 1) ctx.globalAlpha = (prevAlpha ?? 1) * alpha;
  for (let i = 0; i < count; i += 1) {
    const fx = x + 8 + i * ((w - 16) / Math.max(1, count - 1));
    const t = time * 7 + i * 1.9 + col;
    const height = 7 + Math.abs(Math.sin(t)) * 6 + hash2(col, row, i) * 4;
    const base = y + h - 5 - (i % 3) * 5;
    for (let s = 0; s < 6; s += 1) {
      const k = s / 6;
      const sway = Math.sin(t + s * 0.7) * k * 2.2;
      const wide = 5 * (1 - k) + 0.5;
      const ly = base - height * (k + 1 / 6);
      ctx.fillStyle = k > 0.66 ? pal.tip : pal.body;
      ctx.fillRect(fx + sway - wide * 0.5, ly, wide, height / 6 + 0.5);
      if (k < 0.6) {
        ctx.fillStyle = k < 0.3 ? pal.core : pal.inner;
        ctx.fillRect(fx + sway - wide * 0.24, ly, wide * 0.48, height / 6 + 0.5);
      }
    }
  }
  if (alpha < 1) ctx.globalAlpha = prevAlpha ?? 1;
}

function drawThorns(ctx, rect, time, col, row, { front }) {
  const { x, y, w, h } = rect;
  if (!front) {
    ctx.fillStyle = 'rgba(34, 10, 44, 0.50)';
    forBlobRows(rect, col, row, 2, (lx, ly, lw) => ctx.fillRect(lx, ly, lw, 1));
  }
  const n = front ? 4 : 5;
  for (let i = 0; i < n; i += 1) {
    const bx = x + 5 + i * ((w - 10) / n) + hash2(col, row, i + (front ? 9 : 0)) * 4;
    const base = front ? y + h - 1 : y + h * 0.64;
    const tall = (front ? 9 : 13) + hash2(col, row, i + 12) * 5;
    const bend = Math.sin(time * 1.4 + i * 2) * 1.2;
    ctx.fillStyle = '#3c1c4c';
    for (let s = 0; s < 4; s += 1) {
      ctx.fillRect(bx + bend * s * 0.3 + (s % 2), base - tall * ((s + 1) / 4), 2.5, tall / 4 + 0.5);
    }
    ctx.fillStyle = '#b277d8';
    ctx.fillRect(bx + bend * 0.9 + 2.5, base - tall * 0.5, 2, 1);
    ctx.fillRect(bx + bend * 0.6 - 1.5, base - tall * 0.8, 2, 1);
    ctx.fillStyle = '#e9c8ff';
    ctx.fillRect(bx + bend, base - tall - 1, 1.5, 1.5);
  }
}

function drawSigil(ctx, rect, time) {
  const { x, y, w, h } = rect;
  const cx = x + w * 0.5;
  const cy = y + h * 0.58;
  const pulse = 0.55 + Math.sin(time * 2.6) * 0.18;
  if (typeof ctx.ellipse === 'function') {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 92, 140, ${pulse.toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 11, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 208, 130, ${(pulse * 0.9).toFixed(3)})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 12.5, 7.5, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = `rgba(255, 180, 200, ${pulse.toFixed(3)})`;
  for (let i = 0; i < 6; i += 1) {
    const a = time * 0.7 + (i / 6) * TAU;
    ctx.fillRect(cx + Math.cos(a) * 15 - 1, cy + Math.sin(a) * 9 - 1, 2.5, 2);
  }
  ctx.fillStyle = `rgba(255, 246, 220, ${pulse.toFixed(3)})`;
  ctx.fillRect(cx - 0.75, cy - 5, 1.5, 10);
  ctx.fillRect(cx - 5, cy - 0.75, 10, 1.5);
}

/** 엄폐물 뒤쪽 그늘. 막는 물건은 앞쪽 돌담뿐이라 뒤에는 그림자만 둔다. */
function drawCoverBack(ctx, rect) {
  const { x, y, w, h } = rect;
  ctx.fillStyle = 'rgba(4, 4, 12, 0.16)';
  ctx.fillRect(x + 3, y + h - 17, w - 6, 6);
  ctx.fillStyle = 'rgba(4, 4, 12, 0.30)';
  ctx.fillRect(x + 2, y + h - 11, w - 3, 11);
}

/** 허리 높이의 무너진 돌담. */
function drawCoverFront(ctx, rect, theme, col, row) {
  const pal = THEME_STONE[theme] || THEME_STONE.ruins;
  const { x, y, h } = rect;
  const base = y + h - 1;
  const blocks = [[2, 13, 13], [14, 11, 16], [24, 12, 12], [35, 11, 15]];
  blocks.forEach(([ox, bw, bh], i) => {
    const hh = bh + Math.round(hash2(col, row, i) * 3) - 1;
    const bx = x + ox;
    const top = base - hh;
    ctx.fillStyle = '#0e0e16';
    ctx.fillRect(bx - 0.5, top - 0.5, bw + 1, hh + 1);
    ctx.fillStyle = pal.faceDark;
    ctx.fillRect(bx, top, bw, hh);
    ctx.fillStyle = pal.face;
    ctx.fillRect(bx, top + 3.5, bw - 1.5, hh - 5);
    ctx.fillStyle = pal.top;
    ctx.fillRect(bx, top, bw, 3.5);
    ctx.fillStyle = pal.lip;
    ctx.fillRect(bx, top, bw - 1, 1);
    ctx.fillStyle = pal.seam;
    ctx.fillRect(bx, top + Math.round(hh * 0.58), bw - 1.5, 0.5);
    ctx.fillRect(bx + Math.round(bw * (0.35 + hash2(col, row, i + 9) * 0.3)), top + 3.5, 0.5, Math.round(hh * 0.58) - 3.5);
  });
}

// ---------------------------------------------------------------------------
// art_extra/terrain 의 그림 조각 (terrainArt.mjs). 조각이 없으면 아래의 코드 그림을 쓴다.
// ---------------------------------------------------------------------------

const snapHalf = (v) => Math.round(v * 2) / 2;

/** 조각을 칸 가운데에 놓는다. 기본은 칸 아래 변에 발을 딛게, center 면 칸 높이의 가운데에. */
function pieceBox(rect, pic, center = false) {
  const drop = pic.fit?.drop || 0;
  return {
    x: snapHalf(rect.x + (rect.w - pic.w) / 2),
    y: snapHalf(center ? rect.y + (rect.h - pic.h) / 2 + drop : rect.y + rect.h + drop - pic.h),
    w: pic.w,
    h: pic.h,
  };
}

function drawPiece(ctx, pic, box) {
  if (typeof ctx.drawImage !== 'function') return;
  const alpha = pic.alpha ?? 1;
  const prev = ctx.globalAlpha;
  if (alpha < 1) ctx.globalAlpha = (prev ?? 1) * alpha;
  ctx.drawImage(pic.src, box.x, box.y, box.w, box.h);
  if (alpha < 1) ctx.globalAlpha = prev ?? 1;
}

/** 조각의 아랫부분만 다시 그려 인물의 발을 가린다. */
function drawPieceLower(ctx, pic, box) {
  if (typeof ctx.drawImage !== 'function') return;
  const sw = pic.src.width;
  const sh = pic.src.height;
  const sy = Math.round(sh * (1 - (pic.fit?.front || 0.45)));
  if (!(sw > 0) || !(sh > sy)) return;
  const dh = (box.h * (sh - sy)) / sh;
  ctx.drawImage(pic.src, 0, sy, sw, sh - sy, box.x, box.y + box.h - dh, box.w, dh);
}

function drawPieceShade(ctx, rect, color) {
  if (typeof ctx.ellipse !== 'function' || typeof ctx.beginPath !== 'function') return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h * 0.66, rect.w * 0.5, rect.h * 0.34, 0, 0, TAU);
  ctx.fill();
}

/** 물웅덩이 위로 천천히 흐르는 물빛 두 줄과 가끔 반짝임. */
function drawWaterGlints(ctx, box, time, col, row) {
  for (let i = 0; i < 2; i += 1) {
    const t = (time * (0.22 + i * 0.07) + hash2(col, row, i + 60)) % 1;
    const a = Math.sin(t * Math.PI) * 0.5;
    if (a < 0.04) continue;
    const len = box.w * (0.12 + hash2(col, row, i + 62) * 0.08);
    const lx = box.x + box.w * (0.24 + t * 0.4);
    const ly = box.y + box.h * (0.4 + i * 0.2 + hash2(col, row, i + 64) * 0.06);
    ctx.fillStyle = `rgba(226, 246, 255, ${a.toFixed(3)})`;
    ctx.fillRect(snapHalf(lx), snapHalf(ly), snapHalf(len), 0.5);
  }
  if (Math.sin(time * 3 + col * 2.1 + row) > 0.6) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(snapHalf(box.x + box.w * (0.3 + hash2(col, row, 3) * 0.4)), snapHalf(box.y + box.h * (0.35 + hash2(col, row, 4) * 0.3)), 1.5, 1.5);
  }
}

/** 불타는 땅의 금이 숨 쉬듯 밝아졌다 어두워진다. */
function drawEmberPulse(ctx, box, time, col, row, palette = 'fire') {
  if (typeof ctx.ellipse !== 'function' || typeof ctx.beginPath !== 'function') return;
  const glow = 0.12 + Math.sin(time * 5 + col + row * 2) * 0.07;
  const rgb = (FLAME_PALETTES[palette] || FLAME_PALETTES.fire).glow;
  const prev = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = `rgba(${rgb}, ${glow.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(box.x + box.w / 2, box.y + box.h * 0.55, box.w * 0.4, box.h * 0.36, 0, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = prev || 'source-over';
}

function drawArtBase(ctx, cell, rect, pic, time) {
  switch (cell.type) {
    case 'high': {
      const box = pieceBox(rect, pic);
      ctx.fillStyle = 'rgba(4, 4, 12, 0.32)';
      ctx.fillRect(rect.x + 3, box.y + box.h - 2, rect.w, 3);
      drawPiece(ctx, pic, box);
      break;
    }
    // 막는 물건은 인물 앞에 그리고, 뒤에는 그늘만 둔다
    case 'cover': drawCoverBack(ctx, rect); break;
    case 'water': {
      const box = pieceBox(rect, pic, true);
      drawPiece(ctx, pic, box);
      drawWaterGlints(ctx, box, time, cell.col, cell.row);
      break;
    }
    case 'thicket':
      drawPieceShade(ctx, rect, GRASS_SHADE);
      drawPiece(ctx, pic, pieceBox(rect, pic));
      break;
    case 'ember': {
      const box = pieceBox(rect, pic, true);
      drawPiece(ctx, pic, box);
      drawEmberPulse(ctx, box, time, cell.col, cell.row, pic.flame);
      break;
    }
    case 'thorn':
      drawPieceShade(ctx, rect, 'rgba(34, 10, 44, 0.36)');
      drawPiece(ctx, pic, pieceBox(rect, pic));
      break;
    default: break;
  }
}

function drawArtFront(ctx, cell, rect, pic, time) {
  switch (cell.type) {
    case 'cover': drawPiece(ctx, pic, pieceBox(rect, pic)); break;
    case 'thicket':
    case 'thorn': drawPieceLower(ctx, pic, pieceBox(rect, pic)); break;
    // 그림에 불길이 있으므로 움직이는 불꽃은 작게 몇 개만 더한다
    case 'ember': drawFlames(ctx, rect, time, cell.col, cell.row, { count: 3, alpha: 0.5, palette: pic.flame }); break;
    default: break;
  }
}

/**
 * 유닛보다 먼저 그리는 지형 밑면.
 * art 는 terrainArt.createTerrainArt 가 만든 그림 찾기. 그 칸의 그림이 있으면 그림을 얹는다.
 */
export function drawTerrainBase(ctx, cell, theme, time, art = null) {
  if (!cell) return;
  const rect = cellRect(cell.col, cell.row);
  const pic = art?.piece?.(cell.type, cell.col, cell.row);
  if (pic) {
    ctx.save();
    drawArtBase(ctx, cell, rect, pic, time);
    ctx.restore();
    return;
  }
  ctx.save();
  switch (cell.type) {
    case 'high': drawHighGround(ctx, rect, theme, cell.col, cell.row); break;
    case 'thicket':
      ctx.fillStyle = 'rgba(18, 48, 16, 0.44)';
      forBlobRows(rect, cell.col, cell.row, 3, (lx, ly, lw) => ctx.fillRect(lx, ly, lw, 1));
      drawGrassBlades(ctx, rect, time, cell.col, cell.row, { front: false });
      break;
    case 'cover': drawCoverBack(ctx, rect, theme); break;
    case 'water': drawWater(ctx, rect, time, cell.col, cell.row); break;
    case 'ember': drawEmber(ctx, rect, time, cell.col, cell.row); break;
    case 'thorn': drawThorns(ctx, rect, time, cell.col, cell.row, { front: false }); break;
    case 'sigil': drawSigil(ctx, rect, time); break;
    default: break;
  }
  ctx.restore();
}

/** 유닛의 발을 가리는 앞쪽 지형. 엄폐물 뒤에 서 있다는 느낌을 준다. */
export function drawTerrainFront(ctx, cell, theme, time, art = null) {
  if (!cell) return;
  const rect = cellRect(cell.col, cell.row);
  const pic = art?.piece?.(cell.type, cell.col, cell.row);
  if (pic) {
    ctx.save();
    drawArtFront(ctx, cell, rect, pic, time);
    ctx.restore();
    return;
  }
  ctx.save();
  switch (cell.type) {
    case 'thicket': drawGrassBlades(ctx, rect, time, cell.col, cell.row, { front: true }); break;
    case 'cover': drawCoverFront(ctx, rect, theme, cell.col, cell.row); break;
    case 'ember': drawFlames(ctx, rect, time, cell.col, cell.row); break;
    case 'thorn': drawThorns(ctx, rect, time, cell.col, cell.row, { front: true }); break;
    case 'water':
      ctx.fillStyle = 'rgba(148, 208, 255, 0.40)';
      ctx.fillRect(rect.x + 10, rect.y + rect.h - 7, rect.w - 20, 1);
      break;
    default: break;
  }
  ctx.restore();
}

export function getTerrainLift(cell) {
  return cell?.type === 'high' ? HIGH_GROUND_LIFT : 0;
}

/** 적의 사정권 표시: 겹치는 적이 많을수록 짙은 빗금. */
export function drawThreatTiles(ctx, threatMap, time) {
  if (!(threatMap instanceof Map) || threatMap.size === 0) return;
  const drift = (time * 4) % 8;
  for (const [key, count] of threatMap) {
    const [c, r] = key.split(',').map(Number);
    if (!Number.isFinite(c) || !Number.isFinite(r)) continue;
    const { x, y, w, h } = cellRect(c, r);
    const a = Math.min(0.40, 0.12 + count * 0.08);
    ctx.fillStyle = `rgba(255, 64, 88, ${(a * 0.55).toFixed(3)})`;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = `rgba(255, 120, 136, ${a.toFixed(3)})`;
    for (let i = -1; i < 6; i += 1) {
      const sx = x + i * 8 + drift;
      for (let s = 0; s < 5; s += 1) {
        const px = sx + s * 1.6;
        const py = y + 4 + s * 7;
        if (px < x + 1 || px > x + w - 3) continue;
        ctx.fillRect(px, py, 2, 5);
      }
    }
  }
}

// ---------- 피격 섬광 / 소멸 ----------

const flashCache = new WeakMap();

/** 스프라이트 실루엣을 단색으로 칠한 사본. 같은 원본은 한 번만 만든다. */
export function getTintedSprite(src, width, height, color) {
  if (!src || typeof src !== 'object') return null;
  let byColor = flashCache.get(src);
  if (!byColor) {
    byColor = new Map();
    flashCache.set(src, byColor);
  }
  if (byColor.has(color)) return byColor.get(color);
  const w = Math.max(1, Math.round(src.naturalWidth || src.width || width * 2));
  const h = Math.max(1, Math.round(src.naturalHeight || src.height || height * 2));
  const surf = createSurface(w, h);
  const sctx = surf?.getContext?.('2d');
  if (!sctx || typeof sctx.drawImage !== 'function') {
    byColor.set(color, null);
    return null;
  }
  sctx.drawImage(src, 0, 0, w, h);
  sctx.globalCompositeOperation = 'source-atop';
  sctx.fillStyle = color;
  sctx.fillRect(0, 0, w, h);
  sctx.globalCompositeOperation = 'source-over';
  byColor.set(color, surf);
  return surf;
}

/** 쓰러진 적이 빛 조각으로 흩어지는 정도(1 → 0). 보스는 더 천천히 사라진다. */
export function getDefeatAlpha(unit) {
  if (!unit || unit.team !== 'enemy') return 1;
  const t = unit.deathTimer || 0;
  if (t <= 0) return 1;
  const hold = unit.isBoss ? 0.5 : 0.18;
  const fade = unit.isBoss ? 1.4 : 0.55;
  return Math.max(0, 1 - Math.max(0, t - hold) / fade);
}
