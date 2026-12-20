/** 사건의 결과를 상태에 적용한다. 화면과 소리, 전투처럼 앱이 해야 할 일은 commands로 돌려준다. */
import { computeHeroTotalStats } from './contracts.mjs';
import { grantItem } from './loot.mjs';
import { addBond, getRoster } from './partyOps.mjs';
import { ITEMS } from '../data/items.mjs';

const COMMANDS = ['battle', 'shop', 'recruit', 'event', 'sfx', 'notice'];

/** HP·MP를 최대치의 ratio만큼 되찾는다. 1이면 모두 일으켜 세우고 가득 채운다. */
export function restParty(state, ratio) {
  for (const hero of getRoster(state)) {
    const t = computeHeroTotalStats(hero, ITEMS);
    if (hero.hp <= 0 && ratio < 0.5) continue;
    hero.hp = Math.min(t.maxHp, Math.max(0, hero.hp) + Math.ceil(t.maxHp * ratio));
    hero.mp = Math.min(t.maxMp, Math.max(0, hero.mp) + Math.ceil(t.maxMp * ratio));
    if (ratio >= 1) hero.statuses = [];
  }
}

/** 파티 전원의 HP를 최대치의 ratio만큼 깎는다. 사건만으로 쓰러지지는 않는다. */
export function hurtParty(state, ratio) {
  for (const hero of state.party) {
    if (hero.hp <= 0) continue;
    hero.hp = Math.max(1, hero.hp - Math.round(computeHeroTotalStats(hero, ITEMS).maxHp * ratio));
  }
}

/**
 * @param {object[]} list 효과 목록. {gold} {item,qty} {take,qty} {flag,value} {rest} {hurt} {bond,amount} {campTalk}
 *   {doneNode} {useNode} {tower} 와 앱 명령 {battle} {shop} {recruit} {event} {sfx} {notice}
 * @returns {{loot:{itemId:string,qty:number,title?:string}[], gold:number, bondUps:{heroId:string,level:number}[], commands:object[]}}
 */
export function applyEffects(state, list = []) {
  const out = { loot: [], gold: 0, bondUps: [], commands: [] };
  const world = state.world;
  for (const e of list) {
    if (!e) continue;
    if (typeof e.gold === 'number') {
      const before = state.gold || 0;
      state.gold = Math.max(0, before + e.gold);
      out.gold += state.gold - before;
    }
    if (e.item && grantItem(state, e.item, e.qty || 1)) out.loot.push({ itemId: e.item, qty: e.qty || 1, title: e.title });
    if (e.take) {
      const left = Math.max(0, (state.inventory[e.take] || 0) - (e.qty || 1));
      if (left > 0) state.inventory[e.take] = left;
      else delete state.inventory[e.take];
    }
    if (e.flag) state.flags[e.flag] = e.value ?? true;
    if (e.rest) restParty(state, e.rest);
    if (e.hurt) hurtParty(state, e.hurt);
    if (e.bond) {
      for (const id of e.bond === 'all' ? state.party.map((h) => h.id) : [e.bond]) {
        const level = addBond(state, id, e.amount || 0);
        if (level) out.bondUps.push({ heroId: id, level });
      }
    }
    if (e.campTalk) world.campTalks = { ...world.campTalks, [e.campTalk]: (world.campTalks?.[e.campTalk] || 0) + 1 };
    if (e.doneNode) world.collectedNodes[e.doneNode] = true;
    if (e.useNode) world.nodeUses = { ...world.nodeUses, [e.useNode]: state.stats?.battlesWon || 0 };
    if (e.tower) world.tower = { best: 0, floor: 0, pot: { gold: 0, items: {} }, ...world.tower, ...e.tower };
    if (COMMANDS.some((c) => e[c])) out.commands.push(e);
  }
  return out;
}
