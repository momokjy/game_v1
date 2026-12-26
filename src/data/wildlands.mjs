/**
 * 갈래길에서 만나는 것들: 폐광·은월 호수·안개 늪·지하 묘역·시련의 탑의 몬스터, 기술, 조우.
 * 그림은 spriteVariants가 원화를 다시 칠해 만든다.
 */

// ---------------------------------------------------------------------------
// 기술
// ---------------------------------------------------------------------------
const base = {
  category: 'skill', element: 'physical', mpCost: 0, cpCost: 0, targetType: 'enemy', shape: 'single', range: 1, minRange: 1,
  power: 1.2, healRatio: 0, isMagic: false, statusEffect: null, buffEffect: null, delayAction: 0, hits: 1, vfx: 'slash_red', sfx: 'slash',
};
const skill = (id, name, over, desc) => Object.freeze({ ...base, id, name, ...over, desc });
const spell = { category: 'magic', isMagic: true, sfx: 'charge' };
/** 영창: 위험 칸을 예고하고 다음 차례에 터진다. */
const cast = { isCharge: true, shape: 'square3x3', range: 9, minRange: 0 };

const SKILL_LIST = [
  // 잡다한 적
  skill('sk_moss_spit', '이끼 뱉기', { ...spell, element: 'dark', mpCost: 4, range: 2, power: 1.1, statusEffect: { id: 'poison', chance: 0.5, duration: 3 }, vfx: 'dark_mist', sfx: 'hit' }, '독이 밴 이끼 덩어리를 뱉는다.'),
  skill('sk_ember_splash', '불씨 튀기기', { ...spell, element: 'fire', mpCost: 6, shape: 'cross', range: 2, power: 1.05, statusEffect: { id: 'burn', chance: 0.45, duration: 2 }, vfx: 'fire_burst', sfx: 'fire' }, '십자 범위로 뜨거운 방울을 튀긴다.'),
  skill('sk_frost_fang', '서리 이빨', { element: 'ice', power: 1.35, statusEffect: { id: 'slow', chance: 0.5, duration: 2 }, vfx: 'ice_shard', sfx: 'ice' }, '차가운 이빨이 몸을 굳게 한다.'),
  skill('sk_pack_rush', '무리 사냥', { ...cast, range: 6, power: 1.7, sfx: 'hit', castHint: '표시된 칸에서 벗어나라' }, '3×3 범위로 무리가 한꺼번에 덮친다.'),
  skill('sk_rock_throw', '돌팔매', { range: 4, minRange: 2, power: 1.2, vfx: 'hit', sfx: 'hit' }, '멀리서 광석 덩어리를 던진다.'),
  skill('sk_hex_bolt', '저주 화살', { ...spell, element: 'dark', mpCost: 5, range: 4, power: 1.15, statusEffect: { id: 'armor_break', chance: 0.4, duration: 2 }, vfx: 'dark_mist', sfx: 'charge' }, '갑옷을 무르게 하는 주문.'),
  skill('sk_war_drum', '북 울리기', { ...spell, mpCost: 10, targetType: 'ally', shape: 'all_allies', range: 9, minRange: 0, power: 0, buffEffect: { id: 'atk_up', duration: 3, value: 0.25 }, vfx: 'buff_red', sfx: 'guard' }, '북소리로 무리의 사기를 끌어올린다.'),
  skill('sk_bandit_volley', '몰래 쏘기', { range: 4, minRange: 2, power: 1.3, statusEffect: { id: 'poison', chance: 0.3, duration: 2 }, vfx: 'arrow_hit', sfx: 'bow' }, '풀숲에서 독화살을 쏜다.'),
  skill('sk_mimic_bite', '덥석', { power: 1.75, statusEffect: { id: 'stun', chance: 0.3, duration: 1 }, sfx: 'hit' }, '상자 뚜껑이 커다란 입으로 변한다.'),
  skill('sk_hag_grasp', '도둑의 손', { ...spell, ...cast, element: 'dark', pattern: 'marks', power: 1.25, poise: 70, stealItemUse: true, vfx: 'dark_mist', castHint: '발밑의 손자국에서 비켜라 — 맞으면 가방을 털린다' }, '늪에서 뻗은 손이 저마다의 가방을 노린다. 맞은 사람마다 이번 전투에서 쓸 수 있는 아이템이 한 번 줄어든다.'),
  skill('sk_bog_curse', '늪의 저주', { ...spell, ...cast, element: 'dark', range: 6, power: 1.45, statusEffect: { id: 'poison', chance: 0.9, duration: 4 }, vfx: 'dark_mist', castHint: '초록 안개가 고인 칸을 비켜라' }, '3×3 범위를 독안개로 뒤덮는다.'),
  skill('sk_frost_cleave', '서리 가르기', { element: 'ice', shape: 'line4', range: 1, power: 1.3, statusEffect: { id: 'slow', chance: 0.4, duration: 2 }, vfx: 'ice_shard', sfx: 'ice' }, '얼어붙은 칼로 길게 벤다.'),
  skill('sk_zeal_slash', '광신의 일격', { element: 'fire', power: 1.45, statusEffect: { id: 'burn', chance: 0.5, duration: 2 }, vfx: 'fire_slash', sfx: 'fire' }, '제 몸까지 태우며 내리친다.'),
  skill('sk_obsidian_dive', '흑요 강하', { ...cast, range: 6, power: 1.75, knockback: 1, sfx: 'ult_stone', castHint: '그림자 아래에서 비켜라' }, '높이 솟았다가 3×3 범위로 내리꽂힌다.'),
  // 폐광의 파수 골렘
  skill('sk_golem_quake', '갱도 울림', { ...cast, pattern: 'near', power: 1.75, poise: 84, statusEffect: { id: 'slow', chance: 0.6, duration: 2 }, vfx: 'earth', sfx: 'ult_stone', castHint: '골렘에게서 4칸 이상 떨어져라' }, '두 주먹으로 바닥을 내리쳐 둘레를 무너뜨린다.'),
  skill('sk_rockfall', '천장 붕괴', { ...cast, pattern: 'marks', power: 1.5, poise: 80, vfx: 'earth', sfx: 'ult_stone', castHint: '서로 떨어져 서라' }, '각자의 머리 위로 바위가 쏟아진다.'),
  skill('sk_golem_cavein', '갱도 붕락', { ...cast, pattern: 'far', power: 1.6, poise: 84, vfx: 'earth', sfx: 'ult_stone', castHint: '골렘 곁만 무너지지 않는다' }, '멀리 떨어진 갱도부터 무너뜨려 침입자를 곁으로 몰아붙인다.'),
  skill('sk_golem_fist', '바위 주먹', { power: 1.4, range: 1, knockback: 1, vfx: 'hit', sfx: 'hit' }, '육중한 주먹으로 밀쳐 낸다.'),
  // 은월 호수의 여왕
  skill('sk_tidal_rows', '은빛 물마루', { ...cast, ...spell, element: 'ice', pattern: 'rows', power: 1.45, poise: 96, statusEffect: { id: 'slow', chance: 0.5, duration: 2 }, vfx: 'ice_shard', sfx: 'ice', castHint: '한 줄 옆으로 비켜라' }, '한 줄 걸러 거센 물결이 밀려온다.'),
  skill('sk_moonlit_court', '달빛 무도회', { ...cast, ...spell, element: 'holy', pattern: 'checker', power: 1.5, poise: 104, vfx: 'holy_beam', castHint: '달빛이 비치지 않는 칸으로 한 걸음' }, '바둑판처럼 달빛이 내리꽂힌다.'),
  skill('sk_moon_tide', '달물결', { ...spell, element: 'ice', mpCost: 8, shape: 'cross', range: 3, power: 0.9, statusEffect: { id: 'slow', chance: 0.35, duration: 2 }, vfx: 'ice_shard', sfx: 'ice' }, '달빛 어린 물결이 십자로 번진다.'),
  skill('sk_queens_kiss', '여왕의 입맞춤', { ...spell, element: 'ice', mpCost: 8, range: 3, power: 1.4, healRatio: 0, statusEffect: { id: 'blind', chance: 0.4, duration: 2 }, vfx: 'ice_shard', sfx: 'ice' }, '차가운 물방울이 눈을 가린다.'),
  // 잿빛 왕
  skill('sk_kings_decree', '왕의 선고', { ...cast, pattern: 'marks', element: 'dark', power: 1.6, poise: 92, vfx: 'dark_mist', sfx: 'ult_ink', castHint: '서로 떨어져 서라' }, '지목된 자의 발밑에서 뼈창이 솟는다.'),
  skill('sk_grave_tribute', '무덤의 공물', { ...cast, pattern: 'stack', element: 'dark', power: 4.2, poise: 96, vfx: 'dark_mist', sfx: 'ult_ink', castHint: '한곳에 모여 나눠 받아라' }, '한 사람이 감당할 수 없는 무게가 떨어진다.'),
  skill('sk_kings_hall', '왕의 회랑', { ...cast, pattern: 'far', element: 'ice', power: 1.75, poise: 92, vfx: 'ice_shard', sfx: 'ice', castHint: '왕의 곁만이 안전하다' }, '왕좌에서 먼 곳부터 얼어붙는다.'),
  skill('sk_crown_cleave', '왕관 베기', { element: 'dark', shape: 'line4', power: 1.5, statusEffect: { id: 'armor_break', chance: 0.5, duration: 2 }, sfx: 'slash' }, '대검으로 줄지어 선 이를 가른다.'),
  // 그림자 영웅
  skill('sk_shadow_dawn', '그림자의 여명', { ...cast, element: 'dark', power: 1.9, poise: 96, vfx: 'ult_abyss', sfx: 'ult_ink', castHint: '표시된 칸에서 벗어나라' }, '빛을 잃은 홍연이 3×3을 벤다.'),
  skill('sk_shadow_slash', '뒤집힌 질풍참', { element: 'dark', power: 1.4, sfx: 'slash' }, '거울 속의 칼날.'),
  skill('sk_shadow_arrow', '뒤집힌 화살', { element: 'dark', range: 5, minRange: 2, power: 1.35, vfx: 'arrow_hit', sfx: 'bow' }, '소리 없는 화살.'),
  skill('sk_shadow_meteor', '검은 별', { ...cast, ...spell, element: 'dark', power: 1.7, poise: 70, vfx: 'dark_mist', sfx: 'ult_ink' }, '빛을 삼키는 별이 떨어진다.'),
];
export const WILD_SKILLS = Object.freeze(Object.fromEntries(SKILL_LIST.map((s) => [s.id, s])));

