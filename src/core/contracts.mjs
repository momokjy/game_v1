import {
  SCENES,
  ALL_HERO_IDS,
  MAP_IDS,
  ELEMENTS,
  AOE_SHAPES,
  STATUS_IDS,
  EQUIPMENT_SLOTS,
} from './constants.mjs';
import { getSetStats } from '../data/equipment.mjs';

export function nextLevelXp(lv) {
  const level = Math.max(1, Math.floor(lv || 1));
  return Math.round(45 * Math.pow(level, 1.45));
}

export function createHeroInstance(def, level = 1) {
  const lv = Math.max(1, Math.floor(level));
  const growth = def.growth || {};
  const bonusLv = lv - 1;
  const maxHp = Math.round((def.baseHp || 100) + bonusLv * (growth.hp || 18));
  const maxMp = Math.round((def.baseMp || 30) + bonusLv * (growth.mp || 6));
  const atk = Math.round((def.baseAtk || 18) + bonusLv * (growth.atk || 3.2));
  const defStat = Math.round((def.baseDef || 12) + bonusLv * (growth.def || 2.4));
  const mag = Math.round((def.baseMag || 12) + bonusLv * (growth.mag || 2.5));
  const spd = Math.round((def.baseSpd || 14) + bonusLv * (growth.spd || 1.8));
  const unlockedSkills = (def.skillProgression || [])
    .filter((entry) => entry.unlockLevel <= lv)
    .map((entry) => entry.skillId);

  return {
    id: def.id,
    name: def.name,
    title: def.title || '',
    role: def.role || '',
    level: lv,
    xp: 0,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    cp: def.startCp ?? 25,
    maxCp: 200,
    atk,
    def: defStat,
    mag,
    spd,
    crit: def.baseCrit ?? 0.1,
    eva: def.baseEva ?? 0.05,
    mov: def.mov ?? 3,
    rng: def.rng ?? 1,
    minRng: def.minRng ?? 1,
    element: def.element || 'physical',
    portraitId: def.portraitId || def.id,
    sCraftId: def.sCraftId || null,
    skills: unlockedSkills.length > 0 ? unlockedSkills : [...(def.skills || [])],
    equipment: Object.fromEntries(EQUIPMENT_SLOTS.map((slot) => [slot, def.startEquip?.[slot] || null])),
  };
}

export function computeHeroTotalStats(hero, itemsById = {}) {
  const totals = {
    maxHp: hero.maxHp || 100,
    maxMp: hero.maxMp || 20,
    atk: hero.atk || 10,
    def: hero.def || 8,
    mag: hero.mag || 10,
    spd: hero.spd || 10,
    crit: hero.crit || 0.08,
    eva: hero.eva || 0.05,
    mov: hero.mov || 3,
    rng: hero.rng || 1,
    minRng: hero.minRng || 1,
  };

  if (hero.equipment && itemsById) {
    for (const slot of EQUIPMENT_SLOTS) {
      const itemId = hero.equipment[slot];
      if (!itemId) continue;
      const item = itemsById[itemId];
      if (!item || !item.stats) continue;
      for (const [key, val] of Object.entries(item.stats)) {
        if (typeof val === 'number' && key in totals) {
          totals[key] += val;
        }
      }
    }
    for (const [key, val] of Object.entries(getSetStats(hero.equipment))) {
      if (key in totals) totals[key] += val;
    }
  }

  totals.maxHp = Math.max(1, Math.round(totals.maxHp));
  totals.maxMp = Math.max(0, Math.round(totals.maxMp));
  totals.atk = Math.max(1, Math.round(totals.atk));
  totals.def = Math.max(0, Math.round(totals.def));
  totals.mag = Math.max(1, Math.round(totals.mag));
  totals.spd = Math.max(1, Math.round(totals.spd));
  totals.mov = Math.max(1, Math.round(totals.mov));
  totals.rng = Math.max(1, Math.round(totals.rng));
  totals.minRng = Math.max(1, Math.min(totals.rng, Math.round(totals.minRng)));
  totals.crit = Math.max(0, Math.min(0.95, totals.crit));
  totals.eva = Math.max(0, Math.min(0.75, totals.eva));
  return totals;
}

export function getElementMultiplier(attackElement, weaknesses = [], resistances = []) {
  if (!attackElement || !ELEMENTS.includes(attackElement)) return 1.0;
  if (Array.isArray(weaknesses) && weaknesses.includes(attackElement)) return 1.5;
  if (Array.isArray(resistances) && resistances.includes(attackElement)) return 0.65;
  return 1.0;
}

