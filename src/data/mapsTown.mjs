/**
 * 사람 사는 곳: 넓어진 엘름하트와 실내, 항구 마을 리베른.
 * 주민의 말은 이 파일에 함께 적고 TALKS로 내보낸다(dialogues.mjs가 합친다).
 */
import { compileAsciiMap, paintMap, paintRoom } from './mapKit.mjs';

export const TALKS = {};

/** 대사 묶음 등록. 줄은 '말' 또는 ['화자', '초상', '말', 감정?]. */
export function talk(id, name, portraitId, lines) {
  TALKS[id] = lines.map((l) => {
    if (typeof l === 'string') return { speaker: name, portraitId, text: l };
    if (l.shop) return { speaker: name, portraitId, text: '무엇을 도와드릴까요?', choices: [{ label: '물건을 본다', action: { type: 'open_shop', shopType: l.shop }, close: true }, { label: '그만둔다', close: true, isCancel: true }] };
    return { speaker: l[0], portraitId: l[1], text: l[2], ...(l[3] ? { emote: l[3] } : {}) };
  });
  return id;
}

// 지도 바깥(maps.mjs)에 선 주민의 말
talk('dlg_npc_toby', '견습 대장장이 토비', 'folk_apprentice', ['어, 어서 오세요! 스승님 몫까지 제가 두드립니다!', { shop: 'weapon' }]);
talk('dlg_npc_gate_guard', '신참 경비병 노아', 'folk_guard_red', ['마르코 선배가 떠난 뒤로 제가 여기 섭니다. 아직… 성문이 저를 안 좋아하는 것 같아요.', '선배에게 전해 주세요. 성문 이상 없음!']);
talk('dlg_npc_road_peddler', '쉬어 가는 행상', 'folk_swordsman', ['후우, 불 좀 쬐고 가시죠. 북서쪽 절벽 틈에 옛 폐광 입구가 있어요. 길은 험해도 광석이 쏠쏠합니다.', '안쪽 깊은 데는 잠겨 있어요. 열쇠는 마을 대장간 집안이 맡아 뒀다던가.']);
talk('dlg_npc_road_peddler_after', '쉬어 가는 행상', 'folk_swordsman', ['폐광이 조용해졌더군요. 이제 광부들이 돌아올지도 모르겠습니다.']);

const K = (text, emote) => ['카이엔', 'kaien', text, emote];
const S = (text, emote) => ['세리아', 'seria', text, emote];

/** 주민 한 명. lines는 첫 대사, later는 {깃발: 줄들}(최신 이야기부터). */
export function folk(id, name, spriteId, x, y, lines, { later = null, portrait = spriteId, dir = 'down', roam = 0, ...rest } = {}) {
  const npc = { id, name, spriteId, x, y, dir, wanderRadius: roam, idleLook: roam === 0, ...rest };
  if (lines) npc.dialogueId = talk(`dlg_${id}`, name, portrait, lines);
  if (later) npc.dialogueStages = Object.entries(later).map(([flag, l]) => ({ flag, dialogueId: talk(`dlg_${id}_${flag}`, name, portrait, l) }));
  return npc;
}

/** 뒤져 볼 수 있는 곳. 찾은 것이 없으면 글만 나온다. */
export const search = (id, x, y, name, { item = null, qty = 1, gold = 0, text = null, prop = null } = {}) => ({ id, kind: 'search', x, y, name, itemId: item, qty, gold, text, prop });
export const eventNode = (id, x, y, name, eventId, { prop = null, action = '살펴보기', ...rest } = {}) => ({ id, kind: 'event', x, y, name, eventId, prop, action, ...rest });
export const chest = (id, x, y, itemId, qty = 1, gold = 0) => ({ id, x, y, itemId, qty, gold });
export const portal = (id, x, y, targetMap, targetSpawn, label, rest = {}) => ({ id, x, y, targetMap, targetSpawn, label, ...rest });

const EMPTY = { npcs: [], chests: [], switches: [], nodes: [], symbols: [], triggers: [], portals: [] };
const make = (id, name, subtitle, bgm, compiled, data) => ({ id, name, subtitle, bgm, ...EMPTY, ...compiled, ...data });

