/**
 * 장비 도감. 숫자만 다른 장비는 두지 않는다 — 저마다 싸우는 방식을 바꾸는 효과(fx)를 가진다.
 *
 * 한 줄: [이름, 등급, 단계, 능력치, 효과, 이야기, 세트]
 * 단계(tier)는 1~6이며, 전리품이 나오는 지역의 깊이와 맞물린다.
 */

// ---------------------------------------------------------------------------
// 등급 · 종류
// ---------------------------------------------------------------------------

export const RARITIES = Object.freeze({
  common: { id: 'common', name: '일반', rank: 0, color: '#d8d2c4', dark: '#4a463e', sell: 1 },
  uncommon: { id: 'uncommon', name: '고급', rank: 1, color: '#7fe08a', dark: '#1d4a2a', sell: 1.5 },
  rare: { id: 'rare', name: '희귀', rank: 2, color: '#6fb8ff', dark: '#173a68', sell: 2.4 },
  epic: { id: 'epic', name: '영웅', rank: 3, color: '#cf8cff', dark: '#43206a', sell: 4 },
  legendary: { id: 'legendary', name: '전설', rank: 4, color: '#ffb648', dark: '#6a3208', sell: 7 },
});
export const RARITY_ORDER = Object.freeze(['common', 'uncommon', 'rare', 'epic', 'legendary']);
const C = 'common';
const U = 'uncommon';
const R = 'rare';
const E = 'epic';
const L = 'legendary';

const EVERYONE = ['kaien', 'seria', 'raven', 'aira', 'marco', 'ellen', 'bron', 'garret', 'mongle'];

/** 무기와 방어구의 갈래. who는 쓸 수 있는 사람이다. */
export const GEAR_KINDS = Object.freeze({
  sword: { name: '검', slot: 'weapon', who: ['kaien'] },
  staff: { name: '지팡이', slot: 'weapon', who: ['seria'] },
  bow: { name: '활', slot: 'weapon', who: ['raven'] },
  tome: { name: '마도서', slot: 'weapon', who: ['aira'] },
  spear: { name: '창', slot: 'weapon', who: ['marco'] },
  harp: { name: '현악기', slot: 'weapon', who: ['ellen'] },
  hammer: { name: '망치', slot: 'weapon', who: ['bron'] },
  dagger: { name: '단검', slot: 'weapon', who: ['garret'] },
  bell: { name: '방울', slot: 'weapon', who: ['mongle'] },
  helm: { name: '투구', slot: 'head', who: ['kaien', 'marco', 'bron'] },
  hood: { name: '두건', slot: 'head', who: ['kaien', 'raven', 'garret', 'mongle'] },
  circlet: { name: '관', slot: 'head', who: ['seria', 'aira', 'ellen', 'mongle'] },
  hat: { name: '머리 장식', slot: 'head', who: EVERYONE },
  heavy: { name: '중갑', slot: 'armor', who: ['kaien', 'marco', 'bron'] },
  light: { name: '경갑', slot: 'armor', who: ['kaien', 'raven', 'garret', 'mongle'] },
  robe: { name: '법의', slot: 'armor', who: ['seria', 'aira', 'ellen', 'mongle'] },
  cloak: { name: '망토', slot: 'armor', who: EVERYONE },
  trinket: { name: '장신구', slot: 'accessory', who: EVERYONE },
  relic: { name: '성흔석', slot: 'relic', who: EVERYONE },
});

// ---------------------------------------------------------------------------
// 장비 표
// ---------------------------------------------------------------------------

const poison = (chance, duration = 2) => ({ id: 'poison', chance, duration });
const burn = (chance, duration = 2) => ({ id: 'burn', chance, duration });
const slow = (chance, duration = 2) => ({ id: 'slow', chance, duration });
const stun = (chance) => ({ id: 'stun', chance, duration: 1 });

