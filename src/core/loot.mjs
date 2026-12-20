/**
 * 전리품. 깊은 곳일수록 좋은 장비가, 파티가 쓸 수 있는 장비가 먼저 나온다.
 * 한동안 장비가 나오지 않으면 확률이 조금씩 올라간다(빈손 보정).
 */
import { AFFIXES, GEAR_KINDS, RARITIES, getBaseItemId, makeGearId } from '../data/equipment.mjs';
import { ITEMS } from '../data/items.mjs';

const RARITY_WEIGHT = { common: 34, uncommon: 34, rare: 22, epic: 7, legendary: 1 };
const BASE_CHANCE = { normal: 0.1, elite: 0.55, boss: 1 };
const PITY_STEP = 0.07;

export function getLootTier(level) {
  const lv = Number(level) || 1;
  if (lv <= 2) return 1;
  if (lv <= 4) return 2;
  if (lv <= 6) return 3;
  if (lv <= 8) return 4;
  if (lv <= 11) return 5;
  return 6;
}

const GEAR = Object.values(ITEMS).filter((i) => i.type === 'equipment');

function pick(rng, entries) {
  const total = entries.reduce((s, e) => s + e.w, 0);
  if (total <= 0) return null;
  let r = rng.next() * total;
  for (const e of entries) {
    r -= e.w;
    if (r <= 0) return e.v;
  }
  return entries[entries.length - 1]?.v ?? null;
}

/** 이 장비에 붙을 수 있는 접두사 하나. 운이 없으면 null. */
export function rollAffix(rng, item, luck = 0) {
  if (!rng.chance(Math.min(0.8, 0.32 + luck * 0.4))) return null;
  const list = Object.entries(AFFIXES)
    .filter(([, a]) => a.slots.includes(item.slot) && !(a.not && item.fx?.[a.not]))
    .map(([id, a]) => ({ v: id, w: a.up ? a.w * (1 + luck * 2) : a.w }));
  return pick(rng, list);
}

/**
 * 장비 하나를 뽑는다.
 * @param {{tier:number, heroIds:string[], luck?:number, minRank?:number, pool?:string[]}} opts
 */
export function rollGear(rng, { tier, heroIds, luck = 0, minRank = 0, pool = null, plain = false }) {
  const party = new Set(heroIds);
  const usable = (i) => i.allowedHeroes.some((h) => party.has(h));
  const list = [];
  for (const item of pool ? pool.map((id) => ITEMS[id]).filter(Boolean) : GEAR) {
    const rank = RARITIES[item.rarity].rank;
    if (!pool) {
      if (item.tier > tier || item.tier < tier - 1 || rank < minRank) continue;
      if (item.set && rank >= 3) continue; // 세트의 큰 조각은 정해진 강적에게서만 나온다
      if (!usable(item)) continue;
    } else if (!usable(item) && pool.some((id) => ITEMS[id] && usable(ITEMS[id]))) continue;
    // 무기 갈래가 많으므로 무기 하나하나의 무게를 낮춰 부위를 고르게 나눈다
    const spread = item.slot === 'weapon' ? 1.1 : GEAR_KINDS[item.kind].slot === 'head' || item.slot === 'armor' ? 1.1 : 0.7;
    const w = RARITY_WEIGHT[item.rarity] * (1 + luck * rank * 0.9) * (item.tier === tier ? 2.4 : 1) * spread;
    list.push({ v: item, w });
  }
  const item = pick(rng, list);
  if (!item) return null;
  const affix = plain ? null : rollAffix(rng, item, luck);
  const id = makeGearId(item.id, affix);
  return ITEMS[id] ? id : item.id;
}

/** 전투 한 번의 장비 전리품. */
export function rollBattleLoot(rng, { killed, gameState, luck = 0, stolen = [] }) {
  const out = [];
  const heroIds = [...(gameState.party || []), ...(gameState.reserve || [])].map((h) => h.id);
  const stats = gameState.stats || (gameState.stats = {});
  let pity = Number(stats.lootPity) || 0;
  for (const enemy of killed) {
    if (enemy.summoned || enemy.noLoot) continue;
    const rank = enemy.isBoss ? 'boss' : enemy.elite ? 'elite' : 'normal';
    const tier = getLootTier(enemy.level);
    if (rank === 'boss') {
      if (enemy.gearPool?.length) {
        const id = rollGear(rng, { tier, heroIds, luck, pool: enemy.gearPool });
        if (id) out.push(id);
      }
      const extra = rollGear(rng, { tier, heroIds, luck: luck + 0.5, minRank: 2 });
      if (extra) out.push(extra);
      pity = 0;
      continue;
    }
    if (!enemy.sureLoot && !rng.chance(Math.min(0.95, BASE_CHANCE[rank] * (1 + luck) + pity))) continue;
    const usePool = enemy.gearPool?.length && rng.chance(rank === 'elite' ? 0.5 : 0.2);
    const id = rollGear(rng, { tier, heroIds, luck, minRank: rank === 'elite' ? 1 : 0, pool: usePool ? enemy.gearPool : null });
    if (id) {
      out.push(id);
      pity = 0;
    }
  }
  if (out.length === 0) pity += PITY_STEP;
  stats.lootPity = Math.min(0.5, pity);
  return [...out, ...stolen];
}

/** 인벤토리에 물건을 넣고 도감에 적는다. */
export function grantItem(state, itemId, qty = 1) {
  if (!state || !ITEMS[itemId] || qty <= 0) return false;
  if (!state.inventory) state.inventory = {};
  state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
  recordItem(state, itemId);
  return true;
}

function recordItem(state, itemId) {
  if (!state.codex) state.codex = { items: {}, enemies: {} };
  if (!state.codex.items) state.codex.items = {};
  const baseId = getBaseItemId(itemId);
  if (state.codex.items[baseId]) return false;
  state.codex.items[baseId] = 1;
  return true;
}

/** 가방과 몸에 지닌 물건을 훑어 도감의 빈칸을 채운다. 새로 적힌 수를 돌려준다. */
export function syncCodex(state) {
  let added = 0;
  for (const id of Object.keys(state?.inventory || {})) if (ITEMS[id] && recordItem(state, id)) added += 1;
  for (const hero of [...(state?.party || []), ...(state?.reserve || [])]) {
    for (const id of Object.values(hero.equipment || {})) if (id && ITEMS[id] && recordItem(state, id)) added += 1;
  }
  return added;
}

export function recordKills(state, enemies) {
  if (!state) return;
  if (!state.codex) state.codex = { items: {}, enemies: {} };
  if (!state.codex.enemies) state.codex.enemies = {};
  for (const e of enemies) {
    const id = e.enemyId || e.id;
    state.codex.enemies[id] = (state.codex.enemies[id] || 0) + 1;
  }
}
