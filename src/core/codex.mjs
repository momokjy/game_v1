/** 도감: 모은 물건과 만난 마물, 그리고 모은 만큼 돌려받는 보상. */
import { ITEMS } from '../data/items.mjs';
import { ENEMIES } from '../data/enemies.mjs';
import { grantItem } from './loot.mjs';

export const CODEX_ITEMS = Object.freeze(Object.values(ITEMS).filter((i) => i.type !== 'key'));

export const CODEX_REWARDS = Object.freeze([
  { need: 15, itemId: 'mat_mana_shard', qty: 3 },
  { need: 30, itemId: 'eq_lucky_coin', qty: 1 },
  { need: 50, itemId: 'mat_star_ore', qty: 2 },
  { need: 75, itemId: 'it_elixir', qty: 3 },
  { need: 100, itemId: 'mat_star_ore', qty: 5 },
  { need: 130, itemId: 'mat_abyss_crystal', qty: 2 },
  { need: 160, itemId: 'mat_abyss_crystal', qty: 5 },
]);

export function getCodexCounts(state) {
  const items = state?.codex?.items || {};
  const enemies = state?.codex?.enemies || {};
  return {
    items: CODEX_ITEMS.filter((i) => items[i.id]).length,
    itemTotal: CODEX_ITEMS.length,
    enemies: Object.keys(ENEMIES).filter((id) => enemies[id]).length,
    enemyTotal: Object.keys(ENEMIES).length,
  };
}

/** 받을 수 있는데 아직 받지 않은 보상. */
export function getClaimableRewards(state) {
  const { items } = getCodexCounts(state);
  const claimed = state?.codex?.claimed || {};
  return CODEX_REWARDS.filter((r) => items >= r.need && !claimed[r.need]);
}

export function claimCodexRewards(state) {
  const list = getClaimableRewards(state);
  if (list.length === 0) return [];
  if (!state.codex.claimed) state.codex.claimed = {};
  for (const r of list) {
    state.codex.claimed[r.need] = 1;
    grantItem(state, r.itemId, r.qty);
  }
  return list;
}