const TABLE = {
  sword: {
    eq_hunter_falchion: ['사냥꾼의 곡도', U, 1, { atk: 11 }, { backDmg: 0.12 }, '가죽을 벗기던 칼. 등 뒤에서 가장 잘 든다.'],
    eq_ember_blade: ['잿불검', R, 3, { atk: 19 }, { atkElement: 'fire', onHit: burn(0.3) }, '식은 듯 보여도 칼날 속에서 불씨가 숨을 쉰다.'],
    eq_moonwater_blade: ['은월도', R, 3, { atk: 17, spd: 4, crit: 0.06 }, { double: 0.16 }, '물에 비친 달을 베려다 만들어진 얇은 칼.'],
    eq_mountain_cleaver: ['산허리 대검', R, 4, { atk: 33, spd: -4 }, { poise: 0.5, delayHit: 6 }, '들어 올리기만 해도 상대가 주문을 잊는다.'],
    eq_bloodoath: ['핏빛 맹세', E, 4, { atk: 29, maxHp: -25 }, { lifesteal: 0.14, lowHpPower: 0.25 }, '맹세의 값은 언제나 피였다.'],
    eq_oathkeeper: ['변경의 서약', E, 5, { atk: 31, def: 8 }, { startCp: 40, counter: 0.3 }, '변경기사단이 마지막 문을 지킬 때 들었던 검.', 'border'],
    eq_dawnsword: ['여명검 에스텔', L, 6, { atk: 41, mag: 10, crit: 0.1 }, { atkElement: 'holy', bossDmg: 0.15, critDmg: 0.3 }, '밤이 가장 깊은 곳에서만 빛나는 첫 번째 성검.', 'dawn'],
  },
  staff: {
    eq_willow_wand: ['버드나무 지팡이', U, 1, { mag: 10, maxMp: 8 }, { heal: 0.12 }, '강가의 버드나무는 다친 이에게 가지를 내준다.'],
    eq_pilgrim_staff: ['순례자의 지팡이', R, 3, { mag: 17, def: 5 }, { regenMp: 3, heal: 0.12 }, '천 리를 걸은 만큼 손잡이가 닳아 있다.'],
    eq_frostbell_staff: ['서리방울 지팡이', R, 3, { mag: 20, maxMp: 14 }, { atkElement: 'ice', delayHit: 8 }, '흔들면 종소리 대신 첫눈 내리는 소리가 난다.'],
    eq_thornrose_staff: ['가시장미 홀', E, 4, { mag: 27 }, { lifesteal: 0.1, onHit: poison(0.35) }, '아름다운 것은 쉽게 다가오지 못하게 한다.'],
    eq_worldtree_staff: ['세계수의 가지', E, 5, { mag: 28, maxHp: 45 }, { heal: 0.3, regenHp: 0.04 }, '꺾인 뒤에도 봄마다 새잎을 낸다.', 'worldtree'],
    eq_verdict_rod: ['심판의 홀', E, 5, { mag: 32, crit: 0.06 }, { elem: { holy: 0.25 }, critDmg: 0.2 }, '가벼운 죄일수록 무겁게 느껴진다.'],
    eq_dawnstaff: ['루미나의 새벽빛', L, 6, { mag: 39, maxMp: 40 }, { heal: 0.35, shieldStart: 0.2 }, '첫 성녀가 새벽을 부를 때 짚었던 지팡이.', 'dawn'],
  },
  bow: {
    eq_short_bow: ['짧은 사냥활', U, 1, { atk: 10, spd: 3 }, { firstTurn: 22 }, '먼저 쏘는 쪽이 오래 산다.'],
    eq_viper_bow: ['독사활', R, 3, { atk: 18 }, { onHit: poison(0.45), comboDmg: 0.1 }, '시위를 당길 때마다 쉭, 하고 운다.'],
    eq_storm_bow: ['뇌명궁', R, 4, { atk: 23 }, { atkElement: 'lightning', delayHit: 8 }, '화살이 닿은 뒤에야 소리가 들린다.'],
    eq_long_watch: ['파수꾼의 장궁', E, 4, { atk: 27, rng: 1 }, { pierce: 0.08 }, '탑 위에서 혼자 밤을 새운 사람의 활. 사거리가 한 칸 길다.'],
    eq_harpy_bow: ['깃털 여왕의 활', E, 5, { atk: 29, spd: 5, eva: 0.05 }, { double: 0.2 }, '깃털 하나가 떨어지기 전에 두 번 쏜다.'],
    eq_worldtree_bow: ['세계수 장궁', E, 5, { atk: 31 }, { pierce: 0.18, regenHp: 0.03 }, '살아 있는 나무라 시위를 갈 필요가 없다.', 'worldtree'],
    eq_starfall_bow: ['유성우', L, 6, { atk: 39, crit: 0.14 }, { critDmg: 0.4, execute: 0.25 }, '소원을 빌 틈도 주지 않는 별똥별.'],
  },
  tome: {
    eq_ember_grimoire: ['불씨의 서', U, 2, { mag: 14, maxMp: 8 }, { elem: { fire: 0.18 } }, '책장 끝이 늘 조금씩 그을려 있다.'],
    eq_glacier_grimoire: ['빙하의 서', R, 3, { mag: 19 }, { elem: { ice: 0.22 }, delayHit: 6 }, '한 장 넘기는 데 천 년이 걸렸다는 농담이 있다.'],
    eq_thunder_grimoire: ['천둥의 서', R, 3, { mag: 19 }, { elem: { lightning: 0.22 }, onHit: stun(0.12) }, '소리 내어 읽으면 안 된다.'],
    eq_field_notes: ['실피드 연구 노트', R, 4, { mag: 23, spd: 3 }, { critDmg: 0.25, xp: 0.12 }, '여백마다 간식 얼룩과 천재적인 낙서.'],
    eq_black_pages: ['금서 『검은 페이지』', E, 4, { mag: 35, maxHp: -35 }, { lifesteal: 0.12, elem: { dark: 0.2 } }, '읽는 쪽이 읽히는 책.'],
    eq_tidal_codex: ['은월 호수의 책', E, 5, { mag: 28, maxMp: 30 }, { mpCost: 0.25, regenMp: 3 }, '물에 젖어도 글자가 번지지 않고 헤엄친다.', 'moon'],
    eq_origin_codex: ['별의 기원', L, 6, { mag: 43, maxMp: 45 }, { magicDmg: 0.15, bossDmg: 0.12 }, '마지막 장은 아직 쓰이지 않았다.'],
  },
  spear: {
    eq_guard_spear: ['경비대 창', C, 1, { atk: 8, def: 3 }, {}, '엘름하트 성문 앞에서 십 년을 서 있던 창.'],
    eq_boar_spear: ['멧돼지 창', U, 2, { atk: 14, def: 4 }, { thorns: 0.18 }, '달려드는 쪽이 더 아프다.'],
    eq_tower_lance: ['성루의 창', R, 3, { atk: 18, def: 10 }, { guard: 0.06 }, '성벽의 일부였다는 말이 있다.'],
    eq_frost_glaive: ['서릿날 언월도', R, 4, { atk: 24 }, { atkElement: 'ice', onHit: slow(0.35) }, '베인 자리에 성에가 핀다.'],
    eq_charger_pike: ['돌진창', E, 4, { atk: 28, mov: 1 }, { pierce: 0.15 }, '멈추는 법을 배우지 않은 창.'],
    eq_bastion_lance: ['무너지지 않는 창', E, 5, { atk: 28, def: 14, maxHp: 50 }, { counter: 0.4 }, '이 창이 서 있는 동안 문은 열리지 않았다.', 'border'],
    eq_sunward_spear: ['해를 향한 창', L, 6, { atk: 37, def: 16 }, { atkElement: 'holy', guard: 0.1, lastStand: 1 }, '꺾여도 언제나 같은 방향을 가리킨다.'],
  },
  harp: {
    eq_pine_lute: ['소나무 류트', C, 1, { mag: 8, spd: 2 }, {}, '첫 노래를 배울 때 쓰던 악기.'],
    eq_swallow_harp: ['제비꼬리 하프', U, 2, { mag: 13, spd: 4 }, { cpGain: 0.12 }, '줄을 튕기면 제비가 낮게 난다.'],
    eq_river_harp: ['강물의 하프', R, 3, { mag: 18, maxMp: 14 }, { heal: 0.15, regenMp: 2 }, '끊기지 않는 소리를 찾아 강바닥에서 건졌다.'],
    eq_victory_lute: ['개선가 류트', R, 4, { mag: 23, spd: 3 }, { cpGain: 0.25 }, '이긴 날에만 연주하기로 했다가, 이기려고 연주하게 되었다.'],
    eq_siren_harp: ['호수 여왕의 하프', E, 5, { mag: 29 }, { onHit: slow(0.4), delayHit: 8, mpCost: 0.12 }, '듣는 이의 발걸음을 호수로 돌려세운다.', 'moon'],
    eq_endless_song: ['끝나지 않는 노래', L, 6, { mag: 36, spd: 8 }, { cpGain: 0.35, startCp: 40 }, '마지막 음을 아는 사람은 아무도 없다.'],
  },
  hammer: {
    eq_forge_hammer: ['대장간 망치', C, 1, { atk: 10, spd: -1 }, {}, '못도 박고 고블린도 박는다.'],
    eq_iron_maul: ['무쇠 철퇴', U, 2, { atk: 18, spd: -2 }, { poise: 0.2 }, '설득력이 있는 무게.'],
    eq_quake_maul: ['지진 망치', R, 3, { atk: 24, spd: -2 }, { delayHit: 10 }, '땅이 먼저 놀라고 적이 나중에 놀란다.'],
    eq_magma_hammer: ['용광로 망치', E, 4, { atk: 31, spd: -2 }, { atkElement: 'fire', onHit: burn(0.45) }, '대장간의 불을 통째로 들고 나왔다.'],
    eq_golem_fist: ['골렘의 주먹', E, 5, { atk: 36, def: 10, spd: -3 }, { poise: 0.5, pierce: 0.1 }, '아직도 가끔 주먹을 쥐려고 한다.', 'golem'],
    eq_mountain_heart: ['산의 심장', L, 6, { atk: 47, maxHp: 60, spd: -2 }, { poise: 0.6, critDmg: 0.3, guard: 0.06 }, '귀를 대면 아주 느린 고동이 들린다.'],
  },
  dagger: {
    eq_rusty_dirk: ['녹슨 단도', C, 1, { atk: 7, crit: 0.08 }, {}, '녹도 독이라고 우기는 물건.'],
    eq_twin_fang: ['쌍송곳니', U, 2, { atk: 12, crit: 0.1, spd: 3 }, { double: 0.14 }, '두 자루인지 세 자루인지 세어 본 사람은 없다.'],
    eq_venom_stiletto: ['독니', R, 3, { atk: 17, crit: 0.1 }, { onHit: poison(0.55) }, '스치기만 해도 하루가 길어진다.'],
    eq_gambler_knife: ['도박꾼의 칼', R, 4, { atk: 22, crit: 0.18, def: -4 }, { gold: 0.25, luck: 0.15 }, '칼등에 주사위 눈이 새겨져 있다.'],
    eq_phantom_edge: ['그믐 단검', E, 5, { atk: 28, crit: 0.14, spd: 5 }, { backDmg: 0.25, killCp: 25 }, '빛을 비추면 사라지는 칼날.', 'thief'],
    eq_moonless_fang: ['달 없는 밤', L, 6, { atk: 36, crit: 0.2, spd: 7 }, { backDmg: 0.35, execute: 0.3 }, '아무도 보지 못한 칼이라 이름만 전해진다.'],
  },
  bell: {
    eq_jelly_bell: ['말랑 방울', C, 1, { mag: 6, maxHp: 25 }, {}, '말랑말랑 소리가 난다.'],
    eq_honey_bell: ['꿀단지 방울', U, 2, { mag: 12, maxHp: 40 }, { regenHp: 0.03 }, '흔들수록 배가 부르다.'],
    eq_thunder_bell: ['천둥 방울', R, 4, { mag: 22, maxHp: 55 }, { atkElement: 'lightning', delayHit: 6 }, '작은 소리에 큰 소리가 들어 있다.'],
    eq_royal_bell: ['왕관 방울', E, 5, { mag: 28, maxHp: 90 }, { thorns: 0.25, guard: 0.06 }, '슬라임 왕가에 전해지는(것으로 추정되는) 방울.'],
    eq_rainbow_bell: ['무지개 방울', L, 6, { mag: 36, maxHp: 130 }, { heal: 0.25, regenHp: 0.05 }, '일곱 가지 맛이 난다고 한다.'],
  },

  helm: {
    eq_iron_cap: ['무쇠 투구', C, 1, { def: 4, maxHp: 10 }, {}, '솥으로도 쓸 수 있다.'],
    eq_visor_helm: ['면갑 투구', U, 2, { def: 8, maxHp: 20 }, {}, '앞은 좁게 보이지만 무섭지는 않다.'],
    eq_horned_helm: ['뿔투구', R, 3, { def: 9, atk: 5 }, { lowHpPower: 0.15 }, '궁지에 몰릴수록 머리를 낮춘다.'],
    eq_border_helm: ['변경기사의 투구', E, 5, { def: 15, maxHp: 45 }, { immune: ['stun'] }, '흠집 하나마다 지켜 낸 마을의 이름이 있다.', 'border'],
  },
  hood: {
    eq_leather_hood: ['가죽 두건', C, 1, { def: 3, eva: 0.02 }, {}, '비와 눈과 잔소리를 막아 준다.'],
    eq_feather_hat: ['깃털 모자', U, 2, { def: 5, spd: 2, eva: 0.03 }, {}, '바람이 먼저 알아본다.'],
    eq_wolf_hood: ['서리늑대 두건', R, 3, { def: 8, crit: 0.05 }, { backDmg: 0.1 }, '무리의 눈으로 밤을 본다.', 'wolf'],
    eq_bandit_mask: ['도적왕의 복면', E, 4, { def: 9, crit: 0.07, eva: 0.04 }, { gold: 0.2 }, '왕은 얼굴을 보이지 않는다. 빚이 많아서다.', 'thief'],
  },
  circlet: {
    eq_flower_crown: ['들꽃 화관', C, 1, { def: 2, maxMp: 8 }, { heal: 0.06 }, '누군가 조용히 건네준 선물.'],
    eq_witch_hat: ['마녀 모자', U, 2, { def: 4, mag: 5, maxMp: 10 }, {}, '끝이 구부러져야 주문이 잘 걸린다.'],
    eq_silver_circlet: ['은빛 서클릿', R, 3, { def: 7, mag: 8 }, { mpCost: 0.1 }, '생각이 흩어지지 않게 묶어 준다.'],
    eq_sage_mitre: ['현자의 관', E, 5, { def: 11, mag: 14, maxMp: 22 }, { magicDmg: 0.08 }, '무거운 것은 관이 아니라 아는 것이다.'],
  },
  hat: {
    eq_lucky_ribbon: ['네잎 리본', U, 2, { def: 3, crit: 0.04 }, { luck: 0.15 }, '묶는 법을 알면 길을 잃지 않는다.'],
    eq_slime_cap: ['말랑 모자', R, 2, { def: 4, maxHp: 45 }, { regenHp: 0.03 }, '머리 위에서 가끔 하품한다.'],
    eq_skull_mask: ['잿빛 왕의 가면', E, 5, { def: 12, atk: 8, mag: 8 }, { immune: ['poison'], lifesteal: 0.05 }, '쓰면 죽은 자들이 길을 비킨다.', 'bone'],
    eq_dawn_tiara: ['여명의 관', L, 6, { def: 16, maxHp: 60, maxMp: 20 }, { startCp: 30, guard: 0.05 }, '에스텔리아의 첫 여왕이 전장에 쓰고 나간 관.', 'dawn'],
  },

  heavy: {
    eq_chainmail: ['사슬 갑옷', U, 2, { def: 11, maxHp: 30 }, {}, '고리 삼천 개에 잔소리 삼천 마디.'],
    eq_thorn_plate: ['가시 갑주', R, 3, { def: 17, maxHp: 45 }, { thorns: 0.28 }, '껴안을 수 없는 대신 맞지도 않는다.'],
    eq_golem_plate: ['골렘 장갑', E, 4, { def: 26, maxHp: 80, spd: -2 }, { guard: 0.06 }, '폐광 깊은 곳에서 걸어 나온 바위.', 'golem'],
    eq_border_plate: ['변경기사 갑주', E, 5, { def: 26, maxHp: 90 }, { counter: 0.25 }, '안쪽에 작은 글씨로 “돌아올 것”이라 쓰여 있다.', 'border'],
    eq_bone_mail: ['잿빛 왕의 갑주', E, 5, { def: 23, maxHp: 70, atk: 6 }, { immune: ['burn'], execute: 0.1 }, '주인을 묻은 뒤에도 자리를 지킨 갑옷.', 'bone'],
  },
  light: {
    eq_wolf_coat: ['서리늑대 외투', R, 3, { def: 14, spd: 4, maxHp: 30 }, { elemGuard: { ice: 0.35 } }, '겨울이 이 털을 부러워했다.', 'wolf'],
    eq_shadow_garb: ['그림자 옷', E, 4, { def: 17, spd: 5, eva: 0.07 }, { firstTurn: 25 }, '빨래를 널면 잃어버리기 쉽다.', 'thief'],
  },
  robe: {
    eq_phoenix_robe: ['불새 로브', R, 3, { def: 13, mag: 8, maxHp: 20 }, { elem: { fire: 0.12 }, elemGuard: { fire: 0.35 } }, '해 질 녘 하늘빛 깃털로 짰다.'],
    eq_moon_robe: ['은월 로브', R, 4, { def: 15, mag: 10, maxMp: 20 }, { regenMp: 3 }, '호수에 담갔다 건지면 달빛이 남는다.', 'moon'],
    eq_star_robe: ['별무리 로브', E, 5, { def: 19, mag: 17, maxMp: 30 }, { magicDmg: 0.1 }, '밤마다 별자리가 조금씩 움직인다.'],
  },
  cloak: {
    eq_traveler_cloak: ['여행자의 망토', C, 1, { def: 5, spd: 1 }, {}, '먼 길을 아는 주름.'],
    eq_worldtree_mail: ['세계수 껍질 갑옷', E, 5, { def: 22, maxHp: 75 }, { regenHp: 0.04 }, '상처가 나면 나이테가 하나 는다.', 'worldtree'],
    eq_dawn_raiment: ['여명의 성의', L, 6, { def: 30, maxHp: 120, atk: 8, mag: 8 }, { lastStand: 1 }, '쓰러진 이를 다시 일으켜 세운 옷.', 'dawn'],
  },

  trinket: {
    eq_iron_bracer: ['무쇠 팔찌', C, 1, { def: 4, atk: 3 }, {}, '막기에도 때리기에도 조금씩 좋다.'],
    eq_silver_earring: ['은귀걸이', C, 1, { mag: 4, maxMp: 6 }, {}, '작은 종소리가 난다.'],
    eq_ruby_ring: ['홍옥 반지', U, 2, { atk: 5, mag: 5 }, { elem: { fire: 0.1 }, elemGuard: { fire: 0.2 } }, '심지처럼 붉은 돌.'],
    eq_ice_ring: ['청빙 반지', U, 2, { mag: 5, def: 4 }, { elem: { ice: 0.1 }, elemGuard: { ice: 0.2 } }, '한여름에도 손끝이 시리다.'],
    eq_storm_ring: ['뇌정 반지', U, 2, { spd: 3, mag: 4 }, { elem: { lightning: 0.1 }, elemGuard: { lightning: 0.2 } }, '악수할 때 주의할 것.'],
    eq_antidote_charm: ['해독 부적', U, 2, { maxHp: 30 }, { immune: ['poison'] }, '쓴 풀 냄새가 나는 주머니.'],
    eq_fireproof_charm: ['방화 부적', U, 2, { maxHp: 30 }, { immune: ['burn'] }, '대장장이들이 몰래 차는 부적.'],
    eq_scholar_lens: ['학자의 안경', U, 2, { mag: 3 }, { xp: 0.18 }, '세상이 조금 더 설명하기 쉬워진다.'],
    eq_vampire_ring: ['흡혈 반지', R, 3, { atk: 5, mag: 5 }, { lifesteal: 0.08 }, '끼고 있으면 새벽이 싫어진다.'],
    eq_berserk_ring: ['광전사의 반지', R, 3, { atk: 10, def: -6 }, { lowHpPower: 0.3 }, '아플수록 조용해지는 사람의 것.'],
    eq_holy_rosary: ['성령 묵주', R, 3, { mag: 7, maxMp: 10 }, { elem: { holy: 0.15 }, heal: 0.15 }, '세어 본 기도의 수만큼 윤이 난다.'],
    eq_night_brooch: ['밤의 브로치', R, 3, { eva: 0.05, mag: 6 }, { elem: { dark: 0.15 }, elemGuard: { dark: 0.25 } }, '어둠을 조금 떼어 은으로 감쌌다.'],
    eq_clear_orb: ['맑은 정신의 구슬', R, 3, { def: 5, maxMp: 12 }, { immune: ['stun', 'slow'] }, '들여다보면 아무 생각이 안 난다. 좋은 쪽으로.'],
    eq_swift_anklet: ['바람 발찌', R, 3, { spd: 6 }, { firstTurn: 20 }, '바람보다 반 걸음 먼저.'],
    eq_treasure_compass: ['보물 나침반', R, 3, { spd: 2 }, { luck: 0.35, gold: 0.2 }, '북쪽 대신 반짝이는 쪽을 가리킨다.'],
    eq_wolf_fang: ['서리늑대 송곳니', R, 3, { atk: 6, crit: 0.07 }, {}, '마지막까지 놓지 않았던 이빨.', 'wolf'],
    eq_moon_pendant: ['은월 목걸이', R, 4, { mag: 9, maxMp: 16 }, { elemGuard: { ice: 0.2, dark: 0.2 } }, '보름달이 뜨면 물소리가 난다.', 'moon'],
    eq_thief_gloves: ['도적왕의 장갑', E, 4, { crit: 0.07, spd: 4 }, { double: 0.14 }, '주머니에 손을 넣고 있어도 소용없다.', 'thief'],
    eq_hourglass: ['멈춘 모래시계', E, 4, { spd: 4 }, { delayHit: 10 }, '마지막 한 알이 떨어지지 않는다.'],
    eq_golem_core: ['골렘의 핵', E, 4, { maxHp: 90, def: 8 }, { shieldStart: 0.2 }, '주인을 잃고도 따뜻하다.', 'golem'],
    eq_dawn_ring: ['여명의 반지', L, 6, { atk: 9, mag: 9, def: 9, maxHp: 50 }, { killCp: 20 }, '안쪽에 새겨진 이름은 세월에 지워졌다.', 'dawn'],
  },

  relic: {
    eq_relic_ember: ['불씨의 성흔석', U, 1, { atk: 3, mag: 3 }, { elem: { fire: 0.15 } }, '손바닥 위에서 작게 타오른다.'],
    eq_relic_frost: ['서리의 성흔석', U, 1, { def: 3, mag: 3 }, { elem: { ice: 0.15 } }, '입김이 닿으면 무늬가 바뀐다.'],
    eq_relic_storm: ['번개의 성흔석', U, 2, { spd: 2, mag: 3 }, { elem: { lightning: 0.15 } }, '주머니 속에서 저 혼자 탁탁 튄다.'],
    eq_relic_light: ['빛의 성흔석', U, 2, { maxHp: 20, mag: 3 }, { elem: { holy: 0.15 } }, '어두운 방에서 길을 알려 준다.'],
    eq_relic_shadow: ['그림자 성흔석', U, 2, { crit: 0.04, mag: 3 }, { elem: { dark: 0.15 } }, '빛을 비추면 조금 작아진다.'],
    eq_relic_lion: ['사자의 성흔석', R, 2, { atk: 4 }, { startCp: 35, cpGain: 0.12 }, '포효가 멎은 자리에 남은 돌.'],
    eq_relic_spring: ['샘물의 성흔석', R, 2, { maxHp: 25 }, { regenHp: 0.04, regenMp: 2 }, '귀를 대면 물 솟는 소리가 난다.'],
    eq_relic_feast: ['대식가의 성흔석', R, 2, { maxHp: 40 }, { itemPower: 0.6 }, '약초를 갈아 넣으면 좋아한다.'],
    eq_relic_fang: ['송곳니 성흔석', R, 3, { crit: 0.04 }, { lifesteal: 0.07, critDmg: 0.15 }, '피가 닿으면 맥이 뛴다.'],
    eq_relic_hunter: ['사냥꾼의 성흔석', R, 3, { spd: 2 }, { backDmg: 0.12, execute: 0.15 }, '달아나는 쪽을 먼저 본다.'],
    eq_relic_wall: ['성벽의 성흔석', R, 3, { def: 6 }, { guard: 0.07, shieldStart: 0.12 }, '무너진 성벽의 마지막 벽돌.'],
    eq_relic_mirror: ['거울의 성흔석', E, 4, { def: 8 }, { counter: 0.35, thorns: 0.15 }, '맞은 만큼 정확히 돌려준다.'],
    eq_relic_gale: ['질풍의 성흔석', E, 4, { spd: 5 }, { firstTurn: 40 }, '이미 지나간 뒤에야 이름을 부를 수 있다.'],
    eq_relic_breaker: ['파쇄의 성흔석', E, 4, { atk: 6, mag: 6 }, { poise: 0.5, delayHit: 6 }, '주문의 끝을 듣지 못한 사람들이 남긴 돌.'],
    eq_relic_bond: ['인연의 성흔석', E, 4, { maxHp: 40 }, { pincer: 0.9, killCp: 15 }, '둘이 함께 쥐어야 빛난다.'],
    eq_relic_phoenix: ['불사조의 성흔석', E, 5, { maxHp: 50 }, { lastStand: 1, regenHp: 0.03 }, '재가 되어도 다시 붉어진다.'],
    eq_relic_seed: ['세계수의 씨앗', E, 5, { maxHp: 60 }, { heal: 0.2, regenHp: 0.04 }, '심을 곳을 아직 정하지 못했다.', 'worldtree'],
    eq_relic_tear: ['은월의 눈물', E, 5, { mag: 8, maxMp: 20 }, { mpCost: 0.15, magicDmg: 0.08 }, '호수 여왕이 딱 한 번 흘렸다는 눈물.', 'moon'],
    eq_relic_crown: ['잿빛 왕의 눈', E, 5, { atk: 7, mag: 7 }, { execute: 0.25, lifesteal: 0.05 }, '아직도 왕좌를 바라보고 있다.', 'bone'],
    eq_relic_abyss: ['심연의 성흔', L, 6, { atk: 10, mag: 10 }, { allDmg: 0.2, guard: -0.1 }, '힘을 주는 대신 이름을 하나씩 가져간다. 받는 피해도 커진다.'],
  },
};

