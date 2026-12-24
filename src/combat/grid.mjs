import { BATTLE_COLS, BATTLE_ROWS, DIR_VECTORS } from '../core/constants.mjs';
import { TERRAIN_TYPES } from './terrain.mjs';

const CARDINAL_DELTAS = Object.freeze([
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: -1 },
]);

export function tileKey(col, row) {
  return `${col},${row}`;
}

export function isInBounds(col, row, cols = BATTLE_COLS, rows = BATTLE_ROWS) {
  return Number.isInteger(col) && Number.isInteger(row) && col >= 0 && col < cols && row >= 0 && row < rows;
}

function getUnitTeam(unit) {
  if (!unit) return 'hero';
  if (unit.team) return unit.team;
  return unit.isEnemy ? 'enemy' : 'hero';
}

function isUnitAlive(unit) {
  return Boolean(unit) && (unit.hp === undefined || unit.hp > 0) && unit.alive !== false;
}

function isSameUnit(a, b) {
  if (a === b) return true;
  if (a && b && a.id != null && b.id != null) return a.id === b.id;
  return false;
}

export function createBattleGrid(obstacles = [], terrainCells = []) {
  const obstacleSet = new Set();
  const obstacleList = [];

  if (Array.isArray(obstacles)) {
    for (const obs of obstacles) {
      if (!obs) continue;
      const col = Math.floor(obs.col);
      const row = Math.floor(obs.row);
      if (!isInBounds(col, row, BATTLE_COLS, BATTLE_ROWS)) continue;
      const key = tileKey(col, row);
      if (obstacleSet.has(key)) continue;
      obstacleSet.add(key);
      obstacleList.push({
        col,
        row,
        type: obs.type || 'rock',
      });
    }
  }

  const terrain = new Map();
  for (const cell of Array.isArray(terrainCells) ? terrainCells : []) {
    if (!cell || !TERRAIN_TYPES[cell.type]) continue;
    const col = Math.floor(cell.col);
    const row = Math.floor(cell.row);
    const key = tileKey(col, row);
    if (!isInBounds(col, row, BATTLE_COLS, BATTLE_ROWS) || obstacleSet.has(key)) continue;
    terrain.set(key, { col, row, type: cell.type, turns: cell.turns ?? null });
  }

  return {
    cols: BATTLE_COLS,
    rows: BATTLE_ROWS,
    obstacles: obstacleSet,
    obstacleList,
    terrain,
  };
}

export function manhattan(c1, r1, c2, r2) {
  const aCol = Number.isFinite(c1) ? c1 : 0;
  const aRow = Number.isFinite(r1) ? r1 : 0;
  const bCol = Number.isFinite(c2) ? c2 : 0;
  const bRow = Number.isFinite(r2) ? r2 : 0;
  return Math.abs(aCol - bCol) + Math.abs(aRow - bRow);
}

export function getReachableTiles(grid, unit, units = []) {
  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();

  if (!unit || !isInBounds(unit.col, unit.row, cols, rows)) {
    return [];
  }

  const mov = Math.max(0, Math.floor(Number.isFinite(unit.mov) ? unit.mov : 3));
  const unitTeam = getUnitTeam(unit);
  const enemyTiles = new Set();
  const allyTiles = new Set();

  for (const other of units || []) {
    if (!isUnitAlive(other) || isSameUnit(other, unit)) continue;
    if (!isInBounds(other.col, other.row, cols, rows)) continue;
    const key = tileKey(other.col, other.row);
    if (getUnitTeam(other) === unitTeam) {
      allyTiles.add(key);
    } else {
      enemyTiles.add(key);
    }
  }

  const startKey = tileKey(unit.col, unit.row);
  const visited = new Map([[startKey, 0]]);
  const queue = [{ col: unit.col, row: unit.row, cost: 0 }];
  const reachable = [{ col: unit.col, row: unit.row, cost: 0 }];

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr.cost >= mov) continue;

    for (const { dx, dy } of CARDINAL_DELTAS) {
      const nc = curr.col + dx;
      const nr = curr.row + dy;
      if (!isInBounds(nc, nr, cols, rows)) continue;

      const key = tileKey(nc, nr);
      if (obstacles.has(key) || enemyTiles.has(key)) continue;
      if (visited.has(key)) continue;

      const nextCost = curr.cost + 1;
      visited.set(key, nextCost);
      queue.push({ col: nc, row: nr, cost: nextCost });

      if (!allyTiles.has(key)) {
        reachable.push({ col: nc, row: nr, cost: nextCost });
      }
    }
  }

  return reachable;
}

