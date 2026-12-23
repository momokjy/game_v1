/**
 * 성장·축복 규칙.
 * v7까지는 퀘스트 경험치로 레벨이 오를 때 능력치를 통째로 다시 만들어, 퍼즐로 얻은 영구 축복이 사라졌다.
 * 레벨업은 항상 "이전 레벨과의 차이"만 더하고, 축복은 한곳에서 관리한다.
 */
import { computeHeroTotalStats, createHeroInstance, nextLevelXp } from './contracts.mjs';
import { getHeroDef } from '../data/roster.mjs';
import { ITEMS } from '../data/items.mjs';
import { EQUIPMENT_SLOTS } from './constants.mjs';
import { syncCodex } from './loot.mjs';

const GROWTH_KEYS = ['maxHp', 'maxMp', 'atk', 'def', 'mag', 'spd'];

/** 던전 퍼즐을 풀면 파티 전원이 얻는 영구 축복. */
export const BLESSINGS = Object.freeze([
  Object.freeze({ flag: 'woodsSpiritPuzzleSolved', name: '정령의 축복', stats: Object.freeze({ maxHp: 18, maxMp: 10 }) }),
  Object.freeze({ flag: 'ruinsResonanceSolved', name: '성흔의 공명', stats: Object.freeze({ atk: 3, mag: 3 }) }),
]);

export function getBlessingBonus(flags = {}) {
  const total = { maxHp: 0, maxMp: 0, atk: 0, def: 0, mag: 0, spd: 0 };
  for (const b of BLESSINGS) {
    if (!flags?.[b.flag]) continue;
    for (const [key, val] of Object.entries(b.stats)) total[key] += val;
  }
  return total;
}

/**
 * 영웅이 받아야 할 축복이 빠져 있으면 채운다.
 * 늦게 합류한 동료와, 축복이 지워진 예전 세이브를 함께 복구한다.
 * @returns {boolean} 고친 값이 있으면 true
 */
export function ensureBlessings(hero, flags = {}) {
  const def = getHeroDef(hero?.id);
  if (!hero || !def) return false;
  const base = createHeroInstance(def, hero.level || 1);
  const bonus = getBlessingBonus(flags);
  let changed = false;
  for (const key of GROWTH_KEYS) {
    if (!bonus[key]) continue;
    const want = base[key] + bonus[key];
    const have = Number(hero[key]) || 0;
    if (have >= want) continue;
    hero[key] = want;
    if (key === 'maxHp' && hero.hp > 0) hero.hp = Math.min(computeHeroTotalStats(hero, ITEMS).maxHp, hero.hp + (want - have));
    if (key === 'maxMp') hero.mp = Math.min(computeHeroTotalStats(hero, ITEMS).maxMp, (hero.mp || 0) + (want - have));
    changed = true;
  }
  return changed;
}

/**
 * 경험치를 더하고 오른 레벨 수를 돌려준다. 장비·축복으로 얻은 추가 능력치는 건드리지 않는다.
 */
export function applyHeroXp(hero, xp) {
  hero.xp = (hero.xp || 0) + xp;
  const def = getHeroDef(hero.id);
  let ups = 0;
  while (hero.xp >= nextLevelXp(hero.level)) {
    hero.xp -= nextLevelXp(hero.level);
    if (def) {
      const prev = createHeroInstance(def, hero.level);
      const next = createHeroInstance(def, hero.level + 1);
      for (const key of GROWTH_KEYS) {
        hero[key] = (hero[key] || 0) + (next[key] - prev[key]);
      }
      // 지금 체력에는 장비로 늘어난 몫이 들어 있다. 맨몸 최대치로 자르면 레벨이 올랐는데 체력이 준다
      const cap = computeHeroTotalStats(hero, ITEMS);
      if (hero.hp > 0) hero.hp = Math.min(cap.maxHp, hero.hp + (next.maxHp - prev.maxHp));
      hero.mp = Math.min(cap.maxMp, (hero.mp || 0) + (next.maxMp - prev.maxMp));
      const known = new Set(hero.skills || []);
      for (const id of next.skills) known.add(id);
      hero.skills = [...known];
    }
    hero.level += 1;
    ups += 1;
  }
  return ups;
}

/** 장비로 늘어난 최대치까지 HP·MP를 채운다. */
export function fillHeroVitals(hero) {
  const totals = computeHeroTotalStats(hero, ITEMS);
  hero.hp = totals.maxHp;
  hero.mp = totals.maxMp;
}

/** 예전 버전 세이브를 지금 규칙에 맞게 다듬는다. 없는 필드만 채우고 기존 값은 보존한다. */
export function normalizeLoadedState(state) {
  if (!state || typeof state !== 'object') return state;
  if (!state.flags) state.flags = {};
  if (!state.inventory) state.inventory = {};
  if (!state.stats) state.stats = {};
  if (!state.quests) state.quests = {};
  for (const key of ['active', 'progress', 'completed']) {
    if (!state.quests[key]) state.quests[key] = {};
  }
  if (!state.world) state.world = { mapId: 'elmheart_town' };
  for (const key of ['openedChests', 'collectedNodes', 'defeatedSymbols', 'readTablets', 'switches']) {
    if (!state.world[key]) state.world[key] = {};
  }
  if (!Array.isArray(state.reserve)) state.reserve = [];
  if (!state.options) state.options = {};
  if (!state.bonds) state.bonds = {};
  if (!state.codex) state.codex = {};
  if (!state.codex.items) state.codex.items = {};
  if (!state.codex.enemies) state.codex.enemies = {};
  for (const hero of [...(state.party || []), ...state.reserve]) {
    if (!hero.equipment) hero.equipment = {};
    for (const slot of EQUIPMENT_SLOTS) if (hero.equipment[slot] === undefined || (hero.equipment[slot] && !ITEMS[hero.equipment[slot]])) hero.equipment[slot] = null;
    if (!Array.isArray(hero.skills)) hero.skills = [];
    // 2026-12-23 전 세이브는 오의 기술 id를 옛 필드 이름(sCraftId)에, 옛 접두어(sc_)로 담았다. 지금 이름(ultId, ult_)으로 옮긴다.
    if (hero.sCraftId !== undefined) {
      if (hero.ultId == null) hero.ultId = hero.sCraftId;
      delete hero.sCraftId;
    }
    if (typeof hero.ultId === 'string' && hero.ultId.startsWith('sc_')) hero.ultId = `ult_${hero.ultId.slice(3)}`;
    hero.skills = hero.skills.map((id) => (typeof id === 'string' && id.startsWith('sc_') ? `ult_${id.slice(3)}` : id));
    ensureBlessings(hero, state.flags);
  }
  syncCodex(state);
  return state;
}

/**
 * 여정의 평가. 의뢰·동료·도감·난이도를 더해 매긴다.
 * 곁길 없이 빠르게 끝낸 사람도 의뢰를 챙겼다면 좋은 평가를 받는다.
 */
export function computeClearRank(state) {
  const quests = Object.values(state?.quests?.completed || {}).filter(Boolean).length;
  const friends = (state?.party?.length || 0) + (state?.reserve?.length || 0) - 4;
  const found = Object.keys(state?.codex?.items || {}).length;
  const points = Math.min(9, quests) + Math.max(0, friends) + Math.min(5, Math.floor(found / 22)) + ({ hard: 2, nightmare: 4 }[state?.options?.difficulty] || 0);
  const swift = quests >= 4 && (state?.stats?.turnsTaken || 0) <= 330;
  if (points >= 14 || swift) return 'S';
  return points >= 6 || quests >= 2 ? 'A' : 'B';
}
