import { TILE_SIZE } from '../core/constants.mjs';
import { PALETTE, hexToRgba } from './palette.mjs';
import {
  createSurface,
  getSurfaceEpoch,
  px,
  rect,
  hline,
  vline,
  outlineRect,
  ellipseFill,
  circleFill,
} from './surface.mjs';

export const TILE_NAMES = Object.freeze([
  'grass',           // 0
  'grass_flower',    // 1
  'dirt',            // 2
  'cobble',          // 3
  'water',           // 4
  'bridge',          // 5
  'stone_floor',     // 6
  'stone_wall',      // 7
  'sanctum_floor',   // 8
  'abyss_chasm',     // 9
  'vine_bridge',     // 10
  'cathedral_floor', // 11
  'wood_floor',      // 12
  'ruin_wall',       // 13
]);

export const KNOWN_GROUND_IDS = Object.freeze([
  'grass',
  'grass_flower',
  'dirt',
  'dirt_path',
  'cobble',
  'stone_floor',
  'cathedral_floor',
  'carpet_red',
  'carpet_blue',
  'wood_floor',
  'water',
  'bridge',
  'wood_bridge',
  'vine_bridge',
  'wall_stone',
  'stone_wall',
  'wall_wood',
  'tree_base',
  'hedge',
  'cliff',
  'ruins_floor',
  'wall_ruins',
  'ruin_wall',
  'sanctum_floor',
  'wall_sanctum',
  'abyss_chasm',
]);

export const KNOWN_DECOR_IDS = Object.freeze([
  'tree_trunk',
  'tree_canopy',
  'pine_trunk',
  'pine_canopy',
  'house_wall',
  'house_door',
  'house_window',
  'roof_red',
  'roof_blue',
  'roof_gold',
  'cathedral_wall',
  'cathedral_glass',
  'fountain',
  'torch_wall',
  'signpost',
  'sign',
  'bush',
  'rock',
  'pillar',
  'pillar_base',
  'pillar_top',
  'altar',
  'barrier_seal',
  'gate_closed',
  'gate_open',
  'vine_barrier',
  'vine_bridge',
  'fence',
  'wooden_fence',
  'barrel',
  'crate',
  'shop_counter',
  'flower_planter',
  'lamp',
  'statue',
  'brazier',
  'stairs_up',
  'stairs_down',
  // 갈래길의 소품과 가구(wildFx.mjs가 그린다)
  'campfire', 'ore_vein', 'crystal', 'grave', 'stalagmite', 'mushroom', 'reeds', 'boat', 'bed', 'table', 'shelf', 'pots', 'hearth',
  'stall', 'anchor', 'nets', 'cart', 'anvil', 'sparkle', 'ladder', 'cave_mouth', 'crypt_stairs', 'tower_gate', 'rune_door',
]);

export const DECOR_IDS = KNOWN_DECOR_IDS;

const KNOWN_GROUND_SET = new Set(KNOWN_GROUND_IDS);
const KNOWN_DECOR_SET = new Set(KNOWN_DECOR_IDS);

export const OVERHEAD_ONLY_IDS = new Set([
  'tree_canopy',
  'pine_canopy',
  'roof_red',
  'roof_blue',
  'roof_gold',
  'pillar_top',
]);

let cachedEpoch = -1;
const tileCache = new Map();
const decorCache = new Map();

function syncCacheEpoch() {
  const epoch = getSurfaceEpoch();
  if (epoch !== cachedEpoch) {
    tileCache.clear();
    decorCache.clear();
    cachedEpoch = epoch;
  }
}

export function normalizeTileName(tileId) {
  if (typeof tileId === 'number' && Number.isFinite(tileId)) {
    const idx = Math.floor(tileId);
    return TILE_NAMES[idx] || 'grass';
  }
  if (typeof tileId === 'string') {
    if (KNOWN_GROUND_SET.has(tileId)) return tileId;
    if (tileId === 'void') return 'void';
    const parsed = Number(tileId);
    if (Number.isInteger(parsed) && TILE_NAMES[parsed]) {
      return TILE_NAMES[parsed];
    }
  }
  return 'grass';
}

// ---------- Ground Tile Painters (32x32) ----------

function drawGrassBase(ctx, v) {
  const g = PALETTE.grass;
  rect(ctx, 0, 0, 32, 32, g[2]);
  const patches = [
    [[2, 3, 7, 4], [19, 15, 7, 5], [8, 23, 6, 4], [24, 4, 5, 4]],
    [[11, 2, 6, 4], [3, 18, 7, 4], [22, 22, 6, 5], [16, 8, 5, 3]],
    [[5, 9, 7, 4], [20, 4, 6, 5], [13, 24, 7, 4], [2, 25, 5, 4]],
    [[15, 13, 8, 5], [2, 5, 5, 4], [23, 19, 6, 4], [7, 17, 5, 4]],
  ][v];
  rect(ctx, patches[0][0], patches[0][1], patches[0][2], patches[0][3], g[1]);
  rect(ctx, patches[1][0], patches[1][1], patches[1][2], patches[1][3], g[1]);
  rect(ctx, patches[2][0], patches[2][1], patches[2][2], patches[2][3], g[3]);
  rect(ctx, patches[3][0], patches[3][1], patches[3][2], patches[3][3], g[3]);

  const bladeSets = [
    [[4, 6], [14, 5], [25, 10], [9, 17], [21, 20], [12, 28], [27, 26]],
    [[7, 4], [22, 7], [12, 13], [27, 15], [5, 22], [18, 25], [25, 29]],
    [[3, 10], [17, 6], [26, 12], [11, 20], [22, 23], [6, 28], [15, 27]],
    [[6, 8], [19, 4], [28, 9], [4, 18], [15, 16], [23, 27], [10, 25]],
  ][v];
  for (const [bx, by] of bladeSets) {
    px(ctx, bx, by, g[3]);
    px(ctx, bx - 1, by - 1, g[0]);
    px(ctx, bx + 1, by - 1, g[1]);
    px(ctx, bx, by - 2, g[0]);
  }
  // Warm earth micro-specks
  px(ctx, (5 + v * 7) % 30, (14 + v * 5) % 30, PALETTE.dirt[2]);
  px(ctx, (21 + v * 3) % 30, (9 + v * 11) % 30, PALETTE.dirt[3]);
}

