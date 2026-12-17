// Five interconnected world maps compiled from ASCII legends with strict dimension & collision integrity

const LEGEND = {
  '.': { ground: 'grass', decor: null, overhead: null, solid: false },
  ',': { ground: 'grass_flower', decor: null, overhead: null, solid: false },
  'p': { ground: 'dirt_path', decor: null, overhead: null, solid: false },
  'c': { ground: 'cobble', decor: null, overhead: null, solid: false },
  'w': { ground: 'wood_floor', decor: null, overhead: null, solid: false },
  'b': { ground: 'wood_bridge', decor: null, overhead: null, solid: false },
  's': { ground: 'stone_floor', decor: null, overhead: null, solid: false },
  'r': { ground: 'ruins_floor', decor: null, overhead: null, solid: false },
  'a': { ground: 'sanctum_floor', decor: null, overhead: null, solid: false },
  'R': { ground: 'carpet_red', decor: null, overhead: null, solid: false },
  'B': { ground: 'carpet_blue', decor: null, overhead: null, solid: false },
  '~': { ground: 'water', decor: null, overhead: null, solid: true },
  '#': { ground: 'wall_stone', decor: null, overhead: null, solid: true },
  'W': { ground: 'wall_wood', decor: null, overhead: null, solid: true },
  'U': { ground: 'wall_ruins', decor: null, overhead: null, solid: true },
  'X': { ground: 'wall_sanctum', decor: null, overhead: null, solid: true },
  '^': { ground: 'cliff', decor: null, overhead: null, solid: true },
  'T': { ground: 'tree_base', decor: null, overhead: 'tree_canopy', solid: true },
  'h': { ground: 'hedge', decor: null, overhead: null, solid: true },
  'F': { ground: 'cobble', decor: 'fountain', overhead: null, solid: true },
  'L': { ground: 'cobble', decor: 'lamp', overhead: null, solid: true },
  'S': { ground: 'stone_floor', decor: 'statue', overhead: null, solid: true },
  'P': { ground: 'ruins_floor', decor: 'pillar', overhead: 'pillar_top', solid: true },
  'Z': { ground: 'sanctum_floor', decor: 'brazier', overhead: null, solid: true },
  'A': { ground: 'carpet_red', decor: 'altar', overhead: null, solid: true },
  'V': { ground: 'water', decor: 'vine_barrier', overhead: null, solid: true },
  'G': { ground: 'ruins_floor', decor: 'gate_closed', overhead: null, solid: true },
  '1': { ground: 'wood_floor', decor: null, overhead: 'roof_red', solid: true },
  '2': { ground: 'wood_floor', decor: null, overhead: 'roof_blue', solid: true },
  '3': { ground: 'stone_floor', decor: null, overhead: 'roof_gold', solid: true },
  '+': { ground: 'cobble', decor: 'sign', overhead: null, solid: true },
  'O': { ground: 'grass', decor: 'bush', overhead: null, solid: true },
  'D': { ground: 'wall_wood', decor: 'house_door', overhead: null, solid: true },
  'H': { ground: 'wall_wood', decor: 'house_window', overhead: null, solid: true },
  'o': { ground: 'wood_floor', decor: 'barrel', overhead: null, solid: true },
  'k': { ground: 'wood_floor', decor: 'shop_counter', overhead: null, solid: true },
  'f': { ground: 'cobble', decor: 'wooden_fence', overhead: null, solid: true },
  'q': { ground: 'cobble', decor: 'flower_planter', overhead: null, solid: true },
  'g': { ground: 'cobble', decor: 'house_door', overhead: null, solid: true },
  'C': { ground: 'stone_floor', decor: 'cathedral_wall', overhead: null, solid: true },
  'J': { ground: 'stone_floor', decor: 'cathedral_glass', overhead: null, solid: true },
};

