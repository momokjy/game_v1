/**
 * 동료들의 재능과 새 상태(도발·재생·실명·갑옷 파손·표식), 훔치기·순간이동·차례 당기기.
 * 배율은 예측과 실제 판정이 같은 함수를 쓴다.
 */
import { BATTLE_COLS, BATTLE_ROWS } from '../core/constants.mjs';
import { ITEMS } from '../data/items.mjs';
import { getLootTier, rollGear } from '../core/loot.mjs';
import { manhattan, tileKey } from './grid.mjs';
import { gainCp } from './gearCombat.mjs';

export const BLIND_MISS = 0.45;
const ARMOR_BREAK = 0.3;
const MARK_BONUS = 0.2;

const has = (unit, id) => Array.isArray(unit?.statuses) && unit.statuses.some((s) => s.id === id && s.duration > 0);

/** 갑옷이 부서진 동안의 방어력 배율. */
export const getArmorMult = (unit) => (has(unit, 'armor_break') ? 1 - ARMOR_BREAK : 1);
export const isBlinded = (unit) => has(unit, 'blind');
export const isTaunting = (unit) => has(unit, 'taunt');

/** 흉내 주문은 상대의 약점으로, 그 밖의 기술은 정해진 속성으로 친다. */
export function getSkillElement(skill, attacker, target) {
  if (skill?.mimicWeakness) {
    const weak = (target?.weaknesses || []).filter((e) => !(target?.resistances || []).includes(e));
    return weak.find((e) => e !== 'physical') || weak[0] || attacker.element || 'ice';
  }
  return skill?.element || attacker.element || 'physical';
}

export function getTraitMods(attacker, target, { isMagic = false, flankId = 'FRONT', units = [] } = {}) {
  const tags = [];
  let mult = 1;
  const t = attacker.trait?.id;
  if (t === 'breaker' && target.staggered) {
    mult *= 1.15;
    tags.push('파쇄 +15%');
  }
  if (t === 'ambusher' && !isMagic && flankId !== 'FRONT') {
    mult *= 1.15;
    tags.push('기습 +15%');
  }
  if (target.trait?.id === 'squishy' && !isMagic) {
    mult *= 0.78;
    tags.push('말랑 -22%');
  }
  if (target.team === 'hero' && target.trait?.id !== 'bulwark') {
    const wall = units.some((u) => u.team === target.team && u !== target && u.hp > 0 && u.trait?.id === 'bulwark' && manhattan(u.col, u.row, target.col, target.row) === 1);
    if (wall) {
      mult *= 0.82;
      tags.push('철벽 -18%');
    }
  }
  if (has(target, 'mark')) {
    mult *= 1 + MARK_BONUS;
    tags.push('표식 +20%');
  }
  return { mult, tags };
}

/** 적의 등 뒤 → 옆 → 앞 순서로 빈칸을 찾아 순식간에 옮겨 간다. */
export function findDashTile(grid, unit, target, units) {
  const back = { left: [1, 0], right: [-1, 0], up: [0, 1], down: [0, -1] }[target.dir] || [1, 0];
  const order = [back, [back[1], back[0]], [-back[1], -back[0]], [-back[0], -back[1]]];
  for (const [dx, dy] of order) {
    const col = target.col + dx;
    const row = target.row + dy;
    if (col < 0 || row < 0 || col >= BATTLE_COLS || row >= BATTLE_ROWS || grid.obstacles?.has?.(tileKey(col, row))) continue;
    if (units.some((u) => u !== unit && u.hp > 0 && u.col === col && u.row === row)) continue;
    return { col, row };
  }
  return null;
}

export function dashToTarget(engine, unit, target) {
  const tile = findDashTile(engine.grid, unit, target, engine.units);
  if (!tile) return false;
  engine.particles?.spawnBattleVfx?.('dark_mist', unit.col, unit.row);
  unit.col = tile.col;
  unit.row = tile.row;
  unit.visualX = tile.col;
  unit.visualY = tile.row;
  unit.dir = target.col > tile.col ? 'right' : target.col < tile.col ? 'left' : target.row > tile.row ? 'down' : 'up';
  engine.particles?.spawnBattleVfx?.('dark_mist', tile.col, tile.row);
  return true;
}