// ===========================================================================
// 엘름하트: 옛 중심가(0~19줄)는 그대로 두고 남쪽과 동쪽으로 넓힌다
// ===========================================================================
export function buildElmheart(oldRows) {
  const rows = [...oldRows];
  rows[4] = rows[4].replace('CWDDWC', 'CWddWC');
  rows[17] = 'T..WHdHW..f~bbbb~f..WHdHW..T';
  rows[18] = 'T..oqpoq...cccccc...qopoq..T';
  rows[19] = 'TTTTTpTTTTTccccccTTTTTpTTTTT';
  const m = paintMap(46, 46, 'T');
  m.rect(1, 20, 44, 25, '.');
  // 남쪽 큰길과 골목
  m.rect(2, 20, 42, 3, 'c').path([[13, 22], [13, 43]], 'c', 2).path([[2, 30], [43, 30]], 'p', 2).path([[22, 31], [22, 45]], 'p', 2);
  // 장터 광장
  m.rect(29, 21, 15, 9, 'c').rect(34, 25, 3, 3, 'c');
  // 동쪽 언덕: 훈련장과 과수원
  m.rect(29, 3, 15, 16, '.').path([[36, 5], [36, 21]], 'p', 2).rect(30, 6, 5, 6, ':').scatter(',', '.', 0.16, 4, [29, 3, 15, 16]);
  for (const [x, y] of [[39, 5], [42, 5], [39, 8], [42, 8], [39, 11], [42, 11], [40, 14], [43, 14]]) m.set(x, y, 'O');
  // 집들
  m.house(3, 24, 7, '2', { depth: 3 }).house(16, 24, 5, '1').house(23, 24, 5, '3').house(3, 33, 5, '1').house(30, 33, 5, '2').house(37, 33, 6, '1', { depth: 3, door: 2 });
  for (const [x, y] of [[6, 28], [18, 27], [25, 27], [5, 36], [32, 36], [39, 37]]) m.path([[x, y], [x, y < 30 ? 30 : y]], 'p').set(x, y, 'p');
  m.path([[5, 36], [5, 37], [13, 37]], 'p').path([[32, 36], [32, 37], [23, 37]], 'p').path([[39, 37], [39, 38], [32, 38]], 'p');
  // 연못과 밭
  m.blob(8, 41, 4, 2.1, '~', 0.18, 7, '.,').scatter(',', '.', 0.1, 8, [1, 31, 44, 14]);
  m.rect(26, 40, 8, 4, ':').rect(36, 41, 7, 3, ':');
  m.rows(0, 0, rows);
  // 소품
  m.put(30, 23, 'stall').put(35, 23, 'stall').put(41, 23, 'stall').put(29, 23, null).put(31, 23, 'crate').put(36, 23, 'barrel').put(42, 23, 'crate');
  m.put(36, 27, 'lamp').put(30, 28, 'lamp').put(43, 28, 'flower_planter').put(29, 28, 'flower_planter');
  m.put(2, 20, 'lamp').put(26, 20, 'lamp').put(11, 23, 'sign').put(21, 43, 'sign').put(28, 20, 'flower_planter').put(9, 20, 'flower_planter').put(19, 20, 'flower_planter');
  m.put(2, 27, 'barrel').put(10, 27, 'crate').put(22, 26, 'flower_planter').put(28, 26, 'barrel').put(8, 35, 'pots').put(29, 35, 'pots');
  for (const x of [30, 32, 34]) m.put(x, 7, 'wooden_fence');
  m.put(31, 10, 'crate').put(34, 10, 'barrel').put(30, 12, 'anvil');
  for (let x = 26; x < 34; x += 1) for (const y of [40, 42]) if (x % 2 === 0) m.put(x, y, 'flower_planter');
  for (let x = 36; x < 43; x += 2) m.put(x, 42, 'bush');
  m.put(5, 39, 'reeds').put(12, 41, 'reeds').put(4, 43, 'reeds').put(11, 43, 'bush');
  // 나무 그늘과 꽃밭
  for (const [x, y] of [[9, 32], [10, 33], [2, 33], [17, 33], [18, 34], [19, 33], [25, 33], [26, 34], [16, 38], [18, 43], [19, 42], [25, 43], [35, 38], [43, 31], [43, 36], [35, 39], [2, 37], [12, 25], [1, 24], [11, 31], [40, 31], [30, 18], [41, 17], [33, 4], [38, 3], [43, 17]]) if (m.at(x, y) === '.' || m.at(x, y) === ',') m.set(x, y, 'T');
  for (const [x, y, w, h] of [[16, 34, 2, 3], [24, 35, 3, 2], [9, 34, 3, 2], [40, 5, 1, 8], [31, 15, 3, 2], [14, 24, 2, 3], [34, 31, 3, 1]]) m.scatter(',', '.', 0.8, 6, [x, y, w, h]);
  m.put(24, 39, 'cart').put(19, 37, 'bush').put(17, 41, 'bush').put(3, 38, 'bush').put(27, 33, 'bush').put(43, 39, 'bush');
  return m.done();
}