function compileAsciiMap(rows, extraLegend = {}) {
  const height = rows.length;
  const width = rows[0]?.length || 0;
  const ground = [];
  const decor = [];
  const overhead = [];
  const collision = [];

  for (let y = 0; y < height; y++) {
    const row = rows[y];
    if (row.length !== width) {
      throw new Error(`Map row ${y} width mismatch: expected ${width}, got ${row.length}`);
    }
    const gRow = [];
    const dRow = [];
    const oRow = [];
    const cRow = [];
    for (let x = 0; x < width; x++) {
      const ch = row[x];
      const spec = extraLegend[ch] || LEGEND[ch];
      if (!spec) {
        throw new Error(`Unknown map legend char '${ch}' at (${x}, ${y})`);
      }
      gRow.push(spec.ground);
      dRow.push(spec.decor ?? null);
      oRow.push(spec.overhead ?? null);
      cRow.push(Boolean(spec.solid));
    }
    ground.push(gRow);
    decor.push(dRow);
    overhead.push(oRow);
    collision.push(cRow);
  }

  return { width, height, ground, decor, overhead, collision };
}

// ===========================================================================
// 1. Elmheart Town (28x20)
// ===========================================================================
const ELMHEART_ROWS = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T..11111...333333...22222..T',
  'T..11111...333333...22222..T',
  'T..WHDHW...CJJJJC...WHDHW..T',
  'T..powkp...CWDDWC...pkwop..T',
  'T..p.c.p..q#cccc#q..p.c.p..T',
  'T..p.c.pppppccccppppp.c.p..T',
  'T,,p.cccccccccccccccccc.p,,T',
  'T..pfcLcccqccccqccccLccfp..T',
  'T..pfcccccccFFccccccccc.p..T',
  'T..p.cccccccFFccccccccc.pppp',
  'T..pfccccccccccccccccccfp..T',
  'T..pfcLcccqccccqccccLccfp..T',
  'T..p.cccccccccccccccccc.p..T',
  'T,,p.cccc+cqcSScqc+cccc.p,,T',
  'T..p.ccccccsssssscccccc.p..T',
  'T..11111...cccccc...22222..T',
  'T..WHDHW..f~bbbb~f..WHDHW..T',
  'T..oqpoq...cccccc...qpoqo..T',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

const elmheartCompiled = compileAsciiMap(ELMHEART_ROWS);

// ===========================================================================
// 2. Windwhisper Road (32x20)
// ===========================================================================
const WINDWHISPER_ROWS = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T..,,,.......^^~^.......pppppp.T',
  'T............^~~^.......p....p.T',
  'T..OOOO......^~~^..,,,..p.OO.p.T',
  'T.....pppppp..~~^.......p....p.T',
  'T.....p....p..~~^..ppp..pppppp.T',
  'T..,,,p....p..~~^..p.p.........T',
  'T.....p....p..~~^..p.p..OOOO...T',
  'T..pppp....pppp~pp.p.pppppp....T',
  'T.fp.........fbb..pp......p....T',
  'pppp..........bb..........p..,.T',
  'T.fp.........fbb..pp......p....T',
  'T..pppp....pppp~pp.pppppppp....T',
  'T....op....p..~~^.........p....T',
  'T..O..p....p..~~^...,,,...p..O.T',
  'T.....pppppp..~~^.........p....T',
  'T..,,,........~~^..pppppppp....T',
  'T.............~~^..p...........T',
  'T.............~~^..pppp..,,,,..T',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

const windwhisperCompiled = compileAsciiMap(WINDWHISPER_ROWS);

// ===========================================================================
// 3. Sylphid Woods (32x22)
// ===========================================================================
const SYLPHID_ROWS = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTpTTTTTTTTTTTTTTT',
  'TTTTTTTTT..,,,,.p.,,,,..TTTTTTTT',
  'TTTTTTT....ppppppppppp....TTTTTT',
  'TTTTT....pppq.ssSss.qppp....TTTT',
  'TTTT...ppp....sssss....ppp...TTT',
  'TTT...pp...TTq.....qTT...pp...TT',
  'TTT..pp...TT..,,,,,..TT...pp..TT',
  'TTT..p....T...........T....p..TT',
  'TTT..p....T..ppppppp..T....p..TT',
  'TTT..p.OO.T..p.....p..T.OO.p..TT',
  'TTT~~~~~~~~~~~VVVVV~~~~~~~~~~~TT',
  'TTT~~~~~~~~~~~VVVVV~~~~~~~~~~~TT',
  'TTT..p.......ppppppp.......p..TT',
  'TTT..ppp.....p.....p.....ppp..TT',
  'TTTT...ppp...p..O..p...ppp...TTT',
  'TTTTT....pp..p.....p..pp....TTTT',
  'TTTTTT....ppppppppppppp....TTTTT',
  'TTTTTTT......p.....p......TTTTTT',
  'TTTTTTTTT..,,,p...p,,,..TTTTTTTT',
  'TTTTTTTTTTT...ppppp...TTTTTTTTTT',
  'TTTTTTTTTTTTTTTTpTTTTTTTTTTTTTTT',
];

