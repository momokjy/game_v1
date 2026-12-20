/** 필드(전투 밖)에서 물건을 쓰는 규칙. 효과가 없으면 물건을 축내지 않는다. */
import { fixJosa } from './korean.mjs';
import { computeHeroTotalStats } from './contracts.mjs';
import { ITEMS } from '../data/items.mjs';

const num = (def, key) => def?.[key] ?? def?.effect?.[key] ?? 0;

export function isConsumable(def) {
  return def?.type === 'consumable';
}

export const targetsParty = (def) => def?.shape === 'all_allies';
export const isWarpItem = (def) => Boolean(def?.effect?.warp);

/** 필드에서 쓸 수 없는 이유. 쓸 수 있으면 null. hero를 주지 않으면 물건 자체만 본다. */
export function getFieldUseProblem(def, hero = null) {
  if (!isConsumable(def)) return '여기서는 쓸 수 없는 물건입니다';
  if (isWarpItem(def)) return null;
  const healHp = num(def, 'healHp');
  const healMp = num(def, 'healMp');
  const isRevive = Boolean(def.revive || def.effect?.revive);
  if (def.battleOnly || (healHp <= 0 && healMp <= 0 && !isRevive)) return '전투 중에만 쓸 수 있는 물건입니다';
  if (!hero) return null;
  const totals = computeHeroTotalStats(hero, ITEMS);
  if (hero.hp <= 0) return isRevive ? null : `쓰러진 ${hero.name}에게는 듣지 않습니다`;
  if ((healHp > 0 && hero.hp < totals.maxHp) || (healMp > 0 && hero.mp < totals.maxMp)) return null;
  if (isRevive && healHp <= 0 && healMp <= 0) return fixJosa(`${hero.name}은(는) 쓰러지지 않았습니다`);
  return fixJosa(`${hero.name}은(는) 이미 가득 찼습니다`);
}

/** 쓰고 나면 어떻게 되는지 미리 보여 줄 값. */
export function previewFieldUse(def, hero) {
  const totals = computeHeroTotalStats(hero, ITEMS);
  if (hero.hp <= 0) {
    if (!def.revive && !def.effect?.revive) return { hp: hero.hp, mp: hero.mp, totals };
    const ratio = def.reviveRatio ?? def.effect?.healRatio ?? 0.5;
    return { hp: Math.max(1, Math.round(totals.maxHp * ratio)), mp: hero.mp, totals };
  }
  return { hp: Math.min(totals.maxHp, hero.hp + num(def, 'healHp')), mp: Math.min(totals.maxMp, hero.mp + num(def, 'healMp')), totals };
}

export function consumeItem(state, id) {
  state.inventory[id] = Math.max(0, (state.inventory[id] || 0) - 1);
  if (state.inventory[id] === 0) delete state.inventory[id];
}

/**
 * 물건을 쓴다. 전원용이면 hero와 상관없이 파티 모두에게 쓴다.
 * @returns {{ok:boolean, message:string}}
 */
export function useFieldItem(state, id, hero) {
  const def = ITEMS[id];
  if (!def || !(state.inventory?.[id] > 0)) return { ok: false, message: '가진 물건이 아닙니다' };
  if (targetsParty(def)) {
    const targets = state.party.filter((h) => !getFieldUseProblem(def, h));
    if (targets.length === 0) return { ok: false, message: '모두 이미 가득 찼습니다' };
    for (const h of targets) Object.assign(h, pickVitals(previewFieldUse(def, h)));
    consumeItem(state, id);
    return { ok: true, message: fixJosa(`모두 함께 ${def.name}을(를) 나눴다!`) };
  }
  if (!hero) return { ok: false, message: '대상을 골라 주세요' };
  const problem = getFieldUseProblem(def, hero);
  if (problem) return { ok: false, message: problem };
  Object.assign(hero, pickVitals(previewFieldUse(def, hero)));
  consumeItem(state, id);
  return { ok: true, message: `${hero.name}에게 ${def.name} 사용!` };
}

const pickVitals = ({ hp, mp }) => ({ hp, mp });
