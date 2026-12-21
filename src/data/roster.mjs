/** 주인공 일행과 여행 중에 만나는 동료를 한 번에 찾는 곳. */
import { HERO_DEFS } from './heroes.mjs';
import { COMPANION_DEFS } from './companions.mjs';

export function getHeroDef(heroId) {
  return HERO_DEFS[heroId] || COMPANION_DEFS[heroId] || null;
}

export const ALL_HERO_DEFS = Object.freeze({ ...HERO_DEFS, ...COMPANION_DEFS });
