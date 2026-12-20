/**
 * 보스 대본. 체력 구간마다 국면이 바뀌고, 국면마다 정해진 순서로 행동한다.
 * rotation 항목
 *   'strike'            가장 좋은 공격을 스스로 고른다
 *   'cast:<기술>'        위험 칸을 예고하고 다음 차례에 터뜨린다
 *   'summon:<적>:<수>'   부하를 부른다(이미 있으면 공격으로 바꾼다)
 * rotation이 없는 국면은 보스 고유의 AI를 그대로 쓴다.
 */
import { WILD_SCRIPTS } from './wildlands.mjs';

export const BOSS_SCRIPTS = Object.freeze({
  ...WILD_SCRIPTS,
  boss_corrupted_treant: {
    title: '숲을 삼킨 고목',
    tagline: '수백 년의 기도가 저주로 뒤집혔다',
    phases: [
      {
        name: '깨어난 고목',
        rotation: ['strike', 'cast:sk_worldroot_burst', 'strike', 'cast:sk_root_wave'],
      },
      {
        at: 0.68,
        name: '뿌리의 미궁',
        text: '엘더브랜치가 대지에 뿌리를 내린다!',
        subtext: '저주받은 묘목이 생명력을 나눠 준다 — 먼저 베어라',
        buff: { id: 'def_up', duration: 3, value: 0.2 },
        terrain: { type: 'thorn', count: 4, turns: 8 },
        rotation: ['summon:cursed_sapling:2', 'cast:sk_root_wave', 'strike', 'cast:sk_worldroot_burst', 'strike'],
      },
      {
        at: 0.34,
        name: '마지막 낙엽',
        text: '고목이 온몸의 잎을 떨군다!',
        subtext: '폭풍의 눈은 나무 밑동이다 — 가까이 붙어라',
        mult: { atk: 1.12, mag: 1.12, spd: 1.15 },
        rotation: ['cast:sk_leaf_tempest', 'strike', 'summon:cursed_sapling:1', 'cast:sk_root_wave', 'strike'],
      },
    ],
  },

  cult_captain: {
    title: '성흔교단 수호대장',
    tagline: '"이 문을 지나려면 내 검부터 넘어라"',
    phases: [
      {
        name: '문지기의 검',
        rotation: ['strike', 'cast:sk_stigma_execution', 'strike', 'cast:sk_execution_marks'],
      },
      {
        at: 0.66,
        name: '폭주하는 성흔',
        text: '카르곤의 성흔이 불길을 토한다!',
        subtext: '몸에 표식이 새겨지면 흩어져라',
        mult: { atk: 1.1, mag: 1.1 },
        terrain: { type: 'ember', count: 4, turns: 8 },
        rotation: ['cast:sk_execution_marks', 'strike', 'cast:sk_stigma_inferno', 'summon:skeleton_knight:1', 'strike'],
      },
      {
        at: 0.3,
        name: '최후의 결계',
        text: '수호대장이 목숨을 불태운다!',
        subtext: '불길은 안쪽과 바깥쪽을 번갈아 태운다',
        buff: { id: 'atk_up', duration: 4, value: 0.2 },
        mult: { spd: 1.18 },
        rotation: ['cast:sk_stigma_inferno', 'cast:sk_stigma_ring', 'strike', 'cast:sk_chain_judgment', 'strike'],
      },
    ],
  },

  boss_valen: {
    title: '대사교',
    tagline: '"성흔은 저주가 아니다. 구원이다."',
    phases: [
      {
        name: '어둠의 사제',
        rotation: ['strike', 'cast:sk_shadow_lattice', 'strike', 'cast:sk_chain_judgment'],
      },
      // 제2형태: 수정 소환과 심연의 파동은 발렌 고유의 규칙을 따른다
      { at: 0.45, name: '심연의 사도', unique: 'valen' },
      {
        at: 0.2,
        name: '꺼져 가는 구원',
        text: '발렌이 남은 성흔을 모두 불러낸다!',
        subtext: '심판을 견딜 곳은 빛나는 문양 위뿐이다',
        mult: { spd: 1.12 },
        rotation: ['cast:sk_abyss_judgment', 'strike', 'cast:sk_shadow_lattice', 'strike', 'cast:sk_chain_judgment'],
      },
    ],
  },
});
