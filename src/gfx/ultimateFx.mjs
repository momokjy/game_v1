/**
 * 필살기 전용 화면 연출.
 * 입자를 따로 저장하지 않고 "시간 → 그림"으로 계산하므로, 배속·건너뛰기·정지에도 어긋나지 않는다.
 * 좌표는 전투 화면의 640×360 논리 좌표다.
 */
import {
  VIRTUAL_WIDTH as W,
  VIRTUAL_HEIGHT as H,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
} from '../core/constants.mjs';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp01((t - a) / Math.max(1e-4, b - a));
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeIn = (t) => Math.pow(clamp01(t), 3);
const easeInOut = (t) => {
  const v = clamp01(t);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
};
/** a에서 켜져 b에서 꺼지는 세기(0~1~0). */
const pulse = (t, a, peak, b) => (t < peak ? prog(t, a, peak) : 1 - prog(t, peak, b));
const rgba = (rgb, a) => `rgba(${rgb}, ${clamp01(a).toFixed(3)})`;

function rand(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function battleCellCenter(col, row) {
  return {
    x: BATTLE_ORIGIN_X + (col + 0.5) * BATTLE_CELL_W,
    y: BATTLE_ORIGIN_Y + (row + 0.5) * BATTLE_CELL_H,
  };
}

// ---------------------------------------------------------------------------
// 붓
// ---------------------------------------------------------------------------

function fillScreen(ctx, style) {
  ctx.fillStyle = style;
  ctx.fillRect(-W, -H, W * 3, H * 3);
}

function tracePath(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
}

function fillPoly(ctx, points, style) {
  ctx.fillStyle = style;
  tracePath(ctx, points);
  ctx.closePath();
  ctx.fill();
}

function disc(ctx, x, y, r, style) {
  if (r <= 0.3) return;
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function oval(ctx, x, y, rx, ry, style, rot = 0) {
  if (rx <= 0.2 || ry <= 0.2) return;
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();
}

function glow(ctx, x, y, r, rgb, a) {
  if (a <= 0.004 || r <= 1) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(rgb, a));
  g.addColorStop(0.35, rgba(rgb, a * 0.45));
  g.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** 위에서 내리꽂히는 빛기둥. */
function beam(ctx, x, yBottom, width, rgb, a, yTop = -20) {
  if (a <= 0.004 || width <= 0.5) return;
  const g = ctx.createLinearGradient(x - width, 0, x + width, 0);
  g.addColorStop(0, rgba(rgb, 0));
  g.addColorStop(0.35, rgba(rgb, a * 0.5));
  g.addColorStop(0.5, rgba('255, 255, 255', a));
  g.addColorStop(0.65, rgba(rgb, a * 0.5));
  g.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - width, yTop, width * 2, yBottom - yTop);
}

function ring(ctx, x, y, r, width, style, squash = 1) {
  if (r <= 0.5 || width <= 0.05) return;
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * squash, 0, 0, TAU);
  ctx.stroke();
}

/** 한 점에서 잇달아 퍼지는 충격파. */
function shockwaves(ctx, x, y, age, { count = 3, reach = 400, width = 14, gap = 0.09, life = 0.6, colors, squash = 0.42 }) {
  for (let i = 0; i < count; i += 1) {
    const u = prog(age, i * gap, life + i * gap);
    if (u <= 0 || u >= 1) continue;
    ring(ctx, x, y, reach * easeOut(u), width * (1 - u), rgba(colors[i % colors.length], 0.9), squash);
  }
}

/** 뻗어 나가는 햇살. */
function rays(ctx, x, y, count, len, rgb, a, rot, spread = 0.36) {
  if (a <= 0.004 || len <= 5) return;
  for (let i = 0; i < count; i += 1) {
    const ang = rot + (i / count) * TAU + rand(i + 3) * 0.2;
    const half = (Math.PI / count) * spread * (0.5 + rand(i + 9));
    const l = len * (0.72 + rand(i + 21) * 0.4);
    const g = ctx.createRadialGradient(x, y, 1, x, y, l);
    g.addColorStop(0, rgba(rgb, a));
    g.addColorStop(1, rgba(rgb, 0));
    fillPoly(ctx, [
      [x, y],
      [x + Math.cos(ang - half) * l, y + Math.sin(ang - half) * l],
      [x + Math.cos(ang + half) * l, y + Math.sin(ang + half) * l],
    ], g);
  }
}

/** 화면을 가르는 초승달 검격. reveal이 0→1로 갈수록 칼끝이 지나간다. */
function crescent(ctx, cx, cy, r, ang, sweep, thick, reveal, fade, colors) {
  if (reveal <= 0 || fade <= 0.004) return;
  const a0 = ang - sweep / 2;
  const a1 = a0 + sweep * clamp01(reveal);
  const steps = 22;
  for (const [k, rgb, al] of [[1.35, colors[0], 0.35], [1, colors[1], 0.8], [0.42, '255, 255, 255', 1]]) {
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const a = lerp(a0, a1, i / steps);
      points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    for (let i = steps; i >= 0; i -= 1) {
      const u = i / steps;
      const a = lerp(a0, a1, u);
      const w = thick * k * Math.sin(Math.PI * Math.pow(u, 1.6)) * (0.35 + 0.65 * fade);
      points.push([cx + Math.cos(a) * (r - w), cy + Math.sin(a) * (r - w)]);
    }
    fillPoly(ctx, points, rgba(rgb, al * fade));
  }
}

/** 실처럼 가는 일섬. */
function cutLine(ctx, x, y, ang, len, width, rgb, a) {
  if (a <= 0.004 || len <= 1) return;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  for (const [w, c, al] of [[width * 3.2, rgb, 0.35], [width, '255, 255, 255', 1]]) {
    fillPoly(ctx, [
      [x - dx * len, y - dy * len],
      [x - dy * w, y + dx * w],
      [x + dx * len, y + dy * len],
      [x + dy * w, y - dx * w],
    ], rgba(c, al * a));
  }
}

function bolt(ctx, x0, y0, x1, y1, seed, width, rgb, a) {
  if (a <= 0.004) return;
  const n = 11;
  const pts = [];
  const nx = -(y1 - y0);
  const ny = x1 - x0;
  const len = Math.hypot(nx, ny) || 1;
  for (let i = 0; i <= n; i += 1) {
    const u = i / n;
    const off = i === 0 || i === n ? 0 : (rand(seed * 7.3 + i) - 0.5) * 34;
    pts.push([lerp(x0, x1, u) + (nx / len) * off, lerp(y0, y1, u) + (ny / len) * off]);
  }
  for (const [w, c, al] of [[width * 4, rgb, 0.22], [width * 1.8, rgb, 0.7], [width * 0.7, '255, 255, 255', 1]]) {
    ctx.strokeStyle = rgba(c, al * a);
    ctx.lineWidth = w;
    tracePath(ctx, pts);
    ctx.stroke();
  }
  // 곁가지
  for (let b = 0; b < 3; b += 1) {
    const [bx, by] = pts[3 + b * 2];
    const ang = Math.atan2(y1 - y0, x1 - x0) + (rand(seed + b * 3.1) - 0.5) * 1.8;
    const l = 18 + rand(seed + b) * 26;
    ctx.strokeStyle = rgba(rgb, 0.6 * a);
    ctx.lineWidth = width * 0.7;
    tracePath(ctx, [
      [bx, by],
      [bx + Math.cos(ang) * l * 0.5 + 4, by + Math.sin(ang) * l * 0.5],
      [bx + Math.cos(ang + 0.3) * l, by + Math.sin(ang + 0.3) * l],
    ]);
    ctx.stroke();
  }
}

/** 룬이 새겨진 마법진. */
function sigil(ctx, x, y, r, rot, rgb, a, squash = 1, points = 6) {
  if (a <= 0.004 || r <= 2) return;
  ring(ctx, x, y, r, 2.2, rgba(rgb, a), squash);
  ring(ctx, x, y, r * 0.86, 0.9, rgba(rgb, a * 0.8), squash);
  ring(ctx, x, y, r * 0.5, 1.2, rgba(rgb, a * 0.7), squash);
  ctx.strokeStyle = rgba(rgb, a * 0.85);
  ctx.lineWidth = 1.1;
  const skip = points % 2 === 0 ? points / 2 - 1 : Math.floor(points / 2);
  for (let i = 0; i < points; i += 1) {
    const a0 = rot + (i / points) * TAU;
    const a1 = rot + ((i + skip) / points) * TAU;
    tracePath(ctx, [
      [x + Math.cos(a0) * r * 0.86, y + Math.sin(a0) * r * 0.86 * squash],
      [x + Math.cos(a1) * r * 0.86, y + Math.sin(a1) * r * 0.86 * squash],
    ]);
    ctx.stroke();
  }
  ctx.fillStyle = rgba(rgb, a);
  for (let i = 0; i < 24; i += 1) {
    const ang = -rot * 1.4 + (i / 24) * TAU;
    const s = i % 3 === 0 ? 2.6 : 1.3;
    ctx.fillRect(x + Math.cos(ang) * r * 0.93 - s / 2, y + Math.sin(ang) * r * 0.93 * squash - s / 2, s, s);
  }
}

