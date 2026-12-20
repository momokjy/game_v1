/**
 * 갈래길의 그림: 원화 배경에 색과 소품을 입힌 전투 배경, 새 필드 소품과 가구, 지역별 색조.
 * 원화 파일은 건드리지 않는다. 같은 이름의 배경 그림이 자산에 추가되면 그쪽을 먼저 쓴다.
 */
import { createSurface, getSurfaceEpoch } from './surface.mjs';
import { hash2 } from './fieldFx.mjs';

/** base: 바탕이 되는 원화 배경. 바닥·지형 그림도 이 이름을 따른다. */
export const BATTLE_SCENES = Object.freeze({
  mine: { base: 'ruins' }, lake: { base: 'road' }, swamp: { base: 'woods' }, crypt: { base: 'ruins' }, tower: { base: 'sanctum' },
});

const W = 1280;
const H = 720;

function wash(ctx, mode, color, alpha = 1) {
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function glow(ctx, x, y, r, rgb, alpha) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(0.4, `rgba(${rgb}, ${alpha * 0.42})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
}

function crystal(ctx, x, y, s, hue) {
  for (const [dx, h, lean] of [[-9, 26, -5], [8, 22, 6], [0, 40, 0]]) {
    const bx = x + dx * s;
    const w = 7 * s;
    const top = y - h * s;
    ctx.fillStyle = `hsl(${hue}, 70%, 34%)`;
    ctx.beginPath();
    ctx.moveTo(bx - w, y);
    ctx.lineTo(bx - w * 0.8 + lean * s, top + 9 * s);
    ctx.lineTo(bx + lean * s, top);
    ctx.lineTo(bx + lean * s, y);
    ctx.fill();
    ctx.fillStyle = `hsl(${hue}, 82%, 62%)`;
    ctx.beginPath();
    ctx.moveTo(bx + lean * s, top);
    ctx.lineTo(bx + w * 0.8 + lean * s, top + 9 * s);
    ctx.lineTo(bx + w, y);
    ctx.lineTo(bx + lean * s, y);
    ctx.fill();
    ctx.fillStyle = `hsla(${hue}, 100%, 90%, 0.85)`;
    ctx.fillRect(Math.round(bx + lean * s), Math.round(top + 5 * s), Math.max(1, 2 * s), h * s * 0.5);
  }
}

const PAINTERS = {
  mine(ctx) {
    wash(ctx, 'color', '#7a4f2c', 0.72);
    wash(ctx, 'multiply', '#b98a62');
    // 양탄자 자리에는 광차 선로를 깐다
    ctx.fillStyle = '#4a3422';
    ctx.fillRect(0, 338, W, 110);
    for (let i = 0; i < 900; i += 1) {
      const x = hash2(i, 3) * W;
      const y = 340 + hash2(i, 9) * 106;
      ctx.fillStyle = ['#5d432c', '#3b2819', '#6f5236', '#2f2014'][i % 4];
      ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 4 + (i % 3) * 2, 2 + (i % 2) * 2);
    }
    for (let x = -10; x < W; x += 44) {
      const skew = Math.round(hash2(x, 1) * 4);
      ctx.fillStyle = '#2a1a0e';
      ctx.fillRect(x + 4, 352 + skew, 22, 84);
      ctx.fillStyle = '#7b5a36';
      ctx.fillRect(x, 350 + skew, 22, 82);
      ctx.fillStyle = '#94704a';
      ctx.fillRect(x, 350 + skew, 22, 4);
      ctx.fillStyle = '#5f4226';
      ctx.fillRect(x + 7, 356 + skew, 2, 74);
    }
    for (const y of [364, 412]) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(0, y + 8, W, 5);
      ctx.fillStyle = '#6d6f78';
      ctx.fillRect(0, y, W, 8);
      ctx.fillStyle = '#b9bcc6';
      ctx.fillRect(0, y, W, 2);
      ctx.fillStyle = '#3d3e46';
      ctx.fillRect(0, y + 6, W, 2);
    }
    for (const [x, y, s, h] of [[62, 250, 1.5, 190], [1216, 236, 1.7, 190], [30, 640, 2, 176], [1238, 650, 1.6, 200], [1190, 690, 1.1, 190]]) {
      crystal(ctx, x, y, s, h);
      glow(ctx, x, y - 20 * s, 90 * s, '60, 190, 220', 0.2);
    }
    for (const x of [200, 535, 745, 1080]) glow(ctx, x, 130, 210, '255, 150, 60', 0.3);
  },
  lake(ctx) {
    wash(ctx, 'color', '#3f6fb8', 0.5);
    wash(ctx, 'multiply', '#7f9be0');
    // 개울에 비친 달
    glow(ctx, 640, 60, 330, '170, 205, 255', 0.5);
    ctx.fillStyle = '#f4f8ff';
    for (let i = 0; i < 26; i += 1) {
      const w = 12 + hash2(i, 2) * 60 * (1 - Math.abs(i - 13) / 15);
      ctx.globalAlpha = 0.5 + hash2(i, 5) * 0.4;
      ctx.fillRect(Math.round(560 + (hash2(i, 7) - 0.5) * 90 - w / 2), 66 + i * 2, Math.round(w), 2);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 70; i += 1) {
      const x = hash2(i, 31) * W;
      const y = 90 + hash2(i, 32) * 600;
      glow(ctx, x, y, 9 + hash2(i, 33) * 12, i % 3 ? '170, 220, 255' : '214, 190, 255', 0.5);
    }
  },
  swamp(ctx) {
    wash(ctx, 'saturation', '#6c7a50', 0.45);
    wash(ctx, 'multiply', '#a7b184');
    for (const [x, y, rx, ry] of [[250, 300, 150, 26], [960, 250, 190, 30], [640, 560, 230, 34], [120, 560, 130, 24], [1110, 590, 140, 26]]) {
      ctx.fillStyle = '#1f2f25';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#39523a';
      ctx.beginPath();
      ctx.ellipse(x, y + 3, rx - 8, ry - 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(196, 224, 170, 0.35)';
      for (let i = 0; i < 9; i += 1) ctx.fillRect(Math.round(x + (hash2(i, x) - 0.5) * rx * 1.5), Math.round(y + (hash2(i, y) - 0.5) * ry), 10 + (i % 4) * 8, 2);
    }
    for (const [y, a] of [[90, 0.42], [300, 0.16], [560, 0.22]]) {
      const g = ctx.createLinearGradient(0, y - 90, 0, y + 90);
      g.addColorStop(0, 'rgba(198, 212, 178, 0)');
      g.addColorStop(0.5, `rgba(198, 212, 178, ${a})`);
      g.addColorStop(1, 'rgba(198, 212, 178, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 90, W, 180);
    }
  },
  crypt(ctx) {
    wash(ctx, 'color', '#3c5f96', 0.62);
    wash(ctx, 'multiply', '#8ea6d6');
    for (const x of [200, 535, 745, 1080]) glow(ctx, x, 130, 190, '70, 170, 255', 0.42);
    // 바닥에 번진 서리
    ctx.fillStyle = '#dff0ff';
    for (let i = 0; i < 1500; i += 1) {
      const a = hash2(i, 41);
      const x = hash2(i, 42) * W;
      const y = 200 + hash2(i, 43) * 520;
      const edge = Math.min(1, Math.min(x, W - x) / 300);
      if (a < edge * 0.8) continue;
      ctx.globalAlpha = 0.14 + a * 0.3;
      ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 2 + (i % 4) * 2, 2);
    }
    ctx.globalAlpha = 1;
  },
  tower(ctx) {
    wash(ctx, 'hue', '#2b55c8', 0.85);
    wash(ctx, 'multiply', '#b7bdf0');
    for (let i = 0; i < 90; i += 1) {
      const x = 260 + hash2(i, 51) * 780;
      const y = hash2(i, 52) * 100;
      const s = hash2(i, 53) > 0.85 ? 4 : 2;
      ctx.globalAlpha = 0.5 + hash2(i, 54) * 0.5;
      ctx.fillStyle = i % 5 ? '#e8f0ff' : '#ffe9b0';
      ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, s, s);
    }
    ctx.globalAlpha = 1;
    glow(ctx, 640, 40, 340, '120, 150, 255', 0.3);
  },
};

const sceneCache = new Map();
let epoch = -1;

function remember(store, key, make) {
  if (epoch !== getSurfaceEpoch()) {
    epoch = getSurfaceEpoch();
    sceneCache.clear();
    propCache.clear();
  }
  if (!store.has(key)) store.set(key, make());
  return store.get(key);
}

/** 원화 배경 한 장을 지역의 색과 소품으로 다시 꾸민 판. */
export function getSceneBackdrop(sceneId, baseImage) {
  const paint = PAINTERS[sceneId];
  if (!paint || !baseImage) return baseImage;
  return remember(sceneCache, sceneId, () => {
    const surface = createSurface(W, H);
    const ctx = surface?.getContext?.('2d');
    if (!ctx || typeof ctx.createRadialGradient !== 'function' || typeof ctx.ellipse !== 'function') return baseImage;
    ctx.drawImage(baseImage, 0, 0, W, H);
    paint(ctx);
    return surface;
  });
}

// ---------------------------------------------------------------------------
// 필드 색조: 바닥과 사람까지 한꺼번에 물들여 같은 타일도 다른 곳처럼 보이게 한다
// ---------------------------------------------------------------------------
export const FIELD_GRADES = Object.freeze({
  mine: { mul: '#e0b68a', dark: 'rgba(22, 10, 2, 0.52)', glow: '255, 160, 70' },
  lake: { mul: '#98ade6', dark: null, stars: true },
  swamp: { mul: '#a9b789', dark: null, fog: '206, 220, 186' },
  crypt: { mul: '#adc0ee', dark: 'rgba(2, 8, 30, 0.5)', glow: '90, 170, 255' },
  tower: { mul: '#a9b0f4', dark: 'rgba(6, 4, 34, 0.52)', glow: '150, 160, 255' },
  harbor: { mul: '#fff0dc', dark: null },
  dusk: { mul: '#ffd9b0', dark: null },
});

export function drawFieldGrade(ctx, grade, viewW, viewH, camX, camY, time) {
  if (!grade || typeof ctx.createLinearGradient !== 'function') return;
  ctx.save();
  if (grade.mul) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = grade.mul;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (grade.fog) {
    for (let i = 0; i < 5; i += 1) {
      const w = 300 + i * 40;
      const x = ((i * 190 + time * (7 + i * 2) - camX * 0.9) % (viewW + w * 2)) - w;
      const px = x < -w ? x + viewW + w * 2 : x;
      const y = ((i * 97 - camY * 0.9) % (viewH + 160) + viewH + 160) % (viewH + 160) - 80;
      const g = ctx.createRadialGradient(px + w / 2, y + 40, 4, px + w / 2, y + 40, w / 2);
      g.addColorStop(0, `rgba(${grade.fog}, 0.26)`);
      g.addColorStop(1, `rgba(${grade.fog}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(px, y - 60, w, 220);
    }
  }
  if (grade.stars) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i += 1) {
      const x = ((hash2(i, 5) * 900 - camX * 0.97) % viewW + viewW) % viewW;
      const y = ((hash2(i, 6) * 700 - camY * 0.97) % viewH + viewH) % viewH;
      const a = 0.25 + 0.35 * Math.sin(time * (1 + hash2(i, 7) * 2) + i);
      if (a <= 0.05) continue;
      ctx.fillStyle = `rgba(190, 220, 255, ${a.toFixed(3)})`;
      ctx.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, 1.5, 1.5);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 필드 소품과 가구 (2배 해상도로 그려 32px 칸에 맞춘다)