const sylphidCompiled = compileAsciiMap(SYLPHID_ROWS);

// ===========================================================================
// 4. Ashen Ruins (34x24)
// ===========================================================================
const ASHEN_RUINS_ROWS = [
  'UUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUU',
  'UUUUUUUUUUUUUUUUUrUUUUUUUUUUUUUUUU',
  'UUUUUUUUUUUUUUUUrRrUUUUUUUUUUUUUUU',
  'UUUUUUUUUUUUUUUUrRrUUUUUUUUUUUUUUU',
  'UUUUUUUUUUUUUUUUUGUUUUUUUUUUUUUUUU',
  'UU..rrrrr...UUrrrrrrrUU...rrrrr.UU',
  'UU.rPrrrPr..UUrrSrSrrUU..rPrrrPrUU',
  'UU.rrrrrrr..UUrrrrrrrUU..rrrrrrrUU',
  'UU.rrrrrrr......r......rrrrrrrrrUU',
  'UU.rrPrrPr..UUrRrRrRrUU..rPrrPrrUU',
  'UU.o..r.....UUrRRRRRrUU.....r..oUU',
  'UU.UUUrUUUUUUUrRRRRRrUUUUUUUrUU.UU',
  'UU.r..r.......rRRRRRr.......r.r.UU',
  'UU.r..rrrrrrr.rRRRRRr.rrrrrrr.r.UU',
  'UU.r..rPrrrPr.rRRRRRr.rPrrrPr.r.UU',
  'UU.r..rrrrrrr.rrrrrrr.rrrrrrr.r.UU',
  'UU.r..........r..r..r.........r.UU',
  'UU.rrrrrrrrrrrr..r..rrrrrrrrrrr.UU',
  'UU....rPrrrPr....r....rPrrrPr...UU',
  'UUUU..rrrrrrr..rrrrr..rrrrrrr.UUUU',
  'UUUUUU.........rrRrr.........UUUUU',
  'UUUUUUUUUUU....rrRrr....UUUUUUUUUU',
  'UUUUUUUUUUUUUUUUrRrUUUUUUUUUUUUUUU',
  'UUUUUUUUUUUUUUUUUrUUUUUUUUUUUUUUUU',
];

const ashenRuinsCompiled = compileAsciiMap(ASHEN_RUINS_ROWS);

// ===========================================================================
// 5. Ashen Sanctum (28x22)
// ===========================================================================
const ASHEN_SANCTUM_ROWS = [
  'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  'XXXXXaRRRRRRRRRRRRRRRRaXXXXX',
  'XXXXXaRRRRRRAAAAARRRRRaXXXXX',
  'XXXXXaRRRRRaaaaaaARRRRaXXXXX',
  'XXXXXaZRRRRaaaaaaRRRRZaXXXXX',
  'XXXXXaaaaRRRRRRRRRRaaaaXXXXX',
  'XXXXXaaaZaaRRRRRRaaZaaaXXXXX',
  'XXXXXXaaaaaRRRRRRaaaaaXXXXXX',
  'XXXXXXXaaaaRRRRRRaaaaXXXXXXX',
  'XXXXXaaZaaaRRRRRRaaaZaaXXXXX',
  'XXXXaRRRRRRRRRRRRRRRRRRaXXXX',
  'XXXXaRaaPaaRRRRRRaaPaaRaXXXX',
  'XXXXaRaaaaaRRRRRRaaaaaRaXXXX',
  'XXXXaRaaZaaRRRRRRaaZaaRaXXXX',
  'XXXXaRRRRRRRRRRRRRRRRRRaXXXX',
  'XXXXXXaaaaaRRRRRRaaaaaXXXXXX',
  'XXXXXXXaaaaRRRRRRaaaaXXXXXXX',
  'XXXXXXXaaZaRRRRRRaZaaXXXXXXX',
  'XXXXXXXaaaaRRSRRRaaaaXXXXXXX',
  'XXXXXXXXaaaRRRRRRaaaXXXXXXXX',
  'XXXXXXXXXXXaaRRaaXXXXXXXXXXX',
  'XXXXXXXXXXXXXaRXXXXXXXXXXXXX',
];

