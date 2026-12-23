/**
 * 필살기 연출표. 전투 엔진(타격 시점·효과음)과 화면(전용 연출)이 같은 시간표를 쓴다.
 * 시각은 모두 컷인이 끝난 뒤부터 잰 초 단위다.
 */

const CUT_IN = 0.95;

export const ULTIMATES = Object.freeze({
  ult_crimson_dawn: {
    cutIn: CUT_IN,
    length: 3.15,
    hitAt: [0.62, 0.92, 1.22],
    finalAt: 2.2,
    shout: '여명이여, 이 검에 깃들어라!',
    sfx: [[0, 'ult_charge'], [0.6, 'ult_slash'], [0.9, 'ult_slash'], [1.2, 'ult_slash'], [1.72, 'ult_focus'], [2.2, 'ult_boom']],
  },
  ult_saint_miracle: {
    cutIn: CUT_IN,
    length: 2.8,
    hitAt: [],
    finalAt: 1.45,
    shout: '빛이시여, 쓰러진 이들의 손을 잡아 주세요.',
    sfx: [[0, 'ult_choir'], [0.7, 'ult_choir'], [1.45, 'ult_bless']],
  },
  ult_tempest_barrage: {
    cutIn: CUT_IN,
    length: 3.3,
    hitAt: [1.15, 1.45, 1.75],
    finalAt: 2.45,
    stance: 'bow',
    shout: '하늘을 봐. 이미 늦었지만.',
    sfx: [[0.05, 'ult_charge'], [0.45, 'ult_arrow'], [1.05, 'ult_rain'], [1.45, 'ult_rain'], [2.12, 'ult_focus'], [2.45, 'ult_boom']],
  },
  ult_astral_cataclysm: {
    cutIn: CUT_IN,
    length: 3.6,
    hitAt: [0.72, 1.28],
    finalAt: 2.7,
    shout: '얼음, 번개, 그리고… 별!',
    sfx: [[0, 'ult_charge'], [0.7, 'ult_ice'], [1.26, 'ult_thunder'], [1.75, 'ult_meteor'], [2.7, 'ult_boom']],
  },
  ult_unfallen_citadel: {
    cutIn: CUT_IN,
    length: 2.9,
    hitAt: [0.95, 1.2],
    finalAt: 1.75,
    shout: '내 뒤로 물러서! 여긴 아무도 못 지나간다!',
    sfx: [[0, 'ult_charge'], [0.4, 'ult_stone'], [0.95, 'ult_slash'], [1.2, 'ult_slash'], [1.75, 'ult_stone']],
  },
  ult_starlight_finale: {
    cutIn: CUT_IN,
    length: 3.0,
    hitAt: [],
    finalAt: 1.8,
    shout: '자, 마지막 곡이에요. 다 같이 불러요!',
    sfx: [[0, 'ult_lute'], [0.6, 'ult_lute'], [1.2, 'ult_choir'], [1.8, 'ult_bless']],
  },
  ult_earthsplitter: {
    cutIn: CUT_IN,
    length: 2.9,
    hitAt: [1.0],
    finalAt: 1.7,
    shout: '달군 쇠는… 제때 두드려야지!',
    sfx: [[0, 'ult_charge'], [0.35, 'ult_focus'], [1.0, 'ult_stone'], [1.7, 'ult_boom']],
  },
  ult_moonless_heist: {
    cutIn: CUT_IN,
    length: 2.9,
    hitAt: [0.55, 0.7, 0.85, 1.0, 1.15],
    finalAt: 2.0,
    hideCaster: [0.42, 2.05],
    shout: '눈 감아. 금방 끝나.',
    sfx: [[0, 'ult_focus'], [0.55, 'ult_slash'], [0.85, 'ult_slash'], [1.15, 'ult_slash'], [2.0, 'ult_shatter']],
  },
  ult_royal_bounce: {
    tone: 'rose', // 컷인 띠의 색. 없으면 기술 속성을 따른다
    cutIn: CUT_IN,
    length: 2.8,
    hitAt: [1.15],
    finalAt: 1.75,
    hideCaster: [0.3, 2.15],
    shout: '뿌우우우우우—!',
    sfx: [[0, 'ult_bounce'], [0.35, 'ult_charge'], [1.15, 'ult_stone'], [1.75, 'ult_bounce']],
  },
  // 적의 대기술
  sk_abyssal_nova: {
    cutIn: 0.9,
    length: 2.5,
    hitAt: [],
    finalAt: 1.55,
    shout: '모든 빛은 심연으로 돌아간다!',
    sfx: [[0, 'ult_charge'], [0.7, 'ult_focus'], [1.55, 'ult_boom']],
  },
  sk_stigma_execution: {
    cutIn: 0.7,
    length: 1.9,
    hitAt: [],
    finalAt: 1.1,
    shout: '성흔의 이름으로 처형한다!',
    sfx: [[0, 'ult_charge'], [1.1, 'ult_boom']],
  },
  sk_worldroot_burst: {
    cutIn: 0.7,
    length: 1.9,
    hitAt: [],
    finalAt: 1.0,
    shout: '그오오오오오—!',
    sfx: [[0, 'ult_stone'], [1.0, 'ult_boom']],
  },
  sk_root_wave: { cutIn: 0.55, length: 1.8, hitAt: [], finalAt: 1.0, shout: '대지가 요동친다—', sfx: [[0, 'ult_stone'], [1.0, 'ult_boom']] },
  sk_leaf_tempest: { cutIn: 0.6, length: 2.1, hitAt: [0.7, 0.95], finalAt: 1.35, shout: '모두… 흩어져라…', sfx: [[0, 'ult_rain'], [0.6, 'ult_rain'], [1.35, 'ult_boom']] },
  sk_execution_marks: { cutIn: 0.6, length: 1.9, hitAt: [], finalAt: 1.1, shout: '표식은 거짓말을 하지 않는다!', sfx: [[0, 'ult_charge'], [1.1, 'ult_boom']] },
  sk_stigma_inferno: { cutIn: 0.6, length: 1.9, hitAt: [], finalAt: 1.0, shout: '가까이 온 것을 후회해라!', sfx: [[0, 'ult_charge'], [1.0, 'ult_boom']] },
  sk_stigma_ring: { cutIn: 0.6, length: 1.9, hitAt: [], finalAt: 1.0, shout: '도망칠 곳은 없다!', sfx: [[0, 'ult_charge'], [1.0, 'ult_boom']] },
  sk_chain_judgment: { cutIn: 0.7, length: 2.0, hitAt: [], finalAt: 1.15, shout: '죄의 무게를 함께 짊어져라!', sfx: [[0, 'ult_focus'], [1.15, 'ult_thunder'], [1.2, 'ult_boom']] },
  sk_shadow_lattice: { cutIn: 0.6, length: 1.9, hitAt: [], finalAt: 1.0, shout: '그림자가 너희를 기억한다.', sfx: [[0, 'ult_focus'], [1.0, 'ult_thunder']] },
  sk_abyss_judgment: { cutIn: 0.9, length: 2.6, hitAt: [], finalAt: 1.6, shout: '구원받지 못한 자들아, 가라앉아라!', sfx: [[0, 'ult_charge'], [0.8, 'ult_focus'], [1.6, 'ult_boom']] },
});

export function getUltimate(skillId) {
  return ULTIMATES[skillId] || null;
}