/** v8까지 있던 장비의 갈래·등급·단계·추가 효과. 능력치와 설명은 items.mjs의 원본을 그대로 쓴다. */
const CLASSIC = {
  eq_bronze_sword: ['sword', C, 1],
  eq_steel_sword: ['sword', U, 2, { critDmg: 0.15 }],
  eq_crimson_sword: ['sword', E, 4, { atkElement: 'fire', cpGain: 0.2 }],
  eq_oak_staff: ['staff', C, 1],
  eq_silver_staff: ['staff', U, 2, { heal: 0.1 }],
  eq_saint_staff: ['staff', E, 4, { heal: 0.2, regenMp: 2 }],
  eq_hunter_bow: ['bow', C, 1],
  eq_composite_bow: ['bow', U, 2, { double: 0.08 }],
  eq_sylph_bow: ['bow', E, 4, { firstTurn: 25, delayHit: 5 }],
  eq_apprentice_tome: ['tome', C, 1],
  eq_sage_tome: ['tome', U, 3, { mpCost: 0.12 }],
  eq_astral_tome: ['tome', E, 4, { magicDmg: 0.1, startCp: 20 }],
  eq_leather_mail: ['light', C, 1],
  eq_iron_brigandine: ['light', U, 2],
  eq_knight_plate: ['heavy', R, 4, { guard: 0.04 }],
  eq_acolyte_robe: ['robe', C, 1],
  eq_mage_coat: ['robe', U, 2],
  eq_saint_robe: ['robe', E, 4, { regenHp: 0.03 }],
  eq_ranger_vest: ['light', U, 2, { backDmg: 0.08 }],
  eq_sylph_cloak: ['cloak', E, 4, { safeStep: 1 }],
  eq_spirit_ring: ['trinket', U, 2, { regenMp: 1 }],
  eq_gale_boots: ['trinket', R, 3, { safeStep: 1 }],
  eq_power_crest: ['trinket', R, 3, { startCp: 15 }],
  eq_crimson_pendant: ['trinket', E, 4, { cpGain: 0.15 }],
  eq_guard_talisman: ['trinket', U, 2, { shieldStart: 0.08 }],
  eq_lucky_coin: ['trinket', R, 3, { gold: 0.2, luck: 0.1 }],
};