// ---------------------------------------------------------------------------
// 몬스터
// ---------------------------------------------------------------------------
const drop = (itemId, chance) => ({ itemId, chance });
/** st: [hp, mp, atk, def, mag, defMag, spd, mov, rng] */
const foe = (id, name, level, st, over) => {
  const [hp, mp, atk, def, mag, defMag, spd, mov, rng] = st;
  return Object.freeze({
    id, name, spriteId: id, width: 32, height: 32, isBoss: false, level, hp, mp, atk, def, mag, defMag, spd, mov, rng,
    xp: Math.round(14 + level * level * 1.75), gold: Math.round(18 + level * 18), weaknesses: [], resistances: [], skills: [], drops: [], aiRole: 'aggressive', ...over,
  });
};

const ENEMY_LIST = [
  // 초원·호수
  foe('slime_moss', '이끼 슬라임', 2, [118, 20, 19, 9, 17, 9, 11, 3, 1], { weaknesses: ['fire'], resistances: ['ice', 'dark'], skills: ['sk_moss_spit'], drops: [drop('mat_slime_jelly', 0.4), drop('it_panacea', 0.15)], lore: '오래된 연못가에서 겨울을 난 슬라임. 등에 핀 꽃으로 나이를 센다.' }),
  foe('slime_ember', '불씨 슬라임', 4, [172, 30, 24, 12, 26, 13, 15, 3, 1], { weaknesses: ['ice'], resistances: ['fire'], skills: ['sk_ember_splash'], drops: [drop('mat_slime_jelly', 0.4), drop('it_fire_bomb', 0.3)], lore: '꺼진 화로에서 태어난다. 대장장이들은 재수가 좋다며 쫓지 않는다.' }),
  foe('slime_gold', '황금 슬라임', 5, [64, 0, 12, 60, 10, 60, 34, 4, 1], { elite: true, eva: 0.3, xp: 190, gold: 520, fleeAfter: 2, drops: [drop('mat_star_ore', 0.5), drop('it_elixir', 0.12)], lore: '금화를 삼킨 슬라임. 겁이 많아 금세 달아난다. 만난 것만으로도 운이 좋다.' }),
  foe('wolf_frost', '서리 늑대', 5, [196, 16, 33, 13, 14, 14, 24, 5, 1], { aiRole: 'flanker', weaknesses: ['fire'], resistances: ['ice'], skills: ['sk_frost_fang'], drops: [drop('mat_beast_hide', 0.4), drop('mat_beast_fang', 0.35)], lore: '달이 차면 호수로 내려온다. 발자국마다 서리가 남는다.' }),
  foe('wolf_alpha', '붉은 갈기', 6, [620, 30, 41, 17, 16, 16, 26, 5, 1], { elite: true, weaknesses: ['fire', 'holy'], resistances: ['ice'], skills: ['sk_frost_fang', 'sk_enemy_bite'], charge: { skillId: 'sk_pack_rush', openAfter: 1, cooldown: 3, poise: 58 }, gearPool: ['eq_wolf_hood', 'eq_wolf_coat', 'eq_wolf_fang'], xp: 170, gold: 260, drops: [drop('mat_beast_hide', 1), drop('mat_beast_fang', 1)], lore: '사냥꾼 셋이 쫓다가 셋 다 돌아와 활을 내려놓았다.' }),
  // 원거리 편성은 악몽에서도 지지 않았다. 슬라임 튀기기 대신 모여 선 이들을 함께 적시는 십자 주문(달물결)을 쓴다
  foe('lake_queen', '호수의 여왕 멜루네', 6, [1500, 120, 34, 18, 45, 27, 23, 2, 3], { isBoss: true, width: 48, height: 48, weaknesses: ['lightning', 'fire'], resistances: ['ice'], skills: ['sk_queens_kiss', 'sk_moon_tide'], gearPool: ['eq_tidal_codex', 'eq_siren_harp', 'eq_moon_robe', 'eq_moon_pendant', 'eq_relic_tear'], xp: 360, gold: 620, drops: [drop('mat_moon_pearl', 1)], charge: { skillId: 'sk_tidal_rows', openAfter: 1, cooldown: 3, poise: 76 }, aiRole: 'boss', lore: '호수에 비친 달을 매일 밤 한 조각씩 먹고 자랐다.' }),
  // 폐광
  foe('goblin_miner', '고블린 광부', 4, [188, 12, 29, 16, 10, 11, 14, 3, 1], { weaknesses: ['holy', 'ice'], skills: ['sk_rock_throw'], drops: [drop('mat_iron_ore', 0.55)], lore: '광맥을 찾는 코만큼은 사람보다 낫다.' }),
  foe('goblin_shaman', '고블린 주술사', 5, [160, 60, 18, 12, 31, 18, 18, 3, 3], { aiRole: 'support', weaknesses: ['holy', 'physical'], resistances: ['dark'], skills: ['sk_hex_bolt', 'sk_war_drum'], drops: [drop('mat_mana_shard', 0.4), drop('it_ether_small', 0.25)], lore: '북을 치는 동안에는 아무도 그보다 크지 않다.' }),
  foe('crystal_shard', '깨어난 수정', 4, [150, 60, 18, 18, 30, 12, 16, 0, 4], { aiRole: 'turret', noLoot: true, weaknesses: ['physical'], resistances: ['ice', 'fire'], skills: ['sk_hex_bolt'], xp: 34, gold: 30, drops: [drop('mat_mana_shard', 0.5)], lore: '광부들의 노랫소리를 아직도 되풀이한다.' }),
  foe('mimic', '미믹', 6, [470, 20, 44, 22, 18, 18, 20, 3, 1], { elite: true, sureLoot: true, weaknesses: ['lightning', 'fire'], resistances: ['physical'], skills: ['sk_mimic_bite'], xp: 170, gold: 700, drops: [drop('mat_mana_shard', 1), drop('it_tonic_power', 0.5)], lore: '욕심을 먹고 산다. 배 속에는 이전 손님의 보물이 들어 있다.' }),
  foe('mine_golem', '폐광의 파수 골렘', 6, [1580, 30, 48, 31, 16, 14, 13, 2, 1], { isBoss: true, width: 48, height: 56, weaknesses: ['lightning', 'ice'], resistances: ['fire'], skills: ['sk_golem_fist', 'sk_stone_slam', 'sk_rock_throw'], gearPool: ['eq_golem_fist', 'eq_golem_plate', 'eq_golem_core'], xp: 360, gold: 640, drops: [drop('mat_golem_heart', 1)], charge: { skillId: 'sk_golem_quake', openAfter: 1, cooldown: 3, poise: 84 }, aiRole: 'boss', lore: '마지막 명령은 "아무도 다치지 않게 하라"였다. 그래서 아무도 들이지 않는다.' }),
  // 숲·늪
  foe('bandit_archer', '붉은 송곳니 궁수', 4, [138, 14, 28, 11, 10, 11, 18, 3, 4], { aiRole: 'ranged', minRng: 2, weaknesses: ['lightning'], skills: ['sk_bandit_volley'], drops: [drop('it_herb_medium', 0.3), drop('mat_beast_hide', 0.2)], lore: '두목 몰래 자기 몫을 화살통에 숨긴다.' }),
  foe('treant_bog', '늪에 잠긴 고목', 6, [320, 40, 35, 19, 28, 17, 15, 2, 2], { aiRole: 'bruiser', weaknesses: ['fire'], resistances: ['ice', 'dark'], skills: ['sk_treant_roots', 'sk_spore_cloud'], drops: [drop('it_panacea', 0.4), drop('mat_mana_shard', 0.2)], lore: '제 무게로 가라앉으면서도 지나가는 이에게 그늘을 내민다.' }),
  foe('swamp_hag', '늪의 마녀 그리멜다', 7, [1050, 120, 24, 18, 48, 28, 27, 3, 4], { isBoss: true, width: 48, height: 48, aiRole: 'caster', weaknesses: ['holy', 'fire'], resistances: ['dark'], skills: ['sk_hex_bolt', 'sk_dark_lance', 'sk_enemy_heal'], charge: { skillId: 'sk_bog_curse', openAfter: 1, cooldown: 2, poise: 60 }, gearPool: ['eq_phantom_edge', 'eq_bandit_mask', 'eq_shadow_garb', 'eq_thief_gloves'], sureLoot: true, xp: 260, gold: 480, drops: [drop('mat_mana_shard', 1), drop('it_spirit_tonic', 0.7)], lore: '잃어버린 물건을 모은다. 돌려준 적은 한 번도 없다.' }),
  // 묘역·성소
  foe('skeleton_frost', '서리 맺힌 해골병', 8, [430, 24, 47, 24, 18, 18, 23, 3, 1], { weaknesses: ['fire', 'holy'], resistances: ['ice', 'dark'], skills: ['sk_frost_cleave'], drops: [drop('it_herb_medium', 0.35), drop('it_ice_bomb', 0.25)], lore: '왕의 마지막 겨울을 함께 난 근위병.' }),
  foe('cult_zealot', '성흔교단 광신도', 8, [370, 30, 50, 18, 30, 20, 29, 4, 1], { aiRole: 'flanker', weaknesses: ['ice', 'holy'], resistances: ['fire'], skills: ['sk_zeal_slash'], drops: [drop('it_tonic_power', 0.2), drop('mat_mana_shard', 0.35)], lore: '성흔을 얻지 못한 이들이 제 손으로 흉내 낸 흉터를 지녔다.' }),
  foe('gargoyle_obsidian', '흑요석 가고일', 9, [560, 30, 54, 29, 26, 24, 24, 4, 1], { aiRole: 'bruiser', weaknesses: ['lightning', 'holy'], resistances: ['physical', 'dark'], skills: ['sk_stone_slam'], charge: { skillId: 'sk_obsidian_dive', openAfter: 1, cooldown: 3, poise: 60 }, drops: [drop('mat_star_ore', 0.25), drop('it_revive_leaf', 0.25)], lore: '밤에만 난다. 낮에는 자기가 난다는 걸 잊는다.' }),
  foe('skeleton_king', '잿빛 왕 오르덴', 9, [2350, 80, 60, 28, 46, 24, 27, 2, 1], { isBoss: true, width: 48, height: 56, weaknesses: ['holy', 'fire'], resistances: ['dark', 'ice'], skills: ['sk_crown_cleave', 'sk_dark_lance'], gearPool: ['eq_skull_mask', 'eq_bone_mail', 'eq_relic_crown'], xp: 620, gold: 1200, drops: [drop('mat_king_bone', 1), drop('mat_star_ore', 1)], charge: { skillId: 'sk_kings_decree', openAfter: 1, cooldown: 3, poise: 92 }, aiRole: 'boss', lore: '백성을 지키려 죽음을 거절한 왕. 이제 지킬 백성이 없다는 말을 아무도 전하지 못했다.' }),
  // 시련의 탑
  foe('shadow_knight', '그림자 기사', 10, [2150, 80, 64, 28, 34, 26, 31, 4, 1], { isBoss: true, weaknesses: ['holy'], resistances: ['dark'], skills: ['sk_shadow_slash'], xp: 520, gold: 900, drops: [drop('mat_abyss_crystal', 0.3), drop('mat_star_ore', 1)], charge: { skillId: 'sk_shadow_dawn', openAfter: 1, cooldown: 3, poise: 96 }, gearPool: ['eq_oathkeeper', 'eq_bastion_lance', 'eq_border_helm', 'eq_border_plate'], aiRole: 'boss', lore: '탑은 오르는 이의 가장 익숙한 얼굴을 빌린다.' }),
  foe('shadow_archer', '그림자 궁수', 10, [900, 40, 58, 22, 24, 22, 34, 4, 5], { elite: true, aiRole: 'ranged', minRng: 2, weaknesses: ['holy'], resistances: ['dark'], skills: ['sk_shadow_arrow'], drops: [drop('mat_star_ore', 0.4)], lore: '농담을 하지 않는 레이븐만큼 무서운 것은 없다.' }),
  foe('shadow_mage', '그림자 마도사', 10, [820, 160, 26, 19, 60, 30, 30, 3, 4], { elite: true, aiRole: 'caster', weaknesses: ['holy', 'physical'], resistances: ['dark', 'fire'], skills: ['sk_dark_lance', 'sk_hex_bolt'], charge: { skillId: 'sk_shadow_meteor', openAfter: 1, cooldown: 2, poise: 66 }, drops: [drop('mat_mana_shard', 1)], lore: '책의 글자가 모두 거꾸로 적혀 있다.' }),
];
export const WILD_ENEMIES = Object.freeze(Object.fromEntries(ENEMY_LIST.map((e) => [e.id, e])));

