/** 시험용 장비 갖추기: 실제 게임의 추천 장비 점수(scoreGear)를 그대로 쓴다. */
import { EQUIPMENT_SLOTS } from '../../src/core/constants.mjs';
import { RARITY_ORDER } from '../../src/data/equipment.mjs';
import { ITEMS } from '../../src/data/items.mjs';
import { getShopStock } from '../../src/data/shops.mjs';
import { canEquip, equipBest, scoreGear } from '../../src/ui/gearView.mjs';

const GEAR = Object.values(ITEMS).filter((i) => i.type === 'equipment');

/** 그 무렵의 모험가가 입고 있을 법한 장비를 입힌다. */
export function dressParty(party, { tier = 2, rarity = 'uncommon', plus = 0 } = {}) {
  const top = RARITY_ORDER.indexOf(rarity);
  for (const hero of party) {
    for (const slot of EQUIPMENT_SLOTS) {
      const best = GEAR.filter((i) => i.slot === slot && i.tier <= tier && RARITY_ORDER.indexOf(i.rarity) <= top && canEquip(hero, i))
        .sort((a, b) => scoreGear(hero, b) - scoreGear(hero, a))[0];
      if (best) hero.equipment[slot] = plus ? `${best.id}+${plus}` : best.id;
    }
  }
  return party;
}

/** 가방의 장비 가운데 더 좋은 것으로 갈아입는다. 메뉴의 '추천 장비 입기'와 같다. */
export function wearBest(state) {
  for (const hero of state.party) {
    equipBest(state, hero, (slot, best) => {
      const cur = hero.equipment[slot];
      if (cur) state.inventory[cur] = (state.inventory[cur] || 0) + 1;
      hero.equipment[slot] = best.id;
      state.inventory[best.id] -= 1;
      if (state.inventory[best.id] <= 0) delete state.inventory[best.id];
    });
  }
}

/** 대장간에 들러 값에 견주어 가장 나아지는 장비부터 사 입고, 남은 돈으로 약을 조금 산다. */
export function shopForParty(state) {
  wearBest(state);
  for (let guard = 0; guard < 24; guard += 1) {
    let pick = null;
    for (const hero of state.party) {
      for (const id of getShopStock('weapon', state)) {
        const item = ITEMS[id];
        if (!canEquip(hero, item) || item.price > state.gold - 200) continue;
        const gain = scoreGear(hero, item) - scoreGear(hero, ITEMS[hero.equipment[item.slot]]);
        if (gain > 1 && (!pick || gain / item.price > pick.worth)) pick = { hero, item, worth: gain / item.price };
      }
    }
    if (!pick) break;
    const { hero, item } = pick;
    state.gold -= item.price;
    if (hero.equipment[item.slot]) state.inventory[hero.equipment[item.slot]] = (state.inventory[hero.equipment[item.slot]] || 0) + 1;
    hero.equipment[item.slot] = item.id;
  }
  for (const id of ['it_revive_leaf', 'it_herb_medium', 'it_herb_medium']) {
    if (state.gold < ITEMS[id].price) continue;
    state.gold -= ITEMS[id].price;
    state.inventory[id] = (state.inventory[id] || 0) + 1;
  }
}