/** 한 점에서 튀어 중력에 끌리는 파편. */
function burst(ctx, x, y, age, count, rgbList, { speed = 190, grav = 260, size = 3, life = 0.9, seed = 1, up = 0.35 } = {}) {
  if (age < 0 || age > life) return;
  const fade = 1 - age / life;
  for (let i = 0; i < count; i += 1) {
    const ang = rand(seed + i * 1.7) * TAU;
    const sp = speed * (0.25 + rand(seed + i * 2.9) * 0.95);
    const px = x + Math.cos(ang) * sp * age * (1 - age * 0.35);
    const py = y + Math.sin(ang) * sp * age * 0.75 - sp * up * age + grav * age * age * 0.5;
    const s = size * (0.4 + rand(seed + i * 5.3)) * (0.4 + fade * 0.6);
    ctx.fillStyle = rgba(rgbList[i % rgbList.length], fade);
    ctx.fillRect(px - s / 2, py - s / 2, s, s);
  }
}

/** 아래에서 위로 솟는 불티·빛가루. */
function drift(ctx, t, count, rgbList, a, { seed = 5, speed = 70, size = 2.4, sway = 10 } = {}) {
  if (a <= 0.004) return;
  for (let i = 0; i < count; i += 1) {
    const sp = speed * (0.5 + rand(seed + i) * 1.1);
    const y = H + 30 - ((rand(seed + i * 3.1) * (H + 60) + t * sp) % (H + 60));
    const x = rand(seed + i * 7.7) * W + Math.sin(t * 2.2 + i) * sway;
    const s = size * (0.4 + rand(seed + i * 9.1));
    ctx.fillStyle = rgba(rgbList[i % rgbList.length], a * (0.4 + 0.6 * rand(seed + i * 4.4)));
    ctx.fillRect(x, y, s, s);
  }
}

function cracks(ctx, x, y, reveal, len, rgb, a, seed = 1, squash = 0.5) {
  if (a <= 0.004 || reveal <= 0) return;
  for (let i = 0; i < 9; i += 1) {
    let ang = (i / 9) * TAU + rand(seed + i) * 0.5;
    const l = len * (0.5 + rand(seed + i * 2.3) * 0.6) * easeOut(reveal);
    const path = [[x, y]];
    for (let k = 1; k <= 5; k += 1) {
      ang += (rand(seed + i * 11 + k) - 0.5) * 0.8;
      const p = path[path.length - 1];
      path.push([p[0] + Math.cos(ang) * (l / 5), p[1] + Math.sin(ang) * (l / 5) * squash]);
    }
    for (const [w, c, al] of [[5, rgb, 0.4], [2, '255, 246, 214', 1]]) {
      ctx.strokeStyle = rgba(c, al * a);
      ctx.lineWidth = w * (1 - i * 0.04);
      tracePath(ctx, path);
      ctx.stroke();
    }
  }
}

/** 땅에서 솟는 뾰족한 기둥(얼음·바위·뿌리). */
function spike(ctx, x, yBase, h, w, lean, light, mid, dark) {
  if (h <= 1) return;
  const tip = [x + lean, yBase - h];
  fillPoly(ctx, [[x - w, yBase], tip, [x + w, yBase]], dark);
  fillPoly(ctx, [[x - w * 0.9, yBase], tip, [x + w * 0.15, yBase]], mid);
  fillPoly(ctx, [[x - w * 0.62, yBase], tip, [x - w * 0.25, yBase]], light);
}

function speedLines(ctx, x, y, t, rgb, a, count = 46) {
  if (a <= 0.004) return;
  const tick = Math.floor(t * 24);
  for (let i = 0; i < count; i += 1) {
    const ang = (i / count) * TAU + rand(i + tick) * 0.1;
    const r0 = 150 + rand(i * 3.3 + tick) * 110;
    const half = 0.006 + rand(i * 1.9) * 0.012;
    fillPoly(ctx, [
      [x + Math.cos(ang) * r0, y + Math.sin(ang) * r0],
      [x + Math.cos(ang - half) * 700, y + Math.sin(ang - half) * 700],
      [x + Math.cos(ang + half) * 700, y + Math.sin(ang + half) * 700],
    ], rgba(rgb, a * (0.35 + rand(i) * 0.65)));
  }
}

function flameColumn(ctx, x, yBase, h, w, t, a, seed = 1) {
  if (h <= 2 || a <= 0.004) return;
  const n = 10;
  for (const [k, rgb, al] of [[1.5, '190, 30, 24', 0.34], [1, '255, 110, 36', 0.6], [0.55, '255, 210, 96', 0.8], [0.24, '255, 252, 226', 0.95]]) {
    const points = [];
    const rise = 0.75 + (0.25 * k) / 1.5;
    for (let i = 0; i <= n; i += 1) {
      const u = i / n;
      points.push([x - w * k * (1 - u * 0.7) + Math.sin(t * 17 + i * 1.3 + seed) * 5 * u, yBase - h * u * rise]);
    }
    for (let i = n; i >= 0; i -= 1) {
      const u = i / n;
      points.push([x + w * k * (1 - u * 0.7) + Math.sin(t * 15 + i * 1.1 + seed * 2) * 5 * u, yBase - h * u * rise]);
    }
    fillPoly(ctx, points, rgba(rgb, al * a));
  }
}

/** 불꼬리를 끌고 왼쪽 아래로 떨어지는 바위 별. */
function meteor(ctx, x, y, r, t) {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i += 1) {
    const k = i / 26;
    const wob = Math.sin(t * 22 + i * 1.9) * r * 0.2 * k;
    glow(ctx, x + k * r * 4.2 + wob, y - k * r * 3.7 + wob, r * (1.5 - k * 1.15), i % 3 === 0 ? '255, 214, 120' : '255, 96, 34', 0.42 * (1 - k));
  }
  glow(ctx, x, y, r * 2.1, '255, 130, 50', 0.8);
  ctx.globalCompositeOperation = 'source-over';
  const rim = [];
  for (let i = 0; i < 18; i += 1) {
    const ang = (i / 18) * TAU + t * 1.6;
    const rr = r * (0.86 + rand(i * 2.3) * 0.2);
    rim.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr]);
  }
  const g = ctx.createRadialGradient(x - r * 0.45, y + r * 0.4, r * 0.1, x, y, r * 1.1);
  g.addColorStop(0, 'rgba(255, 244, 190, 1)');
  g.addColorStop(0.28, 'rgba(255, 158, 58, 1)');
  g.addColorStop(0.58, 'rgba(150, 46, 30, 1)');
  g.addColorStop(1, 'rgba(44, 18, 34, 1)');
  fillPoly(ctx, rim, g);
  // 갈라진 틈으로 새는 빛과 움푹 팬 자국
  for (let i = 0; i < 9; i += 1) {
    const ang = rand(i * 4.1) * TAU + t * 1.6;
    const d = r * (0.2 + rand(i * 7.3) * 0.56);
    const px = x + Math.cos(ang) * d;
    const py = y + Math.sin(ang) * d;
    const s = r * (0.07 + rand(i) * 0.1);
    oval(ctx, px, py, s * 1.25, s, 'rgba(52, 16, 26, 0.45)', ang);
    oval(ctx, px - s * 0.3, py + s * 0.35, s * 0.8, s * 0.5, 'rgba(255, 190, 96, 0.22)', ang);
  }
  ctx.globalCompositeOperation = 'lighter';
  burst(ctx, x + r * 0.5, y - r * 0.4, (t * 1.7) % 0.6, 18, ['255, 220, 130', '255, 120, 40'], { seed: Math.floor(t * 1.7 / 0.6) * 31 + 3, speed: r * 3.4, life: 0.6, size: 3.4 });
}