// ---------------------------------------------------------------------------
// 조우
// ---------------------------------------------------------------------------
const cells = (type, text) => text.trim().split(/\s+/).map((p) => ({ col: Number(p[0]), row: Number(p[1]), type }));
/** foes: '적번호@칸행' 목록, land: {지형: '칸행 칸행'}, rocks: {장애물: '칸행'} */
const group = (id, name, backdrop, foes, land = {}, rocks = {}, over = {}) => Object.freeze({
  id, name, backdrop, bgm: over.isBoss ? 'boss_wild' : 'battle', isBoss: false, canFlee: !over.isBoss,
  members: foes.split(/\s+/).map((f) => {
    const [enemyId, at] = f.split('@');
    return { enemyId, col: Number(at[0]), row: Number(at[1]) };
  }),
  terrain: Object.entries(land).flatMap(([t, c]) => cells(t, c)),
  obstacles: Object.entries(rocks).flatMap(([t, c]) => cells(t, c)),
  ...over,
});

const GROUP_LIST = [
  group('grp_road_gold', '반짝이는 무언가', 'road', 'slime_gold@82 slime_azure@71 slime_moss@74', { thicket: '41 44 53', high: '62' }, { bush: '50' }),
  group('grp_road_bandits', '송곳니 단의 잔당', 'road', 'bandit_scout@71 bandit_archer@83 bandit_scout@74', { cover: '31 44', high: '62', thorn: '53' }, { crate: '41', barrel: '54' }),
  // 은월 호수
  group('grp_lake_slimes', '물가의 슬라임', 'lake', 'slime_moss@71 slime_azure@82 slime_moss@74 slime_azure@85', { water: '52 53 62 63 92', thicket: '41 44' }, { rock: '50' }),
  group('grp_lake_wolves', '달을 쫓는 늑대', 'lake', 'wolf_frost@71 wolf_frost@74 slime_moss@83', { water: '60 65 90', high: '52', thicket: '33 43' }, { rock: '45' }),
  group('grp_lake_alpha', '붉은 갈기의 사냥터', 'lake', 'wolf_frost@61 wolf_alpha@82 wolf_frost@64', { high: '42 53', thicket: '31 34', water: '90 95' }, { rock: '50 55' }, { canFlee: false, bgm: 'boss_wild' }),
  group('grp_lake_queen', '호수의 여왕 멜루네', 'lake', 'slime_moss@71 lake_queen@82 slime_moss@74', { water: '60 61 64 65 90 95', sigil: '32 43', high: '52' }, {}, { isBoss: true }),
  // 폐광
  group('grp_mine_goblins', '갱도의 고블린', 'mine', 'goblin_miner@71 goblin_shaman@83 goblin_miner@74', { cover: '42 43', high: '61', ember: '54' }, { crate: '40', barrel: '55' }),
  group('grp_mine_embers', '화로에서 태어난 것', 'mine', 'slime_ember@71 slime_ember@82 goblin_miner@64 slime_ember@75', { ember: '52 63 44', cover: '31 34', high: '60' }, { rock: '41' }),
  group('grp_mine_crystals', '노래하는 수정', 'mine', 'crystal_shard@80 crystal_shard@85 goblin_miner@62 goblin_shaman@73', { high: '42 53', cover: '31 34', sigil: '44' }, { rock: '50 55' }),
  group('grp_mine_golem', '폐광의 파수 골렘', 'mine', 'crystal_shard@70 mine_golem@82 crystal_shard@75', { high: '51 54', cover: '31 34', sigil: '42' }, { rock: '40 45' }, { isBoss: true }),
  // 숲·늪
  group('grp_woods_bandits', '숲에 숨은 도적', 'woods', 'bandit_archer@81 bandit_scout@62 bandit_archer@84', { thicket: '41 44 53', high: '80', thorn: '63' }, { bush: '50 55' }),
  group('grp_swamp_bog', '가라앉는 숲', 'swamp', 'treant_bog@71 slime_moss@63 treant_bog@74', { water: '51 54 62 65', thorn: '43', thicket: '31 34', sigil: '42' }, { rock: '50' }),
  group('grp_swamp_wisps', '안개 속의 이빨', 'swamp', 'wolf_frost@61 slime_moss@81 slime_moss@84 wolf_frost@64', { water: '52 53 90 95', thicket: '41 44', high: '33' }, { rock: '55' }),
  group('grp_swamp_hag', '늪의 마녀 그리멜다', 'swamp', 'slime_moss@61 swamp_hag@82 treant_bog@74', { water: '50 55 63', thorn: '52', sigil: '41 34', high: '43' }, { rock: '60' }, { isBoss: true, canFlee: false, bgm: 'boss_wild' }),
  // 유적·묘역·성소
  group('grp_ruins_zealots', '교단의 광신도', 'ruins', 'cult_zealot@61 cult_mage@82 cult_zealot@64', { cover: '41 44', ember: '62 63', high: '30 35', sigil: '52' }, { pillar_base: '50 55' }),
  group('grp_crypt_guard', '얼어붙은 근위대', 'crypt', 'skeleton_frost@71 skeleton_frost@63 skeleton_knight@74', { cover: '42 43', high: '61 64', sigil: '31' }, { pillar_base: '50 55' }),
  group('grp_crypt_wings', '낮은 천장의 날개', 'crypt', 'gargoyle_obsidian@71 skeleton_frost@65 cult_mage@83', { cover: '31 34', high: '52', ember: '63' }, { pillar_base: '41 44' }),
  group('grp_crypt_king', '잿빛 왕 오르덴', 'crypt', 'skeleton_frost@61 skeleton_king@82 skeleton_frost@64', { sigil: '32 43', high: '51 54', cover: '41 44' }, { pillar_base: '50 55' }, { isBoss: true }),
  group('grp_sanctum_zealots', '성소의 불침번', 'sanctum', 'cult_zealot@61 cult_mage@91 gargoyle_obsidian@73 cult_zealot@65', { cover: '41 44', ember: '62 63', sigil: '52', high: '30 35' }, { pillar_base: '50' }),
  group('grp_mimic', '수상한 보물상자', 'ruins', 'mimic@72', { high: '52', cover: '41 44', sigil: '43' }, { rock: '50' }, { canFlee: false }),
  group('grp_mine_ambush', '광맥의 주인', 'mine', 'goblin_miner@61 slime_ember@72 goblin_miner@64', { cover: '42 33', high: '53', ember: '62' }, { rock: '40' }, { canFlee: false }),
  group('grp_garret_duel', '창고의 그림자', 'road', 'bandit_scout@61 bandit_archer@83 bandit_scout@64', { cover: '41 44', high: '52' }, { crate: '50 53', barrel: '55' }, { canFlee: false }),
];

