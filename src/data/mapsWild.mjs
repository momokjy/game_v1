/** 갈래길: 은월 호수, 바람결 폐광(2층), 안개 늪, 잿빛 지하 묘역, 시련의 탑. */
import { paintMap } from './mapKit.mjs';
import { TALKS, chest, eventNode, folk, portal, search, talk } from './mapsTown.mjs';

const EMPTY = { npcs: [], chests: [], switches: [], nodes: [], symbols: [], triggers: [], portals: [] };
const make = (id, name, subtitle, bgm, compiled, data) => ({ id, name, subtitle, bgm, ...EMPTY, ...compiled, ...data });
/** 돌아다니는 적. route는 'x,y x,y' */
const roamer = (id, sprite, groupId, route, rest = {}) => {
  const patrol = route.split(' ').map((p) => {
    const [x, y] = p.split(',').map(Number);
    return { x, y };
  });
  return { id, enemySpriteId: sprite, groupId, x: patrol[0].x, y: patrol[0].y, patrol, sightRange: 4, ...rest };
};
const zone = (id, x, y, w, h, onceFlag, rest) => ({ id, x, y, w, h, onceFlag, ...rest });

const K = (text, emote) => ['카이엔', 'kaien', text, emote];
const S = (text, emote) => ['세리아', 'seria', text, emote];

// ===========================================================================
// 은월 호수
// ===========================================================================
const lake = paintMap(46, 36, 'T');
lake.blob(22, 17, 20, 15, '.', 0.1, 2).blob(23, 16, 12.5, 7.6, '~', 0.12, 5).blob(23, 14, 4.4, 2.7, '.', 0.06, 3);
lake.path([[21, 0], [21, 5], [9, 5], [6, 12], [6, 22], [12, 28], [22, 28], [22, 35]], 'p', 2).path([[22, 5], [34, 5], [39, 12], [38, 22], [32, 28], [23, 28]], 'p', 2);
lake.rect(23, 16, 2, 10, '=').path([[23, 25], [23, 28]], 'p', 2).rect(22, 13, 4, 3, '.');
lake.blob(5, 18, 3.4, 4, '.', 0.05, 9).blob(39, 8, 3.2, 3, '.', 0.05, 8).blob(33, 31, 4, 2.4, '.', 0.06, 6).path([[33, 28], [33, 31]], 'p');
lake.scatter(',', '.', 0.17, 14);
lake.put(23, 13, 'tower_gate', { solid: false }).put(22, 13, 'bush').put(25, 13, 'bush');
for (const [x, y] of [[11, 12], [10, 17], [12, 21], [35, 13], [36, 18], [34, 21], [20, 24], [27, 24], [37, 7], [41, 8], [38, 10]]) lake.put(x, y, 'reeds');
for (const [x, y] of [[4, 15], [3, 19], [7, 17], [14, 26], [30, 26], [16, 30], [27, 30], [9, 8], [31, 8]]) lake.put(x, y, 'rock');
lake.put(34, 31, 'campfire').put(31, 32, 'crate').put(14, 5, 'sign').put(14, 22, 'boat', { ground: 'water' });

