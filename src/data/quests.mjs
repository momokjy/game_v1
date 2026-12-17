// Guild quest definitions for 《홍연의 성흔: 에스텔리아 연대기》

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
    desc: '잿빛 고대 유적에 흩어진 고대 비문 3기를 모두 조사해 성흔의 기록을 해독하자.',
  },
});

export function getQuest(id) {
  return QUESTS[id] || null;
}

export function getAllQuests() {
  return Object.values(QUESTS);
}