// ---------------------------------------------------------------------------
const propCache = new Map();

function prop(key, w, h, draw) {
  const surface = remember(propCache, key, () => {
    const s = createSurface(w, h);
    const ctx = s?.getContext?.('2d');
    if (ctx && typeof ctx.fillRect === 'function') {
      const box = (x, y, bw, bh, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, bw, bh);
      };
      draw(box, ctx);
    }
    return s;
  });
  return { drawSrc: surface, width: w / 2, height: h / 2 };
}

/** 나무판: 윗면 밝게, 아래 어둡게, 결을 긋는다. */
function plank(box, x, y, w, h, [hi, mid, lo, line] = ['#b98552', '#93633a', '#6a4426', '#3b2413']) {
  box(x, y, w, h, line);
  box(x + 2, y + 2, w - 4, h - 4, mid);
  box(x + 2, y + 2, w - 4, 2, hi);
  box(x + 2, y + h - 6, w - 4, 4, lo);
}

const WARES = ['#d24a3a', '#e8b03c', '#4f9a58', '#4a7fc4', '#b86ac0', '#e88a4a'];

const PROPS = {
  campfire: (f) => prop(`campfire${f}`, 64, 72, (box) => {
    box(8, 54, 48, 12, '#2b2119');
    for (const [x, y] of [[6, 52], [16, 60], [30, 62], [44, 60], [52, 52], [12, 46], [46, 46]]) {
      box(x, y, 10, 8, '#4a4a52');
      box(x, y, 10, 3, '#8b8b96');
    }
    box(16, 48, 32, 6, '#5f3b1f');
    box(20, 44, 26, 5, '#8a5a30');
    const sway = [0, 3, -2, 2][f % 4];
    box(20, 30, 24, 20, '#d9481c');
    box(24 + sway, 18, 16, 28, '#f5822a');
    box(27 + sway, 10 + (f % 2) * 3, 9, 30, '#ffb13d');
    box(28, 30, 8, 16, '#fff0a8');
    box(18 - sway, 24, 5, 10, '#f5822a');
    box(44 + sway, 22, 4, 8, '#ffb13d');
  }),
  ore_vein: () => prop('ore_vein', 64, 64, (box) => {
    for (const [x, y, w, h] of [[6, 30, 52, 30], [14, 18, 38, 20], [22, 10, 20, 12]]) box(x, y, w, h, '#4b3a2e');
    for (const [x, y, w, h] of [[10, 32, 44, 22], [18, 20, 30, 14], [25, 12, 14, 8]]) box(x, y, w, h, '#75604e');
    box(12, 32, 40, 3, '#96806a');
    box(20, 20, 26, 3, '#a8927a');
    for (const [x, y] of [[18, 38], [34, 44], [28, 26], [42, 34], [24, 50], [46, 48]]) {
      box(x, y, 8, 6, '#b5542c');
      box(x, y, 8, 2, '#ffb27a');
      box(x + 2, y + 1, 2, 2, '#fff0d0');
    }
  }),
  crystal: () => prop('crystal', 64, 84, (box, ctx) => {
    if (typeof ctx.beginPath === 'function' && typeof ctx.lineTo === 'function') crystal(ctx, 32, 80, 1.75, 188);
  }),
  grave: (v) => prop(`grave${v}`, 64, 72, (box) => {
    box(10, 60, 46, 8, '#2c2a34');
    box(14, 18, 36, 46, '#4b4b58');
    box(18, 12, 28, 8, '#4b4b58');
    box(16, 20, 30, 40, '#7d7f90');
    box(20, 14, 24, 8, '#8f92a4');
    box(16, 20, 4, 40, '#a4a8ba');
    if (v % 2) {
      box(28, 24, 6, 22, '#4b4b58');
      box(22, 30, 18, 5, '#4b4b58');
    } else {
      for (const y of [28, 35, 42]) box(22, y, 18 - (y % 3) * 3, 3, '#565868');
    }
    if (v > 1) box(36, 18, 3, 20, '#3a3a46');
    box(10, 58, 14, 5, '#5f7a4a');
  }),
  stalagmite: (v) => prop(`stalag${v}`, 64, 80, (box) => {
    for (const [cx, base, h] of [[20, 14, 30 + v * 6], [40, 16, 52 - v * 5], [52, 8, 22]]) {
      for (let i = 0; i < h; i += 2) {
        const w = Math.max(2, Math.round(base * (1 - i / h)));
        box(cx - w, 76 - i, w * 2, 2, '#4a3b30');
        box(cx - w + 2, 76 - i, Math.max(1, w), 2, i % 8 < 2 ? '#a08a74' : '#7c6856');
      }
    }
  }),
  mushroom: (v) => prop(`mush${v}`, 64, 64, (box) => {
    for (const [x, y, s] of [[20, 58, 1], [42, 60, 0.7], [32, 46, 1.3]].slice(0, 2 + (v % 2))) {
      box(x - 4 * s, y - 16 * s, 8 * s, 16 * s, '#d9cdb0');
      box(x - 14 * s, y - 26 * s, 28 * s, 11 * s, '#6f3f86');
      box(x - 10 * s, y - 30 * s, 20 * s, 5 * s, '#9a62b4');
      box(x - 6 * s, y - 26 * s, 4 * s, 4 * s, '#f0d8ff');
      box(x + 4 * s, y - 23 * s, 4 * s, 4 * s, '#f0d8ff');
    }
  }),
  reeds: (v) => prop(`reeds${v}`, 64, 72, (box) => {
    for (let i = 0; i < 9; i += 1) {
      const x = 8 + i * 6;
      const h = 30 + Math.round(hash2(i, v) * 28);
      box(x, 68 - h, 3, h, i % 2 ? '#4f7046' : '#6b8c54');
      if (i % 3 === 0) box(x - 1, 60 - h, 5, 12, '#7a5230');
    }
  }),
  boat: () => prop('boat', 128, 72, (box) => {
    box(10, 34, 108, 26, '#3b2413');
    box(4, 30, 120, 8, '#b98552');
    box(14, 38, 100, 16, '#8a5a34');
    box(22, 54, 84, 6, '#5d3a20');
    box(24, 22, 8, 12, '#93633a');
    box(46, 34, 34, 4, '#5d3a20');
    box(62, 4, 4, 34, '#6a4426');
    box(66, 6, 30, 20, '#e8dcc0');
    box(66, 20, 30, 6, '#c8b894');
  }),
  bed: (v) => prop(`bed${v}`, 64, 96, (box) => {
    plank(box, 6, 6, 52, 14);
    box(8, 18, 48, 70, '#3b2413');
    box(10, 20, 44, 18, '#f4eee0');
    box(14, 23, 36, 12, '#ffffff');
    box(10, 38, 44, 46, ['#b23a3a', '#3f6db0', '#4f8f5a'][v % 3]);
    box(10, 38, 44, 6, ['#d86a5c', '#7aa6dc', '#86bf86'][v % 3]);
    box(10, 74, 44, 4, ['#d8a640', '#e8e0c8', '#e8d28a'][v % 3]);
    plank(box, 6, 84, 52, 10);
  }),
  table: (v) => prop(`table${v}`, 64, 64, (box) => {
    box(10, 42, 8, 20, '#4a2e18');
    box(46, 42, 8, 20, '#4a2e18');
    plank(box, 2, 22, 60, 26);
    if (v % 3 === 0) {
      box(14, 16, 12, 12, '#e8e0d0');
      box(16, 14, 8, 4, '#b5542c');
      box(38, 18, 14, 8, '#d8a640');
    } else if (v % 3 === 1) {
      box(12, 24, 20, 14, '#f0e6c8');
      box(14, 27, 14, 2, '#7a6a50');
      box(14, 31, 10, 2, '#7a6a50');
      box(42, 12, 6, 16, '#e8e8f0');
      box(43, 8, 4, 5, '#ffb13d');
    } else {
      box(24, 12, 14, 16, '#5a8a52');
      box(20, 8, 22, 8, '#e87a9a');
      box(28, 5, 6, 5, '#ffe27a');
    }
  }),
  shelf: (v) => prop(`shelf${v}`, 64, 96, (box) => {
    plank(box, 2, 4, 60, 88);
    for (let r = 0; r < 3; r += 1) {
      box(8, 12 + r * 26, 48, 20, '#2a180c');
      for (let i = 0; i < 8; i += 1) {
        const c = WARES[Math.floor(hash2(i, r + v * 5) * WARES.length)];
        const h = 12 + Math.round(hash2(i, r * 3 + v) * 7);
        if (hash2(i, r * 7 + v) > 0.14) box(10 + i * 6, 32 + r * 26 - h, 5, h, c);
      }
    }
  }),
  pots: (v) => prop(`pots${v}`, 64, 60, (box) => {
    for (const [x, y, s] of [[10, 18, 1], [34, 24, 0.85]]) {
      box(x, y + 8 * s, 24 * s, 28 * s, '#6f3d24');
      box(x + 2, y + 9 * s, 20 * s, 24 * s, v % 2 ? '#4f7f9c' : '#b0683c');
      box(x + 4, y + 12 * s, 5 * s, 16 * s, v % 2 ? '#8fc0d8' : '#dc9a64');
      box(x + 4, y, 16 * s, 8 * s, '#8a5230');
      box(x + 2, y + 18 * s, 20 * s, 3, '#f0e0b8');
    }
  }),
  hearth: (f) => prop(`hearth${f}`, 128, 112, (box) => {
    box(4, 4, 120, 104, '#4a4248');
    for (let r = 0; r < 7; r += 1) for (let i = 0; i < 6; i += 1) {
      const c = hash2(i, r);
      box(8 + i * 19 + (r % 2) * 6, 8 + r * 14, 16, 12, c > 0.6 ? '#8d838a' : c > 0.3 ? '#7a7078' : '#6a6068');
    }
    box(0, 34, 128, 10, '#93633a');
    box(0, 34, 128, 3, '#c89262');
    box(28, 50, 72, 58, '#1a1012');
    box(40, 94, 48, 10, '#5f3b1f');
    const s = [0, 4, -3, 2][f % 4];
    box(42, 74, 44, 24, '#d9481c');
    box(50 + s, 62, 28, 34, '#f5822a');
    box(57 + s, 56 + (f % 2) * 4, 14, 38, '#ffb13d');
    box(58, 78, 12, 18, '#fff0a8');
  }),
  stall: (v) => prop(`stall${v}`, 128, 112, (box) => {
    const c = [['#c8453a', '#f4e8d0'], ['#3f78b8', '#f4e8d0'], ['#4f9a58', '#f8ecc8']][v % 3];
    box(8, 30, 6, 76, '#5d3a20');
    box(114, 30, 6, 76, '#5d3a20');
    for (let i = 0; i < 8; i += 1) {
      box(i * 16, 6, 16, 26, c[i % 2]);
      box(i * 16 + 2, 32, 12, 6, c[i % 2]);
      box(i * 16, 26, 16, 4, 'rgba(0,0,0,0.16)');
    }
    box(0, 4, 128, 4, '#7a5230');
    plank(box, 6, 70, 116, 36);
    for (let i = 0; i < 11; i += 1) {
      const col = WARES[Math.floor(hash2(i, v * 3 + 2) * WARES.length)];
      box(12 + i * 10, 60 + (i % 2) * 3, 8, 10, col);
      box(12 + i * 10, 60 + (i % 2) * 3, 8, 3, 'rgba(255,255,255,0.45)');
    }
  }),
  anchor: () => prop('anchor', 64, 80, (box) => {
    box(28, 14, 8, 56, '#3f434e');
    box(30, 14, 3, 56, '#8b92a4');
    box(16, 24, 32, 6, '#565c6a');
    box(24, 4, 16, 12, '#565c6a');
    box(28, 8, 8, 4, '#1c1e26');
    box(8, 52, 8, 14, '#565c6a');
    box(48, 52, 8, 14, '#565c6a');
    box(12, 64, 40, 8, '#565c6a');
    box(12, 64, 40, 2, '#8b92a4');
  }),
  nets: () => prop('nets', 64, 64, (box) => {
    box(6, 10, 5, 52, '#6a4426');
    box(53, 10, 5, 52, '#6a4426');
    for (let i = 0; i < 10; i += 1) {
      box(10, 14 + i * 4, 44, 1, '#c8b894');
      box(11 + i * 4.6, 12, 1, 42, '#c8b894');
    }
    box(22, 30, 14, 6, '#7aa6c8');
    box(34, 28, 4, 10, '#7aa6c8');
  }),
  cart: () => prop('cart', 80, 72, (box) => {
    box(6, 22, 68, 34, '#2f2a2e');
    box(10, 26, 60, 26, '#6a5a52');
    box(10, 26, 60, 4, '#9a8678');
    for (const x of [16, 30, 44, 56]) box(x, 14, 14, 12, x % 4 ? '#8a6a50' : '#b5542c');
    for (const x of [14, 52]) {
      box(x, 52, 16, 16, '#1e1c22');
      box(x + 4, 56, 8, 8, '#7a7a86');
    }
  }),
  anvil: () => prop('anvil', 64, 56, (box) => {
    box(22, 30, 20, 22, '#4a2e18');
    box(8, 14, 48, 12, '#565c6a');
    box(8, 14, 48, 3, '#b0b6c4');
    box(20, 26, 24, 6, '#3a3e48');
  }),
  sparkle: (f) => prop(`sparkle${f}`, 64, 64, (box) => {
    const r = [4, 8, 12, 8][f % 4];
    box(31, 40 - r, 2, r * 2, '#fff6c8');
    box(32 - r, 39, r * 2, 2, '#fff6c8');
    box(29, 37, 6, 6, '#ffffff');
  }),
  ladder: () => prop('ladder', 64, 64, (box) => {
    box(4, 6, 56, 54, '#140d0a');
    box(8, 10, 48, 46, '#0a0605');
    box(16, 4, 6, 56, '#a87848');
    box(42, 4, 6, 56, '#a87848');
    for (let y = 10; y < 58; y += 11) box(18, y, 28, 5, '#c89262');
  }),
  cave_mouth: () => prop('cave_mouth', 96, 96, (box) => {
    for (let y = 0; y < 92; y += 4) {
      const half = y < 30 ? 16 + y : 46;
      box(48 - half, y, half * 2, 4, y % 12 < 4 ? '#8a7a66' : '#6e604e');
    }
    for (let y = 20; y < 92; y += 4) {
      const half = y < 44 ? 8 + (y - 20) * 0.9 : 30;
      box(48 - half, y, half * 2, 4, '#0d0806');
    }
    box(14, 36, 8, 56, '#7a5230');
    box(74, 36, 8, 56, '#7a5230');
    box(10, 30, 76, 10, '#93633a');
    box(10, 30, 76, 3, '#c89262');
    box(24, 48, 4, 8, '#ffb13d');
    box(68, 48, 4, 8, '#ffb13d');
  }),
  crypt_stairs: () => prop('crypt_stairs', 64, 64, (box) => {
    box(2, 2, 60, 60, '#23242e');
    for (let i = 0; i < 6; i += 1) {
      box(8, 8 + i * 9, 48, 9, `rgb(${112 - i * 18}, ${116 - i * 18}, ${136 - i * 18})`);
      box(8, 8 + i * 9, 48, 2, `rgb(${158 - i * 20}, ${162 - i * 20}, ${184 - i * 20})`);
    }
    box(2, 2, 6, 60, '#5a5e70');
    box(56, 2, 6, 60, '#5a5e70');
  }),
  tower_gate: () => prop('tower_gate', 128, 192, (box) => {
    box(12, 30, 104, 158, '#23264a');
    for (let r = 0; r < 12; r += 1) for (let i = 0; i < 5; i += 1) box(16 + i * 20 + (r % 2) * 6, 34 + r * 13, 17, 11, hash2(i, r) > 0.5 ? '#4a4f86' : '#3c406e');
    for (let i = 0; i < 6; i += 1) box(8 + i * 20, 16, 14, 18, '#4a4f86');
    box(40, 96, 48, 92, '#0a0a20');
    box(44, 88, 40, 10, '#0a0a20');
    box(40, 92, 4, 96, '#a8b0ff');
    box(84, 92, 4, 96, '#a8b0ff');
    box(56, 52, 16, 16, '#ffe9a0');
    box(60, 46, 8, 28, '#ffe9a0');
    box(50, 56, 28, 8, '#ffe9a0');
    box(52, 110, 24, 78, '#2c3a8a');
    box(58, 118, 12, 70, '#6a7cf0');
  }),
  rune_door: () => prop('rune_door', 64, 96, (box) => {
    box(0, 4, 64, 92, '#2a2c3a');
    box(4, 8, 56, 84, '#555a72');
    box(30, 8, 4, 84, '#23242e');
    for (const [x, y] of [[14, 24], [42, 24], [14, 52], [42, 52]]) {
      box(x, y, 10, 14, '#23305c');
      box(x + 3, y + 3, 4, 8, '#7ab8ff');
    }
  }),
};

/** 애니메이션이 있는 소품의 장수. */
const FRAMES = { campfire: 8, hearth: 8, sparkle: 5 };

export function isWildProp(id) {
  return Boolean(PROPS[id]);
}

export function getWildProp(id, tx, ty, time = 0) {
  const make = PROPS[id];
  if (!make) return null;
  if (FRAMES[id]) return make(Math.floor(time * FRAMES[id] + tx * 1.3) % 4);
  return make(Math.floor(hash2(tx, ty, 17) * 4));
}

/** 빛을 내는 소품: 어두운 곳에서는 둘레를 밝힌다. */
export const PROP_LIGHTS = Object.freeze({
  campfire: { r: 110, rgb: '255, 150, 62' }, hearth: { r: 120, rgb: '255, 150, 62' }, crystal: { r: 70, rgb: '70, 200, 235' },
  tower_gate: { r: 110, rgb: '150, 160, 255' }, rune_door: { r: 50, rgb: '110, 170, 255' }, mushroom: { r: 40, rgb: '190, 120, 230' },
});
