/**
 * v8 전장 지형 시스템.
 * 10×6 전술 그리드의 각 칸에 "올라서면 이득 / 밀려나면 손해"가 되는 성질을 부여한다.
 * 순수 함수만 두어 전투 엔진·적 AI·UI 예측이 같은 규칙을 공유한다.
 */

export const TERRAIN_TYPES = Object.freeze({
  high: Object.freeze({
    id: 'high',
    name: '고지대',
    short: '고지',
    color: '#ffd98a',
    desc: '이 칸에서 가하는 피해 +15%',
  }),
  thicket: Object.freeze({
    id: 'thicket',
    name: '수풀 엄폐',
    short: '엄폐',
    color: '#8fe08a',
    desc: '2칸 이상 떨어진 공격 피해 -25% · 회피 +10% (화염에 불탄다)',
  }),
  cover: Object.freeze({
    id: 'cover',
    name: '무너진 엄폐물',
    short: '엄폐',
    color: '#c8ccd8',
    desc: '2칸 이상 떨어진 공격 피해 -25% · 회피 +10%',
  }),
  ember: Object.freeze({
    id: 'ember',
    name: '불타는 땅',
    short: '화염',
    color: '#ff8a4c',
    desc: '차례를 시작하거나 밀려 들어가면 화염 피해',
  }),
  thorn: Object.freeze({
    id: 'thorn',
    name: '가시덤불',
    short: '가시',
    color: '#d88cff',
    desc: '차례를 시작하거나 밀려 들어가면 관통 피해',
  }),
  sigil: Object.freeze({
    id: 'sigil',
    name: '성흔 문양',
    short: '문양',
    color: '#ff6f9c',
    desc: '차례 시작 시 아군 투지 +15 (적은 HP 4% 회복)',
  }),
  water: Object.freeze({
    id: 'water',
    name: '얕은 물',
    short: '물',
    color: '#7cc8ff',
    desc: '서 있는 대상이 받는 번개 +25% · 화염 -25%',
  }),
});

const HAZARD_TYPES = new Set(['ember', 'thorn']);
const COVER_TYPES = new Set(['thicket', 'cover']);

function keyOf(col, row) {
  return `${col},${row}`;
}

/** grid.terrain(Map)에 저장된 지형을 조회한다. 지형이 없으면 null. */
export function getTerrainAt(grid, col, row) {
  const map = grid?.terrain;
  if (!(map instanceof Map)) return null;
  return map.get(keyOf(col, row)) || null;
}

export function getTerrainDef(cell) {
  return cell ? TERRAIN_TYPES[cell.type] || null : null;
}

export function isHazardTerrain(cell) {
  return Boolean(cell) && HAZARD_TYPES.has(cell.type);
}

export function isCoverTerrain(cell) {
  return Boolean(cell) && COVER_TYPES.has(cell.type);
}

/**
 * 공격자·방어자 위치의 지형이 한 번의 타격에 주는 보정.
 * @returns {{ mult: number, evaBonus: number, tags: string[] }}
 */
export function getTerrainStrikeModifiers(grid, attackerPos, defenderPos, { element = 'physical' } = {}) {
  let mult = 1;
  let evaBonus = 0;
  const tags = [];
  if (!attackerPos || !defenderPos) return { mult, evaBonus, tags };

  const from = getTerrainAt(grid, attackerPos.col, attackerPos.row);
  const at = getTerrainAt(grid, defenderPos.col, defenderPos.row);
  const dist = Math.abs(attackerPos.col - defenderPos.col) + Math.abs(attackerPos.row - defenderPos.row);

  if (from?.type === 'high') {
    mult *= 1.15;
    tags.push('고지 +15%');
  }
  if (isCoverTerrain(at)) {
    evaBonus += 0.10;
    if (dist >= 2) {
      mult *= 0.75;
      tags.push('엄폐 -25%');
    }
  }
  if (at?.type === 'water') {
    if (element === 'lightning') {
      mult *= 1.25;
      tags.push('감전 +25%');
    } else if (element === 'fire') {
      mult *= 0.75;
      tags.push('물 -25%');
    }
  }
  return { mult, evaBonus, tags };
}

/** 위험 지형이 유닛에게 주는 피해. 보스는 비율을 낮춰 공짜 처치 수단이 되지 않게 한다. */
export function getHazardDamage(cell, unit) {
  if (!isHazardTerrain(cell) || !unit) return 0;
  const ratio = unit.isBoss ? 0.025 : 0.07;
  return Math.max(1, Math.round((unit.maxHp || 1) * ratio));
}

/** AI가 서 있을 칸을 고를 때 쓰는 지형 선호도 점수. */
export function getTerrainStandScore(grid, unit, col, row) {
  const cell = getTerrainAt(grid, col, row);
  if (!cell) return 0;
  const isRanged = (unit?.rng ?? 1) >= 2;
  switch (cell.type) {
    case 'high':
      return 9;
    case 'thicket':
    case 'cover':
      return isRanged ? 9 : 5;
    case 'sigil':
      return 8;
    case 'ember':
    case 'thorn':
      return -34;
    case 'water':
      return -2;
    default:
      return 0;
  }
}