// ---------------------------------------------------------------------------
// 시련의 탑: 층마다 다른 적. 끝없이 이어지며 다섯 층마다 강적이 지킨다.
// ---------------------------------------------------------------------------
const TOWER_POOLS = [
  ['slime_ember@71 wolf_frost@62 goblin_shaman@83 wolf_frost@64', 'bandit_archer@81 goblin_miner@62 goblin_miner@63 bandit_archer@84', 'treant_bog@71 slime_moss@82 treant_bog@74'],
  ['skeleton_knight@61 cult_mage@82 skeleton_knight@64', 'stone_gargoyle@71 goblin_shaman@83 stone_gargoyle@74', 'wolf_alpha@72 wolf_frost@61 wolf_frost@64'],
  ['skeleton_frost@61 skeleton_frost@64 gargoyle_obsidian@72 cult_mage@83', 'cult_zealot@61 cult_zealot@64 cult_mage@81 cult_mage@84', 'mimic@71 mimic@74 slime_gold@82'],
];
const TOWER_BOSSES = ['mine_golem@82 crystal_shard@70 crystal_shard@75', 'shadow_knight@72 shadow_archer@81 shadow_mage@84', 'skeleton_king@82 skeleton_frost@61 skeleton_frost@64', 'lake_queen@82 slime_ember@71 slime_ember@74'];
const TOWER_LANDS = [
  { high: '42 53', cover: '31 34', sigil: '44' }, { water: '52 62', high: '43', thicket: '31 34' }, { ember: '52 63', cover: '41 44', sigil: '32' },
  { thorn: '53 62', high: '41 44', sigil: '42' }, { cover: '42 43', high: '61 64', ember: '50 55' },
];
export const TOWER_PREFIX = 'grp_tower_';
/** 층마다 목표 레벨이 오른다. 10층은 발렌에게 도전할 무렵, 그 위로는 갈 데까지. */
export const getTowerLevel = (floor) => 5 + Math.floor(floor * 0.55);

