/** 대장간 일: 강화, 제작, 분해. 화면과 떨어뜨려 두어 따로 시험할 수 있다. */
import { EQUIPMENT_SLOTS } from './constants.mjs';
import { ITEMS } from '../data/items.mjs';
import { RARITIES, makeGearId, parseGearId } from '../data/equipment.mjs';
import { RECIPES, getDismantleYield, getEnhanceCost, hasMaterials, payCost } from '../data/recipes.mjs';
import { grantItem } from './loot.mjs';

const rankOf = (def) => RARITIES[def.rarity]?.rank || 0;
const byWorth = (a, b) => rankOf(b.def) - rankOf(a.def) || b.def.tier - a.def.tier || (b.def.plus || 0) - (a.def.plus || 0) || (a.id < b.id ? -1 : 1);

const everyone = (state) => [...(state?.party || []), ...(state?.reserve || [])];

/** 강화할 수 있는 장비. 몸에 걸친 것이 앞에 온다. */
export function getForgeGear(state) {
  const worn = [];
  for (const hero of everyone(state)) {
    for (const slot of EQUIPMENT_SLOTS) {
      const def = ITEMS[hero.equipment?.[slot]];
      if (def) worn.push({ key: `${hero.id}:${slot}`, id: def.id, def, hero, slot, qty: 1 });
    }
  }
  const bag = Object.entries(state?.inventory || {})
    .filter(([id, qty]) => qty > 0 && ITEMS[id]?.type === 'equipment')
    .map(([id, qty]) => ({ key: `bag:${id}`, id, def: ITEMS[id], hero: null, slot: ITEMS[id].slot, qty }))
    .sort(byWorth);
  return [...worn, ...bag];
}

export function getNextGearId(id) {
  const p = parseGearId(id);
  return p ? makeGearId(p.baseId, p.affix, p.plus + 1) : null;
}

/** 강화는 늘 성공한다. 바뀐 장비 번호를 돌려주고, 할 수 없으면 null. */
export function enhanceGear(state, entry) {
  const cost = getEnhanceCost(entry?.def);
  const nextId = cost ? getNextGearId(entry.id) : null;
  if (!nextId || !ITEMS[nextId] || !payCost(state, cost)) return null;
  if (entry.hero) entry.hero.equipment[entry.slot] = nextId;
  else {
    state.inventory[entry.id] -= 1;
    if (state.inventory[entry.id] <= 0) delete state.inventory[entry.id];
    grantItem(state, nextId, 1);
  }
  return nextId;
}

/** 재료를 하나라도 가져 봤거나 이미 만든 적이 있는 제작법을 앞에 둔다. */
export function getRecipeEntries(state) {
  const seen = state?.codex?.items || {};
  const inv = state?.inventory || {};
  return RECIPES.map((recipe) => {
    const mats = Object.keys(recipe.mats);
    return {
      id: recipe.id,
      def: ITEMS[recipe.id],
      recipe,
      known: mats.every((m) => seen[m] || inv[m]),
      ready: hasMaterials(inv, state?.gold, recipe),
    };
  }).sort((a, b) => Number(b.ready) - Number(a.ready) || Number(b.known) - Number(a.known) || a.def.tier - b.def.tier);
}

export function craftGear(state, entry) {
  if (!entry?.known || !payCost(state, entry.recipe)) return null;
  grantItem(state, entry.id, 1);
  return entry.id;
}

export function getMeltGear(state) {
  return getForgeGear(state).filter((e) => !e.hero).reverse();
}

function addYield(state, total, def, qty) {
  for (const [id, n] of Object.entries(getDismantleYield(def))) {
    grantItem(state, id, n * qty);
    total[id] = (total[id] || 0) + n * qty;
  }
}

export function meltGear(state, entry, qty = 1) {
  const have = state.inventory?.[entry?.id] || 0;
  const n = Math.min(have, qty);
  if (n <= 0) return null;
  state.inventory[entry.id] = have - n;
  if (state.inventory[entry.id] <= 0) delete state.inventory[entry.id];
  const total = {};
  addYield(state, total, entry.def, n);
  return total;
}

/** 강화하지 않은 일반·고급 장비를 한꺼번에 푼다. 그중 세트 조각은 남긴다. */
export function getMeltAllTargets(state) {
  return getMeltGear(state).filter((e) => rankOf(e.def) <= 1 && !e.def.plus && !e.def.set);
}

export function meltAll(state) {
  const total = {};
  let count = 0;
  for (const e of getMeltAllTargets(state)) {
    const got = meltGear(state, e, e.qty);
    if (!got) continue;
    count += e.qty;
    for (const [id, n] of Object.entries(got)) total[id] = (total[id] || 0) + n;
  }
  return { count, total };
}
