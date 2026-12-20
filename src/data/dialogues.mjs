// Story, NPC, boss and lore dialogues in Korean

import { MAP_TALKS } from './mapsWild.mjs';

export const DIALOGUES = Object.freeze({
  ...MAP_TALKS,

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
      speaker: '세리아',
      portraitId: 'seria',
      emote: '!',
      text: '에메랄드 정령석이 공명하고 있어요! 보세요, 강을 막던 덩굴이 서로 얽혀 다리가 되고 있어요!',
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
      text: '봉인석 하나가 깨어났어요! 유적 반대편의 봉인석까지 깨우면 중앙 성소의 문이 열릴 거예요.',
    },
  ],

  dlg_ruins_gate_open: [
    {
      speaker: '아이라',
      portraitId: 'aira',
      emote: '!',
      text: '두 봉인석이 서로를 부르고 있어요! 들리세요? 북쪽에서 돌문이 갈라지는 소리가 나요!',
    },
    {
      speaker: '카이엔',
      portraitId: 'kaien',
      text: '성소로 가는 길이 열렸다. 다들 장비를 다시 확인해. 저 문을 지나면 교단도 더는 숨지 않을 거야.',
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

  // =========================================================================
  // 이야기가 진행되면 바뀌는 주민들의 말 (woods: 레이븐 합류 뒤 / ruins: 수호목 정화 뒤 / gate: 성소 개방 뒤)
  // =========================================================================
  dlg_npc_guild_woods: [
    {
      speaker: '길드장 그레그',
      portraitId: 'npc_guild',
      text: '가도 쪽 의뢰는 그대들 덕에 한숨 돌렸네. 마을에 들를 때마다 게시판을 살펴보게. 보수를 제때 치르는 게 이 길드의 자랑이지!',
      action: { type: 'open_guild' },
    },
  ],

  dlg_npc_guild_ruins: [
    {
      speaker: '길드장 그레그',
      portraitId: 'npc_guild',
      emote: '!',
      text: '수호목을 되돌려 놓았다고? 허허, 게시판에 새 소식을 붙여야겠군! 유적 깊은 곳에 묻힌 비문 이야기도 길드로 가져와 주게.',
      action: { type: 'open_guild' },
    },
  ],

  dlg_npc_guild_gate: [
    {
      speaker: '길드장 그레그',
      portraitId: 'npc_guild',
      emote: '...',
      text: '성소의 문이 열렸다지. 의뢰서는 접어 두고 하나만 부탁하겠네. 모두 함께 이 문으로 다시 걸어 들어오게.',
      action: { type: 'open_guild' },
    },
  ],

  dlg_npc_blacksmith_woods: [
    {
      speaker: '대장장이 브론',
      portraitId: 'npc_smith',
      text: '새 활잡이가 들어왔다지? 활은 시위가 절반이야! 자네들 날붙이도 슬슬 바꿀 때가 됐군. 들어와서 보라고!',
      action: { type: 'open_shop', shopType: 'weapon' },
    },
  ],

  dlg_npc_blacksmith_ruins: [
    {
      speaker: '대장장이 브론',
      portraitId: 'npc_smith',
      emote: 'sweat',
      text: '고목 껍질을 베던 칼이라니, 날이 엉망이잖아! 유적에 들어가기 전에 갑옷까지 제대로 손보고 가!',
      action: { type: 'open_shop', shopType: 'weapon' },
    },
  ],

  dlg_npc_blacksmith_gate: [
    {
      speaker: '대장장이 브론',
      portraitId: 'npc_smith',
      text: '잘 들어, 이게 내 마지막 잔소리야. 좋은 장비는 아끼는 게 아니라 입는 거다! 전부 살펴보고 가라고!',
      action: { type: 'open_shop', shopType: 'weapon' },
    },
  ],

  dlg_npc_merchant_woods: [
    {
      speaker: '도구상 마리나',
      portraitId: 'npc_merchant',
      emote: 'heart',
      text: '일행이 늘었네요! 홍염 폭탄은 적이 십자로 모여 있을 때 던지세요. 나무로 된 마물에게는 더 잘 듣는답니다.',
      action: { type: 'open_shop', shopType: 'item' },
    },
  ],

  dlg_npc_merchant_ruins: [
    {
      speaker: '도구상 마리나',
      portraitId: 'npc_merchant',
      emote: '!',
      text: '유적에서 돌아온 순찰대가 독에 당했더라고요. 만능 해독제를 넉넉히 챙겨 가세요. 값은 깎아 드릴 수 없지만요!',
      action: { type: 'open_shop', shopType: 'item' },
    },
  ],

  dlg_npc_merchant_gate: [
    {
      speaker: '도구상 마리나',
      portraitId: 'npc_merchant',
      emote: '...',
      text: '생명의 잎사귀는 따로 빼 두었어요. 쓸 일이 없으면 제일 좋겠지만... 그래도 꼭 가져가세요.',
      action: { type: 'open_shop', shopType: 'item' },
    },
  ],

  dlg_npc_priest_woods: [
    {
      speaker: '성당 사제 알렌',
      portraitId: 'npc_priest',
      text: '실피드 숲의 세 정령석은 하루의 순서를 따른다고 합니다. 새벽, 한낮, 그리고 황혼. 바르게 깨우면 정령이 축복을 내린다지요.',
    },
  ],

  dlg_npc_priest_ruins: [
    {
      speaker: '성당 사제 알렌',
      portraitId: 'npc_priest',
      emote: '...',
      text: '발렌은 한때 루미나의 제단을 지키던 사제였습니다. 잃은 이들을 되살리겠다던 사람이, 산 이들을 제물로 삼게 될 줄은 몰랐습니다.',
    },
  ],

  dlg_npc_priest_gate: [
    {
      speaker: '성당 사제 알렌',
      portraitId: 'npc_priest',
      emote: '...',
      text: '그를 만나거든 전해 주십시오. 성당의 저녁 종은 아직도 그가 떠난 시각에 맞춰 울리고 있다고.',
    },
  ],

  dlg_npc_elder_woods: [
    {
      speaker: '마을 장로 하워드',
      portraitId: 'npc_elder',
      text: '숲에 들거든 서쪽 물가의 에메랄드 정령석부터 찾게나. 그 돌이 깨어나야 강 건너로 길이 이어진다네.',
    },
  ],

  dlg_npc_elder_ruins: [
    {
      speaker: '마을 장로 하워드',
      portraitId: 'npc_elder',
      text: '숲바람이 다시 맑아졌더구나. 유적에는 봉인석이 둘, 서쪽은 홍연이요 동쪽은 창공이라. 둘 다 깨워야 성소의 문이 열린다고 들었네.',
    },
  ],

  dlg_npc_elder_gate: [
    {
      speaker: '마을 장로 하워드',
      portraitId: 'npc_elder',
      emote: 'sweat',
      text: '땅이 울리는 걸 느꼈네. 성소 문이 열린 게로군. ...자네들 몫의 저녁을 비워 두겠네. 식기 전에 돌아오게.',
    },
  ],

  dlg_npc_lina_woods: [
    {
      speaker: '소녀 리나',
      portraitId: 'npc_girl',
      emote: '!',
      text: '레이븐 오빠가 그러는데요, 높은 데서 싸우면 훨씬 유리하대요. 그러니까 언덕은 먼저 올라가는 사람이 임자래요!',
    },
  ],

  dlg_npc_lina_ruins: [
    {
      speaker: '소녀 리나',
      portraitId: 'npc_girl',
      emote: 'heart',
      text: '아이라 언니한테 꽃을 드렸더니 바람이 꽃잎을 빙글빙글 돌려 줬어요! 숲도 이제 안 아픈 거죠?',
    },
  ],

  dlg_npc_lina_gate: [
    {
      speaker: '소녀 리나',
      portraitId: 'npc_girl',
      emote: 'sweat',
      text: '아까 붉은빛이 하늘까지 닿았어요. 그래도 안 울었어요! 모두 돌아오면 제일 큰 꽃다발을 드릴 거니까요.',
    },
  ],

  dlg_npc_guard_woods: [
    {
      speaker: '경비대원 마르코',
      portraitId: 'npc_guard',
      emote: '!',
      text: '산적을 쫓아내셨다면서요! 적을 사이에 두고 앞뒤로 서면 협공이 됩니다. 경비대 훈련에서도 제일 먼저 배우는 겁니다.',
    },
  ],

  dlg_npc_guard_ruins: [
    {
      speaker: '경비대원 마르코',
      portraitId: 'npc_guard',
      text: '교단의 술사는 큰 주문을 외울 때 빈틈이 생긴답니다. 발밑이 붉게 물들면 피하거나, 그 전에 두들겨 끊으세요!',
    },
  ],

  dlg_npc_guard_gate: [
    {
      speaker: '경비대원 마르코',
      portraitId: 'npc_guard',
      text: '마을은 저희가 지키겠습니다. 벅찬 싸움이라면 물러나 채비를 다시 하세요. 물러날 줄 아는 것도 실력이니까요.',
    },
  ],

  dlg_npc_bard_woods: [
    {
      speaker: '음유시인 엘렌',
      portraitId: 'npc_bard',
      text: '♪ 은빛 화살이 가도를 가르고~ ♪ 성흔의 힘이 모이면 동료의 차례를 앞당길 수 있다면서요? 박자를 훔치는 셈이네요!',
    },
  ],

  dlg_npc_bard_ruins: [
    {
      speaker: '음유시인 엘렌',
      portraitId: 'npc_bard',
      emote: '...',
      text: '♪ 네 개의 돌이 붉고 푸르게 노래하네~ ♪ 하나를 만지면 이웃도 함께 뒤집히지요. 양 끝만 붉게, 그게 마지막 소절이랍니다.',
    },
  ],

  dlg_npc_bard_gate: [
    {
      speaker: '음유시인 엘렌',
      portraitId: 'npc_bard',
      emote: 'heart',
      text: '♪ 문이 열리고 네 별이 그 앞에 서니~ ♪ 다음 소절은 비워 둘게요. 돌아와서 직접 들려주세요!',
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
