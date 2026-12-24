/**
 * 여행 중에 만나는 동료 다섯. 이야기에 매이지 않으므로 마음에 드는 사람과 다닐 수 있다.
 * 저마다 다른 자리를 맡는다: 지킴이, 노래꾼, 파쇄꾼, 도적, 그리고 슬라임.
 */

const prog = (...pairs) => pairs.map(([unlockLevel, skillId]) => ({ unlockLevel, skillId }));

export const COMPANION_DEFS = Object.freeze({
  marco: {
    id: 'marco',
    name: '마르코',
    title: '엘름하트의 방패',
    role: '수호 창병',
    tactics: '적의 눈길을 끌어 대신 맞고, 곁에 선 동료를 지킨다.',
    element: 'physical',
    portraitId: 'npc_guard',
    spriteId: 'npc_guard',
    baseHp: 172, baseMp: 24, baseAtk: 21, baseDef: 20, baseMag: 9, baseSpd: 12, baseCrit: 0.08, baseEva: 0.03,
    mov: 3, rng: 2, minRng: 1, startCp: 30,
    growth: { hp: 28, mp: 3, atk: 3.5, def: 3.5, mag: 1.2, spd: 1.4 },
    trait: { id: 'bulwark', name: '철벽', desc: '바로 곁에 선 아군이 받는 피해를 18% 줄인다' },
    ultId: 'ult_unfallen_citadel',
    skills: ['sk_spear_thrust', 'sk_provoke'],
    skillProgression: prog([1, 'sk_spear_thrust'], [1, 'sk_provoke'], [3, 'sk_shield_bash'], [5, 'sk_phalanx'], [7, 'sk_long_reach']),
    startEquip: { weapon: 'eq_guard_spear', armor: 'eq_chainmail', head: 'eq_iron_cap' },
  },
  ellen: {
    id: 'ellen',
    name: '엘렌',
    title: '떠돌이 별노래',
    role: '전장의 음유시인',
    tactics: '노래로 모두를 강하게 하고, 동료의 차례를 앞당긴다.',
    element: 'holy',
    portraitId: 'npc_bard',
    spriteId: 'npc_bard',
    baseHp: 112, baseMp: 58, baseAtk: 13, baseDef: 11, baseMag: 21, baseSpd: 18, baseCrit: 0.08, baseEva: 0.1,
    mov: 4, rng: 3, minRng: 1, startCp: 40,
    growth: { hp: 17, mp: 9, atk: 1.8, def: 1.9, mag: 3.5, spd: 2.2 },
    trait: { id: 'resonance', name: '여운', desc: '기술을 쓸 때마다 다른 아군 모두의 투지가 6 오른다' },
    ultId: 'ult_starlight_finale',
    skills: ['sk_battle_hymn', 'sk_lullaby'],
    skillProgression: prog([1, 'sk_battle_hymn'], [2, 'sk_lullaby'], [4, 'sk_encore'], [5, 'sk_spring_song'], [7, 'sk_mana_ballad']),
    startEquip: { weapon: 'eq_pine_lute', armor: 'eq_traveler_cloak', head: 'eq_flower_crown' },
  },
  bron: {
    id: 'bron',
    name: '브론',
    title: '불꽃 모루의 주인',
    role: '파쇄 전사',
    tactics: '갑옷을 부수고 영창을 끊는다. 느리지만 한 방이 무겁다.',
    element: 'fire',
    portraitId: 'npc_smith',
    spriteId: 'npc_smith',
    baseHp: 160, baseMp: 22, baseAtk: 29, baseDef: 17, baseMag: 8, baseSpd: 10, baseCrit: 0.1, baseEva: 0.02,
    mov: 3, rng: 1, minRng: 1, startCp: 25,
    growth: { hp: 26, mp: 3, atk: 4.7, def: 2.9, mag: 1.1, spd: 1.3 },
    trait: { id: 'breaker', name: '파쇄', desc: '영창을 흔드는 힘이 50% 세고, 무방비가 된 적에게 피해 +15%' },
    ultId: 'ult_earthsplitter',
    skills: ['sk_armor_crush', 'sk_hot_iron'],
    skillProgression: prog([1, 'sk_armor_crush'], [2, 'sk_hot_iron'], [3, 'sk_whetstone'], [5, 'sk_ground_slam'], [7, 'sk_forge_will']),
    startEquip: { weapon: 'eq_forge_hammer', armor: 'eq_leather_mail', head: null },
  },
  garret: {
    id: 'garret',
    name: '가렛',
    title: '외눈 도적',
    role: '그림자 도적',
    tactics: '등 뒤로 파고들어 급소를 찌르고, 적의 물건을 훔친다.',
    element: 'dark',
    portraitId: 'bandit_scout',
    spriteId: 'bandit_scout',
    flipSprite: true,
    baseHp: 120, baseMp: 28, baseAtk: 23, baseDef: 12, baseMag: 11, baseSpd: 21, baseCrit: 0.18, baseEva: 0.14,
    mov: 5, rng: 1, minRng: 1, startCp: 30,
    growth: { hp: 18, mp: 4, atk: 3.9, def: 1.9, mag: 1.6, spd: 2.6 },
    trait: { id: 'ambusher', name: '기습의 명수', desc: '측면과 배후를 찌를 때 피해 +15%, 전투에서 얻는 골드 +10%' },
    ultId: 'ult_moonless_heist',
    skills: ['sk_snatch', 'sk_shadow_step'],
    skillProgression: prog([1, 'sk_snatch'], [2, 'sk_shadow_step'], [3, 'sk_venom_edge'], [5, 'sk_smoke_bomb'], [7, 'sk_death_mark']),
    startEquip: { weapon: 'eq_rusty_dirk', armor: 'eq_ranger_vest', head: 'eq_leather_hood' },
  },
  mongle: {
    id: 'mongle',
    name: '몽글이',
    title: '푸딩을 좋아하는 슬라임',
    role: '말랑 만능꾼',
    tactics: '칼을 흡수하는 몸으로 버티며 치료도 하고 약점도 흉내 낸다.',
    element: 'ice',
    portraitId: 'slime_pudding',
    spriteId: 'slime_pudding',
    baseHp: 150, baseMp: 44, baseAtk: 18, baseDef: 13, baseMag: 19, baseSpd: 14, baseCrit: 0.08, baseEva: 0.06,
    mov: 3, rng: 2, minRng: 1, startCp: 30,
    growth: { hp: 24, mp: 7, atk: 2.7, def: 2.2, mag: 3.3, spd: 1.7 },
    trait: { id: 'squishy', name: '말랑한 몸', desc: '물리 피해를 22% 덜 받고, 충돌 피해를 입지 않는다' },
    ultId: 'ult_royal_bounce',
    skills: ['sk_jelly_heal', 'sk_sticky_goo'],
    skillProgression: prog([1, 'sk_jelly_heal'], [2, 'sk_sticky_goo'], [3, 'sk_body_slam'], [5, 'sk_bubble_shield'], [7, 'sk_copycat']),
    startEquip: { weapon: 'eq_jelly_bell', armor: null, head: 'eq_flower_crown' },
  },
});