export function findPath(grid, unit, targetCol, targetRow, units = []) {
  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();

  if (!unit || !isInBounds(unit.col, unit.row, cols, rows) || !isInBounds(targetCol, targetRow, cols, rows)) {
    return [];
  }

  if (unit.col === targetCol && unit.row === targetRow) {
    return [];
  }

  const targetKey = tileKey(targetCol, targetRow);
  if (obstacles.has(targetKey)) {
    return [];
  }

  const unitTeam = getUnitTeam(unit);
  const enemyTiles = new Set();
  const occupiedTiles = new Set();

  for (const other of units || []) {
    if (!isUnitAlive(other) || isSameUnit(other, unit)) continue;
    if (!isInBounds(other.col, other.row, cols, rows)) continue;
    const key = tileKey(other.col, other.row);
    occupiedTiles.add(key);
    if (getUnitTeam(other) !== unitTeam) {
      enemyTiles.add(key);
    }
  }

  if (occupiedTiles.has(targetKey)) {
    return [];
  }

  const startKey = tileKey(unit.col, unit.row);
  const visited = new Set([startKey]);
  const parent = new Map();
  const coords = new Map([[startKey, { col: unit.col, row: unit.row }]]);
  const queue = [{ col: unit.col, row: unit.row }];

  let head = 0;
  let found = false;
  while (head < queue.length) {
    const curr = queue[head++];
    const currKey = tileKey(curr.col, curr.row);
    if (currKey === targetKey) {
      found = true;
      break;
    }

    for (const { dx, dy } of CARDINAL_DELTAS) {
      const nc = curr.col + dx;
      const nr = curr.row + dy;
      if (!isInBounds(nc, nr, cols, rows)) continue;

      const key = tileKey(nc, nr);
      if (visited.has(key) || obstacles.has(key) || enemyTiles.has(key)) continue;

      visited.add(key);
      parent.set(key, currKey);
      coords.set(key, { col: nc, row: nr });
      queue.push({ col: nc, row: nr });
    }
  }

  if (!found) {
    return [];
  }

  const steps = [];
  let traceKey = targetKey;
  while (traceKey && traceKey !== startKey) {
    const pos = coords.get(traceKey);
    if (pos) steps.push(pos);
    traceKey = parent.get(traceKey);
  }
  steps.reverse();
  return steps;
}

export function getAttackableTiles(
  unit,
  fromCol = unit?.col,
  fromRow = unit?.row,
  minRng = unit?.minRng,
  maxRng = unit?.rng,
) {
  const originCol = Number.isFinite(fromCol) ? Math.floor(fromCol) : 0;
  const originRow = Number.isFinite(fromRow) ? Math.floor(fromRow) : 0;
  const min = Math.max(0, Math.floor(Number.isFinite(minRng) ? minRng : 1));
  const max = Math.max(min, Math.floor(Number.isFinite(maxRng) ? maxRng : 1));

  const tiles = [];
  const rStart = Math.max(0, originRow - max);
  const rEnd = Math.min(BATTLE_ROWS - 1, originRow + max);
  const cStart = Math.max(0, originCol - max);
  const cEnd = Math.min(BATTLE_COLS - 1, originCol + max);

  for (let row = rStart; row <= rEnd; row++) {
    for (let col = cStart; col <= cEnd; col++) {
      const dist = manhattan(originCol, originRow, col, row);
      if (dist >= min && dist <= max) {
        tiles.push({ col, row });
      }
    }
  }

  return tiles;
}