export const ELMHEART_EXTRA = {
  isTown: true,
  spawns: {
    from_chapel: { x: 13, y: 5, dir: 'down' }, from_west_house: { x: 5, y: 18, dir: 'down' }, from_east_house: { x: 22, y: 18, dir: 'down' },
    from_inn: { x: 6, y: 28, dir: 'down' }, from_lina: { x: 18, y: 27, dir: 'down' }, from_elder: { x: 25, y: 27, dir: 'down' },
    from_farm: { x: 5, y: 36, dir: 'down' }, from_study: { x: 32, y: 36, dir: 'down' }, from_lake: { x: 22, y: 43, dir: 'up' },
  },
  portals: [
    portal('pt_elm_chapel_l', 13, 4, 'elm_chapel', 'default', '성당'), portal('pt_elm_chapel_r', 14, 4, 'elm_chapel', 'default', '성당'),
    portal('pt_elm_west', 5, 17, 'elm_west_house', 'default', '빵집'), portal('pt_elm_east', 22, 17, 'elm_east_house', 'default', '마르코의 집'),
    portal('pt_elm_inn', 6, 27, 'elm_inn', 'default', '달빛 여관'), portal('pt_elm_lina', 18, 26, 'elm_lina', 'default', '리나의 집'),
    portal('pt_elm_elder', 25, 26, 'elm_elder', 'default', '장로의 집'), portal('pt_elm_farm', 5, 35, 'elm_farm', 'default', '농가'),
    portal('pt_elm_study', 32, 35, 'elm_study', 'default', '서재'),
    portal('pt_elm_lake', 22, 45, 'moon_lake', 'from_town', '은월 호수로', { openFlag: 'introDone' }), portal('pt_elm_lake2', 23, 45, 'moon_lake', 'from_town', '은월 호수로'),
  ],
  npcs: [
    folk('npc_elm_baker', '빵집 주인 소피', 'folk_baker', 8, 21, ['갓 구운 호밀빵이에요! …어머, 카이엔 아니니. 세리아도 많이 컸구나.', '남쪽 길을 넓힌 뒤로 손님이 늘었단다. 장터도 구경하고 가렴.'], {
      roam: 1.5, later: { valenDefeated: ['하늘이 맑아졌다며? 오늘 빵은 전부 공짜야!', '…농담이야. 반값.'], treantDefeated: ['숲에서 향기가 돌아왔어. 산딸기 파이를 다시 구울 수 있겠다!'] } }),
    folk('npc_elm_kid1', '개구쟁이 티나', 'folk_girl_green', 16, 21, ['나 봤어! 호숫가에서 분홍색 슬라임을 봤다니까!', '푸딩 냄새를 맡으면 나온대. 여관 아주머니 푸딩이 최고야.'], { roam: 2, later: { mongleJoined: ['우와, 진짜 분홍 슬라임이다! 만져 봐도 돼?', ['몽글이', 'slime_pudding', '뽀잉? …뽀잉!', '♪']] } }),
    folk('npc_elm_granny', '뜨개질하는 할머니', 'folk_granny', 27, 22, ['이 나이가 되면 바람만 맡아도 알아. 동쪽에서 쇠 비린내가 난다.', '폐광 쪽이지. 우리 영감이 거기서 일했단다. 문을 잠근 건 브론의 아버지였어.'], { later: { golemDefeated: ['골렘이 멈췄다고? …그 덩치가 우리 영감을 세 번이나 업고 나왔단다.', '고생 많았다고 전해 주렴. 아니, 이미 전해졌겠구나.'] } }),
    folk('npc_elm_trainer', '훈련 교관 하겐', 'folk_captain', 33, 13, ['등 뒤를 잡으면 피해가 절반은 더 들어간다. 마주 보고 힘자랑하는 건 멋이지 전술이 아니야.', '아군이 적의 반대편에 서 있으면 협공이 터진다. 둘이 한 놈을 사이에 둬라.', '마주 설 자리가 없으면 곁에라도 붙어라. 한 놈에게 둘이 붙어 있으면, 한 사람이 칠 때 옆 사람도 거든다.', '보스가 바닥을 물들이면? 피하든가, 터지기 전에 끊어 버려. 영창 막대를 다 깎으면 놈이 휘청한다.'], {
      eventId: 'trainer', dir: 'down', later: null }),
    folk('npc_elm_orchard', '과수원지기 벨로', 'folk_dockhand', 38, 16, ['사과는 아직 멀었어. 대신 떨어진 건 마음대로 주워 가.', '나무 사이에 누가 상자를 숨겨 놨더라고. 나는 못 본 걸로 하지.'], { roam: 1.2 }),
    folk('npc_elm_fruit', '과일 장수 미아', 'npc_merchant', 30, 24, ['리베른에서 올라온 귤이에요! 바닷바람 맛이 나죠?', '남쪽 은월 호수를 돌아가면 항구 마을이 나와요. 늑대만 조심하세요.'], {}),
    folk('npc_elm_antique', '골동품상 라울', 'folk_scholar', 35, 24, null, { shopType: 'item', dialogueStages: undefined }),
    folk('npc_elm_smithy_boy', '견습생 토비', 'folk_apprentice', 41, 24, ['스승님은 말이 짧아서 무서워 보이지만, 망치 소리가 경쾌한 날은 기분이 좋은 거예요.', '장비를 강화하려면 철광석이랑 마력 조각이 필요해요. 안 쓰는 장비를 녹여도 나와요!'], { hideFlag: 'bronJoined' }),
    folk('npc_elm_traveler', '순례자 에밀', 'folk_pilgrim', 24, 29, ['성흔을 지닌 사람은 밤에 손등이 따뜻하대요. 혹시… 아니, 실례했네요.', '다섯 개의 성소 이야기를 아세요? 지금은 하나만 남았지만.'], { roam: 1.2, later: { valenDefeated: ['손등이 따뜻한 분들을 만났다고, 고향에 편지를 썼어요.'] } }),
    folk('npc_elm_farmer', '농부 요제프', 'folk_sailor', 28, 38, ['요새 슬라임이 순무를 다 녹여 먹어. 토벌해 주면 길드에 말은 해 두지.', '…분홍색 녀석은 그냥 둬. 잡초만 먹더라고.'], { roam: 1.5 }),
    folk('npc_elm_gate', '신참 경비병 필립', 'folk_guard_red', 20, 42, ['남쪽은 은월 호수입니다! 밤에는 늑대가 내려오니, 무리를 만나면 높은 자리를 먼저 차지하세요!', '…라고 마르코 선배가 그랬습니다!'], { dir: 'right' }),
  ],
  chests: [chest('chest_town_3', 43, 4, 'eq_feather_hat', 1, 60), chest('chest_town_4', 2, 43, 'it_feast', 1, 0), chest('chest_town_5', 43, 43, 'mat_iron_ore', 3, 120)],
  nodes: [
    search('sr_town_barrel1', 2, 27, '빗물 통', { gold: 35 }), search('sr_town_crate1', 10, 27, '여관 뒤 나무 상자', { item: 'it_herb_medium' }),
    search('sr_town_crate2', 31, 23, '과일 상자', { text: '귤 껍질이 수북하다. 하나쯤은 괜찮겠지…? 세리아가 빤히 보고 있다.' }),
    search('sr_town_pots1', 8, 35, '장독', { item: 'it_panacea' }), search('sr_town_pots2', 29, 35, '화분', { gold: 60 }),
    search('sr_town_cart', 24, 39, '수레', { item: 'mat_beast_hide', qty: 2 }), search('sr_town_barrel2', 34, 10, '훈련장 물통', { item: 'it_tonic_guard' }),
    search('sr_town_anvil', 30, 12, '낡은 모루', { text: '"화내면서 두드린 쇠는 금세 부러진다." 누군가 새겨 놓았다.' }),
    search('sr_town_crate3', 42, 23, '광석 상자', { item: 'mat_iron_ore' }),
    eventNode('ev_town_board', 11, 23, '마을 게시판', 'town_board', { action: '게시판 읽기' }),
  ],
  symbols: [],
  triggers: [],
};

// ---------------------------------------------------------------------------
// 엘름하트 실내
// ---------------------------------------------------------------------------
const chapel = paintRoom(15, 14, { floor: '%', wall: 'C', rug: 'R' });
chapel.rect(1, 1, 13, 1, 'C');
for (const x of [3, 5, 9, 11]) chapel.set(x, 1, 'J');
chapel.put(7, 3, 'altar').put(4, 3, 'brazier').put(10, 3, 'brazier').rect(6, 4, 3, 9, 'R');
for (const y of [6, 8, 10]) for (const x of [3, 4, 10, 11]) chapel.put(x, y, 'table');

const inn = paintRoom(18, 13, { rug: null });
inn.put(2, 3, 'hearth').put(3, 2, null).put(8, 4, 'shop_counter').put(9, 4, 'shop_counter').put(10, 4, 'shop_counter').put(8, 2, 'shelf').put(10, 2, 'shelf').put(4, 6, 'table').put(4, 9, 'table').put(8, 8, 'table');
for (const [x, y] of [[13, 3], [15, 3], [13, 7], [15, 7]]) inn.put(x, y, 'bed');
inn.rect(12, 5, 1, 1, 'w').put(16, 10, 'pots').put(1, 10, 'barrel').put(2, 10, 'barrel').rect(6, 10, 5, 1, 'B');