// ---------------------------------------------------------------------------
// 세트
// ---------------------------------------------------------------------------

export const GEAR_SETS = Object.freeze({
  wolf: { name: '서리늑대 무리', pieces: ['eq_wolf_hood', 'eq_wolf_coat', 'eq_wolf_fang'], bonus: { 2: { stats: { spd: 4, crit: 0.04 } }, 3: { fx: { double: 0.15 } } } },
  golem: { name: '대지의 심장', pieces: ['eq_golem_fist', 'eq_golem_plate', 'eq_golem_core'], bonus: { 2: { stats: { maxHp: 60, def: 5 } }, 3: { fx: { guard: 0.08, poise: 0.3 } } } },
  moon: { name: '은월의 노래', pieces: ['eq_tidal_codex', 'eq_siren_harp', 'eq_moon_robe', 'eq_moon_pendant', 'eq_relic_tear'], bonus: { 2: { stats: { mag: 8, maxMp: 15 } }, 3: { fx: { regenMp: 4, magicDmg: 0.12 } } } },
  thief: { name: '도적왕의 유산', pieces: ['eq_phantom_edge', 'eq_bandit_mask', 'eq_shadow_garb', 'eq_thief_gloves'], bonus: { 2: { stats: { eva: 0.05, spd: 3 } }, 3: { fx: { backDmg: 0.2, killCp: 20 } } } },
  worldtree: { name: '세계수의 품', pieces: ['eq_worldtree_staff', 'eq_worldtree_bow', 'eq_worldtree_mail', 'eq_relic_seed'], bonus: { 2: { stats: { maxHp: 70 } }, 3: { fx: { heal: 0.2, lastStand: 1 } } } },
  bone: { name: '잿빛 왕의 위엄', pieces: ['eq_skull_mask', 'eq_bone_mail', 'eq_relic_crown'], bonus: { 2: { stats: { atk: 8, mag: 8 } }, 3: { fx: { lifesteal: 0.08, execute: 0.2 } } } },
  border: { name: '변경의 맹세', pieces: ['eq_oathkeeper', 'eq_bastion_lance', 'eq_border_helm', 'eq_border_plate'], bonus: { 2: { stats: { def: 8, maxHp: 50 } }, 3: { fx: { counter: 0.25, guard: 0.08 } } } },
  dawn: { name: '여명의 성자', pieces: ['eq_dawnsword', 'eq_dawnstaff', 'eq_dawn_tiara', 'eq_dawn_raiment', 'eq_dawn_ring'], bonus: { 2: { stats: { atk: 10, mag: 10, def: 10 } }, 3: { fx: { startCp: 40, cpGain: 0.2 } }, 4: { fx: { allDmg: 0.15, guard: 0.1 } } } },
});