export function calcPhysicalDamage({
  atk,
  def,
  power = 1.0,
  flankMult = 1.0,
  elemMult = 1.0,
  variance = 1.0,
}) {
  const raw = (atk * 1.65 - def * 0.85) * power * flankMult * elemMult * variance;
  return Math.max(1, Math.round(raw));
}

export function calcMagicalDamage({
  mag,
  defMag,
  power = 1.0,
  elemMult = 1.0,
  variance = 1.0,
}) {
  const raw = (mag * 1.75 - defMag * 0.6) * power * elemMult * variance;
  return Math.max(1, Math.round(raw));
}

function defaultStarterParty() {
  return [
    createHeroInstance({
      id: 'kaien',
      name: '카이엔',
      title: '왕립 변경기사',
      role: '전위 기사',
      baseHp: 145,
      baseMp: 28,
      baseAtk: 24,
      baseDef: 16,
      baseMag: 11,
      baseSpd: 15,
      baseCrit: 0.12,
      baseEva: 0.06,
      mov: 4,
      rng: 1,
      minRng: 1,
      sCraftId: 'sc_crimson_dawn',
      skills: ['sk_gale_slash', 'sk_guard_shout'],
      startEquip: { weapon: 'eq_bronze_sword', armor: 'eq_leather_mail', accessory: null },
    }, 1),
    createHeroInstance({
      id: 'seria',
      name: '세리아',
      title: '루미나 정령사제',
      role: '회복·성령술사',
      baseHp: 105,
      baseMp: 56,
      baseAtk: 12,
      baseDef: 11,
      baseMag: 24,
      baseSpd: 14,
      baseCrit: 0.08,
      baseEva: 0.07,
      mov: 3,
      rng: 2,
      minRng: 1,
      sCraftId: 'sc_saint_miracle',
      skills: ['sk_heal_prayer', 'sk_holy_judgment'],
      startEquip: { weapon: 'eq_oak_staff', armor: 'eq_acolyte_robe', accessory: null },
    }, 1),
  ];
}

export function createInitialGameState(starterParty = null) {
  const party = Array.isArray(starterParty) && starterParty.length > 0
    ? starterParty.map((h) => structuredClone(h))
    : defaultStarterParty();

  return {
    version: 1,
    scene: SCENES.TITLE,
    chapter: 1,
    playTimeSec: 0,
    gold: 300,
    clearRank: null,
    stats: {
      battlesWon: 0,
      enemiesDefeated: 0,
      turnsTaken: 0,
      maxDamageDealt: 0,
    },
    party,
    reserve: [], // 쉬는 동료
    options: {}, // 난이도·연출·전투 속도·소리
    bonds: {}, // 동료별 인연 점수
    codex: { items: {}, enemies: {} },
    inventory: {
      it_herb_small: 5,
      it_ether_small: 2,
      it_revive_leaf: 1,
    },
    world: {
      mapId: MAP_IDS[0],
      x: 13 * 32,
      y: 13 * 32,
      dir: 'down',
      trail: [],
      openedChests: {},
      switches: {},
      collectedNodes: {},
      defeatedSymbols: {},
      readTablets: {},
    },
    flags: {
      introDone: false,
      ravenJoined: false,
      airaJoined: false,
      treantDefeated: false,
      sanctumGateOpen: false,
      cultCaptainDefeated: false,
      valenDefeated: false,
      gameCleared: false,
    },
    quests: {
      active: {},
      progress: {},
      completed: {},
    },
  };
}

export function validateSkillShape(shape) {
  return AOE_SHAPES.includes(shape);
}

export function validateStatusId(statusId) {
  return STATUS_IDS.includes(statusId);
}

export function validateGameState(state) {
  const errors = [];
  if (!state || typeof state !== 'object') {
    return { valid: false, errors: ['State must be an object'] };
  }
  if (!Object.values(SCENES).includes(state.scene)) {
    errors.push(`Invalid scene: ${state.scene}`);
  }
  if (!Array.isArray(state.party) || state.party.length === 0) {
    errors.push('Party must contain at least one hero');
  } else {
    for (const hero of state.party) {
      if (!ALL_HERO_IDS.includes(hero.id)) {
        errors.push(`Invalid hero id: ${hero.id}`);
      }
    }
  }
  if (!state.world || !MAP_IDS.includes(state.world.mapId)) {
    errors.push(`Invalid mapId: ${state.world?.mapId}`);
  }
  return { valid: errors.length === 0, errors };
}