const LAKE = make('moon_lake', '은월 호수', 'Moonsilver Lake', 'lake', lake.done(), {
  theme: 'road', grade: 'lake',
  ambient: [{ kind: 'fireflies', interval: 0.3 }, { kind: 'motes', interval: 0.5 }],
  spawns: { default: { x: 21, y: 2, dir: 'down' }, from_town: { x: 21, y: 2, dir: 'down' }, from_harbor: { x: 22, y: 33, dir: 'up' }, from_tower: { x: 23, y: 15, dir: 'down' } },
  portals: [
    portal('pt_lake_town', 21, 0, 'elmheart_town', 'from_lake', '엘름하트 마을로'), portal('pt_lake_town2', 22, 0, 'elmheart_town', 'from_lake', '엘름하트 마을로'),
    portal('pt_lake_harbor', 22, 35, 'liberne_harbor', 'from_lake', '항구 마을 리베른으로'), portal('pt_lake_harbor2', 23, 35, 'liberne_harbor', 'from_lake', '항구 마을 리베른으로'),
    portal('pt_lake_tower', 23, 13, 'trial_tower', 'default', '시련의 탑', { requiresFlag: 'starMapFound', blockedDialogueId: talk('dlg_tower_sealed', '닫힌 문', null, ['안개가 걷히자 탑의 문이 드러난다. 별자리 모양으로 파인 홈이 비어 있다.', '『별을 읽는 자만이 오를지니.』  …별자리에 밝은 사람을 찾아야겠다.']) }),
  ],
  npcs: [
    folk('npc_lake_fisher', '나무 위의 낚시꾼', 'folk_sailor', 11, 24, ['쉿! 아래에 붉은 갈기 있어요? 사흘째 나무에서 못 내려가고 있다고요!', '놈의 소굴은 호수 서쪽이에요. 무리를 먼저 떼어 놓지 않으면 덮칩니다!'], { hideFlag: 'alphaDefeated' }),
    { id: 'npc_mongle', name: '분홍 슬라임', spriteId: 'slime_pudding', x: 39, y: 8, dir: 'down', wanderRadius: 1, eventId: 'mongle_meet', hideFlag: 'mongleJoined' },
    folk('npc_lake_painter', '호수를 그리는 화가', 'folk_pilgrim', 18, 6, ['달은 하나인데 호수에는 둘이 떠요. 가만히 보면 하나가 조금 먼저 움직이죠.', '그 먼저 움직이는 쪽이 여왕이에요. 다리를 건널 거면 해가 있을 때… 아, 여긴 늘 밤이구나.'], { later: { lakeQueenDefeated: ['이제 달이 하나로 보여요. 조금 서운하지만, 그림은 완성했어요.'] } }),
  ],
  chests: [chest('chest_lake_1', 3, 17, 'eq_relic_storm', 1, 0), chest('chest_lake_2', 41, 9, 'it_ether_small', 2, 180), chest('chest_lake_3', 20, 14, 'mat_mana_shard', 3, 300), chest('chest_lake_4', 30, 31, 'it_feast', 1, 90)],
  nodes: [
    eventNode('ev_lake_camp', 34, 31, '모닥불', 'campfire', { action: '쉬어 가기', repeat: true }),
    eventNode('ev_lake_fish', 12, 22, '낚시 자리', 'fishing', { prop: 'sparkle', action: '낚시하기', repeat: true }),
    search('sr_lake_crate', 31, 32, '야영 상자', { item: 'it_herb_medium', qty: 2 }),
    { id: 'node_lake_flower', kind: 'herb', name: '달맞이꽃', x: 26, y: 5, itemId: 'it_panacea', qty: 2 },
    eventNode('ev_lake_shrine', 37, 24, '물에 잠긴 제단', 'old_shrine', { prop: 'grave', action: '살펴보기' }),
  ],
  symbols: [
    roamer('sym_lake_slime1', 'slime_moss', 'grp_lake_slimes', '13,5 18,5'), roamer('sym_lake_slime2', 'slime_azure', 'grp_lake_slimes', '30,5 35,6'),
    roamer('sym_lake_wolf1', 'wolf_frost', 'grp_lake_wolves', '6,13 6,20', { sightRange: 5 }), roamer('sym_lake_wolf2', 'wolf_frost', 'grp_lake_wolves', '38,16 38,21', { sightRange: 5 }),
    roamer('sym_lake_alpha', 'wolf_alpha', 'grp_lake_alpha', '4,18 4,20', { respawn: false, sightRange: 3 }),
    roamer('sym_lake_gold', 'slime_gold', 'grp_road_gold', '16,28 20,28', { chance: 0.3 }),
  ],
  triggers: [
    zone('trg_lake_queen', 23, 17, 2, 2, 'lakeQueenDefeated', {
      dialogueId: talk('dlg_lake_queen', '호수의 여왕 멜루네', 'lake_queen', [S('물 위에… 달이 두 개예요.', '!'), '달은 하나뿐이란다. 나머지 하나는 내가 먹는 중이거든.', K('비켜 줘. 섬으로 가야 해.'), '섬? 탑? 아아, 모두 그리로 가지. 아무도 나를 보러 오지는 않아.', '…그러니 놀아 주렴. 달이 질 때까지.']),
      battleGroupId: 'grp_lake_queen', afterDialogueId: talk('dlg_lake_queen_after', '호수의 여왕 멜루네', 'lake_queen', ['…재미있었다. 이백 년 만에.', '달은 돌려주마. 대신 가끔, 다리 위에서 물을 내려다보아 주렴.', K('약속할게.'), ['세리아', 'seria', '호수가… 이렇게 맑았군요. 별이 전부 비쳐요.']]),
    }),
  ],
});

