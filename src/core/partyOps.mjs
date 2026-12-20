/** 편성과 인연. 전투에 나서는 넷(party)과 쉬는 동료(reserve)를 한곳에서 다룬다. */
import { BOND_REWARDS, BOND_STEPS, MAX_BOND } from '../data/bonds.mjs';
import { computeHeroTotalStats } from './contracts.mjs';
import { ITEMS } from '../data/items.mjs';

export const PARTY_MAX = 4;
export const LEADER_ID = 'kaien';

export const getReserve = (state) => state?.reserve || [];
export const getRoster = (state) => [...(state?.party || []), ...getReserve(state)];
export const findHero = (state, id) => getRoster(state).find((h) => h.id === id) || null;

/** 새 동료. 자리가 있으면 바로 함께 싸우고, 없으면 쉬는 자리로 간다. */
export function joinRoster(state, hero) {
  if (!state || !hero || findHero(state, hero.id)) return false;
  if (state.party.length < PARTY_MAX) state.party.push(hero);
  else state.reserve = [...getReserve(state), hero];
  return true;
}

/** 쉬는 동료를 전투조의 index 자리로 부른다. 빈자리면 그대로 들어간다. 주인공은 빠질 수 없다. */
export function swapIn(state, reserveId, index) {
  const reserve = getReserve(state);
  const at = reserve.findIndex((h) => h.id === reserveId);
  if (at < 0) return false;
  if (index >= state.party.length) {
    if (state.party.length >= PARTY_MAX) return false;
    state.party.push(reserve[at]);
    state.reserve = reserve.filter((_, i) => i !== at);
    return true;
  }
  const out = state.party[index];
  if (!out || out.id === LEADER_ID) return false;
  const next = [...reserve];
  next[at] = out;
  state.party[index] = reserve[at];
  state.reserve = next;
  return true;
}

/** 쉬러 보낸다. 주인공과 마지막 한 명은 남는다. */
export function restHero(state, index) {
  const hero = state.party[index];
  if (!hero || hero.id === LEADER_ID || state.party.length <= 1) return false;
  state.party.splice(index, 1);
  state.reserve = [...getReserve(state), hero];
  return true;
}

/** 전투조 안에서 자리를 바꾼다. 주인공은 늘 맨 앞이다. */
export function reorderParty(state, a, b) {
  if (a === b || a <= 0 || b <= 0 || !state.party[a] || !state.party[b]) return false;
  [state.party[a], state.party[b]] = [state.party[b], state.party[a]];
  return true;
}

export function getBondXp(state, heroId) {
  return Number(state?.bonds?.[heroId]) || 0;
}

export function getBondLevel(state, heroId) {
  if (heroId === LEADER_ID) return 0;
  const xp = getBondXp(state, heroId);
  let lv = 1;
  for (let i = 1; i < BOND_STEPS.length; i += 1) if (xp >= BOND_STEPS[i]) lv = i + 1;
  return lv;
}

/** 다음 단계까지의 진행. 다 오르면 ratio 1. */
export function getBondProgress(state, heroId) {
  const lv = getBondLevel(state, heroId);
  if (lv >= MAX_BOND) return { level: lv, ratio: 1, left: 0 };
  const from = BOND_STEPS[lv - 1];
  const to = BOND_STEPS[lv];
  const xp = getBondXp(state, heroId);
  return { level: lv, ratio: (xp - from) / (to - from), left: to - xp };
}

/** 인연을 쌓는다. 단계가 올랐으면 새 단계를, 아니면 0을 돌려준다. */
export function addBond(state, heroId, amount) {
  if (!state || heroId === LEADER_ID || !BOND_REWARDS[heroId] || amount <= 0) return 0;
  const before = getBondLevel(state, heroId);
  if (!state.bonds) state.bonds = {};
  state.bonds[heroId] = Math.min(BOND_STEPS[MAX_BOND - 1], getBondXp(state, heroId) + amount);
  const after = getBondLevel(state, heroId);
  return after > before ? after : 0;
}

export function mergeFx(...list) {
  const out = {};
  for (const fx of list) {
    for (const [k, v] of Object.entries(fx || {})) {
      if (typeof v === 'number' && typeof (out[k] ?? 0) === 'number') out[k] = (out[k] || 0) + v;
      else if (out[k] === undefined) out[k] = v;
    }
  }
  return out;
}

/** 지금 인연 단계까지 열린 힘을 모두 더한 값. */
export function getBondFx(state, heroId) {
  const lv = getBondLevel(state, heroId);
  return mergeFx(...Object.entries(BOND_REWARDS[heroId] || {}).filter(([need]) => lv >= Number(need)).map(([, fx]) => fx));
}

/** 쉬는 동료도 여행에서 배운다. 쉬는 동안 몸도 추스른다. */
export function restReserve(state) {
  for (const hero of getReserve(state)) {
    const t = computeHeroTotalStats(hero, ITEMS);
    hero.hp = Math.min(t.maxHp, Math.max(1, hero.hp) + Math.round(t.maxHp * 0.25));
    hero.mp = Math.min(t.maxMp, hero.mp + Math.round(t.maxMp * 0.25));
  }
}