// ---------------------------------------------------------------------------
// 접두사 · 강화
// ---------------------------------------------------------------------------

/** main: 주 능력치 배율, stats/fx: 더해지는 값, w: 나올 무게, up: 등급 상승 */
export const AFFIXES = Object.freeze({
  keen: { name: '날카로운', slots: ['weapon', 'accessory'], stats: { crit: 0.05 }, w: 10 },
  weighty: { name: '묵직한', slots: ['weapon'], main: 0.1, fx: { poise: 0.2 }, w: 9 },
  swift: { name: '날랜', slots: ['weapon', 'head', 'armor', 'accessory'], stats: { spd: 3 }, w: 10 },
  sturdy: { name: '견고한', slots: ['head', 'armor'], main: 0.15, stats: { maxHp: 15 }, w: 12 },
  vital: { name: '생명의', slots: ['head', 'armor', 'accessory', 'relic'], stats: { maxHp: 35 }, w: 11 },
  clear: { name: '총명한', slots: ['head', 'armor', 'accessory', 'relic'], stats: { maxMp: 14 }, fx: { mpCost: 0.05 }, w: 9 },
  vampiric: { name: '흡혈의', slots: ['weapon', 'relic'], fx: { lifesteal: 0.06 }, w: 5 },
  blazing: { name: '타오르는', slots: ['weapon'], fx: { onHit: burn(0.25) }, w: 7, not: 'onHit' },
  venomous: { name: '맹독의', slots: ['weapon'], fx: { onHit: poison(0.25) }, w: 7, not: 'onHit' },
  freezing: { name: '얼어붙은', slots: ['weapon'], fx: { onHit: slow(0.25) }, w: 7, not: 'onHit' },
  spirited: { name: '투지의', slots: ['weapon', 'head', 'accessory', 'relic'], fx: { startCp: 20 }, w: 8 },
  lucky: { name: '행운의', slots: ['head', 'accessory', 'relic'], fx: { luck: 0.12, gold: 0.1 }, w: 6 },
  guarding: { name: '수호의', slots: ['head', 'armor', 'relic'], fx: { guard: 0.04 }, w: 6 },
  hunting: { name: '추적자의', slots: ['weapon', 'accessory'], fx: { backDmg: 0.1 }, w: 7 },
  radiant: { name: '찬란한', slots: ['weapon', 'head', 'armor', 'accessory', 'relic'], main: 0.2, fx: { allDmg: 0.04 }, w: 2, up: 2 },
});

