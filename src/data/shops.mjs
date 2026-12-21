/** 가게마다의 이름과 물건. 이야기가 나아갈수록 좋은 물건이 들어온다. */
import { SHOP_STOCK } from './items.mjs';

/** 진행 정도에 따라 선반 뒤쪽에 더해지는 물건 */
const LATER_WEAPON = [
  ['ravenJoined', ['eq_chainmail', 'eq_feather_hat', 'eq_visor_helm', 'eq_short_bow', 'eq_willow_wand', 'eq_iron_maul', 'eq_swallow_harp', 'eq_twin_fang', 'eq_honey_bell', 'eq_boar_spear']],
  ['treantDefeated', ['eq_pilgrim_staff', 'eq_glacier_grimoire', 'eq_river_harp', 'eq_tower_lance', 'eq_thorn_plate', 'eq_silver_circlet', 'eq_horned_helm']],
  ['cultCaptainDefeated', ['eq_storm_bow', 'eq_frost_glaive', 'eq_victory_lute', 'eq_thunder_bell']],
];
const LATER_ITEM = [
  ['ravenJoined', ['it_thunder_bomb', 'it_feast', 'mat_iron_ore']],
  ['treantDefeated', ['it_spirit_tonic', 'mat_mana_shard']],
  ['cultCaptainDefeated', ['it_elixir', 'mat_star_ore']],
];

const SHOPS = {
  weapon: { label: '대장간', name: '불꽃 모루 대장간', base: SHOP_STOCK.weapon, later: LATER_WEAPON },
  item: { label: '도구점', name: '마리나의 약초·잡화', base: SHOP_STOCK.item, later: LATER_ITEM },
  harbor: {
    label: '항구 시장',
    name: '리베른 항구 시장',
    base: ['it_herb_high', 'it_ether_high', 'it_revive_leaf', 'it_panacea', 'it_thunder_bomb', 'it_ice_bomb', 'it_spirit_tonic', 'it_feast', 'it_return_feather', 'mat_iron_ore', 'mat_mana_shard', 'eq_relic_storm', 'eq_relic_spring', 'eq_relic_hunter', 'eq_lucky_ribbon'],
    later: [['cultCaptainDefeated', ['it_elixir', 'mat_star_ore']]],
  },
  wanderer: {
    label: '떠돌이 상점',
    name: '떠돌이 상인 루포',
    base: ['it_elixir', 'it_feast', 'it_spirit_tonic', 'mat_mana_shard', 'mat_star_ore', 'eq_lucky_ribbon', 'eq_gambler_knife', 'eq_witch_hat'],
    later: [],
  },
};
const ALIASES = { blacksmith: 'weapon', armor: 'weapon', equip: 'weapon' };

export function getShopInfo(shopType) {
  return SHOPS[ALIASES[shopType] || shopType] || SHOPS.item;
}

export function getShopStock(shopType, gameState = null) {
  const shop = getShopInfo(shopType);
  const flags = gameState?.flags || {};
  return [...new Set([...shop.base, ...shop.later.filter(([flag]) => flags[flag]).flatMap(([, ids]) => ids)])];
}
