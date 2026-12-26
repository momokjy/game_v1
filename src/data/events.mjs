/**
 * 던전과 마을의 사건. 사건은 (상태, 상황) → 대화 단계 배열이며, 결과는 '효과 목록'으로 적는다.
 * 누가 함께 있느냐에 따라 고를 수 있는 길이 달라진다. null을 돌려주면 평소 대화가 이어진다.
 */
import { josa } from '../core/korean.mjs';
import { CAMP_IDLE, CAMP_TALKS } from './campTalks.mjs';
import { ITEMS } from './items.mjs';
import { TOWER_PREFIX } from './wildlands.mjs';

const WHO = {
  k: ['카이엔', 'kaien'], seria: ['세리아', 'seria'], raven: ['레이븐', 'raven'], aira: ['아이라', 'aira'], marco: ['마르코', 'npc_guard'],
  ellen: ['엘렌', 'npc_bard'], bron: ['브론', 'npc_smith'], garret: ['가렛', 'bandit_scout'], mongle: ['몽글이', 'slime_pudding'],
};

// ---------------------------------------------------------------------------
// 대화 조각
// ---------------------------------------------------------------------------
const say = (who, text, emote) => {
  const [speaker, portraitId] = WHO[who] || who;
  return { speaker, portraitId, text, ...(emote ? { emote } : {}) };
};
const tell = (name, text) => ({ speaker: name, portraitId: null, text });
const ask = (step, choices) => ({ ...step, choices: choices.filter(Boolean) });
/** 고르면 효과를 먼저 치르고, 이어질 이야기가 있으면 들려준다. */
const opt = (label, steps = null, effects = []) => ({
  label, ...(effects.length ? { action: { type: 'effects', list: effects } } : {}), ...(steps?.length ? { nextDialogueId: steps } : { close: true }),
});
const leave = (label = '그만둔다') => ({ label, close: true, isCancel: true });
/** 마지막 말을 넘기는 순간 효과를 치른다. */
const then = (steps, effects) => steps.map((s, i) => (i === steps.length - 1 ? { ...s, action: { type: 'effects', list: effects } } : s));

const has = (state, id) => state.party.some((h) => h.id === id && h.hp > 0);
const owned = (state, id) => (state.inventory?.[id] || 0);
const itemName = (id) => ITEMS[id]?.name || id;
const got = (id, qty = 1) => `${itemName(id)}${qty > 1 ? ` ${qty}개` : ''}`;

/** 같은 자리를 다시 쓰려면 그동안 싸움을 몇 번 치러야 한다. */
export function nodeRested(state, id, gap) {
  const used = state.world.nodeUses?.[id];
  return used === undefined || (state.stats?.battlesWon || 0) - used >= gap;
}

// ---------------------------------------------------------------------------
// 쉼터: 여관, 모닥불, 벽난로
// ---------------------------------------------------------------------------
const inParty = (state) => state.party.filter((h) => h.id !== 'kaien');

/** 지금 들을 수 있는 새 이야기의 번호. 없으면 -1. 인연 단계마다 하나씩 열린다. */
function nextTalk(state, heroId, level) {
  const heard = state.world.campTalks?.[heroId] || 0;
  return heard < (CAMP_TALKS[heroId]?.length || 0) && heard < level ? heard : -1;
}

function campTalk(state, hero, ctx) {
  const n = nextTalk(state, hero.id, ctx.bondLevel(hero.id));
  if (n < 0) {
    const lines = CAMP_IDLE[hero.id] || ['…'];
    return [say(hero.id, lines[Math.floor(ctx.rng.next() * lines.length)])];
  }
  const scene = CAMP_TALKS[hero.id][n];
  const steps = scene.lines.map((l) => (typeof l === 'string' ? say(hero.id, l) : l[0] === 'n' ? tell('모닥불', l[1]) : say(l[0], l[1])));
  const last = steps.pop();
  return [...steps, ask({ ...last, choiceTitle: '대답한다' }, scene.ask.map((a) => opt(a.label, [say(hero.id, a.reply, a.bond >= 22 ? 'heart' : undefined)], [{ campTalk: hero.id }, { bond: hero.id, amount: a.bond }])))];
}

const talkMenu = (state, ctx, name) => {
  const mates = inParty(state);
  if (mates.length === 0) return [tell(name, '불꽃이 조용히 흔들린다.')];
  return [ask({ ...tell(name, '누구 곁에 앉을까?'), choiceTitle: '이야기 나누기' }, [
    ...mates.slice(0, 5).map((h) => opt(`${h.name}${nextTalk(state, h.id, ctx.bondLevel(h.id)) >= 0 ? '  · 새 이야기' : ''}`, campTalk(state, h, ctx))), leave('혼자 불을 쬔다'),
  ])];
};

const NIGHTS = [
  ['raven', '새벽에 지붕에서 별똥별을 셋 봤어. 소원은 안 빌었다. 자고 있는 너희가 다 들어 있더라고.'],
  ['aira', '베개에서 풀 냄새가 나요! …아, 제 머리카락이었어요.'],
  ['seria', '다들 잘 잤나요? 저는 카이엔 코 고는 소리를 세다가 잠들었어요.'],
  ['marco', '밤새 이상 없었습니다. …예, 여관에서도 보초를 섰습니다.'],
  ['ellen', '꿈에서 새 노래를 들었어요. 깨자마자 잊었지만, 좋은 노래였다는 건 기억나요.'],
  ['bron', '침대 다리가 삐걱대길래 고쳐 놨다. 숙박비 깎아 달라고 해.'],
  ['garret', '여관에서 아무것도 안 훔치고 나오긴 처음이야. 기분이 묘하네.'],
  ['mongle', '뽀잉! (베개가 조금 끈적하다.)'],
];