/** 훔칠 수 있는 물건: 평소 떨구는 물건, 가끔은 장비. */
export function trySteal(engine, thief, target, chance) {
  if (thief.team !== 'hero' || target.stolenFrom || target.summoned) return null;
  if (!engine.rng.chance(chance)) {
    engine._addFloatingText(thief.col, thief.row, '훔치기 실패', '#b8b0a0', false, { yOffset: 16 });
    return null;
  }
  target.stolenFrom = true;
  const rich = target.isBoss ? 0.7 : target.elite ? 0.5 : 0.12;
  let id = null;
  if (engine.rng.chance(rich)) {
    id = rollGear(engine.rng, { tier: getLootTier(target.level), heroIds: engine.gameState.party.map((h) => h.id), luck: 0.3, pool: target.gearPool?.length && engine.rng.chance(0.5) ? target.gearPool : null });
  }
  if (!id) {
    const list = (target.drops || []).filter((d) => ITEMS[d.itemId]);
    id = list.length ? list[Math.floor(engine.rng.next() * list.length)].itemId : 'it_herb_medium';
  }
  engine.stolenItems.push(id);
  engine._addFloatingText(thief.col, thief.row, `훔쳤다! ${ITEMS[id].name}`, '#ffe27a', true, { yOffset: -30 });
  engine._log(`${thief.name}이(가) ${target.name}에게서 ${ITEMS[id].name}을(를) 훔쳤다!`);
  return id;
}

/** 아군의 차례를 앞당긴다. */
export function advanceAlly(engine, ally, amount) {
  if (!ally || ally.hp <= 0) return;
  ally.actionGauge = Math.min(98, (Number(ally.actionGauge) || 0) + amount);
  engine._addFloatingText(ally.col, ally.row, '차례 앞당김!', '#8ff0ff', false, { yOffset: -22 });
}

/** 기술 하나가 모두 풀린 뒤에 따라오는 파티 효과. */
export function applySkillAftermath(engine, caster, skill) {
  const allies = engine.units.filter((u) => u.team === caster.team && u.hp > 0);
  for (const b of skill.partyBuffs || []) {
    for (const ally of allies) {
      const extra = { justApplied: ally === caster, value: b.value };
      if (b.id === 'shield') extra.shieldHp = Math.max(1, Math.round(ally.maxHp * b.value));
      engine._applyStatus(ally, b.id, b.duration, extra);
      engine._queueDeferredImpact('support', caster, ally, false);
    }
  }
  if (skill.partyHeal) {
    for (const ally of allies) {
      const amt = Math.max(1, Math.round(ally.maxHp * skill.partyHeal));
      ally.hp = Math.min(ally.maxHp, ally.hp + amt);
      engine._addFloatingText(ally.col, ally.row, `+${amt}`, '#58d68d');
      engine._queueDeferredImpact('support', caster, ally, false);
    }
  }
  if (caster.trait?.id === 'resonance') {
    for (const ally of allies) if (ally !== caster) gainCp(ally, 6);
    engine._addFloatingText(caster.col, caster.row, '여운 · 투지 +6', '#ffd7f0', false, { yOffset: 14 });
  }
}

/** 차례가 시작될 때의 재생 효과. */
export function applyRegenStatus(engine, unit) {
  const st = unit.statuses?.find((s) => s.id === 'regen' && s.duration > 0);
  if (!st || unit.hp <= 0 || unit.hp >= unit.maxHp) return;
  const amt = Math.max(1, Math.round(unit.maxHp * (st.value || 0.08)));
  unit.hp = Math.min(unit.maxHp, unit.hp + amt);
  unit.displayHp = unit.hp;
  engine._addFloatingText(unit.col, unit.row, `재생 +${amt}`, '#9df0b8', false, { yOffset: 8 });
}