export const MAX_ENHANCE = 9;
const MAIN_STATS = ['atk', 'def', 'mag', 'maxHp', 'maxMp'];
const PRICE_BY_TIER = [0, 120, 360, 620, 980, 1500, 2600];
const VARIANT_RE = /^(eq_[a-z0-9_]+?)(?:~([a-z]+))?(?:\+([1-9]))?$/;

export function parseGearId(id) {
  const m = VARIANT_RE.exec(String(id || ''));
  return m ? { baseId: m[1], affix: m[2] || null, plus: Number(m[3] || 0) } : null;
}

export function makeGearId(baseId, affix = null, plus = 0) {
  return baseId + (affix ? `~${affix}` : '') + (plus > 0 ? `+${Math.min(MAX_ENHANCE, plus)}` : '');
}

/** 접두사·강화에 관계없이 같은 물건으로 보는 번호. 그림과 도감이 이 번호를 쓴다. */
export function getBaseItemId(id) {
  return parseGearId(id)?.baseId || id;
}

function addFx(target, fx) {
  for (const [key, val] of Object.entries(fx || {})) {
    if (typeof val === 'number') target[key] = (target[key] || 0) + val;
    else if (Array.isArray(val)) target[key] = [...new Set([...(target[key] || []), ...val])];
    else if (key === 'onHit') target.onHit = [...(Array.isArray(target.onHit) ? target.onHit : target.onHit ? [target.onHit] : []), val];
    else if (val && typeof val === 'object') {
      target[key] = { ...(target[key] || {}) };
      for (const [k, v] of Object.entries(val)) target[key][k] = (target[key][k] || 0) + v;
    } else target[key] = val;
  }
  return target;
}