const west = paintRoom(11, 10);
west.put(2, 3, 'hearth').put(7, 2, 'shelf').put(8, 2, 'shelf').put(5, 5, 'table').put(9, 7, 'pots').put(1, 7, 'barrel').put(6, 5, 'table');
const east = paintRoom(11, 10);
east.put(2, 3, 'bed').put(8, 2, 'shelf').put(5, 4, 'table').put(9, 5, 'crate').put(9, 7, 'barrel').put(1, 7, 'pots');
const lina = paintRoom(10, 9);
lina.put(2, 3, 'bed').put(7, 2, 'shelf').put(5, 4, 'table').put(1, 6, 'flower_planter').put(8, 6, 'flower_planter').put(8, 4, 'flower_planter');
const elder = paintRoom(13, 10, { rug: 'R' });
elder.put(2, 2, 'shelf').put(3, 2, 'shelf').put(9, 2, 'shelf').put(10, 3, 'hearth').put(4, 5, 'table').put(1, 7, 'pots').put(11, 7, 'bed');
const farm = paintRoom(10, 9);
farm.put(2, 3, 'hearth').put(6, 3, 'bed').put(8, 3, 'bed').put(5, 5, 'table').put(1, 6, 'crate').put(8, 6, 'barrel');
const study = paintRoom(13, 10, { rug: 'B' });
for (const x of [1, 2, 3, 5, 7, 9, 10, 11]) study.put(x, 2, 'shelf');
study.put(2, 5, 'table').put(10, 5, 'table').put(1, 7, 'pots');

const out = (map, spawn, x, y, label) => [portal(`pt_out_${spawn}`, x, y, map, spawn, label)];
const indoor = (x, y) => ({ spawns: { default: { x, y: y - 1, dir: 'up' } }, theme: 'interior', ambient: [{ kind: 'motes', interval: 1.1 }, { kind: 'pollen', interval: 1.6 }] });

