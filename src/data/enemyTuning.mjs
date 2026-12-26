/**
 * 적의 성장 곡선. 원래 수치는 장비가 세 칸뿐이던 때의 것이어서,
 * 다섯 칸과 강화·세트를 갖춘 지금의 파티에 맞춰 레벨이 높을수록 크게 끌어올린다.
 * 보스는 체력을 줄이는 대신 더 자주, 더 세게 움직인다.
 */
const BOSS = Object.freeze({
  boss_corrupted_treant: { hp: 1.2, might: 1.55, ward: 1.8, spd: 1.45 },
  cult_captain: { hp: 1.28, might: 1.85, ward: 2, spd: 1.35 },
  boss_valen: { hp: 1.12, might: 1.75, ward: 2, spd: 1.35 },
  lake_queen: { hp: 1.8, might: 2, ward: 1.9, spd: 1.8 },
  swamp_hag: { hp: 2.4, might: 2.2, ward: 1.9, spd: 1.5 },
  mine_golem: { hp: 1.05, might: 2, ward: 1.9, spd: 2.5 },
  skeleton_king: { hp: 1.7, might: 2.05, ward: 2.1, spd: 1.5 },
  shadow_knight: { hp: 1.5, might: 1.6, ward: 2, spd: 1.2 },
});
const FODDER = new Set(['slime_gold', 'cursed_sapling', 'crystal_shard', 'abyssal_crystal']);

/** 이야기 길목을 지키는 적. 곁길을 돌지 않은 파티도 지나갈 수 있게 조금 누른다. */
const GATEKEEPERS = Object.freeze({ skeleton_knight: 0.9, stone_gargoyle: 0.9 });

const grow = (level, step) => 1 + step * Math.max(0, level - 1);

export function tuneEnemy(def) {
  const boss = BOSS[def.id];
  const lv = def.level || 1;
  const num = (v, k) => Math.max(1, Math.round((v || 1) * k));
  if (boss) {
    return Object.freeze({ ...def, hp: num(def.hp, boss.hp), atk: num(def.atk, boss.might), mag: num(def.mag, boss.might), def: num(def.def, 1.25), defMag: num(def.defMag, boss.ward), spd: num(def.spd, boss.spd) });
  }
  if (FODDER.has(def.id)) return def;
  const hard = (def.elite ? 1.12 : 1) * (GATEKEEPERS[def.id] || 1);
  return Object.freeze({
    ...def,
    hp: num(def.hp, grow(lv, 0.1) * hard),
    atk: num(def.atk, grow(lv, 0.1) * hard),
    mag: num(def.mag, grow(lv, 0.1) * hard),
    def: num(def.def, grow(lv, 0.035)),
    defMag: num(def.defMag, grow(lv, 0.13)),
    spd: num(def.spd, grow(lv, 0.03)),
  });
}

/**
 * 파티가 많이 자란 뒤에 만난 적은 조금 따라 자란다.
 * 앞질러 키운 보람은 남도록 보스는 한 레벨, 나머지는 세 레벨 뒤에서 따라온다.
 */
export function getFollowLevel(def, partyLevel) {
  if (FODDER.has(def.id) && def.id !== 'abyssal_crystal') return def.level;
  const lag = def.isBoss || def.elite ? 1 : 3;
  return Math.max(def.level, Math.min(Math.floor(partyLevel) - lag, def.level + 6));
}