function buildTable() {
  const out = {};
  for (const [kind, rows] of Object.entries(TABLE)) {
    const k = GEAR_KINDS[kind];
    for (const [id, [name, rarity, tier, stats, fx, lore, set]] of Object.entries(rows)) {
      const price = Math.round((PRICE_BY_TIER[tier] * (1 + RARITIES[rarity].rank * 0.35)) / 10) * 10;
      out[id] = Object.freeze({
        id,
        name,
        type: 'equipment',
        slot: k.slot,
        kind,
        rarity,
        tier,
        allowedHeroes: k.who,
        price,
        sellPrice: Math.round(price / 2),
        stats: Object.freeze({ ...stats }),
        fx: Object.freeze({ ...fx }),
        set: set || null,
        desc: lore,
      });
    }
  }
  return out;
}

export const NEW_EQUIPMENT = Object.freeze(buildTable());

/** 예전 장비에 갈래와 효과를 입힌다. 이름·능력치·값은 건드리지 않는다. */
export function upgradeClassicGear(item) {
  const row = CLASSIC[item.id];
  if (!row) return item;
  const [kind, rarity, tier, fx = {}] = row;
  const who = new Set([...(item.allowedHeroes || []), ...GEAR_KINDS[kind].who]);
  const lore = `${String(item.desc || '').split('. ')[0].replace(/\.$/, '')}.`; // 능력치는 화면이 따로 보여 주므로 이야기만 남긴다
  return Object.freeze({ ...item, desc: lore, kind, rarity, tier, set: null, allowedHeroes: [...who], fx: Object.freeze({ ...fx }), stats: Object.freeze({ ...item.stats }) });
}

/** 접두사와 강화 수치를 입힌 장비를 만든다. */
export function buildGearVariant(base, affixId, plus) {
  const affix = affixId ? AFFIXES[affixId] : null;
  if (!base || (affixId && (!affix || !affix.slots.includes(base.slot)))) return null;
  const grown = (val, n) => Math.max(Math.round(val * (1 + (affix?.main || 0)) * (1 + n * 0.09)), val + Math.ceil(n * 0.6));
  const stats = {};
  for (const [key, val] of Object.entries(base.stats || {})) stats[key] = MAIN_STATS.includes(key) && val > 0 ? grown(val, plus) : val;
  // 돈을 들였는데 숫자가 그대로인 단계가 없도록, 으뜸 능력치는 한 단계마다 적어도 1씩 오른다
  const chief = MAIN_STATS.filter((k) => base.stats?.[k] > 0).sort((a, b) => base.stats[b] - base.stats[a])[0];
  if (chief) {
    let v = grown(base.stats[chief], 0);
    for (let n = 1; n <= plus; n += 1) v = Math.max(v + 1, grown(base.stats[chief], n));
    stats[chief] = v;
  }
  if (plus > 0 && !chief) stats.maxHp = (stats.maxHp || 0) + plus * 6;
  for (const [key, val] of Object.entries(affix?.stats || {})) stats[key] = (stats[key] || 0) + val;
  const fx = addFx(addFx({}, base.fx), affix?.fx);
  const rank = Math.min(4, RARITIES[base.rarity].rank + (affix ? affix.up || 1 : 0));
  const price = Math.round((base.price * (1 + (affix ? 0.45 : 0)) * (1 + plus * 0.3)) / 10) * 10;
  return Object.freeze({
    ...base,
    id: makeGearId(base.id, affixId, plus),
    baseId: base.id,
    affix: affixId || null,
    plus,
    name: `${affix ? `${affix.name} ` : ''}${base.name}${plus > 0 ? ` +${plus}` : ''}`,
    rarity: RARITY_ORDER[Math.max(rank, affix ? Math.min(3, RARITIES[base.rarity].rank + 1) : rank)],
    price,
    sellPrice: Math.round(price / 2),
    stats: Object.freeze(stats),
    fx: Object.freeze(fx),
  });
}

// ---------------------------------------------------------------------------
// 효과 합산 · 설명
// ---------------------------------------------------------------------------

const ELEMENT_NAMES = { physical: '물리', fire: '화염', ice: '빙결', lightning: '뇌전', holy: '신성', dark: '암흑' };
const STATUS_NAMES = { poison: '중독', burn: '화상', stun: '기절', slow: '둔화' };
const pct = (v) => `${Math.round(Math.abs(v) * 100)}%`;