const ELM_ROOMS = {
  elm_chapel: make('elm_chapel', '엘름하트 성당', 'Elmheart Chapel', 'town', chapel.done(), {
    ...indoor(7, 13), theme: 'interior', portals: out('elmheart_town', 'from_chapel', 7, 13, '밖으로'),
    npcs: [
      folk('npc_chapel_sister', '수녀 마르타', 'folk_nun', 5, 5, ['촛불은 이름을 잊힌 사람들을 위한 거예요. 이름을 아는 분은 마음속에 켜 두시면 되니까요.', S('마르타 자매님, 다녀올게요. 저녁 기도에는 꼭….', '...'), '저녁 기도는 빠져도 됩니다. 저녁밥은 빠지지 마세요.'], { later: { airaJoined: ['친구가 늘었군요. 초를 하나 더 켜겠습니다. 무사히 돌아오라는 초예요.'] } }),
      folk('npc_chapel_old', '기도하는 노인', 'folk_grandpa', 9, 9, ['젊을 때 성흔이 나타난 친구가 있었지. 잘 웃는 녀석이었는데, 어느 날 교단이 데려갔어.', '그 친구 이름이… 발렌이었나, 그 딸이었나. 늙으면 이런 게 섞여.'], {}),
      { id: 'statue_chapel', name: '루미나 여신상', spriteId: 'statue_goddess', x: 7, y: 4, dir: 'down', isHealStatue: true, dialogueId: 'dlg_heal_statue' },
    ],
    nodes: [search('sr_chapel_pew', 3, 10, '긴 의자', { item: 'it_ether_small' }), search('sr_chapel_pew2', 11, 6, '긴 의자', { text: '누군가 의자 아래에 작게 새겨 두었다. "세리아 바보"  …글씨가 카이엔을 닮았다.' })],
  }),
  elm_inn: make('elm_inn', '달빛 여관', 'Moonlight Inn', 'hearth', inn.done(), {
    ...indoor(9, 12), portals: out('elmheart_town', 'from_inn', 9, 12, '밖으로'),
    npcs: [
      folk('npc_inn_keeper', '여관 주인 로즈', 'folk_innkeeper', 9, 3, null, { eventId: 'inn_elm' }),
      folk('npc_inn_bard', '주정뱅이 시인', 'folk_poet', 5, 7, ['엘렌 그 아이, 노래 한 줄을 잃어버린 뒤로 밤마다 광장에 나가더군.', '악보가 바람에 날려 동쪽 가도의 동굴로 들어갔다나. 딸꾹. 시인답게 잃어버렸어.'], { later: { ellenJoined: ['마지막 줄을 찾았다고? 들려줘, 아니, 들려주지 마. 아껴 둘래.'] } }),
      folk('npc_inn_guest', '상인 호위', 'folk_swordsman', 8, 9, ['리베른까지 가는 호위 일이야. 요즘은 길보다 창고가 더 위험하대. 외눈 도둑이 있다더군.', '갑옷이 두꺼운 놈은 주문에 약하고, 주문쟁이는 칼에 약해. 장비가 많아지면 상대 봐 가며 갈아입어.'], {}),
    ],
    nodes: [search('sr_inn_pots', 16, 10, '화병', { gold: 48 }), search('sr_inn_barrel', 1, 10, '술통', { text: '포도주 냄새가 진하다. 세리아의 눈빛이 더 진하다.' }), search('sr_inn_shelf', 10, 2, '찬장', { item: 'it_feast' }), eventNode('ev_inn_hearth', 2, 3, '벽난로', 'hearth_talk', { action: '둘러앉기' })],
  }),
  elm_west_house: make('elm_west_house', '소피의 빵집', "Sophie's Bakery", 'hearth', west.done(), {
    ...indoor(5, 9), portals: out('elmheart_town', 'from_west_house', 5, 9, '밖으로'),
    npcs: [folk('npc_west_kid', '빵집 딸 리리', 'folk_girl_red', 7, 6, ['엄마 빵은 세계 최고야! 근데 두 번째는 여관 푸딩이야. 이건 비밀.', '탄 빵은 연못 물고기한테 줘. 물고기들이 요즘 뚱뚱해졌어.'], { roam: 1.2 })],
    nodes: [search('sr_west_shelf', 8, 2, '빵 선반', { item: 'it_herb_medium', qty: 2 }), search('sr_west_barrel', 1, 7, '밀가루 통', { text: '하얀 손자국이 찍혀 있다. 리리의 것이다.' })],
  }),
  elm_east_house: make('elm_east_house', '마르코의 집', "Marco's House", 'hearth', east.done(), {
    ...indoor(5, 9), portals: out('elmheart_town', 'from_east_house', 5, 9, '밖으로'),
    npcs: [folk('npc_marco_mother', '마르코의 어머니', 'folk_mother', 7, 5, ['그 애는 성문 앞에 서 있는 게 일인 줄 알아. 성문이 걸어서 도망갈 것도 아닌데.', '한 번쯤은 문 바깥을 지키러 가도 되지 않겠니. 네가 데려가 주렴.'], { later: { marcoJoined: ['밥은 잘 먹니? 창은 잘 닦니? …대답은 안 해도 된다. 얼굴 보니 알겠다.'] } })],
    nodes: [search('sr_east_crate', 9, 5, '연장 상자', { item: 'mat_iron_ore', qty: 2 }), search('sr_east_shelf', 8, 2, '책장', { text: '『성문 근무 요령 1~14권』. 마지막 권만 새것처럼 깨끗하다.' })],
  }),
  elm_lina: make('elm_lina', '리나의 집', "Lina's House", 'hearth', lina.done(), {
    ...indoor(5, 8), portals: out('elmheart_town', 'from_lina', 5, 8, '밖으로'),
    npcs: [folk('npc_lina_father', '리나의 아버지', 'folk_barkeep', 6, 5, ['리나가 파는 꽃은 전부 저 화분에서 나온 거요. 내가 물을 주면 꼭 시들더군.', '호숫가에 달맞이꽃이 핀다던데. 밤에만 피는 꽃이라 아이를 보낼 수는 없고.'], {})],
    nodes: [search('sr_lina_shelf', 7, 2, '인형 선반', { text: '나무로 깎은 기사 인형. 망토가 붉다. 조금 닮았다.' }), search('sr_lina_flower', 1, 6, '꽃 화분', { item: 'key_moon_herb_dry' , text: '마른 꽃잎이 향기롭다. 리나가 아끼는 화분이니 건드리지 말자.' })],
  }),
  elm_elder: make('elm_elder', '장로 하워드의 집', "Elder's House", 'hearth', elder.done(), {
    ...indoor(6, 9), portals: out('elmheart_town', 'from_elder', 6, 9, '밖으로'),
    npcs: [folk('npc_elder_wife', '장로 부인 헬가', 'folk_sister', 4, 6, ['영감은 광장에서 바람을 쐰대요. 서른 해째 같은 핑계지요.', '유적 아래에는 왕의 무덤이 있다고 해요. 추운 바람이 올라오는 계단을 찾으면 조심하세요.'], { later: { cryptKingDefeated: ['왕께서 주무신다고요. …긴 밤이셨겠어요.'] } })],
    nodes: [search('sr_elder_shelf', 2, 2, '향토지', { text: '"은월 호수의 탑은 별자리 지도를 지닌 자에게만 문을 연다. 별지기는 항구의 등대에 산다."' }), search('sr_elder_pots', 1, 7, '항아리', { gold: 120 }), search('sr_elder_shelf2', 9, 2, '약장', { item: 'it_revive_leaf' })],
  }),
  elm_farm: make('elm_farm', '요제프의 농가', "Josef's Farmhouse", 'hearth', farm.done(), {
    ...indoor(5, 8), portals: out('elmheart_town', 'from_farm', 5, 8, '밖으로'),
    npcs: [folk('npc_farm_wife', '농부의 아내 안나', 'folk_baker', 4, 5, ['순무 스튜 드실래요? 순무가… 사흘째 순무뿐이라서요.', '슬라임 젤리를 세 덩이쯤 모으면 로즈 아주머니가 푸딩으로 만들어 주신대요.'], {})],
    nodes: [search('sr_farm_crate', 1, 6, '순무 상자', { item: 'it_herb_small', qty: 3 }), search('sr_farm_barrel', 8, 6, '씨앗 통', { gold: 40 })],
  }),
  elm_study: make('elm_study', '떠돌이 학자의 서재', 'Scholar\'s Study', 'hearth', study.done(), {
    ...indoor(6, 9), portals: out('elmheart_town', 'from_study', 6, 9, '밖으로'),
    npcs: [folk('npc_study_scholar', '학자 이졸데', 'folk_scholar_lady', 6, 5, ['몬스터 도감을 채우고 있죠? 이름만 적지 말고 마지막에 무엇을 떨어뜨렸는지도 봐 두세요.', '같은 세트 장비를 두 개, 세 개 모으면 숨은 힘이 깨어납니다. 강적마다 품고 있는 세트가 달라요.', '늑대 우두머리는 호수 서쪽, 골렘은 폐광 바닥, 왕은 유적 아래. …제가 싸운다는 건 아니고요.'], {})],
    nodes: [
      search('sr_study_1', 1, 2, '낡은 책', { text: '『협공의 기하학』 — "적을 가운데 두고 마주 서라. 우정은 직선 위에서 가장 세다."' }),
      search('sr_study_2', 5, 2, '두꺼운 책', { text: '『속성론』 — "얼음은 물 위에서, 번개도 물 위에서. 불은 풀숲에서 조심하라."' }),
      search('sr_study_3', 11, 2, '책 뒤의 틈', { item: 'eq_field_notes' }), search('sr_study_pots', 1, 7, '잉크병', { item: 'it_ether_small' }),
    ],
  }),
};
delete ELM_ROOMS.elm_lina.nodes[1].itemId;

