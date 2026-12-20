/** 인연: 함께 싸우고 모닥불에서 이야기를 나눌수록 깊어지고, 단계마다 새 힘이 깨어난다. */
export const BOND_STEPS = Object.freeze([0, 40, 110, 220, 380]); // 1~5단계
export const MAX_BOND = BOND_STEPS.length;

const burst = { startCp: 30 };

export const BOND_REWARDS = Object.freeze({
  seria: { 2: { heal: 0.1 }, 3: { regenMp: 3 }, 4: { lastStand: 1 }, 5: { heal: 0.2, ...burst } },
  raven: { 2: { critDmg: 0.15 }, 3: { firstTurn: 25 }, 4: { double: 0.1 }, 5: { bossDmg: 0.12, ...burst } },
  aira: { 2: { mpCost: 0.08 }, 3: { magicDmg: 0.08 }, 4: { regenMp: 4 }, 5: { magicDmg: 0.1, ...burst } },
  marco: { 2: { guard: 0.04 }, 3: { counter: 0.2 }, 4: { lastStand: 1 }, 5: { guard: 0.06, ...burst } },
  ellen: { 2: { regenMp: 3 }, 3: { firstTurn: 25 }, 4: { cpGain: 0.2 }, 5: { heal: 0.25, ...burst } },
  bron: { 2: { poise: 0.15 }, 3: { pierce: 0.1 }, 4: { regenHp: 0.03 }, 5: { critDmg: 0.3, ...burst } },
  garret: { 2: { luck: 0.1 }, 3: { backDmg: 0.12 }, 4: { killCp: 20 }, 5: { execute: 0.2, ...burst } },
  mongle: { 2: { regenHp: 0.03 }, 3: { thorns: 0.2 }, 4: { itemPower: 0.3 }, 5: { shieldStart: 0.25, ...burst } },
});

export const BOND_TITLES = Object.freeze(['', '길동무', '믿는 사이', '등을 맡긴 사이', '둘도 없는 벗', '성흔으로 이어진 인연']);