export function dirToward(fromCol, fromRow, toCol, toRow) {
  const dx = (Number.isFinite(toCol) ? toCol : 0) - (Number.isFinite(fromCol) ? fromCol : 0);
  const dy = (Number.isFinite(toRow) ? toRow : 0) - (Number.isFinite(fromRow) ? fromRow : 0);
  if (dx === 0 && dy === 0) return 'down';
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}

export function getAoETiles(shape, originPos, targetPos, casterTeam, units = []) {
  const oCol = Math.floor(Number.isFinite(originPos?.col) ? originPos.col : 0);
  const oRow = Math.floor(Number.isFinite(originPos?.row) ? originPos.row : 0);
  const tCol = Math.floor(Number.isFinite(targetPos?.col) ? targetPos.col : oCol);
  const tRow = Math.floor(Number.isFinite(targetPos?.row) ? targetPos.row : oRow);

  const rawTiles = [];

  switch (shape) {
    case 'self': {
      rawTiles.push({ col: oCol, row: oRow });
      break;
    }
    case 'cross': {
      rawTiles.push(
        { col: tCol, row: tRow },
        { col: tCol, row: tRow - 1 },
        { col: tCol, row: tRow + 1 },
        { col: tCol - 1, row: tRow },
        { col: tCol + 1, row: tRow },
      );
      break;
    }
    case 'square3x3': {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          rawTiles.push({ col: tCol + dc, row: tRow + dr });
        }
      }
      break;
    }
    case 'line4': {
      const dir = (oCol === tCol && oRow === tRow)
        ? 'right'
        : dirToward(oCol, oRow, tCol, tRow);
      const vec = DIR_VECTORS[dir] || DIR_VECTORS.right;
      const distAlong = Math.abs(tCol - oCol) * Math.abs(vec.dx) + Math.abs(tRow - oRow) * Math.abs(vec.dy);
      const startStep = Math.max(1, distAlong - 3);
      for (let step = startStep; step < startStep + 4; step++) {
        rawTiles.push({ col: oCol + vec.dx * step, row: oRow + vec.dy * step });
      }
      break;
    }
    case 'all_enemies': {
      for (const u of units || []) {
        if (!isUnitAlive(u)) continue;
        if (getUnitTeam(u) !== casterTeam) {
          rawTiles.push({ col: u.col, row: u.row });
        }
      }
      break;
    }
    case 'all_allies': {
      for (const u of units || []) {
        if (!isUnitAlive(u)) continue;
        if (getUnitTeam(u) === casterTeam) {
          rawTiles.push({ col: u.col, row: u.row });
        }
      }
      break;
    }
    case 'single':
    default: {
      rawTiles.push({ col: tCol, row: tRow });
      break;
    }
  }

  const seen = new Set();
  const valid = [];
  for (const tile of rawTiles) {
    if (!isInBounds(tile.col, tile.row, BATTLE_COLS, BATTLE_ROWS)) continue;
    const key = tileKey(tile.col, tile.row);
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push({ col: tile.col, row: tile.row });
  }
  return valid;
}

export function computeFlankBonus(attackerPos, defenderPos, defenderDir = 'left') {
  if (!attackerPos || !defenderPos) {
    return { flank: 'FRONT', multiplier: 1.0, critBonus: 0 };
  }

  const vx = (attackerPos.col ?? 0) - (defenderPos.col ?? 0);
  const vy = (attackerPos.row ?? 0) - (defenderPos.row ?? 0);

  if (vx === 0 && vy === 0) {
    return { flank: 'FRONT', multiplier: 1.0, critBonus: 0 };
  }

  const facing = DIR_VECTORS[defenderDir] || DIR_VECTORS.left;
  const forwardDot = vx * facing.dx + vy * facing.dy;
  const sideMag = Math.abs(vx * facing.dy - vy * facing.dx);

  if (sideMag > Math.abs(forwardDot)) {
    return { flank: 'SIDE', multiplier: 1.15, critBonus: 0.10 };
  }
  if (forwardDot < 0) {
    return { flank: 'BACK', multiplier: 1.30, critBonus: 0.25 };
  }
  return { flank: 'FRONT', multiplier: 1.0, critBonus: 0 };
}