// ===========================================================================
// 항구 마을 리베른
// ===========================================================================
const lib = paintMap(46, 38, 'T');
lib.rect(2, 2, 42, 23, '.').rect(0, 26, 46, 12, '~').rect(1, 24, 44, 3, 's').rect(2, 12, 42, 3, 'c').path([[22, 0], [22, 24]], 'c', 3);
lib.rect(26, 16, 14, 7, 'c').path([[6, 15], [6, 24]], 'c', 2).path([[38, 6], [38, 12]], 'p', 2);
// 부두
lib.rect(8, 27, 3, 8, '=').rect(8, 33, 9, 2, '=').rect(22, 27, 3, 9, '=').rect(36, 27, 3, 5, '=').rect(36, 31, 8, 2, '=');
lib.house(3, 4, 8, '2', { depth: 3 }).house(13, 5, 6, '1', { depth: 2, door: 2 }).house(27, 5, 6, '3', { depth: 2, door: 3 }).house(35, 2, 7, '2', { depth: 2 }).house(10, 17, 8, '1', { depth: 3, door: 3 });
for (const [x, y] of [[7, 8], [15, 8], [30, 8], [38, 5], [13, 21]]) lib.path([[x, y], [x, y < 12 ? 12 : 23]], 'p', 1, 'c').set(x, y, 'p');
lib.scatter(',', '.', 0.1, 12);
// 바닷바람에 기운 나무, 집집마다의 뜰
for (const [x, y] of [[2, 10], [11, 4], [12, 6], [20, 3], [20, 6], [19, 10], [26, 10], [34, 4], [34, 7], [33, 10], [41, 10], [43, 6], [4, 16], [9, 17], [19, 17], [20, 21], [4, 20], [41, 16], [42, 21], [41, 23], [25, 5], [2, 3], [9, 22], [19, 23]]) if ('.,'.includes(lib.at(x, y))) lib.set(x, y, 'T');
for (const [x, y, w, h] of [[3, 9, 4, 2], [9, 9, 3, 2], [13, 9, 2, 2], [17, 9, 3, 1], [27, 9, 3, 2], [35, 6, 3, 2], [40, 6, 2, 3]]) lib.scatter(',', '.', 0.75, 5, [x, y, w, h]);
lib.rect(2, 23, 4, 1, ':').rect(8, 23, 13, 1, ':').rect(27, 23, 15, 1, ':');
lib.put(31, 10, 'nets').put(3, 13, null).put(10, 11, 'barrel').put(11, 11, 'crate').put(34, 11, 'cart').put(27, 4, null);
lib.put(28, 17, 'stall').put(33, 17, 'stall').put(37, 20, 'stall').put(31, 20, 'fountain').put(36, 17, 'nets').put(26, 22, 'lamp').put(39, 22, 'lamp').put(21, 11, 'lamp').put(25, 11, 'lamp').put(21, 23, 'lamp').put(25, 23, 'lamp');
lib.put(4, 25, 'anchor').put(13, 25, 'nets').put(17, 25, 'crate').put(18, 25, 'crate').put(18, 24, 'barrel').put(30, 25, 'barrel').put(31, 25, 'crate').put(42, 25, 'anchor').put(9, 20, 'crate').put(18, 20, 'barrel').put(19, 20, 'crate');
lib.put(11, 30, 'boat', { ground: 'water' }).put(19, 31, 'boat', { ground: 'water' }).put(28, 30, 'boat', { ground: 'water' }).put(33, 34, 'boat', { ground: 'water' }).put(41, 34, 'boat', { ground: 'water' });
lib.put(2, 9, 'flower_planter').put(12, 9, 'flower_planter').put(20, 9, 'flower_planter').put(34, 9, 'bush').put(42, 9, 'bush').put(4, 18, 'bush').put(3, 21, 'bush').put(42, 18, 'bush').put(23, 16, 'sign');

const tavern = paintRoom(17, 12);
tavern.put(3, 3, 'hearth').put(9, 4, 'shop_counter').put(10, 4, 'shop_counter').put(11, 4, 'shop_counter').put(12, 4, 'shop_counter').put(9, 2, 'shelf').put(11, 2, 'shelf').put(13, 2, 'shelf').put(4, 6, 'table').put(8, 7, 'table').put(12, 7, 'table').put(4, 9, 'table').put(15, 9, 'barrel').put(15, 8, 'barrel').put(14, 9, 'barrel');
const ware = paintRoom(18, 14, { floor: 's', wall: '#' });
for (const [x, y] of [[2, 3], [3, 3], [2, 4], [6, 3], [7, 3], [11, 3], [12, 3], [15, 3], [15, 4], [2, 7], [3, 7], [6, 7], [10, 7], [11, 7], [14, 7], [15, 7], [2, 10], [6, 10], [7, 10], [12, 10], [15, 10]]) ware.put(x, y, (x + y) % 3 ? 'crate' : 'barrel');
const capt = paintRoom(12, 10, { rug: 'B' });
capt.put(2, 2, 'shelf').put(3, 2, 'shelf').put(8, 3, 'hearth').put(3, 5, 'table').put(9, 6, 'bed').put(1, 7, 'anchor');
const light = paintRoom(11, 11, { floor: 's', wall: '#', rug: 'B' });
light.put(2, 2, 'shelf').put(8, 2, 'shelf').put(5, 3, 'brazier').put(2, 5, 'table').put(8, 5, 'table').put(9, 8, 'pots');
const libHome = paintRoom(10, 9);
libHome.put(2, 3, 'bed').put(4, 3, 'bed').put(7, 2, 'shelf').put(5, 5, 'table').put(8, 6, 'pots').put(1, 6, 'nets');