// ===========================================================================
// 바람결 폐광 1층
// ===========================================================================
const mine = paintMap(38, 32, 'U');
mine.blob(18, 25, 6, 3, ':', 0.12, 3).blob(7, 21, 4.6, 4, ':', 0.14, 4).blob(30, 22, 5, 3.8, ':', 0.12, 5).blob(18, 14, 7.5, 3.4, ':', 0.12, 6).blob(7, 8, 4.6, 3.4, ':', 0.14, 7).blob(30, 8, 5, 3.4, ':', 0.12, 8).blob(18, 4, 4, 2.2, ':', 0.05, 9);
mine.path([[18, 31], [18, 25]], ':', 2).path([[18, 25], [7, 22]], ':', 2).path([[19, 25], [30, 23]], ':', 2).path([[18, 22], [18, 14]], ':', 2).path([[12, 14], [7, 14], [7, 9]], ':', 2).path([[24, 14], [30, 14], [30, 9]], ':', 2).path([[18, 11], [18, 5]], ':').path([[30, 18], [30, 14]], ':', 1);
mine.rect(17, 8, 3, 1, 'U').set(18, 8, ':').put(18, 8, 'gate_closed');
mine.put(4, 20, 'crystal').put(9, 23, 'crystal').put(5, 24, 'crystal').put(10, 19, 'stalagmite').put(14, 24, 'stalagmite').put(23, 26, 'stalagmite').put(12, 13, 'stalagmite').put(24, 15, 'stalagmite').put(27, 6, 'stalagmite').put(33, 10, 'stalagmite');
mine.put(28, 21, 'campfire').put(33, 21, 'crate').put(33, 23, 'barrel').put(16, 12, 'cart').put(21, 16, 'cart').put(16, 27, 'crate').put(20, 27, 'barrel').put(18, 3, 'ladder', { solid: false }).put(21, 4, 'crystal').put(15, 4, 'crystal');

const MINE1 = make('old_mine', '바람결 폐광', 'Abandoned Windwhisper Mine', 'mine', mine.done(), {
  theme: 'ruins', grade: 'mine', ambient: [{ kind: 'motes', interval: 0.4 }, { kind: 'embers', interval: 1.1 }],
  flagTiles: [{ flag: 'mineDoorOpen', tiles: [{ x: 18, y: 8, decor: 'gate_open', solid: false }] }],
  spawns: { default: { x: 18, y: 30, dir: 'up' }, from_road: { x: 18, y: 30, dir: 'up' }, from_deep: { x: 18, y: 4, dir: 'down' } },
  portals: [portal('pt_mine_road', 18, 31, 'windwhisper_road', 'from_mine', '바람결 가도로'), portal('pt_mine_road2', 19, 31, 'windwhisper_road', 'from_mine', '바람결 가도로'), portal('pt_mine_deep', 18, 3, 'old_mine_deep', 'default', '폐광 깊은 곳으로')],
  chests: [chest('chest_mine_1', 3, 8, 'eq_chainmail', 1, 0), chest('chest_mine_2', 10, 21, 'mat_iron_ore', 4, 150), chest('chest_mine_3', 34, 24, 'it_thunder_bomb', 2, 120)],
  nodes: [
    eventNode('ev_mine_door', 18, 9, '잠긴 안쪽 문', 'mine_door', { action: '문 살펴보기', hideFlag: 'mineDoorOpen' }),
    eventNode('ev_ore_1', 5, 6, '붉은 광맥', 'ore_dig', { prop: 'ore_vein', action: '캐내기', repeat: true }), eventNode('ev_ore_2', 9, 9, '붉은 광맥', 'ore_dig', { prop: 'ore_vein', action: '캐내기', repeat: true }),
    eventNode('ev_ore_3', 33, 20, '붉은 광맥', 'ore_dig', { prop: 'ore_vein', action: '캐내기', repeat: true }),
    eventNode('ev_mimic_1', 32, 7, '낡은 보물상자', 'mimic_chest', { prop: 'chest', action: '열기' }),
    eventNode('ev_mine_camp', 28, 21, '고블린의 모닥불', 'campfire', { action: '쉬어 가기', repeat: true }),
    eventNode('ev_mine_song', 16, 12, '바람에 날린 종이', 'song_sheet', { action: '주워 보기', requireFlag: 'ravenJoined' }),
    search('sr_mine_crate', 16, 27, '곡괭이 상자', { item: 'mat_iron_ore', qty: 2 }), search('sr_mine_barrel', 20, 27, '물통', { gold: 70 }), search('sr_mine_cart', 21, 16, '멈춘 광차', { item: 'it_fire_bomb', qty: 2 }),
    search('sr_mine_crate2', 33, 21, '고블린의 상자', { item: 'it_tonic_power' }),
    { id: 'node_mine_sign', kind: 'tablet', name: '교대 근무표', x: 20, y: 12, dialogueId: talk('dlg_mine_sign', '교대 근무표', null, ['"마지막 교대: 파수 골렘 1대. 임무: 남은 사람이 없는지 확인할 것. 확인될 때까지 아무도 들이지 말 것."', '날짜는 서른 해 전에 멈춰 있다. 확인하러 온 사람은 없었던 모양이다.']) },
  ],
  symbols: [
    roamer('sym_mine_gob1', 'goblin_miner', 'grp_mine_goblins', '14,25 22,25'), roamer('sym_mine_gob2', 'goblin_miner', 'grp_mine_goblins', '28,23 32,22'),
    roamer('sym_mine_ember', 'slime_ember', 'grp_mine_embers', '13,14 22,14'), roamer('sym_mine_shaman', 'goblin_shaman', 'grp_mine_crystals', '6,20 8,22'), roamer('sym_mine_ember2', 'slime_ember', 'grp_mine_embers', '28,9 32,9'),
  ],
});