export const RECRUIT_LEVELS = Object.freeze({ marco: 2, ellen: 4, bron: 4, garret: 5, mongle: 3 });

// ---------------------------------------------------------------------------
// 기술
// ---------------------------------------------------------------------------

const base = {
  category: 'skill', element: 'physical', mpCost: 0, cpCost: 0, targetType: 'enemy', shape: 'single', range: 1, minRange: 1,
  power: 1, healRatio: 0, isMagic: false, statusEffect: null, buffEffect: null, delayAction: 0, hits: 1, vfx: 'slash', sfx: 'slash',
};
const make = (id, name, over, desc) => Object.freeze({ ...base, id, name, ...over, desc });
const song = { category: 'magic', element: 'holy', isMagic: true, targetType: 'ally', power: 0, minRange: 0, vfx: 'buff_gold', sfx: 'buff' };
const ult = { category: 'ultimate', cpCost: 100, sfx: 'ultimate' };

const LIST = [
  // 마르코
  make('sk_spear_thrust', '관통 찌르기', { cpCost: 20, shape: 'line4', power: 1.3 }, '앞으로 늘어선 적을 한꺼번에 꿰뚫는다.'),
  make('sk_provoke', '여기다!', { cpCost: 15, targetType: 'self', shape: 'self', range: 0, minRange: 0, power: 0, buffEffect: { id: 'taunt', duration: 2 }, extraBuff: { id: 'def_up', duration: 2, value: 0.35 }, vfx: 'buff_gold', sfx: 'guard' }, '2턴 동안 적의 공격을 자신에게 끌어모으고 방어력을 35% 올린다.'),
  make('sk_shield_bash', '방패 밀치기', { cpCost: 25, power: 1.25, knockback: 1, poiseBonus: 14, statusEffect: { id: 'stun', chance: 0.35, duration: 1 }, sfx: 'guard' }, '방패로 들이받아 1칸 밀어낸다. 가끔 기절시키고 영창을 크게 흔든다.'),
  make('sk_phalanx', '방진', { cpCost: 35, targetType: 'ally', shape: 'square3x3', range: 0, minRange: 0, centerOnSelf: true, power: 0, buffEffect: { id: 'shield', duration: 3, value: 0.22 }, vfx: 'buff_gold', sfx: 'guard' }, '자신과 둘레의 아군에게 최대 HP의 22%만큼 보호막을 씌운다.'),
  make('sk_long_reach', '성벽 너머로', { cpCost: 40, range: 3, power: 2.05, armorPierce: 0.3 }, '3칸 떨어진 적까지 창을 내지른다. 방어력의 30%를 무시한다.'),
  make('ult_unfallen_citadel', '무너지지 않는 성채', { ...ult, shape: 'all_enemies', range: 9, power: 1.9, hits: 3, partyBuffs: [{ id: 'shield', duration: 3, value: 0.35 }, { id: 'def_up', duration: 3, value: 0.25 }], vfx: 'ult_holy' }, '빛의 성벽을 세워 적 모두를 들이받고, 아군 전원에게 튼튼한 보호막과 방어 상승을 준다.'),
  // 엘렌
  make('sk_battle_hymn', '개선 행진곡', { ...song, mpCost: 10, shape: 'all_allies', range: 9, buffEffect: { id: 'atk_up', duration: 3, value: 0.2 }, extraBuff: { id: 'mag_up', duration: 3, value: 0.2 } }, '아군 전원의 공격력과 마력을 3턴 동안 20% 올린다.'),
  make('sk_lullaby', '안개 자장가', { category: 'magic', element: 'holy', isMagic: true, mpCost: 8, shape: 'cross', range: 4, power: 0.95, statusEffect: { id: 'slow', chance: 0.85, duration: 3 }, vfx: 'holy_beam', sfx: 'heal' }, '나른한 선율로 십자 범위의 적을 둔하게 만든다.'),
  make('sk_encore', '앙코르', { ...song, mpCost: 14, range: 5, advance: 70, notSelf: true }, '아군 1명의 차례를 크게 앞당긴다. 큰 기술을 연달아 쓰게 할 수 있다.'),
  make('sk_spring_song', '봄의 노래', { ...song, mpCost: 16, shape: 'all_allies', range: 9, power: 0.5, healRatio: 0.12, buffEffect: { id: 'regen', duration: 3, value: 0.08 }, vfx: 'heal', sfx: 'heal' }, '아군 전원을 조금 회복하고, 3턴 동안 차례마다 HP를 8%씩 되찾게 한다.'),
  make('sk_mana_ballad', '별빛 발라드', { ...song, mpCost: 20, shape: 'all_allies', range: 9, grantCp: 22, cleanse: true }, '아군 전원의 투지를 22 올리고 나쁜 상태를 씻어 낸다.'),
  make('ult_starlight_finale', '별빛 피날레', { ...ult, element: 'holy', isMagic: true, targetType: 'ally', shape: 'all_allies', range: 9, minRange: 0, power: 1.2, healRatio: 0.4, advance: 55, buffEffect: { id: 'atk_up', duration: 3, value: 0.35 }, extraBuff: { id: 'mag_up', duration: 3, value: 0.35 }, vfx: 'ult_holy' }, '아군 전원을 회복하고 공격력·마력을 35% 올리며 차례까지 앞당긴다.'),
  // 브론
  make('sk_armor_crush', '갑옷 부수기', { cpCost: 20, power: 1.35, poiseBonus: 16, statusEffect: { id: 'armor_break', chance: 0.9, duration: 3 }, sfx: 'hit' }, '3턴 동안 적의 방어력을 30% 깎는다. 영창을 크게 흔든다.'),
  make('sk_hot_iron', '달군 쇠', { cpCost: 25, element: 'fire', power: 1.6, statusEffect: { id: 'burn', chance: 0.7, duration: 3 }, vfx: 'fire_slash', sfx: 'fire' }, '벌겋게 달군 망치로 내리쳐 화염 피해와 화상을 입힌다.'),
  make('sk_whetstone', '날 세우기', { cpCost: 20, targetType: 'ally', range: 3, minRange: 0, power: 0, buffEffect: { id: 'atk_up', duration: 4, value: 0.35 }, vfx: 'buff_gold', sfx: 'guard' }, '아군 1명의 무기를 갈아 4턴 동안 공격력을 35% 올린다.'),
  make('sk_ground_slam', '대지 울리기', { cpCost: 35, shape: 'square3x3', minRange: 0, centerOnSelf: true, power: 1.45, poiseBonus: 10, statusEffect: { id: 'slow', chance: 0.7, duration: 2 }, vfx: 'earth', sfx: 'ult_stone' }, '둘레 3×3의 적을 뒤흔들어 둔하게 만든다.'),
  make('sk_forge_will', '꺼지지 않는 화로', { cpCost: 30, targetType: 'self', shape: 'self', range: 0, minRange: 0, power: 0, healRatio: 0.25, buffEffect: { id: 'atk_up', duration: 3, value: 0.45 }, extraBuff: { id: 'regen', duration: 3, value: 0.08 }, vfx: 'buff_gold', sfx: 'fire' }, '상처를 달구어 아물게 하고, 3턴 동안 공격력을 45% 올리며 차례마다 HP를 8% 회복한다.'),
  make('ult_earthsplitter', '대지를 가르는 망치', { ...ult, element: 'fire', shape: 'square3x3', range: 2, power: 3.5, hits: 2, poiseBonus: 60, delayAction: 25, statusEffect: { id: 'armor_break', chance: 1, duration: 3 }, vfx: 'ult_crimson' }, '3×3 범위를 산산이 부순다. 어떤 영창도 버티기 어렵고, 방어력까지 깎는다.'),
  // 가렛
  make('sk_snatch', '슬쩍하기', { cpCost: 10, power: 0.9, steal: 0.75 }, '적을 베며 물건을 훔친다. 적 하나에게서 한 번만 훔칠 수 있다.'),
  make('sk_shadow_step', '그림자 걸음', { cpCost: 25, range: 4, power: 1.35, dash: 'behind', vfx: 'dark_mist' }, '4칸 안의 적 등 뒤로 순식간에 파고들어 찌른다.'),
  make('sk_venom_edge', '독니 베기', { cpCost: 20, power: 1.25, statusEffect: { id: 'poison', chance: 0.9, duration: 3 }, bonusVsStatus: ['slow', 'stun', 'blind'], comboMult: 1.3 }, '칼날에 바른 독으로 중독시킨다. 둔화·기절·실명에 걸린 적에게 1.3배.'),
  make('sk_smoke_bomb', '연막탄', { cpCost: 30, shape: 'square3x3', range: 3, power: 0.6, statusEffect: { id: 'blind', chance: 0.85, duration: 2 }, vfx: 'dark_mist', sfx: 'hit' }, '3×3의 적을 눈멀게 한다. 눈먼 적의 물리 공격은 절반 가까이 빗나간다.'),
  make('sk_death_mark', '죽음의 표식', { cpCost: 30, range: 5, power: 0.8, statusEffect: { id: 'mark', chance: 1, duration: 3 }, vfx: 'dark_mist' }, '3턴 동안 그 적이 받는 모든 피해를 20% 늘린다.'),
  make('ult_moonless_heist', '달 없는 밤의 도둑', { ...ult, element: 'dark', range: 5, power: 3.9, hits: 6, steal: 1, statusEffect: { id: 'mark', chance: 1, duration: 2 }, vfx: 'ult_abyss' }, '불이 꺼진 사이 여섯 번 베고 값진 물건을 반드시 하나 훔쳐 나온다.'),
  // 몽글이
  make('sk_jelly_heal', '젤리 나눠 주기', { ...song, element: 'ice', mpCost: 8, range: 3, power: 1.5, healRatio: 0.2, buffEffect: { id: 'regen', duration: 2, value: 0.06 }, vfx: 'heal', sfx: 'heal' }, '몸을 조금 떼어 아군 1명의 HP를 회복하고 2턴 동안 재생시킨다.'),
  make('sk_sticky_goo', '끈적끈적', { category: 'magic', isMagic: true, element: 'ice', mpCost: 8, shape: 'cross', range: 3, power: 1.1, statusEffect: { id: 'slow', chance: 0.9, duration: 2 }, vfx: 'ice', sfx: 'ice' }, '십자 범위의 적을 끈적한 젤리로 붙잡아 둔화시킨다.'),
  make('sk_body_slam', '온몸 박치기', { cpCost: 25, range: 2, power: 1.55, knockback: 1, sfx: 'ult_bounce' }, '튀어 올라 들이받고 1칸 밀쳐 낸다.'),
  make('sk_bubble_shield', '방울 껍질', { ...song, element: 'ice', mpCost: 14, range: 4, buffEffect: { id: 'shield', duration: 4, value: 0.4 }, cleanse: true }, '아군 1명을 커다란 방울로 감싼다. 최대 HP의 40%를 막고 나쁜 상태를 씻는다.'),
  make('sk_copycat', '따라쟁이 주문', { category: 'magic', isMagic: true, mpCost: 16, range: 4, power: 1.85, mimicWeakness: true, vfx: 'holy_beam', sfx: 'thunder' }, '상대가 가장 싫어하는 속성으로 몸을 바꿔 들이받는다.'),
  make('ult_royal_bounce', '임금님 대점프', { ...ult, element: 'ice', shape: 'square3x3', range: 4, power: 3.0, hits: 2, knockback: 1, partyHeal: 0.3, vfx: 'ult_storm' }, '하늘 높이 튀어 올라 3×3을 짓누르고, 튀는 젤리로 아군 전원의 HP를 30% 회복한다.'),
];

export const COMPANION_SKILLS = Object.freeze(Object.fromEntries(LIST.map((s) => [s.id, s])));