const towerCache = new Map();
export function getTowerGroup(floor) {
  const f = Math.max(1, Math.floor(floor));
  if (towerCache.has(f)) return towerCache.get(f);
  const boss = f % 5 === 0;
  const pool = TOWER_POOLS[Math.min(2, Math.floor((f - 1) / 5))];
  const foes = boss ? TOWER_BOSSES[(f / 5 - 1) % TOWER_BOSSES.length] : pool[(f * 7 + Math.floor(f / 5)) % pool.length];
  const made = group(`${TOWER_PREFIX}${f}`, `시련의 탑 ${f}층`, 'tower', foes, TOWER_LANDS[(f * 3) % TOWER_LANDS.length], f % 2 ? { pillar_base: '50 55' } : { pillar_base: '40' }, {
    isBoss: boss, canFlee: false, towerFloor: f, targetLevel: getTowerLevel(f), bgm: boss ? 'boss_wild' : 'battle',
  });
  towerCache.set(f, made);
  return made;
}

export const WILD_GROUPS = Object.freeze(Object.fromEntries(GROUP_LIST.map((g) => [g.id, g])));

export function getWildGroup(id) {
  const key = String(id || '');
  if (key.startsWith(TOWER_PREFIX)) return getTowerGroup(Number(key.slice(TOWER_PREFIX.length)));
  return WILD_GROUPS[key] || null;
}