const LIBERNE = make('liberne_harbor', '항구 마을 리베른', 'Liberne Harbor', 'harbor', lib.done(), {
  theme: 'town', grade: 'harbor', isTown: true,
  ambient: [{ kind: 'petals', interval: 1.4 }, { kind: 'motes', interval: 0.8 }],
  spawns: {
    default: { x: 23, y: 13, dir: 'down' }, from_lake: { x: 23, y: 2, dir: 'down' }, from_tavern: { x: 7, y: 8, dir: 'down' }, from_home: { x: 15, y: 8, dir: 'down' },
    from_captain: { x: 30, y: 8, dir: 'down' }, from_light: { x: 38, y: 5, dir: 'down' }, from_ware: { x: 13, y: 21, dir: 'down' },
  },
  portals: [
    portal('pt_lib_lake', 22, 0, 'moon_lake', 'from_harbor', '은월 호수로'), portal('pt_lib_lake2', 23, 0, 'moon_lake', 'from_harbor', '은월 호수로'), portal('pt_lib_lake3', 24, 0, 'moon_lake', 'from_harbor', '은월 호수로'),
    portal('pt_lib_tavern', 7, 7, 'lib_tavern', 'default', '선술집 물고기 꼬리'), portal('pt_lib_home', 15, 7, 'lib_home', 'default', '어부의 집'),
    portal('pt_lib_captain', 30, 7, 'lib_captain', 'default', '선장의 집'), portal('pt_lib_light', 38, 4, 'lib_lighthouse', 'default', '등대'),
    portal('pt_lib_ware', 13, 20, 'lib_warehouse', 'default', '부두 창고'),
  ],
  npcs: [
    folk('npc_lib_smith', '선구상 그레타', 'folk_innkeeper', 28, 18, null, { shopType: 'harbor' }),
    folk('npc_lib_fish', '생선 장수 페드로', 'folk_sailor', 33, 18, ['오늘 잡은 은어요! 호수 여왕이 사나워진 뒤로는 이만한 게 안 올라와.', '여왕이 뭐냐고? 섬으로 가는 다리를 건너 보쇼. 나는 안 가.'], { later: { lakeQueenDefeated: ['그물이 묵직해졌어! 호수가 잔잔해졌다고. 당신들 덕이라며?'] } }),
    folk('npc_lib_spice', '향신료 장수 나디아', 'folk_baker', 37, 21, ['불꽃 고추, 서리 박하, 번개 생강! 폭탄 재료로도 쓴답니다. 농담 아니에요.'], { shopType: undefined }),
    folk('npc_lib_child', '갈매기 쫓는 아이', 'folk_girl_red', 24, 20, ['갈매기가 내 모자를 물고 등대로 갔어! 별지기 할아버지가 또 안 돌려줄 거야.', '할아버지는 밤마다 호수 쪽만 봐. 탑이 보인대.'], { roam: 2.5 }),
    folk('npc_lib_worker', '하역 인부', 'folk_dockhand', 16, 23, ['밤마다 창고에서 물건이 사라져. 그런데 이상하지. 약이랑 담요만 없어진다니까.', '창고 문은 열려 있어. 우리가 안 잠가. …애들이 추울까 봐.'], { later: { garretJoined: ['외눈이 떠났다고? …섭섭하네. 창고가 너무 조용해.'] } }),
    folk('npc_lib_thief', '외눈의 사내', 'bandit_scout', 20, 14, null, { portrait: 'bandit_scout', eventId: 'garret_meet', hideFlag: 'garretMet' }),
    folk('npc_lib_old', '그물 깁는 노인', 'folk_grandpa', 12, 24, ['바다는 다 기억해. 왕이 죽던 겨울에는 이 앞바다까지 얼었다고 내 할아버지의 할아버지가 그랬지.', '얼음 왕의 무덤은 유적 아래야. 불을 들고 가게.'], {}),
    folk('npc_lib_guard', '항만 경비 베르타', 'folk_guard_lady', 26, 3, ['리베른에 어서 와. 배는 당분간 못 떠. 바다 건너에서도 붉은 하늘이 보인다나.', '북쪽이 은월 호수, 그 너머가 엘름하트야.'], { later: { valenDefeated: ['하늘이 맑아졌으니 곧 배가 뜰 거야. 바다 건너가 궁금하지 않아?'] } }),
    folk('npc_lib_lovers', '떠나려는 청년', 'folk_traveler', 23, 34, ['이 부두 끝에 서면 결심이 설 줄 알았는데, 바람만 세네요.', K('어디로 가려고?'), '바다 건너로요. …내일요. 어제도 내일이라고 했지만.'], { later: { valenDefeated: ['내일 첫 배로 떠납니다. 이번엔 진짜예요. 짐도 쌌어요.'] } }),
    { id: 'statue_liberne', name: '물길의 여신상', spriteId: 'statue_goddess', x: 23, y: 18, dir: 'down', isHealStatue: true, dialogueId: 'dlg_heal_statue' },
  ],
  chests: [chest('chest_lib_1', 16, 33, 'eq_relic_feast', 1, 0), chest('chest_lib_2', 43, 31, 'it_thunder_bomb', 2, 200), chest('chest_lib_3', 3, 23, 'it_spirit_tonic', 1, 150)],
  nodes: [
    search('sr_lib_crate1', 17, 25, '나무 상자', { item: 'it_ice_bomb' }), search('sr_lib_barrel1', 18, 24, '소금 통', { gold: 90 }), search('sr_lib_crate2', 31, 25, '화물 상자', { item: 'mat_mana_shard', qty: 2 }),
    search('sr_lib_nets', 13, 25, '그물', { text: '은빛 비늘이 하나 끼어 있다. 달빛처럼 차갑다.' }), search('sr_lib_anchor', 42, 25, '녹슨 닻', { text: '"여명호 — 돌아오지 않은 열두 사람을 기억하며."' }),
    search('sr_lib_crate3', 9, 20, '창고 앞 상자', { item: 'it_herb_medium', qty: 2 }),
    eventNode('ev_lib_fish', 24, 35, '낚시 자리', 'fishing', { prop: 'sparkle', action: '낚시하기', repeat: true }),
  ],
  triggers: [{ id: 'trg_lib_pickpocket', x: 22, y: 11, w: 3, h: 2, onceFlag: 'garretMet', eventId: 'garret_meet' }],
});