/** 깃털 달린 빛의 날개. */
function wing(ctx, x, y, dir, open, rgb, a) {
  if (a <= 0.004 || open <= 0) return;
  const spread = easeOut(open);
  for (let i = 0; i < 9; i += 1) {
    const u = i / 8;
    const ang = lerp(-1.35, 0.35, u) * spread;
    const len = lerp(168, 66, Math.pow(u, 0.8)) * spread;
    const bx = x + dir * 6;
    const tipX = bx + dir * Math.cos(ang) * len;
    const tipY = y + Math.sin(ang) * len;
    const mx = (bx + tipX) / 2 + dir * 10;
    const my = (y + tipY) / 2 - 22 * (1 - u);
    ctx.fillStyle = rgba(i % 2 ? rgb : '255, 255, 255', a * (0.5 + 0.3 * (1 - u)));
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo(mx, my, tipX, tipY);
    ctx.quadraticCurveTo(mx - dir * 12, my + 24, bx, y + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function feather(ctx, x, y, ang, s, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  oval(ctx, 0, 0, s * 2.6, s * 0.8, rgba('255, 255, 246', a));
  ctx.fillStyle = rgba('232, 206, 140', a);
  ctx.fillRect(-s * 2.6, -0.3, s * 5.6, 0.6);
  ctx.restore();
}

const additive = (ctx) => { ctx.globalCompositeOperation = 'lighter'; };
const normal = (ctx) => { ctx.globalCompositeOperation = 'source-over'; };

// ---------------------------------------------------------------------------
// 장면
// ---------------------------------------------------------------------------

const SCENES = {
  /** 카이엔 — 붉은 해가 떠오르고, 세 번의 검격 뒤 여명이 터진다. */
  ult_crimson_dawn: {
    sky: ['34, 4, 14', '120, 20, 20'],
    back(ctx, t, { c }) {
      const rise = easeOut(prog(t, 0, 0.6));
      const sunY = lerp(H + 60, c.y - 34, rise);
      const swell = 1 - easeIn(prog(t, 1.35, 2.2)) * 0.35 + easeOut(prog(t, 2.2, 2.7)) * 2.4;
      const fade = rise * (1 - prog(t, 2.6, 3.1));
      additive(ctx);
      rays(ctx, c.x, sunY, 18, 420 * rise * swell, '255, 108, 40', 0.4 * fade, t * 0.25);
      glow(ctx, c.x, sunY, 230 * swell, '255, 92, 36', 0.85 * fade);
      normal(ctx);
      const body = fade * (1 - prog(t, 2.25, 2.5));
      disc(ctx, c.x, sunY, 58 * swell, rgba('255, 196, 92', 0.96 * body));
      disc(ctx, c.x, sunY, 44 * swell, rgba('255, 240, 196', 0.9 * body));
      // 해를 가로지르는 얇은 구름
      ctx.fillStyle = rgba('74, 8, 18', 0.55 * fade);
      for (let i = 0; i < 4; i += 1) ctx.fillRect(c.x - 130 + i * 26 + t * 14 * (i % 2 ? 1 : -1), sunY + 8 + i * 11, 190 - i * 28, 2.5);
    },
    front(ctx, t, { c, caster, tiles }) {
      additive(ctx);
      // 검으로 모여드는 불씨
      const gather = pulse(t, 0, 0.35, 0.62);
      for (let i = 0; i < 40 && gather > 0; i += 1) {
        const u = (rand(i) + t * 1.7) % 1;
        const ang = rand(i * 3.7) * TAU;
        const d = (1 - u) * 130;
        ctx.fillStyle = rgba(i % 2 ? '255, 190, 80' : '255, 90, 40', gather * u);
        ctx.fillRect(caster.x + Math.cos(ang) * d, caster.y - 8 + Math.sin(ang) * d * 0.7, 2.6, 2.6);
      }
      [[0.62, -0.6, 2.5, 1], [0.92, Math.PI + 0.75, 2.5, 1.12], [1.22, -Math.PI / 2, 2.9, 1.3]].forEach(([at, ang, sweep, k], i) => {
        const rev = prog(t, at - 0.05, at + 0.09);
        const fade = 1 - prog(t, at + 0.06, at + 0.42);
        crescent(ctx, c.x - Math.cos(ang) * 78 * k, c.y - Math.sin(ang) * 66 * k, 150 * k, ang, sweep, 40 * k, rev, fade, ['255, 60, 20', '255, 176, 64']);
        glow(ctx, c.x, c.y, 120, '255, 140, 60', 0.7 * pulse(t, at, at + 0.03, at + 0.3));
        burst(ctx, c.x, c.y, t - at, 26, ['255, 210, 110', '255, 110, 50', '255, 255, 230'], { seed: 10 + i * 9, speed: 230, life: 0.6 });
      });
      normal(ctx);
      // 납도의 정적: 온 세상이 실루엣이 되고 한 줄기 빛만 남는다
      cutLine(ctx, c.x, c.y, -0.16, 520 * easeOut(prog(t, 1.72, 1.86)), 2.4, '255, 60, 40', 1 - prog(t, 2.1, 2.2));
      const boom = t - 2.2;
      if (boom < 0) return;
      const fade = 1 - prog(boom, 0.45, 0.95);
      additive(ctx);
      tiles.forEach((p, i) => flameColumn(ctx, p.x, p.y + 16, 240 * easeOut(prog(boom, 0.02 * i, 0.22 + 0.02 * i)), 24, t, fade, i * 3));
      shockwaves(ctx, c.x, c.y + 10, boom, { reach: 420, width: 16, gap: 0.1, life: 0.65, colors: ['255, 196, 110'] });
      burst(ctx, c.x, c.y, boom, 110, ['255, 230, 140', '255, 130, 50', '255, 70, 40'], { seed: 77, speed: 380, life: 0.95, size: 4.5 });
      normal(ctx);
      drift(ctx, t, 60, ['255, 190, 90', '255, 110, 50'], fade, { speed: 160, size: 3 });
    },
    flash: [[0.62, 0.16, '255, 220, 180', 0.5], [0.92, 0.16, '255, 220, 180', 0.5], [1.22, 0.18, '255, 220, 180', 0.6], [2.2, 0.42, '255, 244, 216', 1]],
    silhouette: [1.42, 2.2, '20, 2, 8', '255, 96, 48'],
    shake: [[0.62, 5, 0.2], [0.92, 6, 0.2], [1.22, 8, 0.25], [2.2, 16, 0.8]],
    zoom: [[0, 1], [0.5, 1.32], [1.3, 1.4], [2.15, 1.58], [2.28, 1.08], [3.1, 1]],
  },

  /** 세리아 — 하늘이 열리고 빛의 날개가 펼쳐진다. */
  ult_saint_miracle: {
    sky: ['26, 30, 84', '176, 132, 72'],
    back(ctx, t, { caster }) {
      const a = easeOut(prog(t, 0, 0.5)) * (1 - prog(t, 2.2, 2.8));
      additive(ctx);
      glow(ctx, W / 2, 20, 420, '255, 232, 160', 0.5 * a);
      sigil(ctx, W / 2, 76, 150 * easeOut(prog(t, 0.05, 0.7)), t * 0.5, '255, 226, 140', 0.75 * a, 0.42, 8);
      sigil(ctx, W / 2, 76, 92 * easeOut(prog(t, 0.2, 0.8)), -t * 0.8, '255, 255, 236', 0.7 * a, 0.42, 5);
      for (let i = 0; i < 7; i += 1) {
        beam(ctx, 60 + i * 88 + Math.sin(t + i) * 12, H, 26 + rand(i) * 18, '255, 232, 170', 0.22 * a * prog(t, 0.3 + i * 0.06, 0.8 + i * 0.06));
      }
      const open = prog(t, 0.45, 1.15);
      wing(ctx, caster.x, caster.y - 12, 1, open, '255, 224, 140', 0.9 * a);
      wing(ctx, caster.x, caster.y - 12, -1, open, '255, 224, 140', 0.9 * a);
      normal(ctx);
    },
    front(ctx, t, { targets, caster }) {
      additive(ctx);
      targets.forEach((p, i) => {
        const at = 1.28 + i * 0.05;
        beam(ctx, p.x, p.y + 18, 30 * easeOut(prog(t, at, at + 0.2)), '255, 236, 160', 0.95 * pulse(t, at, at + 0.14, at + 0.95));
        ring(ctx, p.x, p.y + 14, 46 * easeOut(prog(t, at, at + 0.6)), 4 * (1 - prog(t, at, at + 0.7)), rgba('255, 246, 190', 0.9), 0.4);
        for (let k = 0; k < 10; k += 1) {
          const u = prog(t, at + k * 0.04, at + 0.8 + k * 0.04);
          if (u <= 0 || u >= 1) continue;
          ctx.fillStyle = rgba(k % 2 ? '255, 255, 230' : '150, 255, 190', 1 - u);
          ctx.fillRect(p.x + Math.sin(u * 6 + k * 2.1) * 20 - 1.5, p.y + 16 - u * 74, 3, 3);
        }
      });
      shockwaves(ctx, caster.x, caster.y, t - 1.45, { count: 2, reach: 520, width: 22, gap: 0.14, life: 0.75, colors: ['255, 240, 180'], squash: 0.5 });
      normal(ctx);
      const a = prog(t, 0.5, 1) * (1 - prog(t, 2.3, 2.8));
      for (let i = 0; i < 26 && a > 0; i += 1) {
        const u = (rand(i * 2.1) + t * (0.16 + rand(i) * 0.12)) % 1;
        feather(ctx, rand(i * 5.1) * W + Math.sin(t * 1.8 + i) * 26, u * (H + 40) - 20, Math.sin(t * 2 + i * 1.4) * 0.8, 2 + rand(i * 3) * 1.8, a * 0.95);
      }
    },
    flash: [[1.45, 0.5, '255, 250, 224', 0.85]],
    shake: [[1.45, 3, 0.3]],
    zoom: [[0, 1], [0.5, 1.22], [1.3, 1.26], [1.6, 1.04], [2.8, 1]],
  },

  /** 레이븐 — 화살 한 대가 하늘을 열고, 바람의 화살비가 쏟아진다. */
  ult_tempest_barrage: {
    sky: ['6, 18, 34', '28, 74, 84'],
    back(ctx, t) {
      const a = easeOut(prog(t, 0.5, 0.9)) * (1 - prog(t, 2.8, 3.3));
      additive(ctx);
      glow(ctx, W * 0.62, 10, 300, '120, 240, 220', 0.5 * a);
      sigil(ctx, W * 0.62, 34, 190 * easeOut(prog(t, 0.55, 1.0)), t * 1.1, '150, 255, 230', 0.85 * a, 0.3, 7);
      sigil(ctx, W * 0.62, 34, 112 * easeOut(prog(t, 0.65, 1.05)), -t * 1.6, '230, 255, 250', 0.85 * a, 0.3, 4);
      // 휘몰아치는 바람결
      ctx.strokeStyle = rgba('170, 255, 236', 0.22 * a);
      for (let i = 0; i < 16; i += 1) {
        const y = 60 + i * 18;
        const x = ((t * (420 + i * 33) + i * 97) % (W + 260)) - 200;
        ctx.lineWidth = 1 + (i % 3);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 80, y - 14 * Math.sin(t * 5 + i), x + 190, y);
        ctx.stroke();
      }
      normal(ctx);
    },
    front(ctx, t, { caster, targets, c }) {
      additive(ctx);
      // 시위에 감기는 바람
      const wind = pulse(t, 0, 0.36, 0.55);
      for (let i = 0; i < 5 && wind > 0; i += 1) {
        ring(ctx, caster.x, caster.y - 10 + i * 5, (58 - i * 8) * (1 - prog(t, 0, 0.5) * 0.5), 2, rgba('160, 255, 230', wind * 0.8), 0.4);
      }
      // 하늘로 쏘아 올린 한 대
      const up = prog(t, 0.45, 0.75);
      if (up > 0 && up < 1) {
        const x = lerp(caster.x, W * 0.62, easeOut(up));
        const y = lerp(caster.y - 20, 20, easeOut(up));
        cutLine(ctx, x, y, Math.atan2(20 - caster.y, W * 0.62 - caster.x), 70, 3, '120, 255, 220', 1);
        glow(ctx, x, y, 46, '190, 255, 240', 1);
      }
      // 화살비
      const raining = prog(t, 1.0, 1.1) * (1 - prog(t, 2.05, 2.2));
      const wave = Math.floor((t - 1) * 3);
      for (let i = 0; i < 90 && raining > 0; i += 1) {
        const tgt = targets[i % Math.max(1, targets.length)] || c;
        const u = ((t - 1) * (2.6 + rand(i) * 1.3) + rand(i * 4.7)) % 1;
        const ex = tgt.x + (rand(i * 2.3 + wave) - 0.5) * 74;
        const ey = tgt.y + 14 + (rand(i * 6.1) - 0.5) * 34;
        const x = ex + (1 - u) * 96;
        const y = ey - (1 - u) * 300;
        ctx.strokeStyle = rgba(i % 4 === 0 ? '255, 255, 255' : '150, 250, 226', raining * (0.5 + u * 0.5));
        ctx.lineWidth = i % 4 === 0 ? 2 : 1.2;
        tracePath(ctx, [[x, y], [x + 11, y - 34]]);
        ctx.stroke();
        if (u > 0.9) ring(ctx, ex, ey, 14 * prog(u, 0.9, 1), 1.4, rgba('200, 255, 240', raining), 0.4);
      }
      [1.15, 1.45, 1.75].forEach((at, i) => {
        targets.forEach((p, k) => burst(ctx, p.x, p.y + 8, t - at, 16, ['220, 255, 246', '110, 230, 200', '255, 244, 190'], { seed: i * 31 + k * 7, speed: 170, life: 0.5 }));
      });
      // 마지막 거대한 바람 화살
      const fall = prog(t, 2.2, 2.45);
      if (fall > 0 && t < 2.5) {
        const y = lerp(-190, c.y, easeIn(fall));
        beam(ctx, c.x, y, 26, '130, 255, 224', 0.95, y - 260);
        fillPoly(ctx, [[c.x, y + 34], [c.x - 20, y - 14], [c.x, y - 4], [c.x + 20, y - 14]], 'rgba(240, 255, 252, 1)');
      }
      const boom = t - 2.45;
      if (boom >= 0) {
        const fade = 1 - prog(boom, 0.4, 0.85);
        // 치솟는 회오리
        for (let i = 0; i < 18 && fade > 0; i += 1) {
          const u = i / 17;
          const r = (16 + u * 92) * easeOut(prog(boom, 0, 0.3));
          if (r <= 1) continue;
          ctx.strokeStyle = rgba(i % 2 ? '150, 255, 228' : '255, 255, 255', fade * (0.85 - u * 0.45));
          ctx.lineWidth = 5 - u * 2.5;
          ctx.beginPath();
          ctx.ellipse(c.x + Math.sin(t * 9 + i * 0.5) * 10 * u, c.y + 20 - u * 230, r, r * 0.26, 0, t * 14 + i, t * 14 + i + 4.4);
          ctx.stroke();
        }
        shockwaves(ctx, c.x, c.y + 14, boom, { reach: 440, width: 13, colors: ['190, 255, 238'], squash: 0.4 });
        burst(ctx, c.x, c.y, boom, 90, ['255, 255, 255', '130, 255, 220', '90, 200, 230'], { seed: 51, speed: 360, life: 0.85, size: 4 });
      }
      normal(ctx);
    },
    flash: [[1.15, 0.1, '210, 255, 246', 0.35], [1.45, 0.1, '210, 255, 246', 0.35], [1.75, 0.1, '210, 255, 246', 0.35], [2.45, 0.38, '236, 255, 250', 0.95]],
    shake: [[1.1, 4, 1.0], [2.45, 15, 0.7]],
    zoom: [[0, 1.2], [0.45, 1.3], [0.8, 1.02], [2.15, 1.06], [2.42, 1.34], [2.6, 1.05], [3.3, 1]],
  },

  /** 아이라 — 얼음이 피고, 번개가 깨뜨리고, 별이 떨어진다. */
  ult_astral_cataclysm: {
    sky: ['8, 6, 34', '46, 24, 84'],
    back(ctx, t, { c }) {
      const a = easeOut(prog(t, 0, 0.4)) * (1 - prog(t, 3.1, 3.6));
      for (let i = 0; i < 130; i += 1) {
        const s = 0.7 + rand(i * 3.3) * 1.6;
        ctx.fillStyle = rgba('255, 255, 255', a * (0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i))));
        ctx.fillRect(rand(i) * W, rand(i * 2.7) * H * 0.9, s, s);
      }
      additive(ctx);
      glow(ctx, W * 0.3, 70, 230, '110, 60, 210', 0.5 * a);
      glow(ctx, W * 0.8, 120, 250, '40, 110, 220', 0.42 * a);
      normal(ctx);
    },
    front(ctx, t, { caster, targets, c }) {
      additive(ctx);
      const orb = pulse(t, 0, 0.3, 0.75);
      ['130, 220, 255', '255, 236, 110', '255, 120, 60'].forEach((rgb, i) => {
        const ang = t * 6 + (i / 3) * TAU;
        glow(ctx, caster.x + Math.cos(ang) * 34, caster.y - 18 + Math.sin(ang) * 14, 26, rgb, orb);
      });
      normal(ctx);
      // 1막 얼음
      const ice = easeOut(prog(t, 0.58, 0.78));
      const melt = 1 - prog(t, 1.28, 1.36);
      if (ice > 0 && melt > 0) {
        ctx.globalAlpha = 0.92 * melt;
        targets.forEach((p, k) => {
          for (let i = 0; i < 7; i += 1) {
            const off = (i - 3) * 9 + (rand(k * 9 + i) - 0.5) * 6;
            const h = (64 - Math.abs(i - 3) * 13) * (0.8 + rand(k + i * 2) * 0.4) * ice;
            spike(ctx, p.x + off, p.y + 18 + (i % 2) * 4, h, 8, off * 0.4, '#f4feff', '#8fdcff', '#2c6fc0');
          }
        });
        ctx.globalAlpha = 1;
        fillScreen(ctx, rgba('150, 220, 255', 0.16 * ice * melt));
      }
      additive(ctx);
      targets.forEach((p, k) => burst(ctx, p.x, p.y, t - 0.72, 18, ['255, 255, 255', '140, 220, 255'], { seed: k * 13 + 3, speed: 150, life: 0.5 }));
      // 2막 번개
      for (let s = 0; s < 4; s += 1) {
        const at = 1.16 + s * 0.06;
        const a = 1 - prog(t, at, at + 0.26);
        if (t < at || a <= 0) continue;
        targets.forEach((p, k) => {
          bolt(ctx, p.x + (rand(s * 5 + k) - 0.5) * 160, -20, p.x, p.y + 10, s * 17 + k * 5, 3, '170, 150, 255', a);
          glow(ctx, p.x, p.y, 76, '210, 190, 255', 0.6 * a);
        });
      }
      targets.forEach((p, k) => burst(ctx, p.x, p.y - 8, t - 1.28, 34, ['220, 245, 255', '150, 214, 255', '255, 246, 160'], { seed: k * 29 + 5, speed: 260, life: 0.75, size: 4.5 }));
      // 3막 낙성
      const near = prog(t, 1.6, 2.7);
      if (near > 0 && t < 2.72) meteor(ctx, lerp(W * 0.97, c.x, Math.pow(near, 2.2)), lerp(-30, c.y, Math.pow(near, 2.2)), lerp(16, 96, Math.pow(near, 2.2)), t);
      const boom = t - 2.7;
      if (boom >= 0) {
        const fade = 1 - prog(boom, 0.45, 0.88);
        const open = easeOut(prog(boom, 0, 0.3));
        glow(ctx, c.x, c.y, 460 * open, '255, 150, 70', 0.95 * fade);
        rays(ctx, c.x, c.y, 22, 560 * open, '255, 206, 130', 0.6 * fade, t * 0.6);
        flameColumn(ctx, c.x, c.y + 22, 320 * easeOut(prog(boom, 0, 0.2)), 70, t, fade, 4);
        targets.forEach((p, i) => flameColumn(ctx, p.x, p.y + 18, 120 * easeOut(prog(boom, 0.05, 0.3)), 16, t, fade, i * 5));
        shockwaves(ctx, c.x, c.y + 14, boom, { count: 4, reach: 500, width: 18, gap: 0.08, life: 0.62, colors: ['255, 220, 150', '190, 170, 255'] });
        burst(ctx, c.x, c.y, boom, 130, ['255, 240, 180', '255, 140, 60', '190, 160, 255', '150, 230, 255'], { seed: 91, speed: 430, life: 0.88, size: 5 });
        cracks(ctx, c.x, c.y + 16, prog(boom, 0, 0.2), 230, '255, 110, 50', fade, 8);
      }
      normal(ctx);
    },
    flash: [[0.72, 0.14, '200, 240, 255', 0.5], [1.2, 0.08, '236, 226, 255', 0.8], [1.32, 0.12, '236, 226, 255', 0.85], [2.7, 0.5, '255, 246, 224', 1]],
    shake: [[0.72, 4, 0.2], [1.18, 8, 0.35], [2.0, 3, 0.7], [2.7, 20, 0.9]],
    zoom: [[0, 1.2], [0.5, 1.08], [1.28, 1.16], [1.7, 1.0], [2.68, 1.18], [2.8, 1.04], [3.6, 1]],
  },

  /** 마르코 — 빛의 성벽이 솟고 창의 숲이 적을 꿰뚫는다. */
  ult_unfallen_citadel: {
    sky: ['10, 18, 44', '44, 74, 120'],
    back(ctx, t) {
      const rise = easeOut(prog(t, 0.15, 0.65));
      const a = 1 - prog(t, 2.3, 2.9);
      const top = lerp(H, 34, rise);
      ctx.globalAlpha = 0.94 * a;
      for (let i = 0; i < 8; i += 1) {
        const x = i * 84 - 20;
        const tower = i % 3 === 0;
        const y = top + (tower ? -26 : 14);
        ctx.fillStyle = '#31548e';
        ctx.fillRect(x, y, 84, H);
        ctx.fillStyle = '#4f7cc0';
        ctx.fillRect(x, y, 84, 5);
        ctx.fillStyle = '#3d66a6';
        for (let k = 0; k < 4; k += 1) ctx.fillRect(x + k * 22, y - 11, 13, 12);
        ctx.fillStyle = 'rgba(16, 30, 66, 0.55)';
        for (let r = 0; r < 14; r += 1) for (let k = 0; k < 4; k += 1) ctx.fillRect(x + k * 21 + (r % 2) * 10, y + 14 + r * 14, 19, 1.2);
        if (!tower) continue;
        ctx.fillStyle = '#f0c65a';
        ctx.fillRect(x + 40, y - 52, 2, 42);
        fillPoly(ctx, [[x + 42, y - 52], [x + 70 + Math.sin(t * 8 + i) * 4, y - 43], [x + 42, y - 34]], '#c8324a');
      }
      ctx.globalAlpha = 1;
      additive(ctx);
      glow(ctx, W / 2, top + 40, 380, '120, 180, 255', 0.34 * a * rise);
      normal(ctx);
    },
    front(ctx, t, { targets, allies, c }) {
      targets.forEach((p, k) => {
        [0.95, 1.2, 1.75].forEach((at, w) => {
          const up = easeOut(prog(t, at - 0.08, at + 0.05));
          const a = 1 - prog(t, at + 0.22, at + 0.45);
          if (up <= 0 || a <= 0) return;
          ctx.globalAlpha = a;
          const n = w === 2 ? 5 : 3;
          for (let i = 0; i < n; i += 1) {
            const mid = i - (n - 1) / 2;
            const x = p.x + mid * 13 + (w - 1) * 5;
            const h = (w === 2 ? 126 : 86) * up * (1 - Math.abs(mid) * 0.16);
            ctx.fillStyle = '#7a5230';
            ctx.fillRect(x - 1.4, p.y + 20 - h, 2.8, h);
            spike(ctx, x, p.y + 22 - h, 20, 5, 0, '#ffffff', '#cfe0f6', '#6b86b4');
          }
          ctx.globalAlpha = 1;
        });
        burst(ctx, p.x, p.y, t - 0.95, 16, ['255, 255, 255', '170, 206, 255'], { seed: k * 7, speed: 170, life: 0.5 });
      });
      additive(ctx);
      const guard = pulse(t, 1.55, 1.85, 2.9);
      const r = 30 * easeOut(prog(t, 1.55, 1.85));
      if (guard > 0) {
        allies.forEach((p) => {
          fillPoly(ctx, [[p.x, p.y + r * 1.1], [p.x - r, p.y - r * 0.2], [p.x - r * 0.8, p.y - r], [p.x + r * 0.8, p.y - r], [p.x + r, p.y - r * 0.2]], rgba('120, 180, 255', 0.28 * guard));
          ctx.strokeStyle = rgba('220, 238, 255', guard);
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      }
      shockwaves(ctx, c.x, c.y + 14, t - 1.75, { reach: 380, width: 12, gap: 0.1, colors: ['170, 210, 255'], squash: 0.4 });
      normal(ctx);
    },
    flash: [[0.95, 0.1, '220, 236, 255', 0.5], [1.2, 0.1, '220, 236, 255', 0.5], [1.75, 0.34, '230, 242, 255', 0.9]],
    shake: [[0.2, 5, 0.45], [0.95, 7, 0.2], [1.2, 8, 0.2], [1.75, 13, 0.5]],
    zoom: [[0, 1], [0.6, 1.02], [0.95, 1.16], [1.75, 1.2], [1.95, 1.02], [2.9, 1]],
  },

  /** 엘렌 — 오선이 밤하늘을 감고 별들이 노래한다. */
  ult_starlight_finale: {
    sky: ['16, 8, 40', '70, 34, 96'],
    back(ctx, t) {
      const a = easeOut(prog(t, 0, 0.5)) * (1 - prog(t, 2.5, 3.0));
      const reach = W * 1.05 * easeOut(prog(t, 0.1, 0.9));
      const staveY = (x, l) => 96 + l * 11 + Math.sin(x * 0.012 + t * 2.4) * 34;
      additive(ctx);
      for (let i = 0; i < 90; i += 1) {
        const s = 1 + rand(i * 1.3) * 1.8;
        ctx.fillStyle = rgba(i % 3 ? '255, 246, 200' : '190, 200, 255', a * (0.3 + 0.7 * Math.abs(Math.sin(t * 2.5 + i * 1.7))));
        ctx.fillRect(rand(i) * W, rand(i * 3.1) * H, s, s);
      }
      // 물결치는 오선
      ctx.strokeStyle = rgba('255, 224, 150', 0.75 * a);
      ctx.lineWidth = 1.5;
      for (let l = 0; l < 5; l += 1) {
        const line = [];
        for (let x = -10; x <= reach; x += 14) line.push([x, staveY(x, l)]);
        tracePath(ctx, line);
        ctx.stroke();
      }
      normal(ctx);
      for (let i = 0; i < 16; i += 1) {
        const x = ((i * 47 + t * 120) % (W + 40)) - 20;
        if (x > reach) continue;
        const y = staveY(x, i % 5);
        const color = rgba(['255, 255, 255', '255, 214, 120', '170, 230, 255'][i % 3], a);
        oval(ctx, x, y, 5, 3.8, color, -0.4);
        ctx.fillRect(x + 4, y - 22, 1.6, 22);
        if (i % 2) ctx.fillRect(x + 4, y - 22, 9, 3);
      }
    },
    front(ctx, t, { targets, caster }) {
      additive(ctx);
      [0.1, 0.6, 1.2, 1.8].forEach((at, i) => {
        shockwaves(ctx, caster.x, caster.y, t - at, { count: 1, reach: 360, width: 8, life: 0.8, colors: [['255, 220, 130', '160, 220, 255', '255, 170, 220', '255, 255, 220'][i]], squash: 0.5 });
      });
      targets.forEach((p, k) => {
        const at = 1.66 + k * 0.06;
        beam(ctx, p.x, p.y + 18, 24 * easeOut(prog(t, at, at + 0.2)), '255, 214, 150', 0.8 * pulse(t, at, at + 0.14, at + 0.9));
        const a = pulse(t, at, at + 0.2, at + 1.1);
        ctx.fillStyle = rgba('255, 246, 180', a);
        for (let s = 0; s < 6 && a > 0; s += 1) {
          const ang = t * 3.4 + (s / 6) * TAU;
          const x = p.x + Math.cos(ang) * 26;
          const y = p.y - 4 + Math.sin(ang) * 10;
          ctx.fillRect(x - 3, y - 0.8, 6, 1.6);
          ctx.fillRect(x - 0.8, y - 3, 1.6, 6);
        }
      });
      normal(ctx);
    },
    flash: [[1.8, 0.4, '255, 244, 220', 0.7]],
    shake: [[1.8, 3, 0.3]],
    zoom: [[0, 1], [0.6, 1.18], [1.6, 1.2], [1.95, 1.04], [3, 1]],
  },

  /** 브론 — 달궈진 거대한 망치가 하늘에서 떨어진다. */
  ult_earthsplitter: {
    sky: ['26, 10, 6', '96, 40, 14'],
    back(ctx, t, { c }) {
      const a = prog(t, 0, 0.5) * (1 - prog(t, 2.4, 2.9));
      additive(ctx);
      glow(ctx, c.x, H, 380, '255, 110, 30', 0.5 * a);
      normal(ctx);
      drift(ctx, t, 50, ['255, 170, 70', '255, 90, 30'], a, { speed: 90 });
    },
    front(ctx, t, { c, tiles }) {
      const gone = prog(t, 1.75, 1.95);
      if (t > 0.1 && gone < 1) {
        const y = t < 1 ? lerp(-210, c.y - 6, easeIn(prog(t, 0.62, 1.0))) : c.y - 6 + Math.sin(t * 70) * 1.2;
        const heat = prog(t, 0.2, 0.9);
        ctx.save();
        ctx.globalAlpha = 1 - gone;
        ctx.translate(c.x, y);
        for (const [color, x0, y0, w, h] of [
          ['#3c2416', -9, -260, 18, 210], ['#8a5a30', -9, -260, 6, 210],
          ['#f0c05a', -12, -250, 24, 7], ['#f0c05a', -12, -204, 24, 7], ['#f0c05a', -12, -158, 24, 7], ['#f0c05a', -12, -112, 24, 7],
          ['#23262f', -78, -62, 156, 70], ['#4c5264', -78, -62, 156, 12], ['#6d7690', -78, -62, 156, 4],
          [rgba('255, 120, 34', heat), -78, -16, 156, 24], [rgba('255, 236, 150', heat), -78, 0, 156, 8],
          ['#f0c05a', -84, -44, 8, 36], ['#f0c05a', 76, -44, 8, 36],
        ]) {
          ctx.fillStyle = color;
          ctx.fillRect(x0, y0, w, h);
        }
        ctx.restore();
        additive(ctx);
        glow(ctx, c.x, y, 130, '255, 130, 40', 0.5 * heat * (1 - gone));
        normal(ctx);
      }
      additive(ctx);
      const hit = t - 1;
      if (hit >= 0) {
        cracks(ctx, c.x, c.y + 14, prog(hit, 0, 0.25), 300, '255, 100, 30', 1 - prog(t, 2.4, 2.9), 5);
        shockwaves(ctx, c.x, c.y + 14, hit, { count: 1, reach: 320, width: 16, life: 0.5, colors: ['255, 206, 140'], squash: 0.4 });
        burst(ctx, c.x, c.y + 10, hit, 60, ['255, 220, 140', '160, 120, 90', '255, 120, 40'], { seed: 12, speed: 280, life: 0.8, size: 5, up: 0.8 });
      }
      const boom = t - 1.7;
      if (boom >= 0) {
        const fade = 1 - prog(boom, 0.55, 1.1);
        tiles.forEach((p, i) => flameColumn(ctx, p.x, p.y + 18, 190 * easeOut(prog(boom, i * 0.03, 0.2 + i * 0.03)), 20, t, fade, i * 4));
        burst(ctx, c.x, c.y, boom, 90, ['255, 230, 150', '255, 130, 40', '120, 80, 60'], { seed: 66, speed: 380, life: 1, size: 6, up: 0.7 });
      }
      normal(ctx);
    },
    flash: [[1.0, 0.18, '255, 232, 190', 0.8], [1.7, 0.36, '255, 226, 170', 0.95]],
    shake: [[0.62, 3, 0.35], [1.0, 18, 0.5], [1.7, 14, 0.7]],
    zoom: [[0, 1], [0.5, 1.06], [0.98, 1.28], [1.1, 1.14], [1.7, 1.24], [1.9, 1.04], [2.9, 1]],
  },

  /** 가렛 — 불이 꺼진 사이, 소리 없는 다섯 번의 칼자국. */
  ult_moonless_heist: {
    sky: ['2, 2, 8', '8, 6, 22'],
    dim: 0.97,
    back(ctx, t) {
      const a = prog(t, 0.05, 0.4) * (1 - prog(t, 2.2, 2.8));
      disc(ctx, W * 0.74, 66, 38, rgba('226, 232, 255', 0.95 * a));
      disc(ctx, W * 0.74 + 16, 58, 35, rgba('4, 3, 14', a));
      additive(ctx);
      glow(ctx, W * 0.74 - 8, 68, 130, '130, 150, 255', 0.3 * a);
      normal(ctx);
    },
    front(ctx, t, { c }) {
      const hold = 1 - prog(t, 2.0, 2.06);
      [[0.55, -0.5], [0.7, 0.62], [0.85, -1.32], [1.0, 0.12], [1.15, 1.35]].forEach(([at, ang], i) => {
        const bright = 1 - prog(t, at + 0.08, at + 0.4) * 0.65;
        cutLine(ctx, c.x + (rand(i) - 0.5) * 26, c.y + (rand(i * 3) - 0.5) * 22, ang, 360 * easeOut(prog(t, at - 0.03, at + 0.07)), 1.8, '150, 120, 255', bright * hold);
      });
      const boom = t - 2.0;
      if (boom < 0) return;
      additive(ctx);
      // 화면이 유리처럼 깨진다
      const a = 1 - prog(boom, 0.3, 0.85);
      for (let i = 0; i < 44 && a > 0; i += 1) {
        const ang = rand(i * 1.3) * TAU;
        const sp = 120 + rand(i * 2.1) * 420;
        const x = c.x + Math.cos(ang) * (20 + sp * boom);
        const y = c.y + Math.sin(ang) * (16 + sp * boom * 0.8) + 260 * boom * boom;
        const s = 7 + rand(i * 5) * 17;
        const rot = rand(i) * TAU + boom * (rand(i * 7) - 0.5) * 14;
        fillPoly(ctx, [
          [x + Math.cos(rot) * s, y + Math.sin(rot) * s],
          [x + Math.cos(rot + 2.3) * s * 0.7, y + Math.sin(rot + 2.3) * s * 0.7],
          [x + Math.cos(rot + 4) * s * 0.5, y + Math.sin(rot + 4) * s * 0.5],
        ], rgba(i % 3 ? '170, 160, 255' : '255, 255, 255', 0.75 * a));
      }
      shockwaves(ctx, c.x, c.y, boom, { count: 2, reach: 380, width: 10, life: 0.5, colors: ['200, 190, 255'], squash: 0.6 });
      burst(ctx, c.x, c.y, boom, 40, ['255, 226, 120', '255, 250, 200'], { seed: 31, speed: 240, life: 0.85, size: 4.5, up: 0.9 });
      normal(ctx);
    },
    flash: [[2.0, 0.3, '226, 222, 255', 0.95]],
    silhouette: [0.4, 2.0, '58, 52, 108', null],
    shake: [[0.55, 2, 0.1], [0.85, 2, 0.1], [1.15, 3, 0.12], [2.0, 15, 0.5]],
    zoom: [[0, 1.1], [0.5, 1.4], [1.95, 1.62], [2.06, 1.1], [2.9, 1]],
  },

  /** 몽글이 — 커다랗게 부풀어 왕처럼 떨어진다. */
  ult_royal_bounce: {
    sky: ['74, 18, 56', '236, 128, 168'],
    back(ctx, t, { c }) {
      const out = 1 - prog(t, 2.3, 2.8);
      additive(ctx);
      rays(ctx, c.x, c.y - 40, 14, 420, '255, 236, 130', 0.32 * prog(t, 0.2, 0.6) * out, t * 0.7, 0.8);
      normal(ctx);
      for (let i = 0; i < 24; i += 1) {
        const u = (rand(i) + t * 0.45) % 1;
        ring(ctx, rand(i * 3) * W, H - u * H, 4 + rand(i * 2) * 8, 1.4, rgba('255, 226, 238', 0.6 * (1 - u) * out));
      }
    },
    front(ctx, t, { c }) {
      const fall = easeIn(prog(t, 0.7, 1.15));
      const gone = prog(t, 2.0, 2.3);
      if (t > 0.35 && gone < 1) {
        const land = Math.max(0, t - 1.15);
        const squash = t < 1.15 ? 1.16 - fall * 0.1 : 1 - 0.42 * Math.exp(-land * 6) * Math.cos(land * 22);
        const y = lerp(-120, c.y + 22, fall);
        const r = 78 * (1 - gone);
        const rx = r / Math.sqrt(squash);
        const ry = r * 0.84 * squash;
        ctx.globalAlpha = 0.97;
        oval(ctx, c.x, y - ry, rx + 2.5, ry + 2.5, '#8f2650');
        oval(ctx, c.x, y - ry, rx, ry, '#f2789e');
        oval(ctx, c.x - rx * 0.16, y - ry * 1.16, rx * 0.74, ry * 0.7, '#ffb4ca');
        oval(ctx, c.x - rx * 0.42, y - ry * 1.5, rx * 0.2, ry * 0.13, '#fff5f8', -0.5);
        for (const side of [-1, 1]) {
          oval(ctx, c.x + side * rx * 0.28, y - ry * 0.98, rx * 0.13, ry * 0.2, '#ffffff');
          oval(ctx, c.x + side * rx * 0.27, y - ry * 0.94, rx * 0.07, ry * 0.13, '#4a1028');
        }
        const cy = y - ry * 1.98;
        ctx.fillStyle = '#b0781a';
        ctx.fillRect(c.x - 31, cy - 9, 62, 13);
        for (let i = -1; i <= 1; i += 1) {
          fillPoly(ctx, [[c.x + i * 21 - 12, cy - 6], [c.x + i * 21, cy - 34 + Math.abs(i) * 6], [c.x + i * 21 + 12, cy - 6]], '#ffd84a');
        }
        ctx.fillRect(c.x - 31, cy - 8, 62, 8);
        ctx.fillStyle = '#e83a56';
        ctx.fillRect(c.x - 3, cy - 7, 6, 6);
        ctx.globalAlpha = 1;
      }
      additive(ctx);
      [1.15, 1.75].forEach((at, i) => {
        shockwaves(ctx, c.x, c.y + 16, t - at, { count: 1, reach: 300 + i * 130, width: 14, life: 0.58, colors: ['255, 206, 224'], squash: 0.4 });
        burst(ctx, c.x, c.y + 8, t - at, 70, ['255, 150, 190', '255, 255, 255', '255, 232, 130'], { seed: 40 + i * 20, speed: 300 + i * 60, life: 0.9, size: 6, up: 0.9 });
      });
      normal(ctx);
    },
    flash: [[1.15, 0.18, '255, 232, 242', 0.8], [1.75, 0.28, '255, 250, 224', 0.8]],
    shake: [[1.15, 17, 0.5], [1.75, 11, 0.45]],
    zoom: [[0, 1], [0.6, 1.04], [1.12, 1.2], [1.25, 1.08], [2.8, 1]],
  },

  /** 발렌 — 빛을 삼키는 검은 구멍. */
  sk_abyssal_nova: {
    sky: ['10, 0, 16', '60, 4, 34'],
    back(ctx, t, { caster }) {
      const a = prog(t, 0, 0.4) * (1 - prog(t, 2.0, 2.5));
      const r = t < 1.55 ? lerp(10, 84, easeInOut(prog(t, 0.1, 1.3))) * (1 - easeIn(prog(t, 1.35, 1.55)) * 0.92) : 0;
      if (r <= 1) return;
      const y = caster.y - 60;
      additive(ctx);
      glow(ctx, caster.x, y, r * 3.4 + 20, '255, 30, 90', 0.7 * a);
      normal(ctx);
      for (let i = 0; i < 9; i += 1) {
        const k = i / 9;
        const spin = t * (9 - i * 0.6) + i;
        ctx.strokeStyle = rgba(i % 2 ? '255, 70, 120' : '160, 40, 220', a * (0.9 - k * 0.6));
        ctx.lineWidth = 3.4 - k * 2.4;
        ctx.beginPath();
        ctx.ellipse(caster.x, y, r * (1.15 + k * 1.5), r * (0.34 + k * 0.5), -0.3, spin, spin + 3.6);
        ctx.stroke();
      }
      disc(ctx, caster.x, y, r, '#040006');
      ring(ctx, caster.x, y, r, 2.4, rgba('255, 150, 180', a));
    },
    front(ctx, t, { caster, tiles }) {
      const y = caster.y - 60;
      const suck = prog(t, 0.1, 0.5) * (1 - prog(t, 1.4, 1.55));
      additive(ctx);
      for (let i = 0; i < 70 && suck > 0; i += 1) {
        const u = (rand(i) + t * 0.9) % 1;
        const ang = rand(i * 3.3) * TAU + u * 2.6;
        const d = (1 - u) * 340;
        ctx.fillStyle = rgba(i % 2 ? '255, 110, 150' : '190, 110, 255', suck * u);
        ctx.fillRect(caster.x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.7, 3 - u * 1.6, 3 - u * 1.6);
      }
      const boom = t - 1.55;
      if (boom >= 0) {
        glow(ctx, caster.x, y, 520 * easeOut(prog(boom, 0, 0.3)), '230, 20, 90', 0.8 * (1 - prog(boom, 0.4, 0.92)));
        shockwaves(ctx, caster.x, caster.y, boom, { count: 4, reach: 520, width: 18, gap: 0.08, colors: ['255, 70, 120', '190, 60, 255'], squash: 0.46 });
        tiles.forEach((p, i) => beam(ctx, p.x, p.y + 16, 17, '255, 40, 110', 0.8 * pulse(boom, i * 0.012, 0.1 + i * 0.012, 0.62)));
        burst(ctx, caster.x, y, boom, 100, ['255, 90, 140', '170, 60, 255', '255, 220, 235'], { seed: 14, speed: 440, life: 0.92, size: 5 });
      }
      normal(ctx);
    },
    flash: [[1.55, 0.4, '255, 226, 240', 0.95]],
    silhouette: [1.3, 1.55, '12, 0, 14', '230, 40, 90'],
    shake: [[0.4, 3, 1.1], [1.55, 20, 0.8]],
    zoom: [[0, 1], [1.3, 1.14], [1.52, 1.34], [1.62, 1.03], [2.5, 1]],
  },

  /** 교단장 — 하늘에 매달린 처형검. */
  sk_stigma_execution: {
    sky: ['20, 0, 8', '84, 8, 18'],
    back(ctx, t, { c }) {
      additive(ctx);
      sigil(ctx, c.x, c.y + 8, 120 * easeOut(prog(t, 0, 0.4)), t * 1.3, '255, 60, 80', 0.95 * (1 - prog(t, 1.5, 1.9)), 0.5, 7);
      normal(ctx);
    },
    front(ctx, t, { c, tiles }) {
      const gone = prog(t, 1.4, 1.8);
      if (gone < 1) {
        const hang = t < 0.72 ? 40 * (1 - easeOut(prog(t, 0.1, 0.6))) : 0;
        const y = lerp(70, c.y + 14, easeIn(prog(t, 0.72, 1.1))) - hang;
        ctx.globalAlpha = (1 - gone) * prog(t, 0.05, 0.3);
        for (const [color, x0, y0, w, h] of [
          ['#5a0c1c', -17, -190, 34, 164], ['#d4304c', -12, -190, 10, 164], ['#ffd0d8', -2, -190, 3, 176],
          ['#2a1418', -44, -198, 88, 11], ['#2a1418', -6, -240, 12, 44],
        ]) {
          ctx.fillStyle = color;
          ctx.fillRect(c.x + x0, y + y0, w, h);
        }
        fillPoly(ctx, [[c.x - 17, y - 27], [c.x, y + 8], [c.x + 17, y - 27]], '#d4304c');
        ctx.globalAlpha = 1;
      }
      const boom = t - 1.1;
      if (boom < 0) return;
      const fade = 1 - prog(boom, 0.35, 0.78);
      additive(ctx);
      tiles.forEach((p, i) => flameColumn(ctx, p.x, p.y + 18, 130 * easeOut(prog(boom, i * 0.02, 0.2 + i * 0.02)), 17, t, fade, i * 3));
      cracks(ctx, c.x, c.y + 14, prog(boom, 0, 0.2), 180, '255, 40, 70', fade, 3);
      shockwaves(ctx, c.x, c.y + 12, boom, { count: 2, reach: 340, width: 14, life: 0.5, colors: ['255, 120, 140'] });
      burst(ctx, c.x, c.y, boom, 60, ['255, 120, 110', '255, 220, 190'], { seed: 23, speed: 300, life: 0.75, size: 4.5 });
      normal(ctx);
    },
    flash: [[1.1, 0.3, '255, 226, 220', 0.85]],
    shake: [[1.1, 16, 0.55]],
    zoom: [[0, 1], [0.7, 1.1], [1.08, 1.3], [1.2, 1.05], [1.9, 1]],
  },

  /** 타락한 수호목 — 땅속에서 뿌리가 솟구친다. */
  sk_worldroot_burst: {
    sky: ['10, 16, 6', '42, 54, 16'],
    back() {},
    front(ctx, t, { c, tiles }) {
      additive(ctx);
      cracks(ctx, c.x, c.y + 14, prog(t, 0.1, 0.9), 200, '170, 220, 60', (1 - prog(t, 1.5, 1.9)) * 0.9, 9);
      normal(ctx);
      tiles.forEach((p, k) => {
        for (let i = 0; i < 4; i += 1) {
          const at = 0.98 + (k % 8) * 0.025 + i * 0.02;
          const up = easeOut(prog(t, at, at + 0.14)) * (1 - prog(t, 1.5, 1.85));
          const off = (i - 1.5) * 11;
          spike(ctx, p.x + off, p.y + 20, (tiles.length > 14 ? 40 + Math.abs(i - 1.5) * 14 : 92 - Math.abs(i - 1.5) * 16) * up, tiles.length > 14 ? 6 : 8, off * 0.9 + Math.sin(k + i) * 8, '#c89a5c', '#7e522a', '#3a2010');
        }
        burst(ctx, p.x, p.y + 10, t - 1.0 - (k % 8) * 0.025, 10, ['150, 110, 60', '120, 200, 70', '90, 60, 34'], { seed: k * 9, speed: 190, life: 0.7, size: 5, up: 0.9 });
      });
    },
    flash: [[1.0, 0.2, '236, 255, 190', 0.55]],
    shake: [[0.15, 4, 0.8], [1.0, 15, 0.55]],
    zoom: [[0, 1], [0.9, 1.16], [1.05, 1.05], [1.9, 1]],
  },
};

// ---------------------------------------------------------------------------
// 전장 전체를 쓰는 보스 기술: 위험 칸마다 같은 장면을 펼친다
// ---------------------------------------------------------------------------

const eruption = (sky, paint, { at = 1.0, flashRgb, shake = 15, back = null }) => ({
  sky,
  dim: 0.82,
  back: back || (() => {}),
  front(ctx, t, spot) {
    // 터지기 전, 칸마다 차오르는 빛
    const warn = pulse(t, 0.1, at - 0.05, at + 0.05);
    additive(ctx);
    if (warn > 0) for (const p of spot.tiles) ring(ctx, p.x, p.y + 4, 22 * (1 - prog(t, 0.1, at) * 0.6), 2, rgba(flashRgb, warn * 0.8), 0.6);
    normal(ctx);
    paint(ctx, t, spot, at);
  },
  flash: [[at, 0.3, flashRgb, 0.8]],
  shake: [[0.2, 3, at - 0.2], [at, shake, 0.6]],
  zoom: [[0, 1], [at - 0.05, 1.06], [at + 0.08, 1], [at + 0.9, 1]],
});

const fireField = (ctx, t, { tiles }, at) => {
  const boom = t - at;
  if (boom < 0) return;
  const fade = 1 - prog(boom, 0.4, 0.85);
  additive(ctx);
  tiles.forEach((p, i) => {
    const d = (i % 7) * 0.018;
    flameColumn(ctx, p.x, p.y + 18, (90 + rand(i) * 50) * easeOut(prog(boom, d, d + 0.18)), 17, t, fade, i * 3);
    if (i % 3 === 0) burst(ctx, p.x, p.y, boom - d, 9, ['255, 210, 120', '255, 100, 40'], { seed: i * 5, speed: 190, life: 0.7, size: 4, up: 0.8 });
  });
  normal(ctx);
};

const shadowField = (ctx, t, { tiles }, at) => {
  const boom = t - at;
  if (boom < 0) return;
  const fade = 1 - prog(boom, 0.22, 0.55);
  ctx.globalAlpha = fade;
  tiles.forEach((p, i) => {
    const up = easeOut(prog(boom, (i % 6) * 0.015, 0.12 + (i % 6) * 0.015));
    // 칸의 양옆에서 솟아 가운데 선 사람을 가리지 않는다
    for (const k of [-1, 1]) {
      spike(ctx, p.x + k * 17, p.y + 18, (50 + (i % 3) * 7) * up, 6, -k * 5, '#e29cff', '#7a2cb8', '#1c0834');
      spike(ctx, p.x + k * 9, p.y + 20, 20 * up, 5, k * 2, '#c070f0', '#5a1c94', '#1c0834');
    }
  });
  ctx.globalAlpha = 1;
};

Object.assign(SCENES, {
  sk_root_wave: { ...SCENES.sk_worldroot_burst, dim: 0.8 },
  sk_leaf_tempest: {
    sky: ['22, 20, 4', '96, 72, 14'],
    dim: 0.82,
    back() {},
    front(ctx, t, { tiles, caster }) {
      const a = prog(t, 0.1, 0.5) * (1 - prog(t, 1.6, 2.1));
      // 소용돌이치는 잎사귀
      for (let i = 0; i < 150 && a > 0; i += 1) {
        const ang = rand(i) * TAU + t * (3.4 + rand(i * 3) * 2);
        const d = 96 + rand(i * 5) * 420 * (0.7 + 0.3 * Math.sin(t * 2 + i));
        oval(ctx, caster.x + Math.cos(ang) * d, caster.y + Math.sin(ang) * d * 0.62, 5 + rand(i * 7) * 4, 2.4, rgba(['214, 150, 40', '168, 92, 26', '120, 140, 40', '230, 200, 90'][i % 4], a), ang + 1.2);
      }
      additive(ctx);
      for (let i = 0; i < 7; i += 1) {
        ctx.strokeStyle = rgba('255, 236, 160', a * 0.5);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(caster.x, caster.y, 100 + i * 55, 62 + i * 34, 0, t * (5 - i * 0.3) + i, t * (5 - i * 0.3) + i + 1.6);
        ctx.stroke();
      }
      [0.7, 0.95, 1.35].forEach((at, w) => tiles.forEach((p, i) => {
        if (i % 2 === w % 2) cutLine(ctx, p.x, p.y, -0.6 + w * 0.9 + rand(i) * 0.4, 34, 1.6, '255, 220, 120', pulse(t, at, at + 0.04, at + 0.3));
      }));
      normal(ctx);
    },
    flash: [[1.35, 0.25, '255, 240, 190', 0.7]],
    shake: [[0.6, 5, 0.6], [1.35, 14, 0.5]],
    zoom: [[0, 1], [1.3, 1.08], [1.45, 1], [2.1, 1]],
  },
  sk_execution_marks: eruption(['24, 2, 8', '90, 18, 10'], fireField, { at: 1.1, flashRgb: '255, 206, 170' }),
  sk_stigma_inferno: eruption(['30, 4, 4', '120, 34, 8'], fireField, { at: 1.0, flashRgb: '255, 196, 130', shake: 18 }),
  sk_stigma_ring: eruption(['30, 4, 4', '120, 34, 8'], fireField, { at: 1.0, flashRgb: '255, 196, 130', shake: 18 }),
  sk_shadow_lattice: eruption(['8, 2, 22', '42, 12, 70'], shadowField, { at: 1.0, flashRgb: '220, 170, 255' }),
  sk_chain_judgment: eruption(['6, 8, 26', '30, 36, 84'], (ctx, t, { c }, at) => {
    const boom = t - at;
    // 네 귀퉁이에서 조여 오는 사슬
    const pull = easeOut(prog(t, 0.2, at - 0.1));
    const gone = 1 - prog(t, at + 0.25, at + 0.6);
    ctx.strokeStyle = rgba('170, 190, 235', gone);
    ctx.lineWidth = 3;
    for (const [sx, sy] of [[-30, -30], [W + 30, -30], [-30, H + 30], [W + 30, H + 30]]) {
      for (let k = 0; k < 26; k += 1) {
        const u = (k / 25) * pull;
        const x = lerp(sx, c.x, u);
        const y = lerp(sy, c.y, u);
        ctx.beginPath();
        ctx.ellipse(x, y, 7, k % 2 ? 2.5 : 5, Math.atan2(c.y - sy, c.x - sx), 0, TAU);
        ctx.stroke();
      }
    }
    if (boom < 0) return;
    additive(ctx);
    beam(ctx, c.x, c.y + 30, 96 * (1 - prog(boom, 0.1, 0.7)), '120, 150, 255', 1);
    for (let s = 0; s < 4; s += 1) bolt(ctx, c.x + (rand(s) - 0.5) * 220, -20, c.x, c.y + 14, s * 11, 3.4, '150, 170, 255', 1 - prog(boom, s * 0.05, 0.35 + s * 0.05));
    shockwaves(ctx, c.x, c.y + 12, boom, { reach: 400, width: 15, colors: ['170, 190, 255'] });
    burst(ctx, c.x, c.y, boom, 70, ['200, 214, 255', '120, 140, 255'], { seed: 9, speed: 340, life: 0.8, size: 4.5 });
    normal(ctx);
  }, { at: 1.15, flashRgb: '214, 224, 255', shake: 18 }),
  sk_abyss_judgment: {
    ...SCENES.sk_abyssal_nova,
    flash: [[1.6, 0.4, '255, 226, 240', 0.95]],
    front(ctx, t, spot) {
      SCENES.sk_abyssal_nova.front(ctx, t - 0.05, spot);
      shadowField(ctx, t, spot, 1.6);
    },
  },
});

function activeScene(ult) {
  if (!ult || ult.t < 0) return null;
  return SCENES[ult.skillId] || null;
}

export function hasUltimateScene(skillId) {
  return Boolean(SCENES[skillId]);
}

/** 그리기에 필요한 좌표를 엔진의 격자 정보에서 구한다. */
function layout(ult) {
  if (ult._layout) return ult._layout;
  const at = (p) => battleCellCenter(p.col, p.row);
  const targets = (ult.targets || []).map(at);
  const tiles = (ult.tiles || []).map(at);
  const caster = at(ult.caster);
  const pool = targets.length > 0 ? targets : tiles.length > 0 ? tiles : [caster];
  const c = ult.focusTile
    ? at(ult.focusTile)
    : { x: pool.reduce((s, p) => s + p.x, 0) / pool.length, y: pool.reduce((s, p) => s + p.y, 0) / pool.length };
  ult._layout = { caster, targets, tiles, allies: (ult.allies || []).map(at), c };
  return ult._layout;
}

function keyframe(frames, t) {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i += 1) {
    const [t0, v0] = frames[i - 1];
    const [t1, v1] = frames[i];
    if (t <= t1) return lerp(v0, v1, easeInOut(prog(t, t0, t1)));
  }
  return frames[frames.length - 1][1];
}

/** 확대와 흔들림. 전투 화면 전체에 건다. */
export function getUltimateCamera(ult) {
  const scene = activeScene(ult);
  if (!scene) return null;
  const { c, caster } = layout(ult);
  const scale = Math.max(1, keyframe(scene.zoom, ult.t));
  const toTarget = easeInOut(prog(ult.t, 0.3, 0.6));
  const pull = clamp01((scale - 1) * 2.4);
  let amp = 0;
  for (const [at, power, dur] of scene.shake) {
    if (ult.t >= at && ult.t < at + dur) amp = Math.max(amp, power * (1 - (ult.t - at) / dur));
  }
  return {
    scale,
    x: lerp(W / 2, lerp(caster.x, c.x, toTarget), pull),
    y: lerp(H / 2, lerp(caster.y, c.y, toTarget), pull),
    shakeX: Math.sin(ult.t * 91) * amp,
    shakeY: Math.cos(ult.t * 77) * amp * 0.8,
  };
}

/** 실루엣 구간이면 유닛을 칠할 단색을, 아니면 null을 준다. */
export function getUltimateSilhouette(ult) {
  const span = activeScene(ult)?.silhouette;
  return span && ult.t >= span[0] && ult.t < span[1] ? `rgb(${span[2]})` : null;
}

/** 격자 위, 유닛 아래에 깔리는 무대. */
export function drawUltimateBack(ctx, ult) {
  const scene = activeScene(ult);
  if (!scene) return;
  const { t, length } = ult;
  const a = easeOut(prog(t, 0, 0.28)) * (1 - prog(t, length - 0.5, length));
  const dim = scene.dim ?? 0.95;
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rgba(scene.sky[0], dim * a));
  g.addColorStop(1, rgba(scene.sky[1], dim * 0.86 * a));
  fillScreen(ctx, g);
  if (scene.silhouette?.[3] && getUltimateSilhouette(ult)) {
    fillScreen(ctx, rgba(scene.silhouette[3], prog(t, scene.silhouette[0], scene.silhouette[0] + 0.1)));
  } else {
    scene.back(ctx, t, layout(ult));
  }
  ctx.restore();
}

/** 유닛 위에 얹는 주 연출과 섬광. */
export function drawUltimateFront(ctx, ult) {
  const scene = activeScene(ult);
  if (!scene) return;
  const { t, finalAt } = ult;
  const spot = layout(ult);
  ctx.save();
  scene.front(ctx, t, spot);
  additive(ctx);
  speedLines(ctx, spot.c.x, spot.c.y, t, '255, 255, 255', 0.55 * pulse(t, finalAt - 0.32, finalAt - 0.04, finalAt + 0.12));
  normal(ctx);
  for (const [at, dur, rgb, power] of scene.flash) {
    if (t >= at && t < at + dur) fillScreen(ctx, rgba(rgb, power * Math.pow(1 - (t - at) / dur, 2)));
  }
  ctx.restore();
}