export function getKnockbackDestination(grid, attackerPos, targetPos, units = []) {
  if (!attackerPos || !targetPos) {
    return { blocked: true, reason: 'invalid', col: targetPos?.col ?? 0, row: targetPos?.row ?? 0 };
  }
  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();

  const dir = (attackerPos.col === targetPos.col && attackerPos.row === targetPos.row)
    ? (attackerPos.dir || 'right')
    : dirToward(attackerPos.col, attackerPos.row, targetPos.col, targetPos.row);
  const vec = DIR_VECTORS[dir] || DIR_VECTORS.right;
  const destCol = targetPos.col + vec.dx;
  const destRow = targetPos.row + vec.dy;

  if (!isInBounds(destCol, destRow, cols, rows)) {
    return { blocked: true, reason: 'wall', col: destCol, row: destRow };
  }
  const key = tileKey(destCol, destRow);
  if (obstacles.has(key)) {
    return { blocked: true, reason: 'obstacle', col: destCol, row: destRow };
  }
  const occupant = (units || []).find((u) => isUnitAlive(u) && u.col === destCol && u.row === destRow);
  if (occupant) {
    return { blocked: true, reason: 'unit', col: destCol, row: destRow, occupant };
  }
  return { blocked: false, col: destCol, row: destRow };
}

/**
 * 협공 상대 찾기: 공격자와 대상을 사이에 두고 정확히 마주 선(인접한) 같은 편 유닛.
 * 근접 거리(1칸)에서만 성립한다.
 */
export function findPincerPartner(attacker, target, units = []) {
  if (!attacker || !target) return null;
  if (manhattan(attacker.col, attacker.row, target.col, target.row) !== 1) return null;
  const col = target.col * 2 - attacker.col;
  const row = target.row * 2 - attacker.row;
  const team = getUnitTeam(attacker);
  return (units || []).find((u) => (
    isUnitAlive(u) && !isSameUnit(u, attacker) && getUnitTeam(u) === team &&
    u.col === col && u.row === row && (u.mov ?? 1) > 0
  )) || null;
}

/**
 * 에워싸기 상대 찾기: 공격자가 대상에 붙어 칠 때, 대상 곁에 붙어 선 다른 같은 편 유닛.
 * 마주 서지 않아도 된다. 여럿이면 힘이 가장 센 이. accept로 더 거를 수 있다(기절 등).
 */
export function findSurroundPartner(attacker, target, units = [], accept = null) {
  if (!attacker || !target) return null;
  if (manhattan(attacker.col, attacker.row, target.col, target.row) !== 1) return null;
  const team = getUnitTeam(attacker);
  let best = null;
  for (const u of units || []) {
    if (!isUnitAlive(u) || isSameUnit(u, attacker) || isSameUnit(u, target) || getUnitTeam(u) !== team) continue;
    if ((u.mov ?? 1) <= 0 || manhattan(u.col, u.row, target.col, target.row) !== 1) continue;
    if (accept && !accept(u)) continue;
    if (!best || (u.atk ?? 0) > (best.atk ?? 0)) best = u;
  }
  return best;
}

/** 적 한 명이 다음 차례에 이동 후 공격할 수 있는 모든 칸(위협 범위). */
export function getThreatTiles(grid, unit, units = []) {
  const reach = getReachableTiles(grid, unit, units);
  const seen = new Map();
  for (const from of reach) {
    for (const t of getAttackableTiles(unit, from.col, from.row, unit?.minRng ?? 1, unit?.rng ?? 1)) {
      seen.set(tileKey(t.col, t.row), t);
    }
  }
  return [...seen.values()];
}
