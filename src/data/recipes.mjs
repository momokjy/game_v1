/** 대장간: 강화 비용, 제작법, 분해 보상 */
import { MAX_ENHANCE, RARITIES } from './equipment.mjs';

/** 한 단계 올리는 데 드는 값. 강화는 실패하지 않는다. */
export function getEnhanceCost(item) {
  const plus = item?.plus || 0;
  if (!item || item.type !== 'equipment' || plus >= MAX_ENHANCE) return null;
  const tier = item.tier || 1;
  const gold = Math.round((40 + tier * 45) * (1 + plus * 0.75) / 10) * 10;
  const mats = {};
  if (plus < 3) mats.mat_iron_ore = plus + 1;
  else if (plus < 6) {
    mats.mat_iron_ore = 3;
    mats.mat_mana_shard = plus - 2;
  } else {
    mats.mat_mana_shard = 3;
    mats.mat_star_ore = plus - 5;
  }
  return { gold, mats };
}

/** 쓰지 않는 장비를 풀어 강화 재료로 돌려받는다. */
export function getDismantleYield(item) {
  if (!item || item.type !== 'equipment') return {};
  const rank = RARITIES[item.rarity]?.rank || 0;
  const out = [
    { mat_iron_ore: 1 },
    { mat_iron_ore: 2 },
    { mat_iron_ore: 2, mat_mana_shard: 1 },
    { mat_mana_shard: 2, mat_star_ore: 1 },
    { mat_mana_shard: 3, mat_star_ore: 3 },
  ][rank];
  const back = { ...out };
  if (item.plus >= 3) back.mat_iron_ore = (back.mat_iron_ore || 0) + 3;
  if (item.plus >= 6) back.mat_mana_shard = (back.mat_mana_shard || 0) + 3;
  if (item.plus >= 8) back.mat_star_ore = (back.mat_star_ore || 0) + 2;
  return back;
}

const r = (id, gold, mats) => ({ id, gold, mats });

/** 강적의 재료로만 만들 수 있는 장비. 세트를 완성하는 마지막 길이기도 하다. */
export const RECIPES = Object.freeze([
  r('eq_hunter_falchion', 160, { mat_beast_fang: 2, mat_iron_ore: 2 }),
  r('eq_boar_spear', 260, { mat_beast_fang: 3, mat_iron_ore: 2 }),
  r('eq_twin_fang', 260, { mat_beast_fang: 4 }),
  r('eq_iron_maul', 260, { mat_iron_ore: 5 }),
  r('eq_honey_bell', 240, { mat_slime_jelly: 5 }),
  r('eq_chainmail', 280, { mat_iron_ore: 5 }),
  r('eq_feather_hat', 220, { mat_beast_hide: 3 }),
  r('eq_slime_cap', 300, { mat_slime_jelly: 8 }),
  r('eq_wolf_hood', 480, { mat_beast_hide: 5, mat_mana_shard: 1 }),
  r('eq_wolf_coat', 620, { mat_beast_hide: 8, mat_mana_shard: 2 }),
  r('eq_wolf_fang', 520, { mat_beast_fang: 8, mat_mana_shard: 2 }),
  r('eq_ember_blade', 620, { mat_iron_ore: 4, mat_mana_shard: 3 }),
  r('eq_viper_bow', 620, { mat_beast_fang: 6, mat_mana_shard: 2 }),
  r('eq_quake_maul', 640, { mat_iron_ore: 8, mat_mana_shard: 2 }),
  r('eq_golem_plate', 1300, { mat_golem_heart: 1, mat_iron_ore: 8 }),
  r('eq_golem_core', 1200, { mat_golem_heart: 1, mat_mana_shard: 4 }),
  r('eq_golem_fist', 1700, { mat_golem_heart: 2, mat_star_ore: 2 }),
  r('eq_moon_robe', 1100, { mat_moon_pearl: 1, mat_mana_shard: 3 }),
  r('eq_moon_pendant', 1100, { mat_moon_pearl: 1, mat_mana_shard: 3 }),
  r('eq_siren_harp', 1800, { mat_moon_pearl: 2, mat_star_ore: 2 }),
  r('eq_tidal_codex', 1800, { mat_moon_pearl: 2, mat_star_ore: 2 }),
  r('eq_worldtree_staff', 1800, { mat_tree_heart: 1, mat_star_ore: 2 }),
  r('eq_worldtree_bow', 1800, { mat_tree_heart: 1, mat_star_ore: 2 }),
  r('eq_worldtree_mail', 1600, { mat_tree_heart: 1, mat_beast_hide: 10 }),
  r('eq_bone_mail', 1900, { mat_king_bone: 1, mat_star_ore: 2 }),
  r('eq_skull_mask', 1700, { mat_king_bone: 1, mat_mana_shard: 5 }),
  r('eq_relic_crown', 1900, { mat_king_bone: 1, mat_star_ore: 2 }),
  r('eq_dawn_ring', 4200, { mat_abyss_crystal: 1, mat_star_ore: 4 }),
  r('eq_dawn_tiara', 4200, { mat_abyss_crystal: 2, mat_star_ore: 4 }),
  r('eq_dawn_raiment', 4800, { mat_abyss_crystal: 2, mat_star_ore: 5 }),
  r('eq_dawnsword', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_dawnstaff', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_starfall_bow', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_origin_codex', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_sunward_spear', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_endless_song', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_mountain_heart', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_moonless_fang', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
  r('eq_rainbow_bell', 5200, { mat_abyss_crystal: 3, mat_star_ore: 6 }),
]);

export function hasMaterials(inventory, gold, cost) {
  if (!cost || (gold || 0) < cost.gold) return false;
  return Object.entries(cost.mats).every(([id, need]) => (inventory?.[id] || 0) >= need);
}

export function payCost(state, cost) {
  if (!hasMaterials(state.inventory, state.gold, cost)) return false;
  state.gold -= cost.gold;
  for (const [id, need] of Object.entries(cost.mats)) {
    state.inventory[id] -= need;
    if (state.inventory[id] <= 0) delete state.inventory[id];
  }
  return true;
}