/** 정해진 레벨에 맞춰 적을 키우거나 줄인다. 탑의 층과 다시 찾은 지역이 쓴다. */
export function scaleEnemyDef(def, targetLevel) {
  const gap = targetLevel - def.level;
  if (!gap) return def;
  const body = gap > 0 ? 1.13 ** gap : 0.9 ** -gap;
  const might = gap > 0 ? 1.075 ** gap : 0.93 ** -gap;
  const num = (v, k) => Math.max(1, Math.round(v * k));
  return {
    ...def, level: targetLevel, hp: num(def.hp, body), atk: num(def.atk, might), mag: num(def.mag, might), def: num(def.def, might), defMag: num(def.defMag, might),
    spd: num(def.spd, 1 + gap * 0.03), xp: num(def.xp, 1 + Math.max(-0.6, gap * 0.16)), gold: num(def.gold, 1 + Math.max(-0.6, gap * 0.12)),
  };
}

/** 보스 대본. 규칙은 bossScripts.mjs와 같다. */
export const WILD_SCRIPTS = Object.freeze({
  mine_golem: {
    title: '꺼지지 않는 명령',
    tagline: '"출입… 금지… 위험…"',
    phases: [
      { name: '파수꾼', rotation: ['strike', 'cast:sk_golem_quake', 'strike', 'cast:sk_rockfall'] },
      { at: 0.62, name: '수정 갑옷', text: '골렘이 수정을 두른다!', subtext: '수정을 먼저 부수거나, 주문으로 안쪽을 노려라', buff: { id: 'def_up', duration: 4, value: 0.35 }, rotation: ['summon:crystal_shard:2', 'cast:sk_rockfall', 'strike', 'cast:sk_golem_quake', 'strike'] },
      { at: 0.28, name: '마지막 교대', text: '심장석이 붉게 달아오른다!', subtext: '갱도가 안팎으로 번갈아 무너진다 — 영창마다 설 자리를 바꿔라', mult: { atk: 1.15, spd: 1.4 }, terrain: { type: 'ember', count: 3, turns: 8 }, rotation: ['cast:sk_golem_quake', 'strike', 'cast:sk_golem_cavein', 'strike', 'cast:sk_rockfall'] },
    ],
  },
  lake_queen: {
    title: '은월 호수의 주인',
    tagline: '"달은 하나뿐이란다. 내 거야."',
    phases: [
      { name: '잔물결', rotation: ['strike', 'cast:sk_tidal_rows', 'strike', 'strike'] },
      { at: 0.66, name: '달빛 무도회', text: '호수 위로 달빛이 쏟아진다!', subtext: '빛나는 칸과 어두운 칸이 번갈아 온다', terrain: { type: 'water', count: 5, turns: 10 }, rotation: ['cast:sk_moonlit_court', 'strike', 'cast:sk_tidal_rows', 'summon:slime_azure:2', 'strike'] },
      { at: 0.3, name: '만월', text: '여왕이 달을 삼켰다!', subtext: '물 위에 서 있으면 번개에 크게 다친다 — 여왕도 마찬가지다', mult: { mag: 1.15, spd: 1.15 }, rotation: ['cast:sk_moonlit_court', 'cast:sk_tidal_rows', 'strike'] },
    ],
  },
  swamp_hag: {
    title: '돌려주지 않는 마녀',
    tagline: '"주운 건 내 거란다. 너희 것도 곧 주워 주마."',
    phases: [
      { name: '늪의 주인', rotation: ['strike', 'cast:sk_hag_grasp', 'strike', 'cast:sk_bog_curse'] },
      { at: 0.6, name: '가라앉은 것들', text: '마녀가 늪 바닥의 고목을 깨운다!', subtext: '고목이 길을 막는 사이 마녀는 저주를 건다', terrain: { type: 'water', count: 4, turns: 10 }, rotation: ['summon:treant_bog:1', 'cast:sk_bog_curse', 'strike', 'cast:sk_hag_grasp', 'strike'] },
      { at: 0.3, name: '늪이 삼킨다', text: '늪이 끓어오른다!', subtext: '독안개와 가시가 번진다 — 오래 끌수록 불리하다', mult: { mag: 1.15, spd: 1.2 }, terrain: { type: 'thorn', count: 3, turns: 8 }, rotation: ['cast:sk_bog_curse', 'cast:sk_hag_grasp', 'strike'] },
    ],
  },
  skeleton_king: {
    title: '죽음을 거절한 왕',
    tagline: '"짐의 백성은… 아직 잠들어 있는가?"',
    phases: [
      { name: '옥좌의 왕', rotation: ['strike', 'cast:sk_kings_decree', 'strike', 'cast:sk_grave_tribute'] },
      { at: 0.65, name: '근위대 소집', text: '왕이 칼을 바닥에 꽂는다!', subtext: '무게를 나눠 질 동료 곁에 서라', rotation: ['summon:skeleton_frost:1', 'cast:sk_grave_tribute', 'strike', 'cast:sk_kings_decree', 'strike'] },
      { at: 0.32, name: '끝나지 않는 겨울', text: '옥좌에서 냉기가 번진다!', subtext: '멀리 달아날수록 깊이 얼어붙는다', mult: { atk: 1.12, spd: 1.15 }, rotation: ['cast:sk_kings_hall', 'strike', 'cast:sk_grave_tribute', 'strike', 'cast:sk_kings_decree'] },
    ],
  },
  shadow_knight: {
    title: '탑이 빌린 얼굴',
    tagline: '"…"',
    phases: [
      { name: '거울', rotation: ['strike', 'cast:sk_shadow_dawn', 'strike'] },
      { at: 0.5, name: '깨진 거울', text: '그림자가 주인을 앞지른다!', subtext: '성흔 오의로 영창을 끊어라', mult: { atk: 1.12, spd: 1.2 }, rotation: ['cast:sk_shadow_dawn', 'strike', 'cast:sk_shadow_lattice', 'strike'] },
    ],
  },
});