const LIB_ROOMS = {
  lib_tavern: make('lib_tavern', '선술집 물고기 꼬리', 'The Fishtail Tavern', 'harbor', tavern.done(), {
    ...indoor(8, 11), portals: out('liberne_harbor', 'from_tavern', 8, 11, '밖으로'),
    npcs: [
      folk('npc_tav_keeper', '주인장 바르도', 'folk_barkeep', 10, 3, null, { eventId: 'inn_liberne' }),
      folk('npc_tav_1', '취한 선원', 'folk_sailor', 5, 7, ['늪에는 마녀가 살아. 반짝이는 건 다 주워 가지. 내 금이빨도 가져갔어!', '왜 늪에 갔냐고? …금이빨이 반짝여서?'], { later: { hagDefeated: ['내 금이빨 봤어? 아니, 됐다. 새로 했어. 히.'] } }),
      folk('npc_tav_2', '여행 검사 유나', 'folk_ranger', 12, 8, ['시련의 탑에 다녀왔어. 다섯 층마다 무서운 게 나오더라. 십 층에서 짐 싸서 나왔지.', '탑은 오를수록 좋은 걸 줘. 욕심내다 쓰러지면 아무것도 못 들고 나오지만.'], {}),
      folk('npc_tav_3', '카드 치는 신사', 'folk_captain', 8, 8, null, { eventId: 'card_game' }),
    ],
    nodes: [search('sr_tav_shelf', 13, 2, '술병 선반', { item: 'it_tonic_power' }), search('sr_tav_barrel', 14, 9, '빈 술통', { gold: 77 }), eventNode('ev_tav_hearth', 3, 3, '벽난로', 'hearth_talk', { action: '둘러앉기' })],
  }),
  lib_warehouse: make('lib_warehouse', '부두 창고', 'Dockside Warehouse', 'dungeon', ware.done(), {
    ...indoor(9, 13), theme: 'ruins', portals: out('liberne_harbor', 'from_ware', 9, 13, '밖으로'),
    npcs: [
      folk('npc_ware_garret', '외눈의 가렛', 'bandit_scout', 9, 4, null, { eventId: 'garret_ware', requireFlag: 'garretMet', hideFlag: 'garretJoined' }),
      folk('npc_ware_kid1', '담요 두른 아이', 'folk_girl_green', 5, 6, ['외눈 아저씨가 여기 있으라고 했어. 따뜻하고 쥐도 안 나와.', '아저씨는 나쁜 사람 아니야. 자기 저녁도 우리 주는걸.'], { requireFlag: 'garretMet' }),
      folk('npc_ware_kid2', '기침하는 아이', 'folk_girl_red', 13, 6, ['콜록… 약 덕분에 많이 나았어.', S('잠깐 이마 좀 짚어 볼게요. …열은 내렸네요. 다행이다.')], { requireFlag: 'garretMet' }),
    ],
    nodes: [search('sr_ware_1', 2, 10, '쌓인 상자', { item: 'it_fire_bomb', qty: 2 }), search('sr_ware_2', 15, 4, '덮개 쓴 상자', { gold: 160 }), search('sr_ware_3', 12, 10, '빈 상자', { text: '담요와 나무 인형. 건드리지 말자.' })],
  }),
  lib_captain: make('lib_captain', '늙은 선장의 집', "Captain's House", 'hearth', capt.done(), {
    ...indoor(6, 9), portals: out('liberne_harbor', 'from_captain', 6, 9, '밖으로'),
    npcs: [folk('npc_captain', '은퇴한 선장 오스발트', 'folk_captain', 5, 5, ['여명호의 키는 내가 잡고 있었지. 열둘을 두고 나만 왔어.', '자네들은 다 같이 돌아오게. 한 명이라도 빠지면 이긴 게 아니야.'], { later: { valenDefeated: ['다 같이 돌아왔군. …됐네. 그거면 됐어.'] } })],
    nodes: [search('sr_capt_shelf', 2, 2, '항해 일지', { text: '"7일째. 안개 속에서 탑을 보았다. 호수에 있어야 할 탑이 바다에 떠 있었다."' }), search('sr_capt_anchor', 1, 7, '작은 닻', { item: 'eq_iron_bracer' }), search('sr_capt_shelf2', 3, 2, '서랍', { gold: 210 })],
  }),
  lib_lighthouse: make('lib_lighthouse', '별지기의 등대', "Stargazer's Lighthouse", 'hearth', light.done(), {
    ...indoor(5, 10), theme: 'ruins', portals: out('liberne_harbor', 'from_light', 5, 10, '밖으로'),
    npcs: [folk('npc_stargazer', '별지기 노인', 'folk_keeper', 5, 5, null, { eventId: 'stargazer' })],
    nodes: [search('sr_light_shelf', 2, 2, '별 그림', { text: '밤하늘 그림 아래에 작은 글씨가 있다. "배가 먼저 뜨고, 늑대가 그 뒤를 쫓고, 새벽에는 왕관만 남는다."' }), search('sr_light_pots', 9, 8, '모자 더미', { text: '아이들 모자가 일곱 개. 갈매기가 물어 온 모양이다.' }), search('sr_light_shelf2', 8, 2, '망원경 상자', { item: 'it_ether_high' })],
  }),
  lib_home: make('lib_home', '어부의 집', "Fisher's House", 'hearth', libHome.done(), {
    ...indoor(5, 8), portals: out('liberne_harbor', 'from_home', 5, 8, '밖으로'),
    npcs: [folk('npc_lib_wife', '기다리는 아내', 'folk_wife', 6, 6, ['그이는 호수로 낚시를 갔어요. 사흘이면 온댔는데 나흘째네요.', '호수 서쪽에서 붉은 털 늑대를 봤다는 말도 있고….'], { later: { alphaDefeated: ['그이가 돌아왔어요! 나무 위에서 사흘을 버텼다네요. 고맙습니다, 정말로.'] } })],
    nodes: [search('sr_home_pots', 8, 6, '젓갈 단지', { item: 'it_herb_high' }), search('sr_home_shelf', 7, 2, '찬장', { gold: 55 })],
  }),
};

export const TOWN_MAPS = { ...ELM_ROOMS, liberne_harbor: LIBERNE, ...LIB_ROOMS };
export { compileAsciiMap };