// 바람결 폐광 2층
const deep = paintMap(34, 30, 'U');
deep.blob(6, 5, 4, 3, ':', 0.08, 2).blob(17, 8, 6, 3.4, ':', 0.14, 3).blob(28, 7, 3.6, 3, ':', 0.1, 4).blob(6, 17, 4, 3.6, ':', 0.12, 5).blob(19, 20, 9.5, 5.4, ':', 0.08, 6).blob(19, 27, 3, 1.4, ':', 0.02, 7);
deep.path([[6, 5], [17, 8], [28, 7]], ':', 2).path([[6, 6], [6, 17]], ':', 2).path([[6, 17], [12, 19]], ':', 2).path([[17, 9], [17, 16]], ':', 2).path([[19, 24], [19, 27]], ':', 2);
for (const [x, y] of [[4, 18], [8, 15], [13, 7], [21, 10], [30, 6], [11, 17], [27, 18], [12, 23], [27, 23], [17, 27], [21, 27]]) deep.put(x, y, 'crystal');
for (const [x, y] of [[15, 10], [20, 6], [4, 15], [14, 16], [24, 16], [16, 24], [23, 24]]) deep.put(x, y, 'stalagmite');
deep.put(5, 3, 'ladder', { solid: false }).put(21, 8, 'cart').put(4, 5, 'crate');
const MINE2 = make('old_mine_deep', '바람결 폐광: 수정 공동', 'Crystal Hollow', 'mine', deep.done(), {
  theme: 'ruins', grade: 'mine', ambient: [{ kind: 'motes', interval: 0.25 }, { kind: 'pollen', interval: 1.2 }],
  spawns: { default: { x: 5, y: 4, dir: 'down' } },
  portals: [portal('pt_deep_up', 5, 3, 'old_mine', 'from_deep', '위층으로')],
  chests: [chest('chest_deep_1', 30, 8, 'eq_forge_hammer', 1, 200), chest('chest_deep_2', 19, 28, 'mat_star_ore', 2, 600), chest('chest_deep_3', 3, 17, 'it_revive_leaf', 2, 160)],
  nodes: [
    eventNode('ev_ore_4', 27, 5, '빛나는 광맥', 'ore_dig', { prop: 'ore_vein', action: '캐내기', repeat: true, rich: true }), eventNode('ev_ore_5', 8, 19, '빛나는 광맥', 'ore_dig', { prop: 'ore_vein', action: '캐내기', repeat: true, rich: true }),
    search('sr_deep_crate', 4, 5, '마지막 도시락', { text: '"여보, 오늘도 무사히." 쪽지는 바랬지만 글씨는 또렷하다.' }), search('sr_deep_cart', 21, 8, '뒤집힌 광차', { item: 'mat_mana_shard', qty: 2 }),
    eventNode('ev_deep_spring', 14, 5, '차오르는 샘', 'cursed_spring', { prop: 'sparkle', action: '들여다보기' }),
  ],
  symbols: [roamer('sym_deep_1', 'crystal_shard', 'grp_mine_crystals', '15,8 20,8'), roamer('sym_deep_2', 'goblin_miner', 'grp_mine_goblins', '6,13 7,17')],
  triggers: [
    zone('trg_mine_golem', 13, 18, 13, 5, 'golemDefeated', {
      dialogueId: talk('dlg_mine_golem', '파수 골렘', 'mine_golem', ['출입… 금지. 위험… 구역.', K('움직인다! 바위가 아니라 골렘이야!', '!'), '남은… 인원… 확인 불가. 마지막 교대… 종료… 불가.', S('이 아이는 아직도 명령을 지키고 있는 거예요…. 멈춰 줘야 해요.')]),
      battleGroupId: 'grp_mine_golem', afterDialogueId: talk('dlg_mine_golem_after', '파수 골렘', 'mine_golem', ['남은 인원… 확인 요청….', K('아무도 없어. 다들 집에 돌아갔어. 네가 전부 내보냈잖아.'), '…확인. 전원… 귀가. 교대… 종료.', S('고생 많았어요. 이제 쉬어도 돼요.'), '…좋은… 밤….']),
    }),
  ],
});