function innStay(state, ctx, keeper, price) {
  const mates = NIGHTS.filter(([id]) => has(state, id));
  const pick = mates[Math.floor(ctx.rng.next() * mates.length)] || ['k', '푹 잤다. 몸이 가볍다.'];
  return [tell('하룻밤', '이불에서 햇볕 냄새가 난다. 눈을 감았다 뜨니, 벌써 아침이었다.'), { ...say(keeper, keeper === BARDO ? '잘 잤소? 아침 바람이 좋구려.' : '좋은 아침이에요. 잘 주무셨어요?'), onEnter: { type: 'effects', list: [{ rest: 1 }, { bond: 'all', amount: 5 }, { sfx: 'heal' }, { notice: '모두 기운을 되찾았다! (인연이 조금 깊어졌다)' }] } }, say(pick[0], pick[1])];
}

const ROSE = ['여관 주인 로즈', 'folk_innkeeper'];
const BARDO = ['주인장 바르도', 'folk_barkeep'];

function inn(state, ctx, keeper, hello, price, extra = []) {
  const poor = state.gold < price;
  return [ask(say(keeper, hello), [
    { ...opt(`하룻밤 묵는다 (${price} G)`, innStay(state, ctx, keeper, price), [{ gold: -price }]), disabled: poor },
    ...extra, leave('나중에 다시 온다'),
  ])];
}

// ---------------------------------------------------------------------------
// 욕심 시험: 광맥과 낚시
// ---------------------------------------------------------------------------
const ORE_RISK = [0, 0.2, 0.38, 0.55];
const oreReward = (depth, rich, rng) => {
  const list = [
    [{ item: 'mat_iron_ore', qty: 1 + Math.floor(rng.next() * 2) }],
    rng.chance(0.5) ? [{ item: 'mat_iron_ore', qty: 2 }] : [{ item: 'mat_mana_shard', qty: 1 }],
    [{ item: 'mat_mana_shard', qty: 2 }, { gold: 60 }],
    [{ item: 'mat_star_ore', qty: 1 }, { item: 'mat_mana_shard', qty: 1 }],
    [{ item: 'mat_star_ore', qty: 2 }],
  ];
  return list[Math.min(list.length - 1, depth + (rich ? 1 : 0))];
};
const describe = (list) => list.map((e) => (e.item ? got(e.item, e.qty) : `${e.gold} G`)).join(', ');

function digStep(state, ctx, depth) {
  const { rng, node } = ctx;
  const name = node?.name || '광맥';
  const reward = oreReward(depth, node?.rich, rng);
  const found = { ...tell(name, `깡! ${describe(reward)}${josa(describe(reward), '을', '를')} 캐냈다.`), onEnter: { type: 'effects', list: [...reward, { sfx: 'ult_hammer' }] } };
  if (depth >= 3) return [found, tell(name, '광맥이 바닥났다. 돌가루만 손에 묻어난다.')];
  const bron = has(state, 'bron');
  const risk = Math.max(0, ORE_RISK[depth + 1] - (bron ? 0.16 : 0));
  const heard = rng.chance(risk);
  const warn = ['벽이 아직 단단하다. 더 팔 수 있을 것 같다.', '어디선가 발소리가 들린 것 같다….', '천장에서 흙이 떨어진다. 누군가 이쪽으로 오고 있다!'][depth];
  const caught = has(state, 'raven')
    ? then([say('raven', '쉿. 손님 왔다. 이쪽을 아직 못 봤어. 먼저 친다!', '!')], [{ battle: 'grp_mine_ambush', mode: 'preemptive' }])
    : then([tell(name, '곡괭이 소리를 듣고 고블린들이 몰려왔다!')], [{ battle: 'grp_mine_ambush', mode: 'ambush' }]);
  return [found, ask({ ...tell(name, warn), ...(bron ? { speaker: '브론', portraitId: 'npc_smith', text: ['벽 소리가 좋다. 한 번 더 쳐 봐.', '아직은 괜찮아. 한 번만 더.', '여기까지다. 더 파면 내가 장담 못 해.'][depth] } : {}) }, [
    opt('더 깊이 판다', heard ? caught : digStep(state, ctx, depth + 1)), leave('여기서 멈춘다'),
  ])];
}

const FISH = [
  { name: '은빛 송사리', list: [{ item: 'it_grilled_fish', qty: 1 }] },
  { name: '통통한 은어', list: [{ item: 'it_grilled_fish', qty: 2 }, { gold: 40 }] },
  { name: '달무늬 잉어', list: [{ item: 'it_feast', qty: 1 }, { gold: 160 }] },
];

function fishStep(state, ctx, stage) {
  const { rng } = ctx;
  const bite = ['찌가 톡, 하고 움직였다.', '찌가 크게 기울었다!', '물 아래로 커다란 그림자가 지나간다…!'][stage];
  const treasure = stage === 2 && rng.chance(0.3);
  const prize = treasure ? { name: '묵직한 보물 상자', list: [rng.chance(0.5) ? { item: 'it_elixir', qty: 1 } : { item: 'mat_star_ore', qty: 1 }, { gold: 120 }] } : FISH[stage];
  const hit = rng.chance([0.65, 0.8, 0.9][stage]);
  const gone = rng.chance([0.28, 0.4, 1][stage]);
  const win = [{ ...tell('낚시', `${prize.name}${josa(prize.name, '을', '를')} 낚아 올렸다! (${describe(prize.list)})`), onEnter: { type: 'effects', list: [...prize.list, { sfx: 'chest' }] } }];
  if (has(state, 'mongle') && rng.chance(0.4)) win.push(say('mongle', '뽀잉? (미끼로 쓰려던 게 아니라고 설명해야 했다.)'));
  return [ask({ ...tell('낚시', bite), choiceTitle: '낚싯대' }, [
    opt('지금 챈다!', hit ? win : [tell('낚시', '빈 바늘만 올라왔다. 한발 빨랐다.')]),
    stage < 2 && opt('조금 더 기다린다', gone ? [tell('낚시', '…잠잠하다. 미끼만 사라졌다.')] : fishStep(state, ctx, stage + 1)),
  ])];
}

