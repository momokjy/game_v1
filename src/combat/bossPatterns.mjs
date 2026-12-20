/**
 * 전장 전체를 쓰는 보스 기술의 위험 칸 계산.
 * 모두 "한 차례 안에 피할 수 있다"를 전제로, 영웅이 실제로 걸어갈 수 있는 거리를 보고 안전한 자리를 남긴다.
 */
import { BATTLE_COLS, BATTLE_ROWS } from '../core/constants.mjs';
import { getAoETiles, getReachableTiles, manhattan, tileKey } from './grid.mjs';

function board(filter) {
  const tiles = [];
  for (let row = 0; row < BATTLE_ROWS; row += 1) {
    for (let col = 0; col < BATTLE_COLS; col += 1) if (filter(col, row)) tiles.push({ col, row });
  }
  return tiles;
}

/** 영웅이 더 많이 서 있는 쪽(짝/홀)을 고른다. */
function busierParity(heroes, value) {
  const odd = heroes.filter((h) => value(h) % 2 === 1).length;
  return odd * 2 > heroes.length ? 1 : 0;
}

const reachOf = (grid, hero, units) => getReachableTiles(grid, { ...hero, hasMoved: false }, units);

const PATTERNS = {
  rows: ({ heroes }) => {
    const p = busierParity(heroes, (h) => h.row);
    return { tiles: board((c, r) => r % 2 === p) };
  },
  checker: ({ heroes }) => {
    const p = busierParity(heroes, (h) => h.col + h.row);
    return { tiles: board((c, r) => (c + r) % 2 === p) };
  },
  /** 보스 곁만 안전하다. 굼뜬 영웅에 맞춰 안전지대를 넓히고, 그래도 닿지 못하면 가는 길에 문양을 하나 남긴다. */
  far: ({ boss, heroes, grid, units }) => {
    const gap = (t) => manhattan(t.col, t.row, boss.col, boss.row);
    const spots = heroes.map((h) => [{ col: h.col, row: h.row }, ...reachOf(grid, h, units)].sort((a, b) => gap(a) - gap(b)));
    const reach = Math.max(2, Math.min(4, Math.max(...spots.map((list) => gap(list[0])))));
    const safe = new Map();
    for (const list of spots) {
      if (gap(list[0]) <= reach) continue;
      const pick = list.find((t) => !safe.has(tileKey(t.col, t.row))) || list[0];
      safe.set(tileKey(pick.col, pick.row), { col: pick.col, row: pick.row });
    }
    return { tiles: board((c, r) => manhattan(c, r, boss.col, boss.row) > reach && !safe.has(tileKey(c, r))), safe: [...safe.values()] };
  },
  near: ({ boss }) => ({ tiles: board((c, r) => manhattan(c, r, boss.col, boss.row) <= 3 && (c !== boss.col || r !== boss.row)) }),
  /** 각자의 발밑에 십자 표식. 뭉쳐 있으면 서로의 불길에 휘말린다. */
  marks: ({ heroes }) => {
    const seen = new Map();
    for (const h of heroes) for (const t of getAoETiles('cross', h, h, 'enemy', heroes)) seen.set(tileKey(t.col, t.row), t);
    return { tiles: [...seen.values()] };
  },
  /** 함께 서서 나눠 받는다. 무리의 한가운데를 고른다. */
  stack: ({ heroes }) => {
    let best = null;
    let bestScore = Infinity;
    for (const { col, row } of board((c, r) => c > 0 && c < BATTLE_COLS - 1 && r > 0 && r < BATTLE_ROWS - 1)) {
      const score = heroes.reduce((s, h) => s + Math.max(0, manhattan(col, row, h.col, h.row) - 1) ** 2, 0);
      if (score < bestScore) {
        bestScore = score;
        best = { col, row };
      }
    }
    return { tiles: getAoETiles('square3x3', best, best, 'enemy', heroes), shared: true };
  },
  /** 영웅 수만큼의 빛나는 문양만 안전하다. */
  sanctuary: ({ boss, heroes, grid, units, rng }) => {
    const safe = new Map();
    const taken = new Set([tileKey(boss.col, boss.row)]);
    for (const u of units) if (u.hp > 0 && u.team === boss.team) taken.add(tileKey(u.col, u.row));
    for (const h of heroes) {
      const spots = reachOf(grid, h, units)
        .filter((t) => !taken.has(tileKey(t.col, t.row)) && manhattan(t.col, t.row, h.col, h.row) >= 1)
        .sort((a, b) => manhattan(b.col, b.row, h.col, h.row) - manhattan(a.col, a.row, h.col, h.row));
      const top = spots.slice(0, Math.max(1, Math.ceil(spots.length / 2)));
      const pick = top[Math.floor((rng?.range?.(0, 0.999) ?? 0.5) * top.length)] || { col: h.col, row: h.row };
      taken.add(tileKey(pick.col, pick.row));
      safe.set(tileKey(pick.col, pick.row), { col: pick.col, row: pick.row });
    }
    return { tiles: board((c, r) => !safe.has(tileKey(c, r)) && (c !== boss.col || r !== boss.row)), safe: [...safe.values()] };
  },
};

export function getPatternPlan(pattern, context) {
  const make = PATTERNS[pattern];
  return make ? make(context) : null;
}

export const PATTERN_IDS = Object.freeze(Object.keys(PATTERNS));