const ashenSanctumCompiled = compileAsciiMap(ASHEN_SANCTUM_ROWS);

export const MAPS = Object.freeze({
  elmheart_town: {
    id: 'elmheart_town',
    name: '엘름하트 변경 마을',
    subtitle: 'Elmheart Frontier Town',
    bgm: 'town',
    ...elmheartCompiled,
    spawns: {
      default: { x: 13, y: 13, dir: 'down' },
      from_road: { x: 25, y: 10, dir: 'left' },
    },
    portals: [
      {
        id: 'pt_town_to_road',
        x: 27,
        y: 10,
        targetMap: 'windwhisper_road',
        targetSpawn: 'from_town',
        label: '바람결 가도로',
      },
    ],
    npcs: [
      {
        id: 'npc_guild_greg',
        name: '모험가 길드장 그레그',
        spriteId: 'npc_guild',
        x: 12,
        y: 6,
        dir: 'down',
        wanderRadius: 0,
        idleLook: true,
        isGuild: true,
        dialogueId: 'dlg_npc_guild',
      },
      {
        id: 'npc_blacksmith',
        name: '대장장이 브론',
        spriteId: 'npc_smith',
        x: 5,
        y: 5,
        dir: 'down',
        wanderRadius: 0,
        idleLook: true,
        shopType: 'weapon',
        dialogueId: 'dlg_npc_blacksmith',
      },
      {
        id: 'npc_merchant',
        name: '도구상 마리나',
        spriteId: 'npc_merchant',
        x: 22,
        y: 5,
        dir: 'down',
        wanderRadius: 0,
        idleLook: true,
        shopType: 'item',
        dialogueId: 'dlg_npc_merchant',
      },
      {
        id: 'npc_priest',
        name: '성당 사제 알렌',
        spriteId: 'npc_priest',
        x: 15,
        y: 15,
        dir: 'up',
        wanderRadius: 0,
        idleLook: true,
        dialogueId: 'dlg_npc_priest',
      },
      {
        id: 'npc_villager_1',
        name: '마을 장로 하워드',
        spriteId: 'npc_elder',
        x: 10,
        y: 10,
        dir: 'right',
        wanderRadius: 1.25,
        dialogueId: 'dlg_npc_elder',
      },
      {
        id: 'npc_villager_2',
        name: '꽃파는 소녀 리나',
        spriteId: 'npc_girl',
        x: 16,
        y: 11,
        dir: 'left',
        wanderRadius: 1.25,
        dialogueId: 'dlg_npc_lina',
      },
      {
        id: 'npc_villager_3',
        name: '경비대원 마르코',
        spriteId: 'npc_guard',
        x: 24,
        y: 9,
        dir: 'left',
        wanderRadius: 0,
        idleLook: true,
        dialogueId: 'dlg_npc_guard',
      },
      {
        id: 'npc_villager_4',
        name: '여행 음유시인 엘렌',
        spriteId: 'npc_bard',
        x: 8,
        y: 13,
        dir: 'up',
        wanderRadius: 1.25,
        dialogueId: 'dlg_npc_bard',
      },
      {
        id: 'statue_town',
        name: '루미나 여신상',
        spriteId: 'statue_goddess',
        x: 13,
        y: 14,
        dir: 'down',
        isHealStatue: true,
        dialogueId: 'dlg_heal_statue',
      },
    ],
    chests: [
      {
        id: 'chest_town_1',
        x: 25,
        y: 16,
        itemId: 'it_herb_small',
        qty: 3,
        gold: 80,
      },
      {
        id: 'chest_town_2',
        x: 1,
        y: 3,
        itemId: 'it_ether_small',
        qty: 2,
        gold: 100,
      },
    ],
    switches: [],
    nodes: [],
    symbols: [],
    triggers: [
      {
        id: 'trg_town_intro',
        x: 12,
        y: 12,
        w: 3,
        h: 3,
        onceFlag: 'introDone',
        dialogueId: 'dlg_intro',
      },
    ],
  },

  windwhisper_road: {
    id: 'windwhisper_road',
    name: '바람결 가도',
    subtitle: 'Windwhisper Road',
    bgm: 'field',
    ...windwhisperCompiled,
    spawns: {
      default: { x: 2, y: 10, dir: 'right' },
      from_town: { x: 2, y: 10, dir: 'right' },
      from_woods: { x: 29, y: 3, dir: 'down' },
    },
    portals: [
      {
        id: 'pt_road_to_town',
        x: 0,
        y: 10,
        targetMap: 'elmheart_town',
        targetSpawn: 'from_road',
        label: '엘름하트 마을로',
      },
      {
        id: 'pt_road_to_woods',
        x: 29,
        y: 1,
        targetMap: 'sylphid_woods',
        targetSpawn: 'from_road',
        label: '실피드 숲으로',
      },
    ],
    npcs: [],
    chests: [
      {
        id: 'chest_road_1',
        x: 9,
        y: 5,
        itemId: 'it_herb_medium',
        qty: 2,
        gold: 120,
      },
      {
        id: 'chest_road_2',
        x: 19,
        y: 18,
        itemId: 'eq_guard_talisman',
        qty: 1,
        gold: 0,
      },
      {
        id: 'chest_road_3',
        x: 29,
        y: 14,
        itemId: 'it_fire_bomb',
        qty: 2,
        gold: 150,
      },
    ],
    switches: [],
    nodes: [
      {
        id: 'node_herb_1',
        kind: 'herb',
        name: '달빛약초 군락',
        x: 12,
        y: 6,
        itemId: 'key_moon_herb',
        qty: 1,
        questId: 'q_herb_gather',
        dialogueId: 'dlg_herb_found',
      },
      {
        id: 'node_herb_2',
        kind: 'herb',
        name: '강가 달빛약초',
        x: 18,
        y: 7,
        itemId: 'key_moon_herb',
        qty: 1,
        questId: 'q_herb_gather',
        dialogueId: 'dlg_herb_found',
      },
    ],
    symbols: [
      {
        id: 'sym_road_slime_1',
        enemySpriteId: 'slime_azure',
        groupId: 'grp_road_slimes',
        x: 8,
        y: 10,
        patrol: [
          { x: 7, y: 10 },
          { x: 11, y: 10 },
        ],
        sightRange: 4,
      },
      {
        id: 'sym_road_slime_2',
        enemySpriteId: 'slime_azure',
        groupId: 'grp_road_slimes',
        x: 10,
        y: 14,
        patrol: [
          { x: 7, y: 15 },
          { x: 11, y: 15 },
        ],
        sightRange: 4,
      },
      {
        id: 'sym_road_wolf_1',
        enemySpriteId: 'wolf_wild',
        groupId: 'grp_road_wolves',
        x: 26,
        y: 10,
        patrol: [
          { x: 26, y: 8 },
          { x: 26, y: 14 },
        ],
        sightRange: 5,
      },
    ],
    triggers: [
      {
        id: 'trg_raven_ambush',
        x: 19,
        y: 8,
        w: 2,
        h: 5,
        onceFlag: 'ravenJoined',
        dialogueId: 'dlg_raven_ambush',
        battleGroupId: 'grp_road_ambush',
        afterDialogueId: 'dlg_raven_after',
      },
    ],
  },

  sylphid_woods: {
    id: 'sylphid_woods',
    name: '실피드 정령의 숲',
    subtitle: 'Sylphid Spirit Woods',
    bgm: 'woods',
    ...sylphidCompiled,
    spawns: {
      default: { x: 16, y: 20, dir: 'up' },
      from_road: { x: 16, y: 20, dir: 'up' },
      from_ruins: { x: 16, y: 2, dir: 'down' },
    },
    portals: [
      {
        id: 'pt_woods_to_road',
        x: 16,
        y: 21,
        targetMap: 'windwhisper_road',
        targetSpawn: 'from_woods',
        label: '바람결 가도로',
      },
      {
        id: 'pt_woods_to_ruins',
        x: 16,
        y: 1,
        targetMap: 'ashen_ruins',
        targetSpawn: 'from_woods',
        requiresFlag: 'treantDefeated',
        blockedDialogueId: 'dlg_woods_blocked',
        label: '잿빛 고대 유적으로',
      },
    ],
    npcs: [
      {
        id: 'statue_woods',
        name: '정령의 샘 치유석',
        spriteId: 'statue_fairy',
        x: 16,
        y: 4,
        dir: 'down',
        isHealStatue: true,
        dialogueId: 'dlg_heal_statue',
      },
    ],
    chests: [
      {
        id: 'chest_woods_1',
        x: 6,
        y: 8,
        itemId: 'it_revive_leaf',
        qty: 2,
        gold: 180,
      },
      {
        id: 'chest_woods_2',
        x: 26,
        y: 8,
        itemId: 'eq_sylph_cloak',
        qty: 1,
        gold: 0,
      },
    ],
    switches: [
      {
        id: 'sw_woods_vine',
        name: '에메랄드 정령석',
        x: 6,
        y: 13,
        dialogueId: 'dlg_woods_switch',
        opensTiles: [
          { x: 14, y: 11, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 15, y: 11, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 16, y: 11, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 17, y: 11, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 18, y: 11, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 14, y: 12, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 15, y: 12, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 16, y: 12, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 17, y: 12, ground: 'wood_bridge', decor: 'vine_bridge' },
          { x: 18, y: 12, ground: 'wood_bridge', decor: 'vine_bridge' },
        ],
      },
      {
        id: 'sw_spirit_dawn',
        name: '새벽의 정령석',
        x: 14,
        y: 14,
        puzzleGroup: 'woods_spirit_trio',
        puzzleOrder: 1,
        tone: 'dawn',
      },
      {
        id: 'sw_spirit_noon',
        name: '한낮의 정령석',
        x: 18,
        y: 14,
        puzzleGroup: 'woods_spirit_trio',
        puzzleOrder: 2,
        tone: 'noon',
      },
      {
        id: 'sw_spirit_dusk',
        name: '황혼의 정령석',
        x: 18,
        y: 16,
        puzzleGroup: 'woods_spirit_trio',
        puzzleOrder: 3,
        tone: 'dusk',
      },
    ],
    nodes: [
      {
        id: 'node_lockbox',
        kind: 'lockbox',
        name: '상단의 보물함',
        x: 26,
        y: 13,
        itemId: 'key_merchant_lockbox',
        qty: 1,
        questId: 'q_lost_lockbox',
        dialogueId: 'dlg_lockbox_found',
      },
      {
        id: 'node_woods_stele',
        kind: 'tablet',
        name: '정령의 삼중주 비석',
        x: 14,
        y: 16,
        dialogueId: 'dlg_woods_stele_hint',
      },
    ],
    symbols: [
      {
        id: 'sym_woods_1',
        enemySpriteId: 'treant_wild',
        groupId: 'grp_woods_patrol',
        x: 11,
        y: 17,
        patrol: [
          { x: 9, y: 17 },
          { x: 15, y: 17 },
        ],
        sightRange: 4,
      },
      {
        id: 'sym_woods_2',
        enemySpriteId: 'treant_wild',
        groupId: 'grp_woods_patrol',
        x: 16,
        y: 9,
        patrol: [
          { x: 13, y: 9 },
          { x: 19, y: 9 },
        ],
        sightRange: 4,
      },
    ],
    triggers: [
      {
        id: 'trg_woods_treant',
        x: 12,
        y: 5,
        w: 8,
        h: 2,
        onceFlag: 'treantDefeated',
        dialogueId: 'dlg_aira_treant',
        battleGroupId: 'grp_woods_treant',
        afterDialogueId: 'dlg_treant_after',
      },
    ],
  },

  ashen_ruins: {
    id: 'ashen_ruins',
    name: '잿빛 고대 유적',
    subtitle: 'Ashen Ancient Ruins',
    bgm: 'dungeon',
    ...ashenRuinsCompiled,
    spawns: {
      default: { x: 17, y: 22, dir: 'up' },
      from_woods: { x: 17, y: 22, dir: 'up' },
      from_sanctum: { x: 17, y: 5, dir: 'down' },
    },
    portals: [
      {
        id: 'pt_ruins_to_woods',
        x: 17,
        y: 23,
        targetMap: 'sylphid_woods',
        targetSpawn: 'from_ruins',
        label: '실피드 숲으로',
      },
      {
        id: 'pt_ruins_to_sanctum',
        x: 17,
        y: 1,
        targetMap: 'ashen_sanctum',
        targetSpawn: 'from_ruins',
        requiresFlag: 'sanctumGateOpen',
        blockedDialogueId: 'dlg_sanctum_locked',
        label: '잿빛 성소로',
      },
    ],
    npcs: [
      {
        id: 'statue_ruins',
        name: '유적의 여신상',
        spriteId: 'statue_goddess',
        x: 17,
        y: 6,
        dir: 'down',
        isHealStatue: true,
        dialogueId: 'dlg_heal_statue',
      },
    ],
    chests: [
      {
        id: 'chest_ruins_1',
        x: 3,
        y: 5,
        itemId: 'eq_crimson_sword',
        qty: 1,
        gold: 0,
      },
      {
        id: 'chest_ruins_2',
        x: 30,
        y: 5,
        itemId: 'eq_saint_robe',
        qty: 1,
        gold: 0,
      },
      {
        id: 'chest_ruins_3',
        x: 17,
        y: 18,
        itemId: 'eq_gale_boots',
        qty: 1,
        gold: 250,
      },
    ],
    switches: [
      {
        id: 'sw_seal_crimson',
        name: '홍연의 봉인석',
        x: 6,
        y: 7,
        requiresAllSwitches: ['sw_seal_crimson', 'sw_seal_azure'],
        setsFlag: 'sanctumGateOpen',
        dialogueId: 'dlg_ruins_seals',
        opensTiles: [
          { x: 17, y: 4, ground: 'carpet_red', decor: 'gate_open' },
        ],
      },
      {
        id: 'sw_seal_azure',
        name: '창공의 봉인석',
        x: 27,
        y: 7,
        requiresAllSwitches: ['sw_seal_crimson', 'sw_seal_azure'],
        setsFlag: 'sanctumGateOpen',
        dialogueId: 'dlg_ruins_seals',
        opensTiles: [
          { x: 17, y: 4, ground: 'carpet_red', decor: 'gate_open' },
        ],
      },
      {
        id: 'sw_res_1',
        name: '제1 공명석 (서)',
        x: 15,
        y: 13,
        puzzleGroup: 'ruins_resonance',
        puzzleIndex: 0,
        defaultOn: true,
      },
      {
        id: 'sw_res_2',
        name: '제2 공명석 (중서)',
        x: 16,
        y: 13,
        puzzleGroup: 'ruins_resonance',
        puzzleIndex: 1,
        defaultOn: true,
      },
      {
        id: 'sw_res_3',
        name: '제3 공명석 (중동)',
        x: 18,
        y: 13,
        puzzleGroup: 'ruins_resonance',
        puzzleIndex: 2,
        defaultOn: false,
      },
      {
        id: 'sw_res_4',
        name: '제4 공명석 (동)',
        x: 19,
        y: 13,
        puzzleGroup: 'ruins_resonance',
        puzzleIndex: 3,
        defaultOn: false,
      },
    ],
    nodes: [
      {
        id: 'node_tablet_1',
        kind: 'tablet',
        name: '고대 비문 I (창세의 성흔)',
        x: 17,
        y: 16,
        questId: 'q_ancient_tablets',
        dialogueId: 'dlg_tablet_1',
      },
      {
        id: 'node_tablet_2',
        kind: 'tablet',
        name: '고대 비문 II (붉은 사도)',
        x: 6,
        y: 14,
        questId: 'q_ancient_tablets',
        dialogueId: 'dlg_tablet_2',
      },
      {
        id: 'node_tablet_3',
        kind: 'tablet',
        name: '고대 비문 III (왕가의 맹세)',
        x: 27,
        y: 14,
        questId: 'q_ancient_tablets',
        dialogueId: 'dlg_tablet_3',
      },
      {
        id: 'node_ruins_plaque',
        kind: 'tablet',
        name: '사방 공명의 석판',
        x: 15,
        y: 15,
        dialogueId: 'dlg_ruins_plaque_hint',
      },
    ],
    symbols: [
      {
        id: 'sym_ruins_1',
        enemySpriteId: 'skeleton_knight',
        groupId: 'grp_ruins_undead',
        x: 17,
        y: 12,
        patrol: [
          { x: 14, y: 12 },
          { x: 20, y: 12 },
        ],
        sightRange: 5,
      },
      {
        id: 'sym_ruins_2',
        enemySpriteId: 'cult_mage',
        groupId: 'grp_ruins_cult',
        x: 6,
        y: 10,
        patrol: [
          { x: 4, y: 10 },
          { x: 8, y: 10 },
        ],
        sightRange: 5,
      },
      {
        id: 'sym_ruins_3',
        enemySpriteId: 'skeleton_knight',
        groupId: 'grp_ruins_undead',
        x: 27,
        y: 10,
        patrol: [
          { x: 25, y: 10 },
          { x: 29, y: 10 },
        ],
        sightRange: 5,
      },
    ],
    triggers: [],
  },

  ashen_sanctum: {
    id: 'ashen_sanctum',
    name: '잿빛 성소: 심연의 제단',
    subtitle: 'Ashen Sanctum - Abyssal Altar',
    bgm: 'dungeon',
    ...ashenSanctumCompiled,
    spawns: {
      default: { x: 14, y: 20, dir: 'up' },
      from_ruins: { x: 14, y: 20, dir: 'up' },
    },
    portals: [
      {
        id: 'pt_sanctum_to_ruins',
        x: 13,
        y: 21,
        targetMap: 'ashen_ruins',
        targetSpawn: 'from_sanctum',
        label: '잿빛 고대 유적으로',
      },
    ],
    npcs: [
      {
        id: 'statue_sanctum',
        name: '성소의 축복석',
        spriteId: 'statue_goddess',
        x: 14,
        y: 18,
        dir: 'down',
        isHealStatue: true,
        dialogueId: 'dlg_heal_statue',
      },
    ],
    chests: [
      {
        id: 'chest_sanctum_1',
        x: 5,
        y: 12,
        itemId: 'eq_saint_staff',
        qty: 1,
        gold: 0,
      },
      {
        id: 'chest_sanctum_2',
        x: 22,
        y: 12,
        itemId: 'eq_sylph_bow',
        qty: 1,
        gold: 0,
      },
      {
        id: 'chest_sanctum_3',
        x: 14,
        y: 12,
        itemId: 'it_herb_high',
        qty: 3,
        gold: 400,
      },
    ],
    switches: [],
    nodes: [],
    symbols: [],
    triggers: [
      {
        id: 'trg_sanctum_captain',
        x: 11,
        y: 14,
        w: 6,
        h: 2,
        onceFlag: 'cultCaptainDefeated',
        dialogueId: 'dlg_sanctum_captain',
        battleGroupId: 'grp_sanctum_captain',
      },
      {
        id: 'trg_sanctum_valen',
        x: 10,
        y: 5,
        w: 8,
        h: 2,
        onceFlag: 'valenDefeated',
        dialogueId: 'dlg_valen_pre',
        battleGroupId: 'grp_sanctum_valen',
        afterDialogueId: 'dlg_epilogue',
      },
    ],
  },
});

export function getMap(mapId) {
  return MAPS[mapId] || null;
}
