// Story, NPC, Boss, and Lore dialogues in Korean (inspired by LoH4 & Astonishia Story R)

export const DIALOGUES = Object.freeze({
  // =========================================================================
  // Main Story Cutscenes
  // =========================================================================
  dlg_intro: [
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: '!',
      text: '카이엔, 벌써 정오가 지나고 있어요. 동쪽 잿빛 유적 쪽 하늘이 어쩐지 불길하게 붉네요...',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      emote: '...',
      text: '성흔교단이 다시 움직이기 시작한 건가. 엘름하트 마을까지 그 여파가 닿기 전에 조사를 나서야 해.',
    },
    {
      speaker: '세리아',
      portraitId: 'seria',
      text: '먼저 길드장 그레그 씨에게 들러 의뢰를 확인하거나, 대장간과 도구점에서 장비를 정비하는 편이 좋겠어요!',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      text: '좋아. 동쪽 바람결 가도를 넘어 실피드 숲, 그리고 잿빛 유적까지—반드시 성흔의 비밀을 밝혀내자.',
      action: { type: 'set_flag', flag: 'introDone', value: true },
    },
  ],

  dlg_raven_ambush: [
    {
      speaker: '도적 두목',
      portraitId: 'bandit_scout',
      emote: 'anger',
      text: '거기 멈춰! 여긴 우리 붉은 송곳니 단의 구역이다. 짐 보따리를 곱게 내놓고 가시지!',
    },
    {
      speaker: '레이븐',
      portraitId: 'raven',
      emote: '!',
      text: '쳇, 모처럼 낮잠 자려는데 시끄럽긴. 기사 나리랑 사제 아가씨, 등 뒤는 내가 봐줄 테니 한 판 붙어볼까?',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      text: '고맙다, 명궁! 녀석들이 진형을 짜기 전에 단숨에 제압한다!',
    },
    {
      speaker: '세리아',
      portraitId: 'seria',
      text: '모두 다치지 않게 조심하세요! 성령의 가호가 함께할 거예요!',
      action: { type: 'start_battle', groupId: 'grp_road_ambush' },
    },
  ],

  dlg_raven_after: [
    {
      speaker: '레이븐',
      portraitId: 'raven',
      emote: 'sweat',
      text: '휴우, 역시 기사단 출신이라 검 솜씨가 예사롭지 않군. 실력 발휘 좀 했는데 밥값은 했나?',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      text: '대단한 활 솜씨였어. 나는 왕립 변경기사 카이엔, 이쪽은 성령사제 세리아다. 혹시 실피드 숲 쪽으로 가는 길인가?',
    },
    {
      speaker: '레이븐',
      portraitId: 'raven',
      text: '나는 자유 용병 레이븐. 요즘 숲에서 마물들이 날뛰는 바람에 일거리가 끊겼거든. 이왕 이렇게 된 거, 너희와 동행하지!',
    },
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: 'heart',
      text: '정말 든든해요, 레이븐 씨! 이제 셋이서 힘을 합치면 어떤 위기도 헤쳐나갈 수 있을 거예요!',
      action: { type: 'recruit', heroId: 'raven', level: 3 },
    },
  ],

  dlg_aira_treant: [
    {
      speaker: '아이라',
      portraitId: 'aira',
      emote: '!',
      text: '잠깐, 조심하세요! 숲의 수호목 엘더브랜치가 심연의 마기에 잠식당해 폭주하고 있어요!',
    },
    {
      speaker: '레이븐',
      portraitId: 'raven',
      text: '저 거대한 나무 괴물이 수호목이라고? 불꽃 마법이 약점이겠군. 마도사 아가씨, 지원 사격 부탁해도 될까?',
    },
    {
      speaker: '아이라',
      portraitId: 'aira',
      text: '제 이름은 아이라! 실피드 숲의 마도사로서 수호목을 이대로 둘 순 없어요. 저도 함께 싸울게요!',
      action: { type: 'recruit', heroId: 'aira', level: 5 },
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      emote: '!',
      text: '좋아, 전원 산개하라! 타락한 수호목을 정화하고 유적으로 가는 길을 열자!',
      action: { type: 'start_battle', groupId: 'grp_woods_treant' },
    },
  ],

  dlg_treant_after: [
    {
      speaker: '아이라',
      portraitId: 'aira',
      emote: 'sweat',
      text: '해냈어요...! 수호목의 뿌리를 감싸던 검은 안개가 걷히고, 맑은 바람이 돌아왔어요.',
    },
    {
      speaker: '세리아',
      portraitId: 'seria',
      text: '하지만 이 마기의 근원은 북쪽 《잿빛 고대 유적》에서 흘러나오고 있어요. 성흔교단의 의식이 시작된 게 틀림없어요.',
    },
    {
      speaker: '레이븐',
      portraitId: 'raven',
      text: '기왕 여기까지 온 거, 끝까지 따라가 주지. 보수 대신 모험담 하나 건지면 남는 장사니까.',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      text: '모두 고맙다. 북쪽 관문을 지나 잿빛 고대 유적으로 진입하자!',
      action: { type: 'set_flag', flag: 'treantDefeated', value: true },
    },
  ],

  dlg_woods_switch: [
    {
      speaker: '아이라',
      portraitId: 'aira',
      emote: '!',
      text: '에메랄드 정령석이 공명하고 있어요! 강을 가로지르는 덩굴 다리가 솟아올랐어요!',
    },
  ],

  dlg_woods_blocked: [
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: '?',
      text: '거대한 마력 장벽이 북쪽 유적 입구를 가로막고 있어요. 먼저 숲 깊은 곳의 타락한 수호목을 정화해야 할 것 같아요.',
    },
  ],

  dlg_ruins_seals: [
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: '!',
      text: '봉인석의 마력이 공명하고 있어요! 동서 양쪽의 봉인석을 모두 활성화하면 중앙 성소 문이 열릴 거예요.',
    },
  ],

  dlg_sanctum_locked: [
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      emote: '...',
      text: '거대한 룬 석문이 굳게 닫혀 있다. 유적 동쪽과 서쪽 회랑에 있는 두 개의 봉인석을 모두 해제해야 해.',
    },
  ],

  dlg_sanctum_captain: [
    {
      speaker: '수호대장 카르곤',
      portraitId: 'cult_captain',
      emote: 'anger',
      text: '어리석은 햇병아리들이 여기까지 기어들어왔군. 대사교 발렌 님의 위대한 강림을 방해할 순 없다!',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      text: '그 강림이란 게 결국 백성들의 영혼을 제물로 삼는 재앙일 뿐이잖아! 물러서지 않겠다!',
    },
    {
      speaker: '아이라',
      portraitId: 'aira',
      text: '유적의 마력이 제단으로 빨려 들어가고 있어요! 어서 이 자를 돌파해야 해요!',
      action: { type: 'start_battle', groupId: 'grp_sanctum_captain' },
    },
  ],

  dlg_valen_pre: [
    {
      speaker: '대사교 발렌',
      portraitId: 'boss_valen',
      emote: '...',
      text: '드디어 도착했는가, 홍연의 성흔을 이을 자들이여. 천 년의 침묵을 깨고 에스텔리아를 다시 빚을 시간이 왔다.',
    },
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: '!',
      text: '그만두세요, 발렌! 고대 비문에도 경고되어 있었어요—심연의 성흔은 구원이 아니라 대륙 전체를 태울 파멸의 불씨라고요!',
    },
    {
      speaker: '레이븐',
      portraitId: 'raven',
      text: '말이 길군. 악당 연설은 활시위로 끊어주는 게 예의지!',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      emote: 'anger',
      text: '우리의 검과 마법, 그리고 에스텔리아의 내일을 걸고—여기서 너를 막아선다, 발렌!',
    },
    {
      speaker: '대사교 발렌',
      portraitId: 'boss_valen',
      text: '가소롭구나! 심연의 수정이여, 저 미물들에게 절망의 심판을 내려라!',
      action: { type: 'start_battle', groupId: 'grp_sanctum_valen' },
    },
  ],

  dlg_valen_phase2: [
    {
      speaker: '대사교 발렌',
      portraitId: 'boss_valen',
      emote: 'anger',
      text: '크윽... 이 정도로 나를 몰아붙이다니! 좋다—그렇다면 금지된 《홍연의 진성흔》을 온몸으로 받아내 보아라!!',
    },
    {
      speaker: '아이라',
      portraitId: 'aira',
      emote: '!',
      text: '마력이 폭주하고 있어요! 모두 방어 태세를 갖추세요, 마지막 총력전이에요!',
    },
  ],

  dlg_epilogue: [
    {
      speaker: '대사교 발렌',
      portraitId: 'boss_valen',
      emote: 'sweat',
      text: '믿을 수 없군... 빛과 바람, 그리고 인간의 의지가 심연의 성흔을 이겨내다니...',
    },
    {
      speaker: '세리아',
      portraitId: 'seria',
      text: '성소의 붉은 빛이 사라지고 있어요. 이제 에스텔리아의 하늘에 다시 평온이 찾아올 거예요.',
    },
    {
      speaker: '레이븐',
      portraitId: 'raven',
      text: '휴우, 험한 여정이었지만 꽤 멋진 팀워크였어. 다음엔 술 한잔 거하게 사라고, 카이엔!',
    },
    {
      speaker: '아이라',
      portraitId: 'aira',
      emote: 'heart',
      text: '언제든 다시 모험이 부르면 함께해요! 우리들의 연대기는 이제 시작일 뿐이니까요.',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      text: '그래—우리의 검과 마음이 함께하는 한, 어떤 어둠도 이 땅을 덮을 수 없다. 집으로 돌아가자, 모두!',
      action: { type: 'trigger_ending' },
    },
  ],

  // =========================================================================
  // Town NPCs, Shops, Guild, Heal Statue, and Lore Nodes
  // =========================================================================
  dlg_npc_guild: [
    {
      speaker: '길드장 그레그',
      portraitId: 'npc_guild',
      text: '어서 오게, 젊은 영웅들! 마을 주변에 마물들이 늘어나 의뢰가 산더미처럼 쌓였네. 게시판의 의뢰를 확인해 보게나!',
      action: { type: 'open_guild' },
    },
  ],

  dlg_npc_blacksmith: [
    {
      speaker: '대장장이 브론',
      portraitId: 'npc_smith',
      text: '하하! 전장에 나가려면 무딘 칼부터 갈아야지! 최고급 검과 활, 갑옷까지 전부 준비되어 있으니 천천히 골라보라고!',
      action: { type: 'open_shop', shopType: 'weapon' },
    },
  ],

  dlg_npc_merchant: [
    {
      speaker: '도구상 마리나',
      portraitId: 'npc_merchant',
      text: '여행의 기본은 든든한 비상약과 마력수예요! 홍염 폭탄 같은 전략 아이템도 챙겨 두시면 분명 큰 도움이 될 거예요.',
      action: { type: 'open_shop', shopType: 'item' },
    },
  ],

  dlg_npc_priest: [
    {
      speaker: '성당 사제 알렌',
      portraitId: 'npc_priest',
      text: '루미나의 빛이 그대들과 함께하기를. 광장의 여신상 앞에서는 언제든 지친 몸과 마력을 치유받을 수 있답니다.',
    },
    {
      speaker: '성당 사제 알렌',
      portraitId: 'npc_priest',
      text: '옛 문헌에 따르면 잿빛 유적에는 성흔의 진실이 새겨진 3개의 고대 비문이 남아 있다고 하더군요.',
    },
  ],

  dlg_npc_elder: [
    {
      speaker: '마을 장로 하워드',
      portraitId: 'npc_elder',
      text: '동쪽 바람결 가도를 지나면 요정들이 노닐던 실피드 숲이 나오지. 하지만 최근 숲의 수호목마저 이상해졌다는 소문이 돌더구나.',
    },
  ],

  dlg_npc_lina: [
    {
      speaker: '소녀 리나',
      portraitId: 'npc_girl',
      emote: 'heart',
      text: '카이엔 오빠랑 세리아 언니, 오늘도 마을을 지켜주러 가시는 거죠? 마을 구석구석에 누군가 숨겨둔 보물상자도 있다던데요!',
    },
  ],

  dlg_npc_guard: [
    {
      speaker: '경비대원 마르코',
      portraitId: 'npc_guard',
      text: '가도에 푸른 슬라임들이 부쩍 늘었습니다. 적의 등 뒤에서 먼저 접촉하면 선제공격(PREEMPTIVE) 유리함을 얻을 수 있으니 기억해 두세요!',
    },
  ],

  dlg_npc_bard: [
    {
      speaker: '음유시인 엘렌',
      portraitId: 'npc_bard',
      text: '♪ 붉은 성흔이 밤하늘을 가를 때~ 네 명의 별빛이 한곳에 모이리~ ♪ 참, Shift 키를 누르면 필드를 빠르게 달릴 수 있답니다!',
    },
  ],

  dlg_heal_statue: [
    {
      speaker: '루미나 여신상',
      portraitId: 'statue_goddess',
      emote: 'heart',
      text: '따스한 성령의 빛이 온몸을 감싼다. 파티 전원의 HP와 MP가 완전히 회복되었다!',
      action: { type: 'heal_party' },
    },
  ],

  dlg_herb_found: [
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: '!',
      text: '은은한 달빛을 머금은 약초예요! 조심스럽게 채집해 가방에 넣었어요.',
    },
  ],

  dlg_lockbox_found: [
    {
      speaker: '레이븐',
      portraitId: 'raven',
      emote: '!',
      text: '오호, 수풀 사이에 상단 문장이 찍힌 금고가 숨겨져 있었군. 길드에 돌려주면 두둑한 사례금을 받겠는데?',
    },
  ],

  dlg_tablet_1: [
    {
      speaker: '고대 비문 I',
      portraitId: 'seria',
      emote: '...',
      text: '《창세의 성흔》: 태초에 에스텔리아의 대지를 지탱하던 두 빛이 있었으니, 하나는 창공의 축복이요 다른 하나는 심연의 불꽃이라.',
    },
  ],

  dlg_tablet_2: [
    {
      speaker: '고대 비문 II',
      portraitId: 'aira',
      emote: '!',
      text: '《붉은 사도》: 탐욕에 눈먼 자가 심연의 봉인을 열면, 성흔은 검게 물들어 산 자의 영혼을 집어삼키리라.',
    },
  ],

  dlg_tablet_3: [
    {
      speaker: '고대 비문 III',
      portraitId: 'kaien',
      emote: '...',
      text: '《왕가의 맹세》: 어둠이 제단을 뒤덮는 날, 두 개의 봉인석을 밝혀 빛의 검과 정령의 노래로 심연을 잠재우라.',
    },
  ],

  // =========================================================================
  // Dungeon Puzzles: Spirit Trio & Ashen Ruins 4-Stone Resonance
  // =========================================================================
  dlg_woods_stele_hint: [
    {
      speaker: '정령의 삼중주 비석',
      portraitId: 'statue_goddess',
      emote: '...',
      text: '《새벽의 빛이 숲을 깨우고, 한낮의 태양이 하늘을 채우며, 황혼의 노을이 잠들리라》 — 세 정령석을 새벽 → 한낮 → 황혼 순서대로 깨워라.',
    },
    {
      speaker: '세리아',
      portraitId: 'seria',
      text: '순서가 어긋나면 빛이 흩어지는 것 같아요. 북서쪽의 새벽 정령석부터 시계 방향으로 차례차례 울려 보아요!',
    },
  ],

  dlg_woods_spirit_solved: [
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: '!',
      text: '세 정령석의 음색이 하나로 어우러졌어요! 숲의 정령이 우리에게 따스한 축복을 내리고 있어요!',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      emote: 'heart',
      text: '파티 전원의 생명력과 마력이 한층 깊어졌다! (전원 최대 HP +18, 최대 MP +10, 고순도 에테르 +1, 150 G 획득!)',
    },
  ],

  dlg_ruins_plaque_hint: [
    {
      speaker: '사방 공명의 석판',
      portraitId: 'kaien',
      emote: '...',
      text: '《양 끝은 붉은 홍연으로 불타고, 안쪽 둘은 맑은 창공으로 가라앉을 때 성흔의 비보가 열리리라》 — 한 돌을 만지면 양옆의 돌도 함께 반전된다.',
    },
    {
      speaker: '레이븐',
      portraitId: 'raven',
      emote: '!',
      text: '즉, 네 개의 공명석을 [홍연 · 창공 · 창공 · 홍연] 상태로 맞추라는 거군. 지금 켜진 돌부터 차근차근 반전시켜 보자고.',
    },
  ],

  dlg_ruins_resonance_solved: [
    {
      speaker: '세리아',
      portraitId: 'seria',
      emote: '!',
      text: '사방의 공명석이 완벽한 대칭을 이뤘어요! 고대 마력진에서 찬란한 별빛이 피어오릅니다!',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      emote: 'heart',
      text: '아스트랄 성흔의 가호가 검과 지팡이에 깃들었다! (파티 전원 공격력 +3, 마력 +3, 「성흔의 고대서」 획득!)',
    },
  ],
});

export function getDialogue(id) {
  return DIALOGUES[id] || [];
}
