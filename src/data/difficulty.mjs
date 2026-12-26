/**
 * 난이도. 언제든 바꿀 수 있고, 적의 수치, 전리품, 전투마다 아이템을 쓸 수 있는 횟수(itemLimit)에 영향을 준다.
 * itemLimit 은 일행 전체가 한 전투에서 쓰는 횟수다. 없으면 제한하지 않는다.
 */
export const DIFFICULTIES = Object.freeze({
  story: { id: 'story', name: '이야기', desc: '적이 약해 이야기와 탐험에 집중할 수 있다.', hp: 0.8, power: 0.7, spd: 0.96, luck: 0, reward: 1 },
  normal: { id: 'normal', name: '모험', desc: '장비를 갖추고 약점을 찌르면 이길 수 있다.', hp: 1.05, power: 1.05, spd: 1, luck: 0, reward: 1, itemLimit: 8 },
  hard: { id: 'hard', name: '도전', desc: '장비와 동료 조합이 승패를 가른다. 전술 게임에 익숙하다면 권한다.', hp: 1.2, power: 1.2, spd: 1.06, relentless: true, luck: 0.25, reward: 1.1, itemLimit: 6 },
  nightmare: { id: 'nightmare', name: '악몽', desc: '한 번의 실수가 전멸로 이어진다. 희귀한 전리품이 훨씬 잘 나온다.', hp: 1.4, power: 1.4, spd: 1.12, relentless: true, luck: 0.6, reward: 1.25, itemLimit: 4 },
});

export const DIFFICULTY_ORDER = Object.freeze(['story', 'normal', 'hard', 'nightmare']);

/** 난이도 창에서 이름 줄 오른쪽에 적는 아이템 한도. 설명 한 줄이 칸을 넘지 않게 따로 둔다. */
export function itemLimitLabel(difficulty) {
  return difficulty?.itemLimit ? `아이템 전투당 ${difficulty.itemLimit}번` : '아이템 제한 없음';
}

export function getDifficulty(gameState) {
  return DIFFICULTIES[gameState?.options?.difficulty] || DIFFICULTIES.normal;
}

/** 한 단계 쉬운 난이도. 이미 가장 쉬우면 null. */
export function getEasierDifficulty(id) {
  const idx = DIFFICULTY_ORDER.indexOf(id);
  return idx > 0 ? DIFFICULTIES[DIFFICULTY_ORDER[idx - 1]] : null;
}