// ===========================================================================
// 안개 늪
// ===========================================================================
const swamp = paintMap(42, 32, 'T');
swamp.blob(21, 16, 18.5, 13, '.', 0.12, 3).blob(31, 9, 4.5, 2.6, '~', 0.16, 4).blob(29, 22, 5.5, 3, '~', 0.16, 5).blob(18, 12, 4.6, 3.2, '~', 0.16, 6).blob(16, 22, 5, 2.6, '~', 0.16, 7).blob(8, 13, 2.4, 4.6, '~', 0.14, 8);
swamp.path([[41, 15], [33, 15], [25, 16], [25, 8], [12, 7], [5, 7]], 'p').path([[25, 16], [22, 18], [10, 18]], 'p').path([[33, 15], [35, 25], [22, 27], [10, 26]], 'p').path([[10, 18], [10, 26]], 'p', 1);
swamp.path([[25, 8], [25, 11]], 'p').rect(17, 9, 2, 7, '=').path([[17, 8], [17, 9]], 'p', 2).path([[17, 16], [17, 18]], 'p', 2).rect(28, 19, 2, 7, '=').path([[28, 15], [28, 19]], 'p', 2).path([[28, 25], [28, 27]], 'p', 2);
swamp.rect(22, 11, 3, 3, ':').rect(26, 10, 2, 1, '.').rect(33, 24, 2, 1, '.').rect(33, 26, 3, 2, '.').rect(28, 12, 1, 3, '.');
// 마녀의 오두막 둘레는 가시덩굴로 막혀 있다
swamp.rect(3, 3, 8, 9, 'T').rect(4, 6, 6, 4, '.').path([[4, 7], [9, 7]], 'p').set(10, 7, 'p');
swamp.put(10, 7, 'vine_barrier').house(4, 4, 5, '2', { depth: 1, open: false });
swamp.scatter(',', '.', 0.08, 15).strew('mushroom', '.', 0.05, 21).strew('reeds', '.', 0.06, 22);
for (const [x, y, w, h] of [[4, 6, 6, 4], [22, 10, 6, 4], [32, 24, 5, 4], [20, 17, 6, 3], [34, 13, 6, 4], [11, 23, 4, 4], [33, 23, 4, 4], [11, 5, 4, 5], [23, 11, 5, 3]]) swamp.clear(x, y, w, h);
swamp.put(22, 19, 'campfire').put(38, 13, 'sign').put(4, 9, 'grave').put(8, 9, 'pots');
const SWAMP = make('mist_swamp', '안개 늪', 'Mistveil Swamp', 'swamp', swamp.done(), {
  theme: 'woods', grade: 'swamp', ambient: [{ kind: 'fireflies', interval: 0.6 }, { kind: 'leaves', interval: 0.8 }],
  spawns: { default: { x: 40, y: 15, dir: 'left' }, from_woods: { x: 40, y: 15, dir: 'left' } },
  portals: [portal('pt_swamp_woods', 41, 15, 'sylphid_woods', 'from_swamp', '실피드 숲으로')],
  flagTiles: [{ flag: 'swampLanternsLit', tiles: [{ x: 10, y: 7, decor: null, solid: false }] }],
  puzzles: {
    swamp_lanterns: {
      solvedFlag: 'swampLanternsLit', label: '등불', wrong: '등불이 일제히 꺼졌다. 순서가 틀린 모양이다. (길가의 묘비를 읽어 보자)',
      dialogueId: talk('dlg_swamp_lanterns', '세리아', 'seria', ['세 등불이 나란히 빛나요. 안개가… 길을 비켜 주고 있어요.', K('북서쪽 덩굴이 걷혔어. 누군가 사는 집이 보인다.'), '이 늪에서 사는 사람이라면… 조심해요, 우리.']),
    },
  },
  npcs: [{ id: 'npc_lupo', name: '떠돌이 상인 루포', spriteId: 'folk_lupo', x: 23, y: 12, dir: 'down', shopType: 'wanderer', dialogueId: talk('dlg_npc_lupo', '떠돌이 상인 루포', 'folk_lupo', ['이런 데서 손님을 다 만나네! 길을 잃은 건 아니고? 나는 늘 잃어버려. 그래야 안 가 본 데를 가거든.', '마을에는 없는 것만 골라 왔어. 구경해, 구경은 공짜야. 만지는 것도 공짜. 떨어뜨리면 유료.', { shop: 'wanderer' }]) }],
  chests: [chest('chest_swamp_1', 34, 24, 'eq_antidote_charm', 1, 0), chest('chest_swamp_2', 12, 25, 'it_elixir', 1, 0), chest('chest_swamp_3', 27, 10, 'mat_mana_shard', 2, 260), chest('chest_swamp_4', 5, 9, 'eq_shadow_garb', 1, 0)],
  switches: [
    { id: 'sw_lantern_1', name: '이끼 낀 등불', x: 36, y: 22, puzzleGroup: 'swamp_lanterns', puzzleOrder: 3, tone: 'dusk' },
    { id: 'sw_lantern_2', name: '금이 간 등불', x: 14, y: 19, puzzleGroup: 'swamp_lanterns', puzzleOrder: 1, tone: 'dawn' },
    { id: 'sw_lantern_3', name: '기울어진 등불', x: 23, y: 25, puzzleGroup: 'swamp_lanterns', puzzleOrder: 2, tone: 'noon' },
  ],
  nodes: [
    eventNode('ev_swamp_camp', 22, 19, '꺼져 가는 모닥불', 'campfire', { action: '쉬어 가기', repeat: true }),
    { id: 'node_swamp_grave', kind: 'tablet', spriteId: 'tablet_node', name: '길잡이의 묘비', x: 36, y: 14, dialogueId: talk('dlg_swamp_grave', '길잡이의 묘비', null, ['"처음에는 금이 갔다. 그래도 걸었다.  다음에는 몸이 기울었다. 그래도 걸었다.  끝내 이끼가 덮였다.  — 여기 길잡이가 잠들다"', '금, 기울어짐, 이끼…. 등불의 생김새를 떠올려 보자.']) },
    eventNode('ev_swamp_spring', 12, 6, '거품 이는 웅덩이', 'cursed_spring', { prop: 'sparkle', action: '들여다보기' }),
    eventNode('ev_swamp_shrine', 34, 27, '기울어진 제단', 'old_shrine', { prop: 'grave', action: '살펴보기' }),
    search('sr_hag_pots', 8, 9, '마녀의 단지', { item: 'it_panacea', qty: 3 }),
  ],
  symbols: [
    roamer('sym_swamp_1', 'treant_bog', 'grp_swamp_bog', '30,15 34,15'), roamer('sym_swamp_2', 'wolf_frost', 'grp_swamp_wisps', '12,18 19,18', { sightRange: 5 }), roamer('sym_swamp_3', 'treant_bog', 'grp_swamp_bog', '24,25 31,25'),
    roamer('sym_swamp_4', 'slime_moss', 'grp_swamp_wisps', '13,7 20,7'), roamer('sym_swamp_gold', 'slime_gold', 'grp_road_gold', '10,22 10,25', { chance: 0.25 }),
  ],
  triggers: [
    zone('trg_swamp_hag', 5, 6, 4, 3, 'hagDefeated', {
      dialogueId: talk('dlg_swamp_hag', '마녀 그리멜다', 'swamp_hag', ['내 등불을 켠 게 너희로구나. 반짝이는 손등이 여럿이로구나….', '그 성흔, 예쁘구나. 벽에 걸어 두면 겨울밤이 심심하지 않겠어.', K('거절하겠어.'), '호호, 다들 그렇게 말했지. 저 벽에 걸린 것들의 주인도.']),
      battleGroupId: 'grp_swamp_hag', afterDialogueId: talk('dlg_swamp_hag_after', '마녀 그리멜다', 'swamp_hag', ['아까워라… 아까워라…. 다 내 것인데….', S('안개로 흩어졌어요. 벽에 걸린 물건들은… 전부 잃어버린 사람들의 것이네요.'), K('로켓이 하나 있어. 뚜껑 안에 아이 둘이 그려져 있군.')]), winItems: ['key_old_locket'],
    }),
  ],
});

