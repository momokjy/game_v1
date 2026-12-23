// Frozen architectural constants and canonical string IDs for 《홍연의 성흔: 에스텔리아 연대기》

export const GAME_TITLE = '홍연의 성흔: 에스텔리아 연대기';
export const GAME_SUBTITLE = 'Crimson Stigma: Chronicles of Estellia';

// Dual-layer resolution: crisp 640x360 pixel buffer -> 1280x720 2x nearest-neighbor + crisp HD UI
export const VIRTUAL_WIDTH = 640;
export const VIRTUAL_HEIGHT = 360;
export const TILE_SIZE = 32;

export const DISPLAY_WIDTH = 1280;
export const DISPLAY_HEIGHT = 720;
export const PIXEL_SCALE = 2;

// 10x6 Tactical Battle Grid inside 640x360 virtual space
export const BATTLE_COLS = 10;
export const BATTLE_ROWS = 6;
export const BATTLE_CELL_W = 48;
export const BATTLE_CELL_H = 38;
export const BATTLE_ORIGIN_X = 80;
export const BATTLE_ORIGIN_Y = 76;

export const SCENES = Object.freeze({
  TITLE: 'TITLE',
  FIELD: 'FIELD',
  DIALOGUE: 'DIALOGUE',
  MENU: 'MENU',
  SHOP: 'SHOP',
  GUILD: 'GUILD',
  BATTLE: 'BATTLE',
  CUTSCENE: 'CUTSCENE',
  ENDING: 'ENDING',
});

export const DIRS = Object.freeze(['down', 'left', 'right', 'up']);

export const DIR_VECTORS = Object.freeze({
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  up: { dx: 0, dy: -1 },
});

export const HERO_IDS = Object.freeze(['kaien', 'seria', 'raven', 'aira']);
/** 이야기와 상관없이 여행 중에 만나 합류하는 동료 */
export const COMPANION_IDS = Object.freeze(['marco', 'ellen', 'bron', 'garret', 'mongle']);
export const ALL_HERO_IDS = Object.freeze([...HERO_IDS, ...COMPANION_IDS]);

export const MAP_IDS = Object.freeze([
  'elmheart_town',
  'windwhisper_road',
  'sylphid_woods',
  'ashen_ruins',
  'ashen_sanctum',
  // 갈래길과 마을
  'moon_lake', 'old_mine', 'old_mine_deep', 'mist_swamp', 'ashen_crypt', 'trial_tower', 'liberne_harbor',
  'elm_chapel', 'elm_inn', 'elm_west_house', 'elm_east_house', 'elm_lina', 'elm_elder', 'elm_farm', 'elm_study',
  'lib_tavern', 'lib_warehouse', 'lib_captain', 'lib_lighthouse', 'lib_home',
]);

export const QUEST_IDS = Object.freeze([
  'q_slime_hunt',
  'q_herb_gather',
  'q_lost_lockbox',
  'q_ancient_tablets',
]);

export const ELEMENTS = Object.freeze([
  'physical',
  'fire',
  'ice',
  'lightning',
  'holy',
  'dark',
]);

export const AOE_SHAPES = Object.freeze([
  'single',
  'cross',
  'square3x3',
  'line4',
  'all_enemies',
  'all_allies',
  'self',
]);

export const STATUS_IDS = Object.freeze([
  'poison',
  'burn',
  'slow',
  'stun',
  'atk_up',
  'def_up',
  'mag_up',
  'shield',
  'regen',
  'taunt',
  'blind',
  'armor_break',
  'mark',
]);

export const BGM_IDS = Object.freeze([
  'title',
  'town',
  'field',
  'woods',
  'dungeon',
  'battle',
  'boss',
  'victory',
  'harbor',
  'hearth',
  'lake',
  'mine',
  'swamp',
  'crypt',
  'tower',
  'boss_wild',
  'boss_final',
]);

export const SFX_IDS = Object.freeze([
  'cursor',
  'confirm',
  'cancel',
  'step',
  'chest',
  'switch',
  'slash',
  'crit',
  'bow',
  'fire',
  'ice',
  'thunder',
  'heal',
  'buff',
  'hit',
  'levelup',
  'ultimate',
  'break',
  'guard',
  'charge',
  'defeat',
  'ult_charge',
  'ult_focus',
  'ult_slash',
  'ult_boom',
  'ult_choir',
  'ult_bless',
  'ult_arrow',
  'ult_rain',
  'ult_ice',
  'ult_thunder',
  'ult_meteor',
  'ult_stone',
  'ult_lute',
  'ult_shatter',
  'ult_bounce',
]);

export const EQUIPMENT_SLOTS = Object.freeze(['weapon', 'head', 'armor', 'accessory', 'relic']);

export const EMOTE_TYPES = Object.freeze(['!', '?', '...', 'heart', 'anger', 'sweat']);

export const SAVE_SLOTS = Object.freeze({
  AUTO: 'auto',
  SLOT_1: 'slot_1',
  SLOT_2: 'slot_2',
  SLOT_3: 'slot_3',
});