const FX_TEXT = {
  atkElement: (v) => `기본 공격이 ${ELEMENT_NAMES[v]} 속성이 된다`,
  onHit: (v) => `적중 시 ${pct(v.chance)} 확률로 ${STATUS_NAMES[v.id]}`,
  lifesteal: (v) => `입힌 피해의 ${pct(v)}만큼 회복`,
  double: (v) => `기본 공격이 ${pct(v)} 확률로 한 번 더`,
  critDmg: (v) => `치명타 피해 +${pct(v)}`,
  backDmg: (v) => `측면·배후 피해 +${pct(v)}`,
  execute: (v) => `HP 35% 이하인 적에게 피해 +${pct(v)}`,
  bossDmg: (v) => `보스에게 주는 피해 +${pct(v)}`,
  allDmg: (v) => `주는 피해 +${pct(v)}`,
  magicDmg: (v) => `마법 피해 +${pct(v)}`,
  lowHpPower: (v) => `HP 40% 이하일 때 주는 피해 +${pct(v)}`,
  comboDmg: (v) => `상태이상 연계 피해 +${pct(v)}`,
  pincer: (v) => `협공 피해 +${pct(v)}`,
  pierce: (v) => `방어력 ${pct(v)} 무시`,
  poise: (v) => `영창 저지력 +${pct(v)}`,
  delayHit: (v) => `적중 시 상대 차례를 ${v}만큼 늦춤`,
  startCp: (v) => `전투 시작 시 투지 +${v}`,
  cpGain: (v) => `투지 획득 +${pct(v)}`,
  killCp: (v) => `적을 쓰러뜨리면 투지 +${v}`,
  firstTurn: (v) => `전투 시작 시 차례 ${v}만큼 앞당김`,
  mpCost: (v) => `MP 소모 -${pct(v)}`,
  regenMp: (v) => `차례마다 MP ${v} 회복`,
  regenHp: (v) => `차례마다 HP ${pct(v)} 회복`,
  heal: (v) => `회복 기술 효과 +${pct(v)}`,
  guard: (v) => (v >= 0 ? `받는 피해 -${pct(v)}` : `받는 피해 +${pct(v)}`),
  counter: (v) => `정면 근접 공격을 ${pct(v)} 확률로 반격`,
  thorns: (v) => `근접 피해의 ${pct(v)}를 되돌려 줌`,
  shieldStart: (v) => `전투 시작 시 HP ${pct(v)}만큼 보호막`,
  lastStand: () => '전투마다 한 번, 쓰러질 공격을 HP 1로 버팀',
  safeStep: () => '가시덤불과 불타는 땅에서 다치지 않음',
  itemPower: (v) => `소모품 효과 +${pct(v)}`,
  gold: (v) => `얻는 골드 +${pct(v)}`,
  xp: (v) => `얻는 경험치 +${pct(v)}`,
  luck: (v) => `희귀한 전리품 확률 +${pct(v)}`,
};

/** 효과를 사람이 읽을 문장 목록으로 바꾼다. */
export function describeFx(fx) {
  const out = [];
  for (const [key, val] of Object.entries(fx || {})) {
    if (key === 'elem') for (const [el, v] of Object.entries(val)) out.push(`${ELEMENT_NAMES[el]} 피해 +${pct(v)}`);
    else if (key === 'elemGuard') out.push(`${Object.keys(val).map((el) => ELEMENT_NAMES[el]).join('·')} 저항 +${pct(Object.values(val)[0])}`);
    else if (key === 'immune') out.push(`${val.map((s) => STATUS_NAMES[s] || s).join('·')} 면역`);
    else if (key === 'onHit') for (const h of Array.isArray(val) ? val : [val]) out.push(FX_TEXT.onHit(h));
    else if (FX_TEXT[key] && val) out.push(FX_TEXT[key](val));
  }
  return out;
}

const STAT_NAMES = { maxHp: 'HP', maxMp: 'MP', atk: '공격', def: '방어', mag: '마력', spd: '속도', crit: '치명', eva: '회피', mov: '이동', rng: '사거리' };

export function describeStats(stats) {
  return Object.entries(stats || {})
    .filter(([key, v]) => v && STAT_NAMES[key])
    .map(([key, v]) => {
      const shown = key === 'crit' || key === 'eva' ? `${Math.round(Math.abs(v) * 100)}%` : Math.abs(v);
      return `${STAT_NAMES[key]} ${v < 0 ? '-' : '+'}${shown}`;
    });
}

/** 입고 있는 세트 조각 수와 켜진 효과. */
export function getSetProgress(equipment) {
  const worn = new Map();
  for (const id of Object.values(equipment || {})) {
    const baseId = getBaseItemId(id);
    for (const [setId, set] of Object.entries(GEAR_SETS)) {
      if (id && set.pieces.includes(baseId)) worn.set(setId, (worn.get(setId) || 0) + 1);
    }
  }
  return [...worn].map(([setId, count]) => ({
    setId,
    name: GEAR_SETS[setId].name,
    count,
    total: GEAR_SETS[setId].pieces.length,
    active: Object.entries(GEAR_SETS[setId].bonus).filter(([need]) => count >= Number(need)).map(([, b]) => b),
  }));
}

export function getSetStats(equipment) {
  const total = {};
  for (const s of getSetProgress(equipment)) for (const b of s.active) for (const [k, v] of Object.entries(b.stats || {})) total[k] = (total[k] || 0) + v;
  return total;
}

/** 장비와 세트의 특수 효과를 하나로 모은다. 전투와 전리품 계산이 이 결과만 본다. */
export function collectGearFx(equipment, items) {
  const total = {};
  for (const id of Object.values(equipment || {})) addFx(total, id ? items?.[id]?.fx : null);
  for (const s of getSetProgress(equipment)) for (const b of s.active) addFx(total, b.fx);
  total.lifesteal = Math.min(0.3, total.lifesteal || 0);
  total.guard = Math.max(-0.3, Math.min(0.4, total.guard || 0));
  total.mpCost = Math.min(0.5, total.mpCost || 0);
  total.double = Math.min(0.5, total.double || 0);
  // 반격은 방어 자세라면 반드시 나간다. 장비만으로는 60%까지
  if (total.counter) total.counter = Math.min(0.6, total.counter);
  return total;
}

export function describeSetBonus(b) {
  return [...describeStats(b.stats), ...describeFx(b.fx)].join(', ');
}