function drawDirtGravel(ctx, v, isPath) {
  const d = PALETTE.dirt;
  rect(ctx, 0, 0, 32, 32, isPath ? d[1] : d[2]);
  // Soft undulating organic gravel patches
  const ox = (v * 5) % 12;
  const oy = (v * 7) % 12;
  rect(ctx, 2 + ox, 3 + oy, 9, 5, isPath ? d[0] : d[1]);
  rect(ctx, (18 + ox) % 22, (16 + oy) % 24, 8, 6, isPath ? d[2] : d[3]);
  rect(ctx, (6 + oy) % 24, (22 + ox) % 24, 7, 4, d[2]);

  // Grainy sandy pebbles
  for (let i = 0; i < 14; i += 1) {
    const px0 = ((i * 11 + v * 7 + i * v * 3) % 29) + 1;
    const py0 = ((i * 17 + v * 5 + i * 3) % 29) + 1;
    px(ctx, px0, py0, i % 3 === 0 ? d[0] : i % 3 === 1 ? d[3] : d[2]);
    if (i % 4 === 0) {
      px(ctx, px0 + 1, py0 + 1, d[3]);
    }
  }
}

function drawDiamondCobble(ctx, v) {
  const c = PALETTE.cobble;
  rect(ctx, 0, 0, 32, 32, c[4]); // Deep mortar bed
  for (let y = 0; y < 32; y += 1) {
    for (let x = 0; x < 32; x += 1) {
      const u = (x + y) & 15;
      const w = (x - y + 64) & 15;
      if (u === 0 || w === 0) {
        // Dark mortar line already c[4]
        continue;
      }
      const cu = Math.floor((x + y) / 16);
      const cw = Math.floor((x - y + 64) / 16);
      const cellHash = ((cu * 7 + cw * 13 + v * 3) & 7);
      let col = cellHash < 2 ? c[1] : cellHash < 6 ? c[2] : c[3];
      if (u === 1 || w === 1) {
        col = c[0]; // Top-left 1px highlight bevel
      } else if (u === 15 || w === 15) {
        col = c[3]; // Bottom-right bevel shadow
      } else if (((x * 13 + y * 19 + v * 5) & 31) === 0) {
        col = c[1]; // Fine mineral grain
      }
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawIvoryMortarStoneWall(ctx, v) {
  const st = PALETTE.stone;
  const mortar = PALETTE.mortarIvory;
  // Bright ivory mortar bed on wall face
  rect(ctx, 0, 0, 32, 32, mortar);

  // Top beveled stone parapet cap (y = 0..8)
  rect(ctx, 0, 0, 32, 9, st[2]);
  hline(ctx, 0, 0, 32, st[0]);
  hline(ctx, 0, 1, 32, st[1]);
  hline(ctx, 0, 7, 32, st[3]);
  hline(ctx, 0, 8, 32, st[4]);
  vline(ctx, (10 + v * 6) % 30, 1, 6, st[3]);
  vline(ctx, (24 + v * 4) % 30, 1, 6, st[3]);

  // Rounded shaded river cobbles embedded in ivory mortar
  const cobbleRows = [
    { y: 12, off: 0, rx: 4, ry: 3 },
    { y: 19, off: 5, rx: 4, ry: 3 },
    { y: 26, off: 1, rx: 4, ry: 3 },
  ];
  for (let r = 0; r < cobbleRows.length; r += 1) {
    const row = cobbleRows[r];
    for (let cIdx = -1; cIdx <= 3; cIdx += 1) {
      const cx = cIdx * 10 + row.off + 4 + ((r + v + cIdx) % 2);
      const cy = row.y;
      if (cx + row.rx < 0 || cx - row.rx >= 32) continue;
      ellipseFill(ctx, Math.max(2, Math.min(29, cx)), cy, row.rx, row.ry, st[4]);
      ellipseFill(ctx, Math.max(2, Math.min(29, cx)), cy, row.rx - 1, row.ry - 1, (r + cIdx) % 2 === 0 ? st[2] : st[1]);
      px(ctx, Math.max(1, Math.min(30, cx - 1)), cy - 1, st[0]);
    }
  }
  hline(ctx, 0, 31, 32, st[4]);
}

function drawWoodHalfTimberWall(ctx, v) {
  const iv = PALETTE.ivory;
  const wd = PALETTE.wood;
  const st = PALETTE.stone;

  // Stucco plaster wall
  rect(ctx, 0, 0, 32, 32, iv[1]);
  hline(ctx, 0, 1, 32, iv[0]);
  // Stone plinth at bottom (y=26..31)
  rect(ctx, 0, 26, 32, 6, st[2]);
  hline(ctx, 0, 26, 32, st[1]);
  hline(ctx, 0, 31, 32, st[4]);
  vline(ctx, 10, 27, 4, st[3]);
  vline(ctx, 22, 27, 4, st[3]);

  // Oak timber frame
  rect(ctx, 0, 0, 32, 3, wd[3]);
  hline(ctx, 0, 0, 32, wd[2]);
  vline(ctx, 0, 0, 26, wd[3]);
  vline(ctx, 1, 0, 26, wd[2]);
  vline(ctx, 30, 0, 26, wd[2]);
  vline(ctx, 31, 0, 26, wd[3]);
  rect(ctx, 0, 23, 32, 3, wd[3]);

  if (v % 2 === 1) {
    // Glowing mullioned cottage window with flower box
    rect(ctx, 7, 6, 18, 13, wd[4]);
    rect(ctx, 8, 7, 16, 11, PALETTE.gold[1]);
    rect(ctx, 9, 8, 6, 4, PALETTE.gold[0]);
    vline(ctx, 15, 7, 11, wd[3]);
    hline(ctx, 8, 12, 16, wd[3]);
    rect(ctx, 6, 19, 20, 4, wd[2]);
    px(ctx, 9, 18, PALETTE.crimson[1]);
    px(ctx, 15, 18, PALETTE.gold[0]);
    px(ctx, 21, 18, PALETTE.crimson[0]);
  } else {
    // Classic half-timbered cross-beams
    vline(ctx, 15, 3, 20, wd[2]);
    vline(ctx, 16, 3, 20, wd[3]);
    hline(ctx, 2, 12, 28, wd[2]);
    for (let i = 0; i < 9; i += 1) {
      px(ctx, 3 + i, 4 + i, wd[2]);
      px(ctx, 28 - i, 4 + i, wd[2]);
    }
  }
}

function drawWoodBridge(ctx) {
  const wd = PALETTE.wood;
  const st = PALETTE.stone;
  const wt = PALETTE.water;

  // Deep water rim top & bottom
  rect(ctx, 0, 0, 32, 32, wt[4]);
  hline(ctx, 0, 1, 32, wt[2]);
  hline(ctx, 0, 30, 32, wt[2]);

  // Timber deck planks
  rect(ctx, 0, 3, 32, 26, wd[4]);
  for (let x = 1; x < 31; x += 5) {
    rect(ctx, x, 5, 4, 22, wd[2]);
    vline(ctx, x, 5, 22, wd[1]);
    vline(ctx, x + 3, 5, 22, wd[3]);
    px(ctx, x + 1, 7, st[3]);
    px(ctx, x + 1, 24, st[3]);
  }

  // Iron chain side-rails
  hline(ctx, 0, 4, 32, st[3]);
  hline(ctx, 0, 27, 32, st[3]);
  for (let x = 2; x < 30; x += 4) {
    rect(ctx, x, 3, 2, 2, st[1]);
    rect(ctx, x, 27, 2, 2, st[1]);
  }

  // Carved stone bollards at bridge corners
  for (const [bx, by] of [[1, 1], [27, 1], [1, 26], [27, 26]]) {
    rect(ctx, bx, by, 4, 5, st[4]);
    rect(ctx, bx + 1, by + 1, 2, 3, st[1]);
    px(ctx, bx + 1, by + 1, st[0]);
  }
}

function drawTileSurface(name, frame, variant) {
  const surf = createSurface(TILE_SIZE, TILE_SIZE);
  const ctx = surf.getContext('2d');
  const f = ((frame % 3) + 3) % 3;
  const v = ((variant % 4) + 4) % 4;

  if (name === 'grass') {
    drawGrassBase(ctx, v);
  } else if (name === 'grass_flower') {
    drawGrassBase(ctx, v);
    const flowers = [
      [6 + (v % 2), 8, PALETTE.gold[0], PALETTE.ivory[0]],
      [21, 7 + (v % 2), PALETTE.crimson[0], PALETTE.gold[0]],
      [14, 19, PALETTE.ice[1], PALETTE.gold[0]],
      [25, 24, PALETTE.ivory[0], PALETTE.gold[1]],
      [7, 25, PALETTE.crimson[1], PALETTE.ivory[0]],
    ];
    for (const [fx, fy, petal, center] of flowers) {
      px(ctx, fx, fy + 2, PALETTE.grass[4]);
      px(ctx, fx - 1, fy, petal);
      px(ctx, fx + 1, fy, petal);
      px(ctx, fx, fy - 1, petal);
      px(ctx, fx, fy + 1, petal);
      px(ctx, fx, fy, center);
    }
  } else if (name === 'dirt_path' || name === 'dirt') {
    drawDirtGravel(ctx, v, name === 'dirt_path');
  } else if (name === 'cobble') {
    drawDiamondCobble(ctx, v);
  } else if (name === 'water') {
    const w = PALETTE.water;
    rect(ctx, 0, 0, 32, 32, w[3]);
    rect(ctx, 0, 3, 32, 9, w[2]);
    rect(ctx, 0, 19, 32, 9, w[2]);
    const shift = f * 5;
    for (let row = 0; row < 4; row += 1) {
      const y = row * 8 + 2;
      const x = (row * 9 + shift) % 24;
      hline(ctx, x, y, 7, w[1]);
      hline(ctx, x + 2, y, 3, w[0]);
      hline(ctx, (x + 15) % 26, y + 4, 5, w[1]);
    }
    px(ctx, (6 + f * 7) % 30, 12, '#ffffff');
    px(ctx, (20 + f * 6) % 30, 26, '#ffffff');
  } else if (name === 'bridge' || name === 'wood_bridge') {
    drawWoodBridge(ctx);
  } else if (name === 'vine_bridge') {
    const em = PALETTE.emerald;
    const wt = PALETTE.water;
    rect(ctx, 0, 0, 32, 32, wt[4]);
    rect(ctx, 0, 3, 32, 26, em[4]);
    for (let x = 0; x < 32; x += 4) {
      rect(ctx, x, 4, 3, 24, em[2]);
      hline(ctx, x, 7 + (x % 8), 4, em[1]);
      hline(ctx, x, 20 - (x % 8), 4, em[0]);
    }
    hline(ctx, 0, 3, 32, em[0]);
    hline(ctx, 0, 28, 32, em[3]);
    px(ctx, 8, 12, PALETTE.heal[0]);
    px(ctx, 22, 18, PALETTE.heal[0]);
  } else if (name === 'stone_floor') {
    const s = PALETTE.stone;
    rect(ctx, 0, 0, 32, 32, s[3]);
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        const sx = c * 16 + 1;
        const sy = r * 16 + 1;
        rect(ctx, sx, sy, 14, 14, (r + c + v) % 2 === 0 ? s[2] : s[1]);
        hline(ctx, sx, sy, 14, s[0]);
        vline(ctx, sx, sy, 14, s[0]);
        hline(ctx, sx, sy + 13, 14, s[4]);
        vline(ctx, sx + 13, sy, 14, s[4]);
      }
    }
    px(ctx, 6 + v * 3, 7, s[4]);
    px(ctx, 7 + v * 3, 8, s[4]);
    px(ctx, 22, 24, PALETTE.ruinMoss[2]);
  } else if (name === 'cathedral_floor') {
    const iv = PALETTE.ivory;
    const gd = PALETTE.gold;
    rect(ctx, 0, 0, 32, 32, iv[3]);
    rect(ctx, 1, 1, 14, 14, iv[0]);
    rect(ctx, 17, 1, 14, 14, iv[1]);
    rect(ctx, 1, 17, 14, 14, iv[1]);
    rect(ctx, 17, 17, 14, 14, iv[0]);
    for (const [cx, cy] of [[16, 16], [0, 0], [31, 0], [0, 31], [31, 31]]) {
      rect(ctx, Math.max(0, cx - 2), Math.max(0, cy - 2), 4, 4, gd[2]);
      px(ctx, cx, cy, gd[0]);
    }
  } else if (name === 'carpet_red' || name === 'carpet_blue') {
    const rp = name === 'carpet_red' ? PALETTE.carpetRed : PALETTE.carpetBlue;
    const gd = PALETTE.gold;
    rect(ctx, 0, 0, 32, 32, rp[3]);
    rect(ctx, 1, 1, 30, 30, rp[2]);
    outlineRect(ctx, 2, 2, 28, 28, gd[2]);
    outlineRect(ctx, 3, 3, 26, 26, rp[1]);
    // Woven diamond medallion
    rect(ctx, 12, 12, 8, 8, rp[3]);
    rect(ctx, 13, 13, 6, 6, rp[1]);
    px(ctx, 15, 15, gd[0]);
    px(ctx, 16, 16, gd[0]);
  } else if (name === 'wood_floor') {
    const wd = PALETTE.wood;
    rect(ctx, 0, 0, 32, 32, wd[4]);
    for (let row = 0; row < 4; row += 1) {
      const y = row * 8;
      rect(ctx, 0, y + 1, 32, 6, (row + v) % 2 === 0 ? wd[1] : wd[2]);
      hline(ctx, 0, y + 1, 32, wd[0]);
      const seam = ((row * 9 + v * 7 + 12) % 26) + 3;
      vline(ctx, seam, y + 1, 6, wd[4]);
      px(ctx, seam - 2, y + 3, wd[3]);
      px(ctx, seam + 2, y + 4, wd[3]);
    }
  } else if (name === 'wall_stone' || name === 'stone_wall') {
    drawIvoryMortarStoneWall(ctx, v);
  } else if (name === 'wall_wood') {
    drawWoodHalfTimberWall(ctx, v);
  } else if (name === 'tree_base') {
    drawGrassBase(ctx, v);
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 22, 13, 8, PALETTE.shadow);
    rect(ctx, 9, 0, 14, 24, wd[4]);
    rect(ctx, 10, 0, 12, 23, wd[2]);
    vline(ctx, 12, 0, 22, wd[1]);
    vline(ctx, 19, 0, 23, wd[3]);
    rect(ctx, 6, 20, 6, 6, wd[3]);
    rect(ctx, 20, 20, 6, 6, wd[3]);
    px(ctx, 8, 21, PALETTE.ruinMoss[1]);
    px(ctx, 23, 22, PALETTE.ruinMoss[1]);
  } else if (name === 'hedge') {
    const cb = PALETTE.curbStone;
    const lf = PALETTE.leaf;
    drawGrassBase(ctx, v);
    // White sculpted stone curb base
    rect(ctx, 1, 22, 30, 9, cb[4]);
    rect(ctx, 2, 23, 28, 7, cb[1]);
    hline(ctx, 2, 23, 28, cb[0]);
    // Dense manicured shrub top
    ellipseFill(ctx, 16, 14, 14, 11, lf[4]);
    ellipseFill(ctx, 16, 13, 13, 10, lf[2]);
    ellipseFill(ctx, 11, 10, 6, 5, lf[1]);
    ellipseFill(ctx, 21, 11, 6, 5, lf[1]);
    px(ctx, 10, 8, lf[0]);
    px(ctx, 20, 9, lf[0]);
    px(ctx, 16, 14, PALETTE.crimson[0]);
  } else if (name === 'cliff') {
    const st = PALETTE.stone;
    const d = PALETTE.dirt;
    const g = PALETTE.grass;
    rect(ctx, 0, 0, 32, 32, d[4]);
    // Grassy overhang lip
    rect(ctx, 0, 0, 32, 8, g[2]);
    hline(ctx, 0, 0, 32, g[0]);
    hline(ctx, 0, 6, 32, g[3]);
    for (let tx = 2; tx < 30; tx += 5) {
      px(ctx, tx + (v % 2), 7, g[2]);
      px(ctx, tx + 1, 8, g[4]);
    }
    // Craggy multi-layer rock ledges
    rect(ctx, 0, 8, 32, 24, d[3]);
    ellipseFill(ctx, 8, 16, 7, 6, st[4]);
    ellipseFill(ctx, 8, 15, 6, 5, d[2]);
    hline(ctx, 4, 11, 7, d[0]);
    ellipseFill(ctx, 23, 18, 8, 7, st[4]);
    ellipseFill(ctx, 23, 17, 7, 6, d[2]);
    hline(ctx, 18, 12, 8, d[0]);
    ellipseFill(ctx, 14, 26, 9, 5, d[4]);
    ellipseFill(ctx, 14, 25, 8, 4, d[2]);
    hline(ctx, 9, 22, 8, d[1]);
    px(ctx, 16, 15, st[4]);
  } else if (name === 'ruins_floor') {
    const rs = PALETTE.ruinsStone;
    const m = PALETTE.ruinMoss;
    rect(ctx, 0, 0, 32, 32, rs[4]);
    rect(ctx, 1, 1, 14, 14, rs[2]);
    rect(ctx, 17, 1, 14, 14, rs[3]);
    rect(ctx, 1, 17, 14, 14, rs[3]);
    rect(ctx, 17, 17, 14, 14, rs[2]);
    hline(ctx, 1, 1, 14, rs[1]);
    hline(ctx, 17, 17, 14, rs[1]);
    // Ancient cracks & moss
    px(ctx, 6, 8, rs[4]);
    px(ctx, 7, 9, rs[4]);
    rect(ctx, 19 + v, 4, 4, 3, m[2]);
    px(ctx, 20 + v, 4, m[0]);
    px(ctx, 4, 24, m[1]);
  } else if (name === 'wall_ruins' || name === 'ruin_wall') {
    const rs = PALETTE.ruinsStone;
    const m = PALETTE.ruinMoss;
    rect(ctx, 0, 0, 32, 32, rs[4]);
    rect(ctx, 0, 0, 32, 7, rs[1]);
    hline(ctx, 0, 0, 32, rs[0]);
    rect(ctx, 1, 8, 14, 10, rs[2]);
    rect(ctx, 17, 8, 14, 10, rs[3]);
    rect(ctx, 1, 20, 20, 11, rs[3]);
    rect(ctx, 23, 20, 8, 11, rs[2]);
    rect(ctx, 2, 7, 6, 4, m[2]);
    px(ctx, 3, 8, m[0]);
    rect(ctx, 21, 24, 5, 4, m[2]);
    // Embedded glowing sconce
    rect(ctx, 14, 15, 4, 6, PALETTE.slate[4]);
    rect(ctx, 14, 11, 4, 4, PALETTE.fire[2]);
    rect(ctx, 15, 11, 2, 3, PALETTE.fire[0]);
  } else if (name === 'sanctum_floor') {
    const ss = PALETTE.sanctumStone;
    const ab = PALETTE.abyss;
    rect(ctx, 0, 0, 32, 32, ss[3]);
    rect(ctx, 1, 1, 30, 30, ss[2]);
    outlineRect(ctx, 2, 2, 28, 28, ss[4]);
    outlineRect(ctx, 5, 5, 22, 22, PALETTE.purple[3]);
    px(ctx, 5, 5, ab[1]);
    px(ctx, 26, 5, ab[1]);
    px(ctx, 5, 26, ab[1]);
    px(ctx, 26, 26, ab[1]);
    rect(ctx, 14, 14, 4, 4, PALETTE.purple[2]);
    px(ctx, 15, 15, ab[0]);
  } else if (name === 'wall_sanctum') {
    const ss = PALETTE.sanctumStone;
    const ab = PALETTE.abyss;
    rect(ctx, 0, 0, 32, 32, ss[4]);
    rect(ctx, 0, 0, 32, 8, ss[1]);
    hline(ctx, 0, 0, 32, ss[0]);
    rect(ctx, 2, 10, 12, 18, ss[2]);
    rect(ctx, 18, 10, 12, 18, ss[2]);
    // Glowing crimson stigma rune strip
    hline(ctx, 3, 14, 26, ab[3]);
    rect(ctx, 14, 12, 4, 8, ab[2]);
    px(ctx, 15, 15, ab[0]);
    hline(ctx, 0, 30, 32, ss[4]);
  } else if (name === 'abyss_chasm') {
    const ab = PALETTE.abyss;
    const sl = PALETTE.slate;
    rect(ctx, 0, 0, 32, 32, sl[4]);
    rect(ctx, 2, 2, 28, 28, '#080410');
    const riftColor = f === 0 ? ab[2] : f === 1 ? ab[1] : ab[0];
    hline(ctx, 4, 8 + f, 10, ab[3]);
    hline(ctx, 7, 9 + f, 5, riftColor);
    hline(ctx, 16, 21 - f, 11, ab[3]);
    hline(ctx, 19, 20 - f, 6, riftColor);
    px(ctx, 12, 15, ab[1]);
    px(ctx, 24, 11, riftColor);
  } else if (name === 'void') {
    rect(ctx, 0, 0, 32, 32, '#0a0b14');
  } else {
    drawGrassBase(ctx, v);
  }

  return surf;
}

