// Guild quest definitions for 《홍연의 성흔: 에스텔리아 연대기》
//
// where: 길 안내가 가리킬 곳. 앞에서부터 until 표시가 아직 서지 않은 첫 단계를 쓴다.
//   maps     해결할 수 있는 지도들. 지금 있는 곳, 아니면 출구를 덜 지나는 곳을 고른다
//   hunt     그 적이 든 무리(지도 위 몬스터)   nodes  조사 지점(다 쓴 곳은 건너뛴다)
//   trigger  보스가 기다리는 자리. 자동 이동은 그 앞에서 멈춘다
//   rest     다시 쓸 수 있는 지점이 쉬어야 하는 싸움 수   waitText  모두 쉬는 중일 때 문구
//   keep     한 번 조사해도 계속 가리킨다
//   untilRead 그 비석을 읽으면 이 단계를 건너뛴다(퍼즐의 실마리). 다음 단계는 아직 켜지 않은 장치를 가리킨다

export const QUESTS = Object.freeze({
  q_slime_hunt: {
    id: 'q_slime_hunt',
    title: '바람결 가도의 슬라임 토벌',
    giverNpcId: 'npc_guild_greg',
    client: '경비대원 마르코',
    recommendedLevel: 1,
    type: 'kill',
    targetId: 'slime_azure',
    requiredCount: 3,
    rewardGold: 180,
    rewardXp: 80,
    rewardItems: [{ itemId: 'it_herb_medium', qty: 2 }],
    where: [{ maps: ['windwhisper_road', 'moon_lake'], hunt: 'slime_azure', text: '바람결 가도의 푸른 슬라임을 잡자' }],
    desc: '바람결 가도에 출몰하는 푸른 슬라임 3마리를 처치하고 길드장 그레그에게 보고하자.',
  },

  q_herb_gather: {
    id: 'q_herb_gather',
    title: '달빛약초 채집 의뢰',
    giverNpcId: 'npc_guild_greg',
    client: '도구상 마리나',
    recommendedLevel: 2,
    type: 'collect',
    targetId: 'key_moon_herb',
    requiredCount: 2,
    rewardGold: 220,
    rewardXp: 110,
    rewardItems: [{ itemId: 'it_ether_small', qty: 3 }],
    where: [{ maps: ['windwhisper_road'], nodes: ['node_herb_1', 'node_herb_2'], text: '바람결 가도 강가에서 달빛약초를 캐자' }],
    desc: '바람결 가도 강가에서 자라는 달빛약초 2송이를 채집해 길드에 전달하자.',
  },

  q_lost_lockbox: {
    id: 'q_lost_lockbox',
    title: '실피드 숲의 분실된 보물함',
    giverNpcId: 'npc_guild_greg',
    client: '엘름하트 상단',
    recommendedLevel: 4,
    type: 'collect',
    targetId: 'key_merchant_lockbox',
    requiredCount: 1,
    rewardGold: 420,
    rewardXp: 190,
    rewardItems: [{ itemId: 'eq_power_crest', qty: 1 }],
    where: [{ maps: ['sylphid_woods'], nodes: ['node_lockbox'], text: '실피드 숲 동쪽 공터에서 보물함을 찾자' }],
    desc: '실피드 정령의 숲 동쪽 공터에 떨어진 상단의 보물함을 회수해 오자.',
  },

  q_ancient_tablets: {
    id: 'q_ancient_tablets',
    title: '잿빛 유적의 고대 비문 조사',
    giverNpcId: 'npc_guild_greg',
    client: '성당 사제 알렌',
    recommendedLevel: 7,
    type: 'interact',
    targetIds: ['node_tablet_1', 'node_tablet_2', 'node_tablet_3'],
    requiredCount: 3,
    rewardGold: 650,
    rewardXp: 350,
    rewardItems: [{ itemId: 'eq_crimson_pendant', qty: 1 }],
    where: [{ maps: ['ashen_ruins'], nodes: ['node_tablet_1', 'node_tablet_2', 'node_tablet_3'], text: '잿빛 유적에 흩어진 고대 비문을 읽자' }],
    desc: '잿빛 고대 유적에 흩어진 고대 비문 3기를 모두 조사해 성흔의 기록을 해독하자.',
  },

  // =======================================================================
  // v9 의뢰. requires 표시가 켜지면 게시판에 붙는다.
  //   collect + live  가방에 든 수를 그대로 센다 (팔거나 쓰면 줄어든다)
  //   flag            이미 해낸 일이면 맡자마자 보고할 수 있다
  //   tower           시련의 탑에서 오른 가장 높은 층
  // =======================================================================
  q_wolf_hides: {
    id: 'q_wolf_hides', title: '겨울 외투가 모자라요', giverNpcId: 'npc_guild_greg', client: '빵집 주인 소피', recommendedLevel: 4, requires: 'ravenJoined',
    type: 'collect', live: true, targetId: 'mat_beast_hide', requiredCount: 4,
    rewardGold: 260, rewardXp: 130, rewardItems: [{ itemId: 'eq_swift_anklet', qty: 1 }],
    where: [{ maps: ['moon_lake', 'windwhisper_road'], hunt: ['wolf_frost', 'wolf_wild'], text: '늑대를 잡아 질긴 가죽을 모으자' }],
    desc: '올겨울은 유난히 길 거라고 한다. 은월 호수의 늑대에게서 질긴 가죽 4장을 모아 오자. 남는 털은 화덕 앞 고양이 몫이다.',
  },
  q_goblin_miners: {
    id: 'q_goblin_miners', title: '밤마다 울리는 곡괭이', giverNpcId: 'npc_guild_greg', client: '장로 하워드', recommendedLevel: 4, requires: 'ravenJoined',
    type: 'kill', targetId: 'goblin_miner', requiredCount: 5,
    rewardGold: 320, rewardXp: 160, rewardItems: [{ itemId: 'it_thunder_bomb', qty: 3 }],
    where: [{ maps: ['old_mine', 'old_mine_deep'], hunt: 'goblin_miner', text: '폐광의 고블린 광부를 몰아내자' }],
    desc: '문 닫은 지 서른 해 된 폐광에서 밤마다 곡괭이 소리가 들린다. 고블린 광부 5마리를 몰아내고 마을이 잠들 수 있게 해 주자.',
  },
  q_iron_ore: {
    id: 'q_iron_ore', title: '토비의 첫 작품', giverNpcId: 'npc_guild_greg', client: '견습 대장장이 토비', recommendedLevel: 4, requires: 'mineKeyGiven',
    type: 'collect', live: true, targetId: 'mat_iron_ore', requiredCount: 6,
    rewardGold: 280, rewardXp: 140, rewardItems: [{ itemId: 'eq_clear_orb', qty: 1 }],
    where: [{ maps: ['old_mine', 'old_mine_deep'], nodes: ['ev_ore_1', 'ev_ore_2', 'ev_ore_3', 'ev_ore_4', 'ev_ore_5'], rest: 4, text: '폐광의 광맥에서 철광석을 캐자', waitText: '방금 캔 광맥이다. 싸움 몇 번 뒤에 다시 캐자' }],
    desc: '스승 몰래 처음으로 제 검을 벼려 보려는 토비에게 철광석 6개가 필요하다. 폐광의 벽을 캐거나 고블린 광부에게서 얻을 수 있다.',
  },
  q_gold_slime: {
    id: 'q_gold_slime', title: '반짝이는 소문', giverNpcId: 'npc_guild_greg', client: '떠돌이 상인 루포', recommendedLevel: 5, requires: 'ravenJoined',
    type: 'kill', targetId: 'slime_gold', requiredCount: 1,
    rewardGold: 500, rewardXp: 220, rewardItems: [{ itemId: 'eq_treasure_compass', qty: 1 }],
    where: [{ maps: ['windwhisper_road', 'moon_lake', 'mist_swamp'], hunt: 'slime_gold', text: '반짝이는 황금 슬라임을 찾자' }],
    desc: '바람결 가도 서쪽 풀밭에 이따금 황금 슬라임이 나타난다. 겁이 많아 두 번 움직이면 달아나니, 차례를 앞당겨 단번에 잡아야 한다.',
  },
  q_red_mane: {
    id: 'q_red_mane', title: '붉은 갈기를 쫓아', giverNpcId: 'npc_guild_greg', client: '활을 내려놓은 사냥꾼', recommendedLevel: 6, requires: 'ravenJoined',
    type: 'flag', flag: 'alphaDefeated', requiredCount: 1,
    rewardGold: 480, rewardXp: 240, rewardItems: [{ itemId: 'eq_long_watch', qty: 1 }],
    where: [{ maps: ['moon_lake'], hunt: 'wolf_alpha', text: '은월 호수 숲에서 붉은 갈기를 쫓자' }],
    desc: '은월 호수의 깊은 숲에 늑대 무리의 우두머리가 산다. 사냥꾼 셋이 쫓다가 셋 다 활을 내려놓았다. 그들이 내려놓은 활이 이번 보상이다.',
  },
  q_mine_heart: {
    id: 'q_mine_heart', title: '폐광의 마지막 교대', giverNpcId: 'npc_guild_greg', client: '대장장이 브론', recommendedLevel: 6, requires: 'mineKeyGiven',
    type: 'flag', flag: 'golemDefeated', requiredCount: 1,
    rewardGold: 560, rewardXp: 280, rewardItems: [{ itemId: 'eq_hourglass', qty: 1 }],
    where: [
      { until: 'mineDoorOpen', keep: true, maps: ['old_mine'], nodes: ['ev_mine_door'], text: '브론의 열쇠로 폐광 안쪽 쇠문을 열자' },
      { maps: ['old_mine_deep'], trigger: 'trg_mine_golem', text: '수정 공동의 파수 골렘을 멈추자' },
    ],
    desc: '폐광 깊은 곳의 파수 골렘은 광부들이 모두 떠난 뒤에도 자리를 지킨다. 이제 쉬어도 된다고 알려 주자. 말로는 듣지 않을 것이다.',
  },
  q_lake_moon: {
    id: 'q_lake_moon', title: '달을 먹는 여왕', giverNpcId: 'npc_guild_greg', client: '리베른 어부 조합', recommendedLevel: 6, requires: 'treantDefeated',
    type: 'flag', flag: 'lakeQueenDefeated', requiredCount: 1,
    rewardGold: 620, rewardXp: 320, rewardItems: [{ itemId: 'eq_relic_bond', qty: 1 }],
    where: [{ maps: ['moon_lake'], trigger: 'trg_lake_queen', text: '호수 한가운데에서 여왕 멜루네를 만나자' }],
    desc: '은월 호수에 비치던 달이 밤마다 한 조각씩 줄어든다. 달빛이 없으면 고기가 오르지 않는다. 호수 한가운데의 여왕을 만나 보자.',
  },
  q_swamp_hag: {
    id: 'q_swamp_hag', title: '돌아오지 않는 물건들', giverNpcId: 'npc_guild_greg', client: '도구상 마리나', recommendedLevel: 7, requires: 'treantDefeated',
    type: 'flag', flag: 'hagDefeated', requiredCount: 1,
    rewardGold: 680, rewardXp: 340, rewardItems: [{ itemId: 'eq_relic_mirror', qty: 1 }],
    where: [
      { until: 'swampLanternsLit', untilRead: 'node_swamp_grave', maps: ['mist_swamp'], nodes: ['node_swamp_grave'], text: '안개 늪의 길잡이 묘비를 읽어 등불의 차례를 알아내자' },
      { until: 'swampLanternsLit', maps: ['mist_swamp'], nodes: ['sw_lantern_1', 'sw_lantern_2', 'sw_lantern_3'], text: '묘비의 실마리대로 세 등불을 차례로 밝히자' },
      { maps: ['mist_swamp'], trigger: 'trg_swamp_hag', text: '안개 늪 북서쪽, 마녀의 집으로 가자' },
    ],
    desc: '안개 늪을 지난 이들은 꼭 하나씩 물건을 잃어버린다. 등불 셋을 바른 차례로 켜면 마녀의 오두막으로 가는 길이 열린다고 한다.',
  },
  q_zealots: {
    id: 'q_zealots', title: '제 손으로 새긴 흉터', giverNpcId: 'npc_guild_greg', client: '성당 사제 알렌', recommendedLevel: 8, requires: 'treantDefeated',
    type: 'kill', targetId: 'cult_zealot', requiredCount: 6,
    rewardGold: 800, rewardXp: 420, rewardItems: [{ itemId: 'mat_star_ore', qty: 3 }],
    where: [{ maps: ['ashen_ruins', 'ashen_sanctum'], hunt: 'cult_zealot', text: '유적을 떠도는 광신도를 멈춰 세우자' }],
    desc: '성흔교단의 광신도들이 유적 둘레를 떠돈다. 성흔을 흉내 낸 흉터가 그들을 태우고 있다. 6명을 멈춰 세워 더 다치지 않게 하자.',
  },
  q_crypt_king: {
    id: 'q_crypt_king', title: '왕에게 전할 말', giverNpcId: 'npc_guild_greg', client: '이름 없는 편지', recommendedLevel: 9, requires: 'treantDefeated',
    type: 'flag', flag: 'cryptKingDefeated', requiredCount: 1,
    rewardGold: 1200, rewardXp: 620, rewardItems: [{ itemId: 'eq_sage_mitre', qty: 1 }],
    where: [
      { until: 'cryptRunesSolved', untilRead: 'node_crypt_poem', maps: ['ashen_crypt'], nodes: ['node_crypt_poem'], text: '묘역에서 왕의 시를 읽어 룬의 차례를 알아내자' },
      { until: 'cryptRunesSolved', maps: ['ashen_crypt'], nodes: ['sw_rune_spring', 'sw_rune_summer', 'sw_rune_autumn', 'sw_rune_winter'], text: '왕의 시대로 네 룬을 계절 차례로 깨우자' },
      { maps: ['ashen_crypt'], trigger: 'trg_crypt_king', text: '묘역 가장 깊은 곳, 잠들지 못한 왕에게 가자' },
    ],
    desc: '“폐하, 저희는 모두 무사히 강을 건넜습니다. 이제 주무십시오.” 삼백 년 전의 편지가 이제야 도착했다. 잿빛 유적 아래 묘역의 왕에게 전하자.',
  },
  q_keeper_supper: {
    id: 'q_keeper_supper', title: '별지기의 저녁', giverNpcId: 'npc_guild_greg', client: '등대의 별지기', recommendedLevel: 5, requires: 'treantDefeated',
    type: 'collect', live: true, targetId: 'it_grilled_fish', requiredCount: 2,
    rewardGold: 240, rewardXp: 180, rewardItems: [{ itemId: 'it_elixir', qty: 1 }],
    where: [{ maps: ['moon_lake', 'liberne_harbor'], nodes: ['ev_lake_fish', 'ev_lib_fish'], rest: 2, text: '낚시 자리에서 물고기를 낚자', waitText: '물결이 어지럽다. 싸움 몇 번 뒤에 다시 낚자' }],
    desc: '별만 보느라 끼니를 거르는 별지기에게 구운 물고기 2마리를 가져다주자. 호수나 항구의 낚시터에서 직접 낚으면 된다.',
  },
  q_tower_ten: {
    id: 'q_tower_ten', title: '별에 닿는 계단', giverNpcId: 'npc_guild_greg', client: '등대의 별지기', recommendedLevel: 11, requires: 'starMapFound',
    type: 'tower', requiredCount: 10,
    rewardGold: 2000, rewardXp: 900, rewardItems: [{ itemId: 'eq_star_robe', qty: 1 }],
    where: [{ maps: ['trial_tower'], nodes: ['ev_tower_altar'], text: '시련의 탑 10층까지 올라가자' }],
    desc: '별자리 지도가 가리킨 시련의 탑. 10층에 올라 밤하늘이 어떻게 보이는지 들려주자. 별지기는 다리가 아파 3층까지밖에 못 가 봤다.',
  },
});

export function getQuest(id) {
  return QUESTS[id] || null;
}

export function getAllQuests() {
  return Object.values(QUESTS);
}

/** 지금까지 해낸 만큼. 가방·표시·탑처럼 스스로 변하는 의뢰는 그때그때 센다. */
export function getQuestProgress(state, questOrId) {
  const q = typeof questOrId === 'string' ? QUESTS[questOrId] : questOrId;
  if (!q) return 0;
  let n = state?.quests?.progress?.[q.id] || 0;
  if (q.live) n = state?.inventory?.[q.targetId] || 0;
  else if (q.type === 'flag') n = state?.flags?.[q.flag] ? q.requiredCount : 0;
  else if (q.type === 'tower') n = state?.world?.tower?.best || 0;
  return Math.min(q.requiredCount || 1, n);
}