// ===========================================================================
// 잿빛 지하 묘역
// ===========================================================================
const crypt = paintMap(38, 36, 'U');
crypt.rect(14, 2, 9, 6, 'r').rect(17, 8, 3, 4, 'r').rect(5, 12, 27, 3, 'r').rect(3, 15, 9, 8, 'r').rect(26, 15, 9, 8, 'r').rect(15, 15, 7, 7, 'r').rect(17, 22, 3, 3, 'r').rect(11, 25, 15, 8, 'r').rect(17, 12, 3, 13, 'B').rect(14, 27, 9, 5, 'B').rect(3, 25, 5, 4, 'r').path([[5, 23], [5, 25]], 'r').rect(30, 25, 5, 4, 'r').path([[32, 23], [32, 25]], 'r');
for (const [x, y] of [[15, 3], [21, 3], [15, 6], [21, 6], [12, 26], [24, 26], [12, 31], [24, 31]]) crypt.put(x, y, 'pillar');
for (const [x, y] of [[4, 16], [4, 19], [7, 16], [7, 19], [10, 16], [10, 19], [27, 16], [27, 19], [30, 16], [30, 19], [33, 16], [33, 19]]) crypt.put(x, y, 'grave');
for (const [x, y] of [[16, 16], [20, 16], [13, 28], [23, 28]]) crypt.put(x, y, 'brazier');
crypt.put(18, 2, 'crypt_stairs', { solid: false }).put(18, 22, 'rune_door').put(17, 22, 'rune_door').put(19, 22, 'rune_door').put(18, 30, 'altar');
const CRYPT = make('ashen_crypt', '잿빛 지하 묘역', 'Ashen Royal Crypt', 'crypt', crypt.done(), {
  theme: 'ruins', grade: 'crypt', ambient: [{ kind: 'ash', interval: 0.35 }, { kind: 'petals', interval: 2.4 }],
  spawns: { default: { x: 18, y: 4, dir: 'down' }, from_ruins: { x: 18, y: 4, dir: 'down' } },
  portals: [portal('pt_crypt_ruins', 18, 2, 'ashen_ruins', 'from_crypt', '잿빛 고대 유적으로')],
  flagTiles: [{ flag: 'cryptRunesSolved', tiles: [17, 18, 19].map((x) => ({ x, y: 22, decor: 'gate_open', solid: false })) }],
  puzzles: {
    crypt_runes: {
      solvedFlag: 'cryptRunesSolved', label: '룬', wrong: '차가운 바람이 불어 룬이 모두 꺼졌다. (왕의 시를 다시 읽어 보자)',
      dialogueId: talk('dlg_crypt_runes', '레이븐', 'raven', ['열렸다. …들어오라는 소리인지, 나가지 말라는 소리인지 모르겠네.', S('안쪽에서 찬 바람이 불어요. 다들 옷깃 여며요.')]),
    },
  },
  chests: [chest('chest_crypt_1', 4, 27, 'eq_relic_phoenix', 1, 0), chest('chest_crypt_2', 33, 27, 'it_elixir', 1, 400), chest('chest_crypt_3', 18, 32, 'mat_star_ore', 3, 900)],
  switches: [
    { id: 'sw_rune_spring', name: '새싹이 새겨진 룬', x: 6, y: 21, puzzleGroup: 'crypt_runes', puzzleOrder: 4, tone: 'dawn' },
    { id: 'sw_rune_summer', name: '태양이 새겨진 룬', x: 31, y: 21, puzzleGroup: 'crypt_runes', puzzleOrder: 1, tone: 'noon' },
    { id: 'sw_rune_autumn', name: '낙엽이 새겨진 룬', x: 9, y: 21, puzzleGroup: 'crypt_runes', puzzleOrder: 2, tone: 'noon' },
    { id: 'sw_rune_winter', name: '눈꽃이 새겨진 룬', x: 28, y: 21, puzzleGroup: 'crypt_runes', puzzleOrder: 3, tone: 'dusk' },
  ],
  nodes: [
    { id: 'node_crypt_poem', kind: 'tablet', name: '왕의 시', x: 18, y: 17, dialogueId: talk('dlg_crypt_poem', '왕의 시', null, ['"해가 높을 때 왕관을 쓰고 / 잎이 질 때 전쟁에 나가 / 눈 속에 누웠으나 / 새싹이 돋거든 깨워 다오."', '계절이 흘러간 순서대로 룬을 깨우라는 뜻일까.']) },
    eventNode('ev_coffin_1', 4, 22, '금이 간 석관', 'coffin', { prop: 'grave', action: '열어 보기' }), eventNode('ev_coffin_2', 33, 22, '이름 없는 석관', 'coffin', { prop: 'grave', action: '열어 보기' }),
    eventNode('ev_mimic_2', 30, 27, '왕실의 보물상자', 'mimic_chest', { prop: 'chest', action: '열기' }),
    eventNode('ev_crypt_spring', 7, 27, '얼지 않은 샘', 'cursed_spring', { prop: 'sparkle', action: '들여다보기' }),
  ],
  symbols: [
    roamer('sym_crypt_1', 'skeleton_frost', 'grp_crypt_guard', '8,13 15,13', { sightRange: 5 }), roamer('sym_crypt_2', 'skeleton_frost', 'grp_crypt_guard', '22,13 30,13', { sightRange: 5 }),
    roamer('sym_crypt_3', 'gargoyle_obsidian', 'grp_crypt_wings', '5,18 9,18'), roamer('sym_crypt_4', 'gargoyle_obsidian', 'grp_crypt_wings', '28,18 32,18'),
  ],
  triggers: [
    zone('trg_crypt_king', 14, 26, 9, 2, 'cryptKingDefeated', {
      dialogueId: talk('dlg_crypt_king', '잿빛 왕 오르덴', 'skeleton_king', ['…문이 열렸군. 봄이 왔느냐.', K('아니. 아직 겨울이야. 당신이 만든 겨울.'), '짐이 잠들면 백성이 언다 하였다. 그래서 짐은 잠들지 않았다.', S('전하, 백성은 이제 여기 없어요. 저 위에서, 아이들이 자라고 있어요.'), '…거짓을 고하는 혀가 몇이었는지 아느냐. 그대의 말이 참이라면, 칼로 증명하라.']),
      battleGroupId: 'grp_crypt_king', afterDialogueId: talk('dlg_crypt_king_after', '잿빛 왕 오르덴', 'skeleton_king', ['이 온기는… 그대들의 것이냐, 바깥의 것이냐.', K('둘 다야. 위에는 해가 떠 있어.'), '그렇다면… 짐의 겨울은 끝났구나.', '고맙다, 이름 모를 기사여. 부디 짐보다 일찍 잠들고, 짐보다 늦게 일어나라.']),
    }),
  ],
});