// ---------------------------------------------------------------------------
// 수수께끼 카드
// ---------------------------------------------------------------------------
const RIDDLES = [
  { q: '"적을 가장 아프게 하는 자리는 어디인가?"', a: ['정면', '옆', '등 뒤'], ok: 2, prize: [{ gold: 150 }] },
  { q: '"물웅덩이에 선 적에게 던질 카드는?"', a: ['불꽃', '번개', '그림자'], ok: 1, prize: [{ item: 'it_thunder_bomb', qty: 2 }] },
  { q: '"나눌수록 커지는 것은?"', a: ['빵', '금화', '웃음'], ok: 2, prize: [{ item: 'it_feast', qty: 2 }] },
  { q: '"매일 죽고 매일 태어나지만 한 번도 묻힌 적이 없는 것은?"', a: ['해', '꽃', '소문'], ok: 0, prize: [{ item: 'eq_lucky_ribbon', qty: 1 }] },
  { q: '"문을 잠근 사람이 평생 들고 다니는 것은?"', a: ['열쇠', '미련', '둘 다'], ok: 2, prize: [{ item: 'eq_gambler_knife', qty: 1 }] },
];
const GENT = ['카드 치는 신사', 'folk_captain'];

// ---------------------------------------------------------------------------
// 시련의 탑
// ---------------------------------------------------------------------------
export const TOWER_FIRST_PRIZES = Object.freeze({ 5: 'eq_dawn_ring', 10: 'eq_dawn_tiara', 15: 'eq_dawn_raiment', 20: 'eq_dawnsword', 25: 'eq_dawnstaff', 30: 'eq_relic_abyss' });

export function getTower(state) {
  if (!state.world.tower) state.world.tower = { best: 0, floor: 0, pot: { gold: 0, items: {} } };
  return state.world.tower;
}

/** 한 층을 이기면 쌓이는 상. 내려가기로 정해야 손에 들어온다. */
export function towerFloorReward(floor) {
  const items = {};
  items[floor % 3 === 0 ? 'mat_star_ore' : floor % 2 ? 'mat_iron_ore' : 'mat_mana_shard'] = 1 + Math.floor(floor / 6);
  if (floor % 5 === 0) {
    items.mat_star_ore = (items.mat_star_ore || 0) + 2;
    items.it_elixir = 1;
  }
  return { gold: 60 + floor * 22, items };
}

const climb = (floor) => ({ battle: `${TOWER_PREFIX}${floor}`, mode: 'normal', after: 'tower_next' });
const potText = (pot) => {
  const list = Object.entries(pot.items).map(([id, n]) => got(id, n));
  return [`${pot.gold} G`, ...list].join(', ');
};
const STELE = '별의 제단';