/**
 * Returns a cached 32x32 ground tile surface for numeric (0..13) or string tile IDs.
 */
export function getTileSurface(tileId, animFrame = 0, variant = 0) {
  syncCacheEpoch();
  const name = normalizeTileName(tileId);
  const isAnim = name === 'water' || name === 'abyss_chasm';
  const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
  const v = isAnim ? 0 : (((Math.floor(variant) || 0) % 4) + 4) % 4;
  const key = `${name}:${f}:${v}`;
  if (tileCache.has(key)) {
    return tileCache.get(key);
  }
  const surf = drawTileSurface(name, f, v);
  tileCache.set(key, surf);
  return surf;
}

// ---------- Decor & Overhead Painters ----------

function drawDecorSurface(decorId, frame) {
  const isCanopy = decorId === 'tree_canopy' || decorId === 'pine_canopy';
  const isFountain = decorId === 'fountain';
  const w = isCanopy ? 56 : isFountain ? 48 : 32;
  const h = isCanopy ? 48 : isFountain ? 48 : 32;
  const surf = createSurface(w, h);
  const ctx = surf.getContext('2d');
  const f = ((frame % 3) + 3) % 3;

  if (decorId === 'tree_trunk') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 10, 3, PALETTE.shadow);
    rect(ctx, 10, 0, 12, 27, wd[4]);
    rect(ctx, 11, 0, 10, 26, wd[2]);
    vline(ctx, 12, 0, 25, wd[1]);
    vline(ctx, 19, 0, 26, wd[3]);
    rect(ctx, 7, 23, 5, 5, wd[3]);
    rect(ctx, 20, 23, 5, 5, wd[3]);
    px(ctx, 9, 23, PALETTE.ruinMoss[1]);
    px(ctx, 22, 24, PALETTE.ruinMoss[1]);
  } else if (decorId === 'tree_canopy') {
    const lf = PALETTE.leaf;
    // 56x48 lush 6-tone overlapping leaf clusters with deep underside shadow
    ellipseFill(ctx, 28, 28, 25, 17, lf[4]);
    ellipseFill(ctx, 16, 28, 13, 12, lf[4]);
    ellipseFill(ctx, 40, 28, 13, 12, lf[4]);
    ellipseFill(ctx, 28, 23, 23, 15, lf[3]);
    ellipseFill(ctx, 15, 22, 11, 10, lf[2]);
    ellipseFill(ctx, 41, 22, 11, 10, lf[2]);
    ellipseFill(ctx, 28, 17, 17, 12, lf[2]);
    ellipseFill(ctx, 20, 14, 10, 8, lf[1]);
    ellipseFill(ctx, 36, 15, 9, 7, lf[1]);
    ellipseFill(ctx, 27, 9, 10, 6, lf[0]);
    ellipseFill(ctx, 17, 11, 5, 3, lf[0]);
    px(ctx, 24, 7, '#e2ffa0');
    px(ctx, 34, 10, lf[0]);
    px(ctx, 14, 17, lf[0]);
    px(ctx, 41, 18, lf[1]);
  } else if (decorId === 'pine_trunk') {
    const wd = PALETTE.wood;
    const pn = PALETTE.pine;
    ellipseFill(ctx, 16, 28, 9, 3, PALETTE.shadow);
    rect(ctx, 12, 6, 8, 22, wd[4]);
    rect(ctx, 13, 6, 6, 21, wd[3]);
    vline(ctx, 14, 6, 21, wd[2]);
    ellipseFill(ctx, 16, 8, 12, 6, pn[4]);
    ellipseFill(ctx, 16, 7, 10, 5, pn[2]);
  } else if (decorId === 'pine_canopy') {
    const pn = PALETTE.pine;
    for (let y = 3; y < 44; y += 1) {
      const tier = y % 13;
      const half = Math.min(25, Math.floor(y * 0.45 + tier * 0.75));
      hline(ctx, 28 - half, y, half * 2, pn[4]);
      if (half > 2) {
        hline(ctx, 28 - half + 1, y, half * 2 - 2, y < 18 ? pn[1] : pn[2]);
        hline(ctx, 28 - half + 2, y, Math.max(1, half - 2), pn[0]);
      }
    }
  } else if (decorId === 'house_wall') {
    drawWoodHalfTimberWall(ctx, 0);
  } else if (decorId === 'house_door') {
    const wd = PALETTE.wood;
    rect(ctx, 0, 0, 32, 32, PALETTE.ivory[1]);
    rect(ctx, 0, 28, 32, 4, PALETTE.stone[3]);
    rect(ctx, 6, 6, 20, 25, wd[4]);
    rect(ctx, 8, 8, 16, 23, wd[2]);
    vline(ctx, 12, 8, 22, wd[3]);
    vline(ctx, 16, 8, 22, wd[3]);
    vline(ctx, 20, 8, 22, wd[3]);
    rect(ctx, 20, 18, 2, 3, PALETTE.gold[0]);
    hline(ctx, 7, 30, 18, PALETTE.stone[1]);
  } else if (decorId === 'house_window') {
    drawWoodHalfTimberWall(ctx, 1);
  } else if (decorId === 'roof_red' || decorId === 'roof_blue' || decorId === 'roof_gold') {
    const rf =
      decorId === 'roof_red'
        ? PALETTE.roofRed
        : decorId === 'roof_blue'
          ? PALETTE.roofBlue
          : PALETTE.roofGold;
    rect(ctx, 0, 0, 32, 32, rf[3]);
    for (let y = 0; y < 32; y += 6) {
      hline(ctx, 0, y, 32, rf[4]);
      rect(ctx, 0, y + 1, 32, 4, rf[2]);
      hline(ctx, 0, y + 1, 32, rf[0]);
      hline(ctx, 0, y + 2, 32, rf[1]);
      for (let x = (y % 12 === 0 ? 0 : 4); x < 32; x += 8) {
        vline(ctx, x, y + 1, 4, rf[4]);
      }
    }
    hline(ctx, 0, 31, 32, rf[4]);
  } else if (decorId === 'cathedral_wall') {
    const iv = PALETTE.ivory;
    rect(ctx, 0, 0, 32, 32, iv[2]);
    rect(ctx, 0, 0, 32, 4, PALETTE.gold[2]);
    hline(ctx, 0, 1, 32, PALETTE.gold[0]);
    for (let x = 4; x < 30; x += 8) {
      rect(ctx, x, 5, 4, 24, iv[1]);
      vline(ctx, x, 5, 24, iv[0]);
      vline(ctx, x + 3, 5, 24, iv[3]);
    }
    rect(ctx, 0, 28, 32, 4, iv[3]);
  } else if (decorId === 'cathedral_glass') {
    rect(ctx, 0, 0, 32, 32, PALETTE.ivory[2]);
    rect(ctx, 5, 3, 22, 26, PALETTE.navy[4]);
    rect(ctx, 7, 5, 18, 22, PALETTE.water[2]);
    rect(ctx, 13, 6, 6, 20, PALETTE.gold[1]);
    rect(ctx, 8, 12, 16, 5, PALETTE.crimson[1]);
    circleFill(ctx, 16, 14, 4, PALETTE.gold[0]);
    px(ctx, 16, 14, '#ffffff');
  } else if (decorId === 'fountain') {
    const st = PALETTE.stone;
    const wt = PALETTE.water;
    // 48x48 tiered marble fountain with animated water arcs
    ellipseFill(ctx, 24, 30, 22, 16, PALETTE.shadow);
    ellipseFill(ctx, 24, 27, 21, 15, st[4]);
    ellipseFill(ctx, 24, 26, 20, 14, st[1]);
    ellipseFill(ctx, 24, 25, 18, 12, st[0]);
    ellipseFill(ctx, 24, 26, 16, 10, wt[3]);
    ellipseFill(ctx, 24, 25, 14, 8, wt[2]);
    // Animated water ripples in pool
    hline(ctx, 13 + f, 28, 7, wt[1]);
    hline(ctx, 27 - f, 30, 8, wt[1]);
    // Central carved pedestal & upper tier
    rect(ctx, 20, 13, 8, 15, st[4]);
    rect(ctx, 21, 13, 6, 14, st[1]);
    vline(ctx, 22, 13, 13, st[0]);
    ellipseFill(ctx, 24, 15, 9, 4, st[4]);
    ellipseFill(ctx, 24, 14, 8, 3, st[0]);
    ellipseFill(ctx, 24, 14, 5, 2, wt[1]);
    // Central spout & arcing water jets
    rect(ctx, 22, 8, 4, 6, st[2]);
    px(ctx, 23, 4 + (f % 2), '#ffffff');
    px(ctx, 24, 3 + (f % 2), wt[0]);
    px(ctx, 19, 7 + f, wt[0]);
    px(ctx, 28, 7 + f, wt[0]);
    px(ctx, 16, 11 + ((f + 1) % 3), '#ffffff');
    px(ctx, 31, 11 + ((f + 1) % 3), '#ffffff');
    px(ctx, 14, 20 + f, wt[0]);
    px(ctx, 33, 20 + f, wt[0]);
  } else if (decorId === 'torch_wall') {
    rect(ctx, 0, 0, 32, 32, PALETTE.stone[3]);
    rect(ctx, 13, 15, 6, 10, PALETTE.slate[4]);
    rect(ctx, 12, 13, 8, 3, PALETTE.slate[2]);
    const hShift = f === 1 ? -1 : f === 2 ? 1 : 0;
    circleFill(ctx, 16, 10, 4, PALETTE.fire[2]);
    circleFill(ctx, 16 + hShift, 9, 2, PALETTE.fire[1]);
    px(ctx, 16 + hShift, 8, PALETTE.fire[0]);
  } else if (decorId === 'signpost' || decorId === 'sign') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 7, 2, PALETTE.shadow);
    rect(ctx, 14, 12, 4, 16, wd[4]);
    rect(ctx, 15, 12, 2, 15, wd[2]);
    rect(ctx, 5, 6, 22, 11, wd[4]);
    rect(ctx, 6, 7, 20, 9, wd[1]);
    hline(ctx, 6, 7, 20, wd[0]);
    hline(ctx, 8, 10, 14, wd[3]);
    hline(ctx, 8, 13, 10, wd[3]);
  } else if (decorId === 'bush') {
    const lf = PALETTE.leaf;
    ellipseFill(ctx, 16, 26, 12, 4, PALETTE.shadow);
    ellipseFill(ctx, 16, 18, 12, 9, lf[4]);
    ellipseFill(ctx, 16, 17, 11, 8, lf[2]);
    ellipseFill(ctx, 12, 14, 6, 5, lf[1]);
    ellipseFill(ctx, 20, 15, 5, 4, lf[1]);
    px(ctx, 11, 12, lf[0]);
    px(ctx, 19, 13, lf[0]);
    px(ctx, 22, 18, PALETTE.crimson[0]);
  } else if (decorId === 'rock') {
    const st = PALETTE.stone;
    ellipseFill(ctx, 16, 27, 12, 4, PALETTE.shadow);
    ellipseFill(ctx, 16, 19, 11, 8, st[4]);
    ellipseFill(ctx, 15, 18, 10, 7, st[2]);
    ellipseFill(ctx, 13, 15, 6, 4, st[1]);
    hline(ctx, 10, 13, 5, st[0]);
    px(ctx, 20, 22, PALETTE.ruinMoss[2]);
  } else if (decorId === 'pillar' || decorId === 'pillar_base') {
    const st = PALETTE.stone;
    ellipseFill(ctx, 16, 28, 11, 3, PALETTE.shadow);
    rect(ctx, 6, 22, 20, 9, st[4]);
    rect(ctx, 7, 23, 18, 7, st[2]);
    hline(ctx, 7, 23, 18, st[0]);
    rect(ctx, 9, 0, 14, 23, st[4]);
    rect(ctx, 10, 0, 12, 23, st[2]);
    vline(ctx, 12, 0, 23, st[0]);
    vline(ctx, 19, 0, 23, st[3]);
  } else if (decorId === 'pillar_top') {
    const st = PALETTE.stone;
    rect(ctx, 4, 2, 24, 10, st[4]);
    rect(ctx, 5, 3, 22, 8, st[1]);
    hline(ctx, 5, 3, 22, st[0]);
    rect(ctx, 9, 12, 14, 20, st[4]);
    rect(ctx, 10, 12, 12, 20, st[2]);
    vline(ctx, 12, 12, 20, st[0]);
  } else if (decorId === 'altar') {
    const sl = PALETTE.slate;
    ellipseFill(ctx, 16, 28, 13, 3, PALETTE.shadow);
    rect(ctx, 3, 10, 26, 18, sl[4]);
    rect(ctx, 4, 11, 24, 16, sl[2]);
    hline(ctx, 4, 11, 24, sl[0]);
    rect(ctx, 11, 13, 10, 14, PALETTE.crimson[2]);
    hline(ctx, 12, 13, 8, PALETTE.gold[1]);
    circleFill(ctx, 16, 19, 2, PALETTE.abyss[0]);
  } else if (decorId === 'barrier_seal') {
    const ab = PALETTE.abyss;
    rect(ctx, 0, 0, 32, 32, hexToRgba(ab[3], 0.48));
    outlineRect(ctx, 2, 2, 28, 28, ab[1]);
    circleFill(ctx, 16, 16, 7 + (f % 2), hexToRgba(ab[1], 0.55));
    circleFill(ctx, 16, 16, 4, ab[0]);
    px(ctx, 16, 16, '#ffffff');
  } else if (decorId === 'gate_closed') {
    const st = PALETTE.stone;
    rect(ctx, 0, 0, 32, 32, st[4]);
    rect(ctx, 2, 2, 28, 4, st[2]);
    hline(ctx, 2, 2, 28, st[0]);
    for (let x = 4; x < 30; x += 6) {
      rect(ctx, x, 6, 3, 25, st[3]);
      vline(ctx, x, 6, 25, st[1]);
    }
    hline(ctx, 2, 14, 28, st[2]);
    hline(ctx, 2, 24, 28, st[2]);
    rect(ctx, 13, 13, 6, 5, PALETTE.gold[2]);
    px(ctx, 15, 15, PALETTE.crimson[1]);
  } else if (decorId === 'gate_open') {
    const st = PALETTE.stone;
    // Open iron gate posts flanking carpet
    rect(ctx, 0, 0, 6, 32, st[4]);
    rect(ctx, 1, 1, 4, 30, st[2]);
    rect(ctx, 26, 0, 6, 32, st[4]);
    rect(ctx, 27, 1, 4, 30, st[2]);
    hline(ctx, 0, 0, 32, st[3]);
  } else if (decorId === 'vine_barrier') {
    const lf = PALETTE.leaf;
    const ab = PALETTE.abyss;
    ellipseFill(ctx, 16, 16, 14, 11, lf[4]);
    for (let i = 0; i < 6; i += 1) {
      hline(ctx, 3, 6 + i * 4, 26, lf[2]);
      hline(ctx, 4, 5 + i * 4, 24, lf[1]);
    }
    px(ctx, 9, 10, ab[1]);
    px(ctx, 21, 16, ab[1]);
    px(ctx, 14, 22, ab[0]);
  } else if (decorId === 'vine_bridge') {
    const em = PALETTE.emerald;
    hline(ctx, 0, 4, 32, em[0]);
    hline(ctx, 0, 27, 32, em[0]);
    for (let x = 2; x < 30; x += 6) {
      px(ctx, x, 6, PALETTE.heal[0]);
      px(ctx, x + 2, 25, PALETTE.heal[0]);
    }
  } else if (decorId === 'fence' || decorId === 'wooden_fence') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 13, 2, PALETTE.shadow);
    rect(ctx, 0, 12, 32, 4, wd[4]);
    rect(ctx, 0, 13, 32, 2, wd[1]);
    rect(ctx, 0, 20, 32, 4, wd[4]);
    rect(ctx, 0, 21, 32, 2, wd[2]);
    // Carved balustrade posts
    rect(ctx, 3, 5, 5, 24, wd[4]);
    rect(ctx, 4, 6, 3, 22, wd[1]);
    px(ctx, 5, 5, wd[0]);
    rect(ctx, 24, 5, 5, 24, wd[4]);
    rect(ctx, 25, 6, 3, 22, wd[1]);
    px(ctx, 26, 5, wd[0]);
  } else if (decorId === 'barrel') {
    const wd = PALETTE.wood;
    const st = PALETTE.steel;
    ellipseFill(ctx, 16, 28, 10, 3, PALETTE.shadow);
    // Curved oak staves
    ellipseFill(ctx, 16, 17, 10, 12, wd[4]);
    ellipseFill(ctx, 16, 17, 9, 11, wd[2]);
    rect(ctx, 11, 7, 4, 20, wd[1]);
    vline(ctx, 12, 8, 18, wd[0]);
    vline(ctx, 16, 7, 20, wd[3]);
    vline(ctx, 20, 8, 18, wd[3]);
    // Barrel lid
    ellipseFill(ctx, 16, 9, 7, 3, wd[1]);
    ellipseFill(ctx, 16, 9, 5, 2, wd[0]);
    // Iron hoops
    hline(ctx, 7, 13, 18, st[4]);
    hline(ctx, 7, 14, 18, st[2]);
    hline(ctx, 7, 22, 18, st[4]);
    hline(ctx, 7, 23, 18, st[2]);
  } else if (decorId === 'crate') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 11, 3, PALETTE.shadow);
    rect(ctx, 5, 7, 22, 21, wd[4]);
    rect(ctx, 6, 8, 20, 19, wd[2]);
    hline(ctx, 6, 8, 20, wd[0]);
    outlineRect(ctx, 8, 10, 16, 15, wd[3]);
    for (let i = 0; i < 12; i += 1) {
      px(ctx, 9 + i, 11 + i, wd[1]);
      px(ctx, 10 + i, 11 + i, wd[3]);
    }
    px(ctx, 7, 9, PALETTE.steel[1]);
    px(ctx, 24, 9, PALETTE.steel[1]);
  } else if (decorId === 'shop_counter') {
    const wd = PALETTE.wood;
    const iv = PALETTE.ivory;
    ellipseFill(ctx, 16, 28, 15, 3, PALETTE.shadow);
    rect(ctx, 1, 9, 30, 19, wd[4]);
    rect(ctx, 2, 10, 28, 5, wd[0]); // Countertop highlight
    rect(ctx, 2, 15, 28, 12, wd[2]);
    // Cloth runner & open merchant ledger book + ink bottle
    rect(ctx, 6, 10, 9, 6, iv[0]);
    hline(ctx, 7, 12, 3, PALETTE.slate[3]);
    hline(ctx, 11, 12, 3, PALETTE.slate[3]);
    rect(ctx, 20, 7, 5, 6, PALETTE.slime[2]);
    px(ctx, 22, 6, PALETTE.gold[0]);
  } else if (decorId === 'flower_planter') {
    const st = PALETTE.stone;
    const lf = PALETTE.leaf;
    ellipseFill(ctx, 16, 27, 13, 3, PALETTE.shadow);
    rect(ctx, 3, 16, 26, 12, st[4]);
    rect(ctx, 4, 17, 24, 10, st[2]);
    hline(ctx, 4, 17, 24, st[0]);
    hline(ctx, 4, 26, 24, st[3]);
    rect(ctx, 5, 19, 22, 3, PALETTE.dirt[4]);
    ellipseFill(ctx, 16, 14, 11, 7, lf[4]);
    ellipseFill(ctx, 11, 14, 6, 5, lf[3]);
    ellipseFill(ctx, 21, 14, 6, 5, lf[3]);
    ellipseFill(ctx, 16, 12, 8, 5, lf[2]);
    ellipseFill(ctx, 13, 10, 4, 3, lf[1]);
    ellipseFill(ctx, 19, 11, 4, 3, lf[1]);
    px(ctx, 13, 9, lf[0]);
    px(ctx, 20, 10, lf[0]);
    for (const [fx, fy, col] of [[9, 13, PALETTE.crimson[0]], [16, 10, PALETTE.gold[0]], [23, 13, PALETTE.ice[1]]]) {
      px(ctx, fx, fy, col);
      px(ctx, fx + 1, fy, col);
      px(ctx, fx, fy - 1, '#ffffff');
    }
  } else if (decorId === 'lamp') {
    const st = PALETTE.slate;
    const gd = PALETTE.gold;
    ellipseFill(ctx, 16, 29, 7, 2, PALETTE.shadow);
    rect(ctx, 12, 24, 8, 5, PALETTE.stone[3]);
    rect(ctx, 15, 11, 2, 14, st[3]);
    rect(ctx, 12, 4, 8, 8, st[4]);
    rect(ctx, 13, 5, 6, 6, gd[1]);
    rect(ctx, 14, 6, 4, 4, gd[0]);
    px(ctx, 15, 7, '#ffffff');
    hline(ctx, 11, 3, 10, st[2]);
  } else if (decorId === 'statue') {
    const iv = PALETTE.ivory;
    const st = PALETTE.stone;
    ellipseFill(ctx, 16, 28, 11, 3, PALETTE.shadow);
    rect(ctx, 6, 21, 20, 8, st[4]);
    rect(ctx, 7, 22, 18, 6, st[1]);
    hline(ctx, 8, 23, 16, PALETTE.gold[1]);
    // Wings & sculpted robe
    rect(ctx, 7, 8, 5, 10, iv[2]);
    rect(ctx, 20, 8, 5, 10, iv[2]);
    rect(ctx, 12, 9, 8, 13, iv[0]);
    circleFill(ctx, 16, 6, 3, iv[0]);
    px(ctx, 16, 2, PALETTE.gold[0]);
  } else if (decorId === 'brazier') {
    const gd = PALETTE.gold;
    const fr = PALETTE.fire;
    ellipseFill(ctx, 16, 28, 10, 3, PALETTE.shadow);
    rect(ctx, 9, 21, 3, 7, PALETTE.slate[4]);
    rect(ctx, 20, 21, 3, 7, PALETTE.slate[4]);
    rect(ctx, 7, 15, 18, 7, gd[4]);
    rect(ctx, 8, 16, 16, 5, gd[2]);
    hline(ctx, 8, 16, 16, gd[0]);
    const shift = f === 1 ? -1 : f === 2 ? 1 : 0;
    circleFill(ctx, 16, 12, 5, fr[2]);
    circleFill(ctx, 16 + shift, 10, 3, fr[1]);
    px(ctx, 16 + shift, 7, fr[0]);
    px(ctx, 13 - shift, 6, fr[0]);
  } else if (decorId === 'stairs_up' || decorId === 'stairs_down') {
    const st = PALETTE.stone;
    const up = decorId === 'stairs_up';
    rect(ctx, 0, 0, 32, 32, st[4]);
    for (let step = 0; step < 5; step += 1) {
      const y = step * 6 + 1;
      const shadeIdx = up ? Math.min(3, step) : Math.max(0, 3 - step);
      rect(ctx, 2, y, 28, 5, st[shadeIdx]);
      hline(ctx, 2, y, 28, up ? st[0] : st[2]);
    }
  } else {
    // Safety net (should never be reached for any KNOWN_DECOR_IDS)
    rect(ctx, 4, 4, 24, 24, PALETTE.stone[2]);
    outlineRect(ctx, 4, 4, 24, 24, PALETTE.stone[4]);
  }

  return surf;
}

/**
 * Returns a cached decor or overhead surface for any decorId.
 */
export function getOverheadSurface(decorId, animFrame = 0) {
  syncCacheEpoch();
  const id = KNOWN_DECOR_SET.has(decorId) ? decorId : '__fallback__';
  const isAnim = id === 'torch_wall' || id === 'fountain' || id === 'barrier_seal' || id === 'brazier';
  const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
  const key = `${id}:${f}`;
  if (decorCache.has(key)) {
    return decorCache.get(key);
  }
  const surf = drawDecorSurface(id, f);
  decorCache.set(key, surf);
  return surf;
}