// ===========================================================================
// 시련의 탑
// ===========================================================================
const tower = paintMap(19, 18, 'X');
tower.blob(9, 8, 7.2, 6, 'a', 0.02, 1).rect(8, 12, 3, 5, 'a').rect(8, 4, 3, 13, 'B').set(9, 17, 'a');
for (const [x, y] of [[4, 5], [14, 5], [4, 11], [14, 11]]) tower.put(x, y, 'brazier');
for (const [x, y] of [[6, 3], [12, 3]]) tower.put(x, y, 'pillar');
tower.put(9, 5, 'altar');
const TOWER = make('trial_tower', '시련의 탑', 'Tower of Trials', 'tower', tower.done(), {
  theme: 'sanctum', grade: 'tower', ambient: [{ kind: 'motes', interval: 0.15 }, { kind: 'fireflies', interval: 0.5 }],
  spawns: { default: { x: 9, y: 15, dir: 'up' } },
  portals: [portal('pt_tower_out', 9, 17, 'moon_lake', 'from_tower', '호수로')],
  npcs: [
    { id: 'statue_tower', name: '별빛의 여신상', spriteId: 'statue_goddess', x: 4, y: 8, dir: 'down', isHealStatue: true, dialogueId: 'dlg_heal_statue' },
    { id: 'npc_tower_lupo', name: '떠돌이 상인 루포', spriteId: 'folk_lupo', x: 14, y: 8, dir: 'left', shopType: 'wanderer', dialogueId: talk('dlg_tower_lupo', '떠돌이 상인 루포', 'folk_lupo', ['어라, 여기서도 손님을 만나네? 길을 잃었다니까. 계단을 내려갔는데 올라와 있더라고.', '위층에서 주운 것도 팔아. 주인은… 안 물어보는 게 좋겠지?', { shop: 'wanderer' }]) },
  ],
  nodes: [
    eventNode('ev_tower_altar', 9, 5, '별의 제단', 'tower_altar', { action: '도전하기', repeat: true }),
    { id: 'node_tower_stele', kind: 'tablet', name: '도전자의 비석', x: 12, y: 13, dialogueId: talk('dlg_tower_stele', '도전자의 비석', null, ['"오르는 자여, 탑은 그대의 깊이만큼만 높다. 한 층을 이길 때마다 멈출지 오를지 스스로 정하라."', '"다섯 층마다 수문장이 선다. 쓰러지면 모은 것은 사라지되, 배운 것은 남는다."']) },
  ],
});

/** 이 파일과 mapsTown.mjs의 대사를 모두 담은 묶음 */
export const MAP_TALKS = TALKS;

export const WILD_MAPS = { moon_lake: LAKE, old_mine: MINE1, old_mine_deep: MINE2, mist_swamp: SWAMP, ashen_crypt: CRYPT, trial_tower: TOWER };