// ---------------------------------------------------------------------------
// 사건 목록
// ---------------------------------------------------------------------------
export const EVENTS = Object.freeze({
  // ---- 엘름하트 ----
  trainer() {
    const H = ['훈련 교관 하겐', 'folk_captain'];
    const topic = (label, ...lines) => opt(label, lines.map((l) => say(H, l)));
    return [ask(say(H, '왔나. 오늘은 무엇이 궁금하지?'), [
      topic('자리 싸움', '등 뒤를 잡으면 피해가 크게 뛴다. 마주 보고 힘자랑하는 건 멋이지 전술이 아니야.', '적을 사이에 두고 동료와 마주 서면 협공이 터진다. 밀쳐 내는 기술로 적을 동료 앞에 떨어뜨리는 것도 방법이지.'),
      topic('영창 끊기', '보스 위에 막대가 차오르면 큰 게 온다는 뜻이다. 다 차기 전에 때려서 깎아 내면 놈이 휘청하고, 그때가 기회야.', '망치와 방패는 영창을 더 크게 흔든다. 브론 같은 친구가 있으면 편하지.'),
      topic('땅과 속성', '물에 선 적에게는 번개와 얼음, 풀숲에는 불. 땅이 네 편이 되게 해라.', '바닥이 붉게 물들면 곧 터질 자리다. 욕심내지 말고 비켜서.'),
      topic('장비 고르기', '같은 세트를 둘, 셋 모으면 숨은 힘이 깨어난다. 강적마다 품은 세트가 다르지.', '안 쓰는 건 대장간에서 녹여라. 재료가 되고, 재료는 강화가 된다.'),
      leave('다음에 듣겠습니다'),
    ])];
  },

  town_board(state) {
    const f = state.flags;
    const notes = [
      !f.marcoJoined && '「경비대」 성문 근무자 마르코의 휴가 신청이 여섯 해째 반려됨. 사유: 본인이 거절.',
      !f.bronJoined && (f.golemDefeated ? '「대장간」 주인장이 짐을 싸고 있다는 소문. 확인 바람.' : '「대장간」 폐광 안쪽 문 열쇠는 대장장이 집안에서 보관 중. 함부로 들어가지 말 것.'),
      !f.ellenJoined && '「찾습니다」 노래의 마지막 줄이 적힌 악보. 바람에 날려 동쪽 가도의 폐광 쪽으로 감. — 엘렌',
      !f.mongleJoined && '「목격담」 은월 호수 동쪽 갈대밭에서 분홍색 슬라임을 보았음! 푸딩 냄새를 좋아하는 듯. — 티나',
      !f.garretJoined && '「리베른 소식」 항구에 외눈 소매치기가 나타남. 지갑을 조심할 것.',
      !f.alphaDefeated && '「경고」 은월 호수 서쪽에 붉은 갈기의 늑대 우두머리가 출몰.',
      !f.hagDefeated && '「경고」 실피드 숲 서쪽 길은 안개 늪으로 이어짐. 등불이 켜진 순서를 기억할 것.',
      !f.cryptKingDefeated && f.treantDefeated && '「성당」 잿빛 유적 남서쪽 구석의 계단에서 찬 바람이 올라옴. 여분의 옷을 챙길 것.',
      !f.starMapFound && '「리베른 등대」 별자리에 관심 있는 분, 차 한잔하러 오세요. 호수의 탑 이야기를 들려드립니다.',
      '「길드」 강한 몬스터일수록 좋은 장비를 품고 있다. 몬스터 도감을 채워 보자.',
    ].filter(Boolean);
    return notes.slice(0, 5).map((t) => tell('마을 게시판', t));
  },

  inn_elm(state, ctx) {
    const jelly = owned(state, 'mat_slime_jelly');
    const wants = !state.flags.mongleJoined && !owned(state, 'key_pudding');
    const pudding = opt(`특제 푸딩을 부탁한다 (말랑 젤리 ${Math.min(jelly, 3)}/3)`, [
      say(ROSE, '어머, 신선한 젤리네! 잠깐만 기다려요. 우유를 데우고, 설탕을 태우고….'), say(ROSE, '자, 달빛 여관 특제 푸딩! 식기 전에… 아, 푸딩은 식혀야 맛있지. 호호.'),
    ], [{ take: 'mat_slime_jelly', qty: 3 }, { item: 'key_pudding', qty: 1 }]);
    return inn(state, ctx, ROSE, '달빛 여관에 어서 와요! 이불은 오늘 아침에 털었답니다.', 30, [
      wants && { ...pudding, disabled: jelly < 3 },
      opt('요즘 소식을 묻는다', [say(ROSE, state.flags.golemDefeated ? '폐광이 조용해졌다면서요? 광부들이 묵으러 올지도 모르겠네. 침대를 더 들여야겠어요.' : '남쪽 은월 호수에 밤마다 노랫소리가 들린대요. 우리 집 시인 말고요. 더 잘 부르는 쪽.'), say(ROSE, '동료가 많아지면 쉬는 사람도 생기죠? 걱정 말아요. 쉬는 동안에도 배우는 게 있답니다.')]),
    ]);
  },

  inn_liberne(state, ctx) {
    return inn(state, ctx, BARDO, '물고기 꼬리에 잘 왔소. 술은 안 파오, 손님들은 주스요.', 60, [
      opt('떠도는 소문을 묻는다', [
        say(BARDO, state.flags.garretJoined ? '외눈 친구가 일행이라고? 허, 그 녀석 외상값은 갚고 갔나 모르겠네.' : '창고에 외눈 사내가 산다오. 소매치기지. 그런데 이상하게 아무도 신고를 안 해.'),
        say(BARDO, state.flags.lakeQueenDefeated ? '호수가 잔잔해졌다지? 뱃사람들이 당신들 이름으로 건배하더군. 주스로.' : '호수 한가운데 탑에 가려면 다리를 건너야 하는데, 다리에는 여왕이 산다오. 사랑이 많은 분이지. 무섭게.'),
      ]),
    ]);
  },

  hearth_talk: (state, ctx) => talkMenu(state, ctx, '벽난로'),

  campfire(state, ctx) {
    const { node } = ctx;
    const ready = nodeRested(state, node.id, 3);
    return [ask({ ...tell(node.name, ready ? '잔불이 남아 있다. 앉으면 몸이 조금 녹을 것 같다.' : '장작이 거의 다 탔다. 다시 불을 키우려면 시간이 걸리겠다.'), choiceTitle: '모닥불' }, [
      { ...opt('쉬어 간다 (HP·MP 절반 회복)', [tell(node.name, '장작이 탁, 하고 튀었다. 모두의 어깨에서 힘이 빠진다.')], [{ rest: 0.5 }, { useNode: node.id }, { bond: 'all', amount: 3 }, { sfx: 'heal' }]), disabled: !ready },
      opt('이야기를 나눈다', talkMenu(state, ctx, node.name)), leave('일어선다'),
    ])];
  },

  // ---- 동료를 만나다 ----
  marco_talk(state, ctx) {
    if (!state.flags.ravenJoined || state.flags.marcoJoined) return null;
    const M = 'marco';
    return [
      say(M, '기사님! 가도의 도적을 정리하셨다는 소식, 성문까지 들렸습니다.'), say(M, '실은 어머니께서 그러시더군요. "성문은 걸어서 도망가지 않는다"고.', '...'),
      ask(say(M, '그래서… 저, 휴가를 내도 되겠습니까? 문 바깥을 지키는 휴가 말입니다.'), [
        opt('함께 가자, 마르코', [say('k', '방패가 필요했어. 잘 부탁한다.'), say(M, '예! 휴가 중에도 근무는 철저히 하겠습니다!', '!')], [{ recruit: 'marco', level: 2 }, { flag: 'marcoJoined' }]),
        opt('지금은 성문을 부탁해', [say(M, '알겠습니다! 언제든 불러 주십시오. 여기 있겠습니다. 늘 그랬듯이.')]),
        ctx.defaultDialogueId && opt('다른 이야기를 한다', ctx.defaultLines),
      ]),
    ];
  },

  ellen_talk(state) {
    if (state.flags.ellenJoined) return null;
    const E = 'ellen';
    if (owned(state, 'key_song_sheet')) {
      return [
        say('k', '혹시 이 종이, 당신 건가?'), say(E, '…바람이 돌려줬군요. 아니, 당신이. 어디 봐요, 마지막 줄이….', '!'),
        say(E, '"끝은 네가 불러라." …하. 정말이지, 그 스승다워요.'),
        ask(say(E, '끝을 부르려면 끝을 봐야겠죠. 당신들의 이야기, 옆에서 들어도 될까요?'), [
          opt('노래가 있는 여행이라, 좋지', [say(E, '그럼 첫 소절은 발소리로 할게요. 자, 걸어요!', '♪')], [{ take: 'key_song_sheet', qty: 1 }, { recruit: 'ellen', level: 4 }, { flag: 'ellenJoined' }]),
          opt('조금 더 생각해 볼게', [say(E, '천천히요. 쉼표도 노래의 일부니까.')]),
        ]),
      ];
    }
    if (!state.flags.ravenJoined || state.flags.ellenAsked) return null;
    return then([say(E, '잠깐만요, 여행자님들. 동쪽 가도로 가시죠? 부탁이 하나 있어요.'), say(E, '악보 한 장을 바람에 놓쳤어요. 노래의 마지막 줄이 적힌 종이인데, 절벽 쪽 폐광으로 날아가 버렸죠.'), say(E, '혹시 보거든 주워 주세요. 끝이 없는 노래는… 밤에 잠이 안 오거든요.', '...')], [{ flag: 'ellenAsked' }]);
  },

  bron_talk(state) {
    const f = state.flags;
    if (f.bronJoined || !f.ravenJoined) return null;
    const B = 'bron';
    const shop = opt('물건부터 보자', null, [{ shop: 'weapon' }]);
    if (f.golemDefeated) {
      return [
        say(B, '…골렘이 멈췄다고. 교대 종료, 라고 했단 말이지.', '...'), say(B, '아버지는 그놈이 사람을 업고 나오는 걸 봤어. 그래서 문을 잠그면서도 부수지는 못하셨지.'),
        ask(say(B, '가게는 토비한테 맡기면 돼. 나도 한 번쯤, 내가 만든 물건이 어떻게 쓰이는지 봐야겠다. 데려가라.'), [
          opt('망치 한 자루가 든든하군', [say(B, '검은 가끔 갈아야 하고 사람은 가끔 두드려야 한다. 각오해라, 하하!', '!')], [{ recruit: 'bron', level: 4 }, { flag: 'bronJoined' }]), shop, leave('나중에 이야기하자'),
        ]),
      ];
    }
    if (!f.mineKeyGiven) {
      return [
        say(B, '가도에 다녀왔다고? …그럼 북서쪽 폐광 입구도 봤겠군.'), say(B, '안쪽 문은 우리 아버지가 잠갔다. 안에 골렘이 하나 남아 있거든. 서른 해째 혼자 순찰을 돌아.'),
        ask(say(B, '언젠가 누가 멈춰 줬으면 했다. 열쇠를 줄 테니, 갈 거면 단단히 준비하고 가라.'), [opt('열쇠를 받는다', [say(B, '광석은 캐는 대로 가져. 대신 욕심부리면 고블린이 몰려온다.')], [{ item: 'key_mine_key', qty: 1 }, { flag: 'mineKeyGiven' }]), shop, leave('아직은 이르다')]),
      ];
    }
    return null;
  },

  mongle_meet(state) {
    const M = 'mongle';
    if (!owned(state, 'key_pudding')) {
      return [tell('분홍 슬라임', '뽀잉? (분홍색 슬라임이 이쪽을 올려다본다. 배가 고픈 것 같다.)'), say('k', '…싸울 생각은 없어 보이는데.'), say('seria', '귀여워라! 뭔가 달콤한 걸 주면 친해질 수 있을까요? 여관의 로즈 아주머니라면 아실지도 몰라요.')];
    }
    return [
      tell('분홍 슬라임', '뽀… 뽀잉!! (가방 쪽으로 온몸이 기울어진다.)'),
      ask(say('seria', '푸딩 냄새를 맡았나 봐요! 어떡할까요?'), [
        opt('푸딩을 건넨다', [
          tell('분홍 슬라임', '(푸딩이 슬라임 안으로 사라졌다. 잠시 뒤, 온몸이 하트 모양으로 부르르 떨린다.)'), say('seria', '이름을 지어 줘야겠어요. 몽글몽글하니까… 몽글이!', 'heart'),
          say(M, '뽀잉! (카이엔의 머리 위로 뛰어올랐다. 내려올 생각이 없다.)', '♪'),
        ], [{ take: 'key_pudding', qty: 1 }, { recruit: 'mongle', level: 3 }, { flag: 'mongleJoined' }]),
        leave('내가 먹는다 (…사실은 다음에 준다)'),
      ]),
    ];
  },

  garret_meet(state) {
    if (state.flags.garretMet) return null;
    const G = ['외눈의 사내', 'bandit_scout'];
    const lost = Math.min(state.gold, 150);
    return then([
      say(G, '어이쿠! 미안, 미안. 앞을 반밖에 못 봐서 말이야.', 'sweat'), say('k', '괜찮아. 다친 데는….'), say(G, '없어, 없어. 좋은 하루 보내라고, 기사 나리!'),
      ...(has(state, 'raven') ? [say('raven', '…카이엔. 주머니 확인해 봐.', '...')] : []), say('k', lost > 0 ? `지갑이… 가벼워졌다! (${lost} G를 잃었다)` : '지갑이…! 원래 비어 있었군.', '!'), say('seria', '저쪽이에요! 창고 쪽으로 달아났어요!'),
    ], [{ gold: -lost }, { flag: 'garretMet' }, { flag: 'garretDebt', value: lost }]);
  },

  garret_ware(state) {
    const f = state.flags;
    // 결투 뒤에야 "나는 가렛"이라고 밝힌다. 그 전에는 거리에서처럼 '외눈의 사내'다
    const G = f.garretBeaten ? 'garret' : ['외눈의 사내', 'bandit_scout'];
    const debt = Number(f.garretDebt) || 0;
    if (!f.garretBeaten) {
      return [
        say(G, '호오, 여기까지 따라왔어? 지갑 하나 때문에 이렇게 열심인 기사는 처음인데.'), ...(has(state, 'seria') ? [say('seria', '잠깐만요. 저 상자 뒤에… 아이들이 있어요.', '...')] : []),
        ask(say(G, '돌려받고 싶으면 실력으로 가져가. 애들은 건드리지 말고.'), [
          opt('그 조건이면 받아들이지', then([say(G, '좋아. 규칙이 있는 싸움은 오랜만이네!', '!')], [{ battle: 'grp_garret_duel', mode: 'normal', after: 'garret_after' }])), leave('지금은 물러난다'),
        ]),
      ];
    }
    if (owned(state, 'key_old_locket')) {
      return [
        say('k', '늪의 마녀가 이걸 갖고 있었어. 네 것인가?'), say(G, '…….', '...'), say(G, '…맞아. 뚜껑 안쪽, 왼쪽이 나고 오른쪽이 여동생이야. 십 년 만에 보는 얼굴이군.'),
        ask(say(G, '창고 애들은 부두 사람들이 돌봐 주기로 했어. 나는 빚을 갚아야겠는데, 몸으로 때워도 되나?'), [
          opt('지갑을 노리지 않는다면', [say(G, '약속하지. …네 지갑은 무게를 다 외워서 이제 재미도 없어.')], [{ take: 'key_old_locket', qty: 1 }, { gold: debt * 2 }, { recruit: 'garret', level: 5 }, { flag: 'garretJoined' }]), leave('조금 더 생각해 보지'),
        ]),
      ];
    }
    return [say(G, '또 왔어? 돈은 갚는다니까. 조금씩. 아주 조금씩.'), say(G, '늪의 마녀 그리멜다는 반짝이는 걸 모아. 내 로켓도 그 벽에 걸려 있을 거야. …찾아 달라는 말은 아니고.')];
  },

  garret_after(state) {
    const G = 'garret';
    return then([
      say(G, '하아, 하아…. 졌다. 졌어. 그 검, 도둑 잡기엔 너무 아까운 거 아니야?', 'sweat'), say('k', '아이들 약값이었나.'), say(G, '…담요랑 빵도. 왜, 창피하게 만들 셈이야?'),
      say(G, '나는 가렛. 십 년 전에 잃어버린 로켓을 찾고 있어. 늪의 마녀가 주워 갔다는 소문까지는 들었는데, 혼자서는 못 가겠더군.'),
      ...(has(state, 'seria') ? [say('seria', '안개 늪이라면 실피드 숲 서쪽이에요. 카이엔, 우리….')] : []), say('k', '지나는 길이면 들러 보지.'),
    ], [{ flag: 'garretBeaten' }, { bond: 'all', amount: 4 }]);
  },

  // ---- 리베른 ----
  card_game(state) {
    const n = Number(state.flags.riddles) || 0;
    if (n >= RIDDLES.length) return [say(GENT, '카드를 다 뒤집으셨소. 이제 남은 건 하나, 삶이라는 수수께끼인데… 그건 나도 답을 모르오.')];
    if (!nodeRested(state, 'card_game', 1)) return [say(GENT, '틀린 문제는 걸으면서 생각하는 법이오. 한바탕 싸우고 오시오.')];
    const r = RIDDLES[n];
    return [say(GENT, `내 카드에는 숫자 대신 수수께끼가 적혀 있소. 맞히면 상을 드리리다. (${n + 1}/${RIDDLES.length}장)`), ask({ ...say(GENT, r.q), choiceTitle: '카드를 고른다' }, r.a.map((label, i) => (i === r.ok
      ? opt(label, [say(GENT, `정답이오! 약속대로 ${describe(r.prize)}${josa(describe(r.prize), '을', '를')} 드리지.`, '!')], [...r.prize, { flag: 'riddles', value: n + 1 }])
      : opt(label, [say(GENT, '허허, 아깝소. 답은 늘 길 위에 있다오.')], [{ useNode: 'card_game' }])))) ];
  },

  stargazer(state) {
    const OLD = ['별지기 노인', 'folk_keeper'];
    if (state.flags.starMapFound) return [say(OLD, `탑은 잘 있던가? ${state.world.tower?.best ? `${state.world.tower.best}층까지 올랐다고 별들이 그러더군.` : '호수 한가운데, 다리 건너에 있네.'}`), say(OLD, '다섯 층마다 문지기가 바뀌지. 욕심은 배낭에 넣고, 겁은 주머니에 넣고 오르게. 겁은 꺼내 쓰기 쉬워야 하거든.')];
    const right = ['배', '늑대', '왕관'];
    const menu = (step, wrong) => {
      const options = [['왕관', '배', '늑대'], ['늑대', '왕관', '배'], ['배', '왕관', '늑대']][step];
      return [ask({ ...say(OLD, ['가장 먼저 떠오르는 별자리는?', '그다음은?', '새벽에 홀로 남는 것은?'][step]), choiceTitle: '별자리를 잇는다' }, options.map((label) => {
        const ok = !wrong && label === right[step];
        if (step < 2) return opt(label, menu(step + 1, !ok));
        return ok
          ? opt(label, [say(OLD, '…그래. 하늘을 읽을 줄 아는 눈이야. 이 지도를 가져가게. 탑의 문이 자네들을 알아볼 걸세.', '!')], [{ item: 'key_star_map', qty: 1 }, { flag: 'starMapFound' }])
          : opt(label, [say(OLD, '차례가 틀렸네. 등대 선반에 내가 그린 그림을 다시 보고 오게.')]);
      }))];
    };
    return [say(OLD, '호수 위의 탑이 보인다고? 요즘 젊은이치고 눈이 좋군.'), say(OLD, '탑의 문은 별자리가 떠오르는 차례를 아는 사람에게만 열린다네. 자네는 아는가?'), ...menu(0, false)];
  },

  fishing(state, ctx) {
    if (!nodeRested(state, ctx.node.id, 2)) return [tell('낚시', '물결이 어지럽다. 조금 있다가 다시 오자.')];
    const steps = fishStep(state, ctx, 0);
    return [{ ...tell('낚시', '낚싯줄을 드리웠다. 물결이 잔잔하다….'), action: { type: 'effects', list: [{ useNode: ctx.node.id }] } }, ...steps];
  },

  // ---- 폐광 ----
  ore_dig(state, ctx) {
    if (!nodeRested(state, ctx.node.id, 4)) return [tell(ctx.node.name, '방금 캔 자리다. 벽이 다시 무르익으려면 시간이 걸리겠다.')];
    const steps = digStep(state, ctx, 0);
    return [{ ...tell(ctx.node.name, '벽에 붉은 결이 보인다. 곡괭이를 들었다.'), action: { type: 'effects', list: [{ useNode: ctx.node.id }] } }, ...steps];
  },

  mine_door(state) {
    const name = '잠긴 안쪽 문';
    if (!owned(state, 'key_mine_key')) return [tell(name, '녹슨 쇠문이 굳게 잠겨 있다. 문 너머에서 쿵, 쿵, 일정한 발소리가 들린다.'), say('k', '누군가 열쇠를 갖고 있을 텐데…. 마을 대장간에 물어보자.')];
    return then([tell(name, '브론의 열쇠를 돌리자, 서른 해 묵은 빗장이 비명을 지르며 풀렸다.'), say('k', '발소리가 멈췄어. …우리가 온 걸 알아챘군.')], [{ flag: 'mineDoorOpen' }, { sfx: 'switch' }]);
  },

  song_sheet(state, ctx) {
    return then([tell('바람에 날린 종이', '먼지 속에 악보 한 장이 떨어져 있다. 마지막 줄만 다른 사람의 글씨다.'), say('seria', '광장의 음유시인님이 찾던 게 이걸까요?')], [{ item: 'key_song_sheet', qty: 1 }, { doneNode: ctx.node.id }]);
  },

  mimic_chest(state, ctx) {
    const { node } = ctx;
    const fight = (mode) => [{ doneNode: node.id }, { battle: 'grp_mimic', mode }];
    return [...(has(state, 'garret') ? [say('garret', '잠깐. 경첩이 숨을 쉬고 있어. 저건 상자가 아니야.', '!')] : []), ask(tell(node.name, '먼지 쌓인 상자가 덩그러니 놓여 있다. 왠지 주위에만 발자국이 없다.'), [
      opt('그냥 연다', then([tell(node.name, '상자가 먼저 입을 열었다!')], fight('ambush'))),
      opt('살짝 두드려 본다', [tell(node.name, '똑똑. …안에서 "없는데요" 하는 소리가 났다.'), ask(tell(node.name, '어떻게 할까?'), [opt('힘껏 걷어찬다', then([tell(node.name, '"아야!" 상자가 이빨을 드러냈다! 놀란 쪽은 저쪽이다.')], fight('preemptive'))), leave('예의 바르게 물러난다')])]),
      has(state, 'garret') && opt('가렛에게 맡긴다', then([say('garret', '자물쇠 대신 턱을 따 주지. 하나, 둘….'), tell(node.name, '상자가 비명을 지르며 벌떡 일어섰다!')], fight('preemptive'))), leave('건드리지 않는다'),
    ])];
  },

  // ---- 늪과 숲 ----
  old_shrine(state, ctx) {
    const { node, rng } = ctx;
    const blood = ['eq_relic_lion', 'eq_relic_fang', 'eq_relic_wall'][Math.floor(rng.next() * 3)];
    const done = { doneNode: node.id };
    return [ask(tell(node.name, '이끼 낀 제단에 세 개의 그릇이 놓여 있다. 하나에는 동전이, 하나에는 마른 핏자국이, 하나에는 아무것도 없다.'), [
      { ...opt('금화를 올린다 (200 G)', [tell(node.name, '금화가 물처럼 녹아 사라지고, 그릇에 맑은 영약이 고였다.')], [{ gold: -200 }, { item: 'it_elixir', qty: 1 }, { item: 'it_revive_leaf', qty: 1 }, done]), disabled: state.gold < 200 },
      opt('피를 한 방울 떨어뜨린다 (전원 HP -35%)', [tell(node.name, `제단이 붉게 달아오르더니, ${itemName(blood)}${josa(itemName(blood), '이', '가')} 떠올랐다.`)], [{ hurt: 0.35 }, { item: blood, qty: 1 }, done]),
      has(state, 'aira') && opt('아이라에게 문자를 읽어 달라 한다', [say('aira', '잠깐만요. "세 그릇은 하나다. 빈 그릇에 이름을 담아라." …이름? 아이라!'), tell(node.name, '빈 그릇에 별빛이 차올랐다. 제단이 만족한 듯 낮게 울린다.')], [{ rest: 1 }, { item: 'mat_star_ore', qty: 1 }, { bond: 'aira', amount: 12 }, done]),
      opt('조용히 기도한다', [tell(node.name, '따뜻한 바람이 지나갔다. 모두의 상처가 아물었다.')], [{ rest: 1 }, { sfx: 'heal' }, done]), leave('그냥 지나간다'),
    ])];
  },

  cursed_spring(state, ctx) {
    const { node, rng } = ctx;
    const good = rng.chance(0.55);
    const coin = rng.pick([{ item: 'it_ether_high', qty: 1 }, { item: 'mat_mana_shard', qty: 2 }, { item: 'it_spirit_tonic', qty: 1 }]);
    const done = { doneNode: node.id };
    return [ask(tell(node.name, '물이 소리 없이 차오르고 있다. 바닥에 무언가 반짝인다. 냄새는… 나쁘지 않다.'), [
      opt('마셔 본다', good ? [tell(node.name, '달다! 온몸에 힘이 돈다.')] : [tell(node.name, '…쓰다. 속이 뒤집힌다! 모두 잠시 주저앉았다.')], good ? [{ rest: 1 }, { item: 'it_ether_high', qty: 1 }, done] : [{ hurt: 0.3 }, done]),
      opt('동전을 던진다 (10 G)', [tell(node.name, `퐁. 잠시 뒤 물속에서 ${describe([coin])}${josa(describe([coin]), '이', '가')} 떠올랐다. 거스름돈인 모양이다.`)], [{ gold: -10 }, coin, done]),
      has(state, 'seria') && opt('세리아에게 정화를 부탁한다', [say('seria', '루미나시여, 이 물이 본래의 얼굴을 찾게 하소서.'), tell(node.name, '검은 기운이 걷히고, 바닥의 보물이 드러났다!')], [{ rest: 0.5 }, { item: 'it_elixir', qty: 1 }, { bond: 'seria', amount: 10 }, done]),
      has(state, 'mongle') && opt('몽글이가 뛰어든다', [say('mongle', '뽀잉!! (물을 전부 마셔 버렸다. 바닥에 있던 것들이 몸속에서 짤랑거린다.)')], [{ gold: 260 }, { item: 'mat_mana_shard', qty: 2 }, { bond: 'mongle', amount: 12 }, done]), leave('물러선다'),
    ])];
  },

  // ---- 묘역 ----
  coffin(state, ctx) {
    const { node, rng } = ctx;
    const prize = rng.pick(['eq_skull_mask', 'eq_frost_glaive', 'eq_relic_gale']);
    const done = { doneNode: node.id };
    const angry = rng.chance(0.6);
    return [ask(tell(node.name, '뚜껑 틈으로 찬 김이 새어 나온다. 안쪽에서 손톱으로 긁는 소리가 난다.'), [
      opt('뚜껑을 연다', angry ? then([tell(node.name, '얼어붙은 근위병들이 일어섰다! "…교대 시간… 아니다…."')], [done, { item: prize, qty: 1 }, { battle: 'grp_crypt_guard', mode: 'normal' }]) : [tell(node.name, `안에는 아무도 없었다. 대신 ${itemName(prize)}${josa(itemName(prize), '이', '가')} 놓여 있다.`)], angry ? [] : [{ item: prize, qty: 1 }, done]),
      has(state, 'ellen') && opt('엘렌이 노래를 불러 준다', [say('ellen', '긴 밤이었죠. 이 노래가 끝나면 아침이에요.', '♪'), tell(node.name, `긁는 소리가 멎었다. 뚜껑이 스스로 열리고, 잠든 기사가 ${itemName(prize)}${josa(itemName(prize), '을', '를')} 내밀고 있다.`)], [{ item: prize, qty: 1 }, { item: 'mat_mana_shard', qty: 2 }, { bond: 'ellen', amount: 12 }, done]),
      has(state, 'marco') && opt('마르코가 경례한다', [say('marco', '엘름하트 경비대 마르코, 교대하러 왔습니다! 이제 쉬셔도 됩니다!'), tell(node.name, `안에서 딱, 하고 뒤꿈치 붙이는 소리가 났다. 뚜껑 위에 ${itemName(prize)}${josa(itemName(prize), '이', '가')} 놓였다.`)], [{ item: prize, qty: 1 }, { bond: 'marco', amount: 12 }, done]), leave('그냥 둔다'),
    ])];
  },

  // ---- 시련의 탑 ----
  tower_altar(state) {
    const t = getTower(state);
    const from = Math.floor(t.best / 5) * 5 + 1;
    const start = (floor) => [{ tower: { floor, pot: { gold: 0, items: {} } } }, climb(floor)];
    const prizes = Object.entries(TOWER_FIRST_PRIZES).map(([f, id]) => `${f}층 ${t.best >= Number(f) ? '(받음)' : itemName(id)}`).join(' · ');
    return [ask({ ...tell(STELE, t.best ? `제단의 별이 ${Math.min(t.best, 30)}개 켜져 있다. 최고 기록은 ${t.best}층.` : '제단에 별 모양의 홈이 파여 있다. 손을 얹으면 계단이 나타날 것 같다.'), choiceTitle: '시련의 탑' }, [
      opt('1층부터 도전한다', null, start(1)), from > 1 && opt(`${from}층부터 도전한다`, null, start(from)), opt('첫 돌파 선물을 본다', [tell(STELE, prizes)]), leave('돌아간다'),
    ])];
  },

  tower_next(state) {
    const t = getTower(state);
    const floor = t.floor;
    const reward = towerFloorReward(floor);
    const first = floor > t.best ? TOWER_FIRST_PRIZES[floor] : null;
    const items = { ...t.pot.items };
    for (const [id, n] of Object.entries(reward.items)) items[id] = (items[id] || 0) + n;
    const pot = { gold: t.pot.gold + reward.gold, items };
    const gain = [{ tower: { best: Math.max(t.best, floor), pot } }, { rest: floor % 5 === 0 ? 1 : 0.2 }, ...(first ? [{ item: first, qty: 1, title: `${floor}층 첫 돌파!` }] : [])];
    const claim = [{ gold: pot.gold }, ...Object.entries(items).map(([item, qty]) => ({ item, qty })), { tower: { floor: 0, pot: { gold: 0, items: {} } } }, { sfx: 'chest' }];
    return [{ ...tell(`시련의 탑 ${floor}층 돌파`, floor % 5 === 0 ? '수문장이 빛으로 흩어졌다. 별빛이 모두의 상처를 씻어 준다.' : '계단 위에서 새로운 별이 켜졌다. 숨을 조금 고른다.'), onEnter: { type: 'effects', list: gain } },
      ask({ ...tell(STELE, `지금까지 모은 것: ${potText(pot)}`), choiceTitle: floor % 5 === 4 ? '다음은 수문장이다' : '더 오를까?' }, [opt(`${floor + 1}층으로 오른다`, null, [{ tower: { floor: floor + 1 } }, climb(floor + 1)]), { ...opt('모은 것을 들고 내려간다', null, claim), isCancel: true }])];
  },
});

const FRESH = {
  marco_talk: (s) => s.flags.ravenJoined && !s.flags.marcoJoined,
  ellen_talk: (s) => !s.flags.ellenJoined && (owned(s, 'key_song_sheet') > 0 || (s.flags.ravenJoined && !s.flags.ellenAsked)),
  bron_talk: (s) => !s.flags.bronJoined && ((s.flags.ravenJoined && !s.flags.mineKeyGiven) || s.flags.golemDefeated),
  garret_ware: (s) => !s.flags.garretBeaten || owned(s, 'key_old_locket') > 0,
  mongle_meet: (s) => owned(s, 'key_pudding') > 0,
  stargazer: (s) => !s.flags.starMapFound,
  inn_elm: (s) => !s.flags.mongleJoined && !owned(s, 'key_pudding') && owned(s, 'mat_slime_jelly') >= 3,
};

/** 말을 걸면 새 일이 벌어지는 사람인지 (머리 위 말풍선 표시) */
export function isEventFresh(eventId, state) {
  return Boolean(FRESH[eventId]?.(state));
}

export function buildEvent(eventId, state, ctx) {
  return EVENTS[eventId]?.(state, ctx) || null;
}
