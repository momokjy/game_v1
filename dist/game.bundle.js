// Auto-generated offline IIFE bundle for 《홍연의 성흔: 에스텔리아 연대기》
(function(global) {
  'use strict';
  const __modules = Object.create(null);
  const __cache = Object.create(null);

  function __define(id, factory) {
    __modules[id] = factory;
  }

  function __require(id) {
    if (__cache[id]) {
      return __cache[id].exports;
    }
    const factory = __modules[id];
    if (!factory) {
      throw new Error('Module not found: ' + id);
    }
    const module = { exports: {} };
    __cache[id] = module;
    factory(__require, module.exports);
    return module.exports;
  }

  // --- src/core/constants.mjs ---
  __define('src/core/constants.mjs', function(__require, __exports) {
// Frozen architectural constants and canonical string IDs for 《홍연의 성흔: 에스텔리아 연대기》

const GAME_TITLE = '홍연의 성흔: 에스텔리아 연대기';
const GAME_SUBTITLE = 'Crimson Stigma: Chronicles of Estellia';

// Dual-layer resolution: crisp 640x360 pixel buffer -> 1280x720 2x nearest-neighbor + crisp HD UI
const VIRTUAL_WIDTH = 640;
const VIRTUAL_HEIGHT = 360;
const TILE_SIZE = 32;

const DISPLAY_WIDTH = 1280;
const DISPLAY_HEIGHT = 720;
const PIXEL_SCALE = 2;

// 10x6 Tactical Battle Grid inside 640x360 virtual space
const BATTLE_COLS = 10;
const BATTLE_ROWS = 6;
const BATTLE_CELL_W = 48;
const BATTLE_CELL_H = 38;
const BATTLE_ORIGIN_X = 80;
const BATTLE_ORIGIN_Y = 76;

const SCENES = Object.freeze({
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

const DIRS = Object.freeze(['down', 'left', 'right', 'up']);

const DIR_VECTORS = Object.freeze({
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  up: { dx: 0, dy: -1 },
});

const HERO_IDS = Object.freeze(['kaien', 'seria', 'raven', 'aira']);

const MAP_IDS = Object.freeze([
  'elmheart_town',
  'windwhisper_road',
  'sylphid_woods',
  'ashen_ruins',
  'ashen_sanctum',
]);

const QUEST_IDS = Object.freeze([
  'q_slime_hunt',
  'q_herb_gather',
  'q_lost_lockbox',
  'q_ancient_tablets',
]);

const ELEMENTS = Object.freeze([
  'physical',
  'fire',
  'ice',
  'lightning',
  'holy',
  'dark',
]);

const AOE_SHAPES = Object.freeze([
  'single',
  'cross',
  'square3x3',
  'line4',
  'all_enemies',
  'all_allies',
  'self',
]);

const STATUS_IDS = Object.freeze([
  'poison',
  'burn',
  'slow',
  'stun',
  'atk_up',
  'def_up',
  'mag_up',
  'shield',
]);

const BGM_IDS = Object.freeze([
  'title',
  'town',
  'field',
  'woods',
  'dungeon',
  'battle',
  'boss',
  'victory',
]);

const SFX_IDS = Object.freeze([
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
  'scraft',
]);

const EQUIPMENT_SLOTS = Object.freeze(['weapon', 'armor', 'accessory']);

const EMOTE_TYPES = Object.freeze(['!', '?', '...', 'heart', 'anger', 'sweat']);

const SAVE_SLOTS = Object.freeze({
  AUTO: 'auto',
  SLOT_1: 'slot_1',
  SLOT_2: 'slot_2',
  SLOT_3: 'slot_3',
});

__exports.GAME_TITLE = GAME_TITLE;
__exports.GAME_SUBTITLE = GAME_SUBTITLE;
__exports.VIRTUAL_WIDTH = VIRTUAL_WIDTH;
__exports.VIRTUAL_HEIGHT = VIRTUAL_HEIGHT;
__exports.TILE_SIZE = TILE_SIZE;
__exports.DISPLAY_WIDTH = DISPLAY_WIDTH;
__exports.DISPLAY_HEIGHT = DISPLAY_HEIGHT;
__exports.PIXEL_SCALE = PIXEL_SCALE;
__exports.BATTLE_COLS = BATTLE_COLS;
__exports.BATTLE_ROWS = BATTLE_ROWS;
__exports.BATTLE_CELL_W = BATTLE_CELL_W;
__exports.BATTLE_CELL_H = BATTLE_CELL_H;
__exports.BATTLE_ORIGIN_X = BATTLE_ORIGIN_X;
__exports.BATTLE_ORIGIN_Y = BATTLE_ORIGIN_Y;
__exports.SCENES = SCENES;
__exports.DIRS = DIRS;
__exports.DIR_VECTORS = DIR_VECTORS;
__exports.HERO_IDS = HERO_IDS;
__exports.MAP_IDS = MAP_IDS;
__exports.QUEST_IDS = QUEST_IDS;
__exports.ELEMENTS = ELEMENTS;
__exports.AOE_SHAPES = AOE_SHAPES;
__exports.STATUS_IDS = STATUS_IDS;
__exports.BGM_IDS = BGM_IDS;
__exports.SFX_IDS = SFX_IDS;
__exports.EQUIPMENT_SLOTS = EQUIPMENT_SLOTS;
__exports.EMOTE_TYPES = EMOTE_TYPES;
__exports.SAVE_SLOTS = SAVE_SLOTS;

  });

  // --- src/core/contracts.mjs ---
  __define('src/core/contracts.mjs', function(__require, __exports) {
const {
  SCENES,
  HERO_IDS,
  MAP_IDS,
  ELEMENTS,
  AOE_SHAPES,
  STATUS_IDS,
  EQUIPMENT_SLOTS,
} = __require('src/core/constants.mjs');

function nextLevelXp(lv) {
  const level = Math.max(1, Math.floor(lv || 1));
  return Math.round(45 * Math.pow(level, 1.45));
}

function createHeroInstance(def, level = 1) {
  const lv = Math.max(1, Math.floor(level));
  const growth = def.growth || {};
  const bonusLv = lv - 1;
  const maxHp = Math.round((def.baseHp || 100) + bonusLv * (growth.hp || 18));
  const maxMp = Math.round((def.baseMp || 30) + bonusLv * (growth.mp || 6));
  const atk = Math.round((def.baseAtk || 18) + bonusLv * (growth.atk || 3.2));
  const defStat = Math.round((def.baseDef || 12) + bonusLv * (growth.def || 2.4));
  const mag = Math.round((def.baseMag || 12) + bonusLv * (growth.mag || 2.5));
  const spd = Math.round((def.baseSpd || 14) + bonusLv * (growth.spd || 1.8));
  const unlockedSkills = (def.skillProgression || [])
    .filter((entry) => entry.unlockLevel <= lv)
    .map((entry) => entry.skillId);

  return {
    id: def.id,
    name: def.name,
    title: def.title || '',
    role: def.role || '',
    level: lv,
    xp: 0,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    cp: def.startCp ?? 25,
    maxCp: 200,
    atk,
    def: defStat,
    mag,
    spd,
    crit: def.baseCrit ?? 0.1,
    eva: def.baseEva ?? 0.05,
    mov: def.mov ?? 3,
    rng: def.rng ?? 1,
    minRng: def.minRng ?? 1,
    element: def.element || 'physical',
    portraitId: def.portraitId || def.id,
    sCraftId: def.sCraftId || null,
    skills: unlockedSkills.length > 0 ? unlockedSkills : [...(def.skills || [])],
    equipment: {
      weapon: def.startEquip?.weapon || null,
      armor: def.startEquip?.armor || null,
      accessory: def.startEquip?.accessory || null,
    },
  };
}

function computeHeroTotalStats(hero, itemsById = {}) {
  const totals = {
    maxHp: hero.maxHp || 100,
    maxMp: hero.maxMp || 20,
    atk: hero.atk || 10,
    def: hero.def || 8,
    mag: hero.mag || 10,
    spd: hero.spd || 10,
    crit: hero.crit || 0.08,
    eva: hero.eva || 0.05,
    mov: hero.mov || 3,
    rng: hero.rng || 1,
    minRng: hero.minRng || 1,
  };

  if (hero.equipment && itemsById) {
    for (const slot of EQUIPMENT_SLOTS) {
      const itemId = hero.equipment[slot];
      if (!itemId) continue;
      const item = itemsById[itemId];
      if (!item || !item.stats) continue;
      for (const [key, val] of Object.entries(item.stats)) {
        if (typeof val === 'number' && key in totals) {
          totals[key] += val;
        }
      }
    }
  }

  totals.maxHp = Math.max(1, Math.round(totals.maxHp));
  totals.maxMp = Math.max(0, Math.round(totals.maxMp));
  totals.atk = Math.max(1, Math.round(totals.atk));
  totals.def = Math.max(0, Math.round(totals.def));
  totals.mag = Math.max(1, Math.round(totals.mag));
  totals.spd = Math.max(1, Math.round(totals.spd));
  totals.mov = Math.max(1, Math.round(totals.mov));
  totals.rng = Math.max(1, Math.round(totals.rng));
  totals.minRng = Math.max(1, Math.min(totals.rng, Math.round(totals.minRng)));
  totals.crit = Math.max(0, Math.min(0.95, totals.crit));
  totals.eva = Math.max(0, Math.min(0.75, totals.eva));
  return totals;
}

function getElementMultiplier(attackElement, weaknesses = [], resistances = []) {
  if (!attackElement || !ELEMENTS.includes(attackElement)) return 1.0;
  if (Array.isArray(weaknesses) && weaknesses.includes(attackElement)) return 1.5;
  if (Array.isArray(resistances) && resistances.includes(attackElement)) return 0.65;
  return 1.0;
}

function calcPhysicalDamage({
  atk,
  def,
  power = 1.0,
  flankMult = 1.0,
  elemMult = 1.0,
  variance = 1.0,
}) {
  const raw = (atk * 1.65 - def * 0.85) * power * flankMult * elemMult * variance;
  return Math.max(1, Math.round(raw));
}

function calcMagicalDamage({
  mag,
  defMag,
  power = 1.0,
  elemMult = 1.0,
  variance = 1.0,
}) {
  const raw = (mag * 1.75 - defMag * 0.6) * power * elemMult * variance;
  return Math.max(1, Math.round(raw));
}

function defaultStarterParty() {
  return [
    createHeroInstance({
      id: 'kaien',
      name: '카이엔',
      title: '왕립 변경기사',
      role: '전위 기사',
      baseHp: 145,
      baseMp: 28,
      baseAtk: 24,
      baseDef: 16,
      baseMag: 11,
      baseSpd: 15,
      baseCrit: 0.12,
      baseEva: 0.06,
      mov: 4,
      rng: 1,
      minRng: 1,
      sCraftId: 'sc_crimson_dawn',
      skills: ['sk_gale_slash', 'sk_guard_shout'],
      startEquip: { weapon: 'eq_bronze_sword', armor: 'eq_leather_mail', accessory: null },
    }, 1),
    createHeroInstance({
      id: 'seria',
      name: '세리아',
      title: '루미나 정령사제',
      role: '회복·성령술사',
      baseHp: 105,
      baseMp: 56,
      baseAtk: 12,
      baseDef: 11,
      baseMag: 24,
      baseSpd: 14,
      baseCrit: 0.08,
      baseEva: 0.07,
      mov: 3,
      rng: 2,
      minRng: 1,
      sCraftId: 'sc_saint_miracle',
      skills: ['sk_heal_prayer', 'sk_holy_judgment'],
      startEquip: { weapon: 'eq_oak_staff', armor: 'eq_acolyte_robe', accessory: null },
    }, 1),
  ];
}

function createInitialGameState(starterParty = null) {
  const party = Array.isArray(starterParty) && starterParty.length > 0
    ? starterParty.map((h) => structuredClone(h))
    : defaultStarterParty();

  return {
    version: 1,
    scene: SCENES.TITLE,
    chapter: 1,
    playTimeSec: 0,
    gold: 300,
    clearRank: null,
    stats: {
      battlesWon: 0,
      enemiesDefeated: 0,
      turnsTaken: 0,
      maxDamageDealt: 0,
    },
    party,
    inventory: {
      it_herb_small: 5,
      it_ether_small: 2,
      it_revive_leaf: 1,
    },
    world: {
      mapId: MAP_IDS[0],
      x: 13 * 32,
      y: 13 * 32,
      dir: 'down',
      trail: [],
      openedChests: {},
      switches: {},
      collectedNodes: {},
      defeatedSymbols: {},
      readTablets: {},
    },
    flags: {
      introDone: false,
      ravenJoined: false,
      airaJoined: false,
      treantDefeated: false,
      sanctumGateOpen: false,
      cultCaptainDefeated: false,
      valenDefeated: false,
      gameCleared: false,
    },
    quests: {
      active: {},
      progress: {},
      completed: {},
    },
  };
}

function validateSkillShape(shape) {
  return AOE_SHAPES.includes(shape);
}

function validateStatusId(statusId) {
  return STATUS_IDS.includes(statusId);
}

function validateGameState(state) {
  const errors = [];
  if (!state || typeof state !== 'object') {
    return { valid: false, errors: ['State must be an object'] };
  }
  if (!Object.values(SCENES).includes(state.scene)) {
    errors.push(`Invalid scene: ${state.scene}`);
  }
  if (!Array.isArray(state.party) || state.party.length === 0) {
    errors.push('Party must contain at least one hero');
  } else {
    for (const hero of state.party) {
      if (!HERO_IDS.includes(hero.id)) {
        errors.push(`Invalid hero id: ${hero.id}`);
      }
    }
  }
  if (!state.world || !MAP_IDS.includes(state.world.mapId)) {
    errors.push(`Invalid mapId: ${state.world?.mapId}`);
  }
  return { valid: errors.length === 0, errors };
}

__exports.nextLevelXp = nextLevelXp;
__exports.createHeroInstance = createHeroInstance;
__exports.computeHeroTotalStats = computeHeroTotalStats;
__exports.getElementMultiplier = getElementMultiplier;
__exports.calcPhysicalDamage = calcPhysicalDamage;
__exports.calcMagicalDamage = calcMagicalDamage;
__exports.createInitialGameState = createInitialGameState;
__exports.validateSkillShape = validateSkillShape;
__exports.validateStatusId = validateStatusId;
__exports.validateGameState = validateGameState;

  });

  // --- src/core/rng.mjs ---
  __define('src/core/rng.mjs', function(__require, __exports) {
// Deterministic Mulberry32 PRNG for reproducible combat, drops, and tests

class SeededRNG {
  constructor(seed = 20261216) {
    this.state = (seed >>> 0) || 1;
  }

  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, maxInclusive) {
    return Math.floor(this.range(min, maxInclusive + 1));
  }

  chance(probability) {
    return this.next() < probability;
  }

  pick(array) {
    if (!array || array.length === 0) return null;
    return array[Math.floor(this.next() * array.length)];
  }
}

function createRNG(seed = 20261216) {
  return new SeededRNG(seed);
}

__exports.SeededRNG = SeededRNG;
__exports.createRNG = createRNG;

  });

  // --- src/core/input.mjs ---
  __define('src/core/input.mjs', function(__require, __exports) {
const { DISPLAY_WIDTH, DISPLAY_HEIGHT, PIXEL_SCALE } = __require('src/core/constants.mjs');

const BLOCKED_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  ' ',
]);

class InputManager {
  constructor(canvas = null) {
    this.canvas = canvas;
    this.displayWidth = DISPLAY_WIDTH;
    this.displayHeight = DISPLAY_HEIGHT;
    this.uiOffsetX = 0;
    this.heldKeys = new Set();
    this.justPressedKeys = new Set();
    this.mouse = {
      x: 0,
      y: 0,
      virtualX: 0,
      virtualY: 0,
      inside: false,
      down: false,
      justClicked: false,
      justRightClicked: false,
      isTouch: false,
    };
    this.virtualPad = {
      dx: 0,
      dy: 0,
      heldDir: null,
      repeatTimer: 0,
      dirQueued: null,
      sprint: false,
    };
    this._activeTouchId = null;
    this._boundKeyDown = (e) => this._onKeyDown(e);
    this._boundKeyUp = (e) => this._onKeyUp(e);
    this._boundBlur = () => this.clearAll();
    this._boundMouseMove = (e) => this._onMouseMove(e);
    this._boundMouseDown = (e) => this._onMouseDown(e);
    this._boundMouseUp = () => {
      this.mouse.down = false;
    };
    this._boundTouchStart = (e) => this._onTouchStart(e);
    this._boundTouchMove = (e) => this._onTouchMove(e);
    this._boundTouchEnd = (e) => this._onTouchEnd(e);
    this._boundContextMenu = (e) => {
      e.preventDefault();
      this.mouse.justRightClicked = true;
    };
    this._attached = false;
    this._onFirstGesture = null;
  }

  attach(targetWindow = typeof window !== 'undefined' ? window : null) {
    if (this._attached || !targetWindow) return;
    this._attached = true;
    targetWindow.addEventListener('keydown', this._boundKeyDown);
    targetWindow.addEventListener('keyup', this._boundKeyUp);
    targetWindow.addEventListener('blur', this._boundBlur);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this._boundMouseMove);
      this.canvas.addEventListener('mousedown', this._boundMouseDown);
      this.canvas.addEventListener('touchstart', this._boundTouchStart, { passive: false });
      this.canvas.addEventListener('touchmove', this._boundTouchMove, { passive: false });
      this.canvas.addEventListener('touchend', this._boundTouchEnd, { passive: false });
      this.canvas.addEventListener('touchcancel', this._boundTouchEnd, { passive: false });
      this.canvas.addEventListener('contextmenu', this._boundContextMenu);
      targetWindow.addEventListener('mouseup', this._boundMouseUp);
    }
  }

  detach(targetWindow = typeof window !== 'undefined' ? window : null) {
    if (!this._attached || !targetWindow) return;
    this._attached = false;
    targetWindow.removeEventListener('keydown', this._boundKeyDown);
    targetWindow.removeEventListener('keyup', this._boundKeyUp);
    targetWindow.removeEventListener('blur', this._boundBlur);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this._boundMouseMove);
      this.canvas.removeEventListener('mousedown', this._boundMouseDown);
      this.canvas.removeEventListener('touchstart', this._boundTouchStart);
      this.canvas.removeEventListener('touchmove', this._boundTouchMove);
      this.canvas.removeEventListener('touchend', this._boundTouchEnd);
      this.canvas.removeEventListener('touchcancel', this._boundTouchEnd);
      this.canvas.removeEventListener('contextmenu', this._boundContextMenu);
      targetWindow.removeEventListener('mouseup', this._boundMouseUp);
    }
  }

  setGestureCallback(fn) {
    this._onFirstGesture = fn;
  }

  _notifyGesture() {
    if (this._onFirstGesture) {
      this._onFirstGesture();
    }
  }

  _onKeyDown(e) {
    if (BLOCKED_KEYS.has(e.code) || BLOCKED_KEYS.has(e.key)) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
    }
    this._notifyGesture();
    const code = e.code || e.key;
    if (!this.heldKeys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.heldKeys.add(code);
  }

  _onKeyUp(e) {
    const code = e.code || e.key;
    this.heldKeys.delete(code);
  }

  setViewportMetrics(displayWidth = DISPLAY_WIDTH, displayHeight = DISPLAY_HEIGHT, uiOffsetX = 0) {
    this.displayWidth = Number.isFinite(displayWidth) && displayWidth > 0 ? displayWidth : DISPLAY_WIDTH;
    this.displayHeight = Number.isFinite(displayHeight) && displayHeight > 0 ? displayHeight : DISPLAY_HEIGHT;
    this.uiOffsetX = Number.isFinite(uiOffsetX) ? uiOffsetX : 0;
  }

  _mapClientToCanvas(clientX, clientY) {
    if (!this.canvas || typeof this.canvas.getBoundingClientRect !== 'function') {
      return { x: clientX, y: clientY };
    }
    const rect = this.canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: clientX, y: clientY };
    }
    const rawX = ((clientX - rect.left) / rect.width) * this.displayWidth;
    const rawY = ((clientY - rect.top) / rect.height) * this.displayHeight;
    const x = rawX - this.uiOffsetX;
    const minX = -this.uiOffsetX;
    const maxX = this.displayWidth - this.uiOffsetX;
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(0, Math.min(this.displayHeight, rawY)),
    };
  }

  _onMouseMove(e) {
    const pos = this._mapClientToCanvas(e.clientX, e.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.virtualX = pos.x / PIXEL_SCALE;
    this.mouse.virtualY = pos.y / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.isTouch = false;
  }

  _onMouseDown(e) {
    this._notifyGesture();
    this._onMouseMove(e);
    this.mouse.isTouch = false;
    if (e.button === 2) {
      this.mouse.justRightClicked = true;
    } else {
      this.mouse.down = true;
      this.mouse.justClicked = true;
    }
  }

  _findTouchById(touchList, id) {
    if (!touchList) return null;
    for (let i = 0; i < touchList.length; i += 1) {
      if (touchList[i].identifier === id) return touchList[i];
    }
    return null;
  }

  _onTouchStart(e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    this._notifyGesture();
    const touch = e.changedTouches?.[0] || e.touches?.[0];
    if (!touch) return;
    this._activeTouchId = touch.identifier ?? 0;
    const pos = this._mapClientToCanvas(touch.clientX, touch.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.virtualX = pos.x / PIXEL_SCALE;
    this.mouse.virtualY = pos.y / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.down = true;
    this.mouse.isTouch = true;
    this.mouse.justClicked = true;
  }

  _onTouchMove(e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    const touch = this._findTouchById(e.touches, this._activeTouchId) || e.changedTouches?.[0] || e.touches?.[0];
    if (!touch) return;
    const pos = this._mapClientToCanvas(touch.clientX, touch.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.virtualX = pos.x / PIXEL_SCALE;
    this.mouse.virtualY = pos.y / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.isTouch = true;
  }

  _onTouchEnd(e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    const stillHeld = this._findTouchById(e.touches, this._activeTouchId);
    if (!stillHeld) {
      this._activeTouchId = null;
      this.mouse.down = false;
    }
  }

  setVirtualStick(dx, dy) {
    let nx = Number.isFinite(dx) ? dx : 0;
    let ny = Number.isFinite(dy) ? dy : 0;
    const mag = Math.hypot(nx, ny);
    if (mag > 1) {
      nx /= mag;
      ny /= mag;
    }
    if (mag < 0.14) {
      this.virtualPad.dx = 0;
      this.virtualPad.dy = 0;
    } else {
      this.virtualPad.dx = nx;
      this.virtualPad.dy = ny;
    }

    let dir = null;
    if (mag >= 0.36) {
      dir = Math.abs(nx) >= Math.abs(ny)
        ? (nx < 0 ? 'left' : 'right')
        : (ny < 0 ? 'up' : 'down');
    }

    if (dir !== this.virtualPad.heldDir) {
      this.virtualPad.heldDir = dir;
      this.virtualPad.repeatTimer = 0.28;
      if (dir) {
        this.virtualPad.dirQueued = dir;
      }
    }
  }

  updateVirtualControls(dt) {
    if (!this.virtualPad.heldDir) return;
    this.virtualPad.repeatTimer -= dt || 0;
    if (this.virtualPad.repeatTimer <= 0) {
      this.virtualPad.repeatTimer = 0.15;
      this.virtualPad.dirQueued = this.virtualPad.heldDir;
    }
  }

  setVirtualSprint(active) {
    this.virtualPad.sprint = Boolean(active);
  }

  tapConfirm() {
    this._notifyGesture();
    this.tapKey('KeyZ');
  }

  tapCancel() {
    this._notifyGesture();
    this.tapKey('KeyX');
  }

  tapMap() {
    this._notifyGesture();
    this.tapKey('KeyM');
  }

  // Programmatic helpers for tests and browser automation
  pressKey(code) {
    if (!this.heldKeys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.heldKeys.add(code);
  }

  releaseKey(code) {
    this.heldKeys.delete(code);
  }

  tapKey(code) {
    this.justPressedKeys.add(code);
  }

  simulateClick(displayX, displayY) {
    this.mouse.x = displayX;
    this.mouse.y = displayY;
    this.mouse.virtualX = displayX / PIXEL_SCALE;
    this.mouse.virtualY = displayY / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.justClicked = true;
  }

  isHeld(code) {
    return this.heldKeys.has(code);
  }

  wasPressed(code) {
    return this.justPressedKeys.has(code);
  }

  wasAnyPressed(codes) {
    for (const c of codes) {
      if (this.justPressedKeys.has(c)) return true;
    }
    return false;
  }

  isConfirmPressed() {
    return this.wasAnyPressed(['KeyZ', 'Enter', 'Space']);
  }

  isCancelPressed() {
    return this.wasAnyPressed(['KeyX', 'Escape', 'Backspace']);
  }

  isSprintHeld() {
    return this.isHeld('ShiftLeft') || this.isHeld('ShiftRight') || this.virtualPad.sprint;
  }

  getMoveVector() {
    let dx = 0;
    let dy = 0;
    if (this.isHeld('ArrowLeft') || this.isHeld('KeyA')) dx -= 1;
    if (this.isHeld('ArrowRight') || this.isHeld('KeyD')) dx += 1;
    if (this.isHeld('ArrowUp') || this.isHeld('KeyW')) dy -= 1;
    if (this.isHeld('ArrowDown') || this.isHeld('KeyS')) dy += 1;
    dx += this.virtualPad.dx;
    dy += this.virtualPad.dy;
    return { dx, dy };
  }

  getDirPressed() {
    if (this.wasAnyPressed(['ArrowUp', 'KeyW'])) return 'up';
    if (this.wasAnyPressed(['ArrowDown', 'KeyS'])) return 'down';
    if (this.wasAnyPressed(['ArrowLeft', 'KeyA'])) return 'left';
    if (this.wasAnyPressed(['ArrowRight', 'KeyD'])) return 'right';
    if (this.virtualPad.dirQueued) {
      const d = this.virtualPad.dirQueued;
      this.virtualPad.dirQueued = null;
      return d;
    }
    return null;
  }

  endFrame() {
    this.justPressedKeys.clear();
    this.mouse.justClicked = false;
    this.mouse.justRightClicked = false;
    this.virtualPad.dirQueued = null;
  }

  clearAll() {
    this.heldKeys.clear();
    this.justPressedKeys.clear();
    this.mouse.down = false;
    this.mouse.justClicked = false;
    this.mouse.justRightClicked = false;
    this.virtualPad.dx = 0;
    this.virtualPad.dy = 0;
    this.virtualPad.heldDir = null;
    this.virtualPad.dirQueued = null;
    this.virtualPad.sprint = false;
    this._activeTouchId = null;
  }
}

__exports.InputManager = InputManager;

  });

  // --- src/core/save.mjs ---
  __define('src/core/save.mjs', function(__require, __exports) {
const { SAVE_SLOTS, SCENES } = __require('src/core/constants.mjs');

const STORAGE_PREFIX = 'crimson_stigma_estellia_save_v1_';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      store.set(key, String(val));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

const memoryFallback = createMemoryStorage();

function getStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted storage environments and fall back to memory
  }
  return memoryFallback;
}

class SaveManager {
  constructor(storage = null) {
    this.storage = storage || getStorage();
  }

  _key(slotId) {
    return `${STORAGE_PREFIX}${slotId}`;
  }

  save(slotId, gameState, mapTitle = '') {
    if (!Object.values(SAVE_SLOTS).includes(slotId)) {
      throw new Error(`Invalid save slot: ${slotId}`);
    }
    const snapshot = structuredClone(gameState);
    // Always restore into FIELD (unless cleared ending saved)
    if (snapshot.scene !== SCENES.FIELD && snapshot.scene !== SCENES.ENDING) {
      snapshot.scene = SCENES.FIELD;
    }
    const leader = snapshot.party?.[0];
    const payload = {
      slotId,
      savedAt: new Date().toISOString(),
      mapTitle: mapTitle || snapshot.world?.mapId || '',
      chapter: snapshot.chapter || 1,
      playTimeSec: Math.floor(snapshot.playTimeSec || 0),
      leaderName: leader?.name || '카이엔',
      leaderLevel: leader?.level || 1,
      partyCount: snapshot.party?.length || 1,
      cleared: Boolean(snapshot.flags?.gameCleared),
      state: snapshot,
    };
    this.storage.setItem(this._key(slotId), JSON.stringify(payload));
    return payload;
  }

  load(slotId) {
    const raw = this.storage.getItem(this._key(slotId));
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  getSlotSummary(slotId) {
    const parsed = this.load(slotId);
    if (!parsed) return null;
    const { state: _ignored, ...meta } = parsed;
    return meta;
  }

  listSlots() {
    return [
      SAVE_SLOTS.AUTO,
      SAVE_SLOTS.SLOT_1,
      SAVE_SLOTS.SLOT_2,
      SAVE_SLOTS.SLOT_3,
    ].map((slotId) => ({
      slotId,
      meta: this.getSlotSummary(slotId),
    }));
  }

  hasAnySave() {
    return this.listSlots().some((s) => s.meta !== null);
  }

  deleteSlot(slotId) {
    this.storage.removeItem(this._key(slotId));
  }
}

__exports.SaveManager = SaveManager;

  });

  // --- src/data/heroes.mjs ---
  __define('src/data/heroes.mjs', function(__require, __exports) {
const { createHeroInstance } = __require('src/core/contracts.mjs');

const HERO_DEFS = Object.freeze({
  kaien: {
    id: 'kaien',
    name: '카이엔',
    title: '왕립 변경기사',
    role: '전위 기사',
    element: 'fire',
    portraitId: 'kaien',
    baseHp: 145,
    baseMp: 28,
    baseAtk: 24,
    baseDef: 16,
    baseMag: 11,
    baseSpd: 15,
    baseCrit: 0.12,
    baseEva: 0.06,
    mov: 4,
    rng: 1,
    minRng: 1,
    startCp: 30,
    growth: {
      hp: 24,
      mp: 4,
      atk: 4.2,
      def: 2.8,
      mag: 1.5,
      spd: 1.8,
    },
    sCraftId: 'sc_crimson_dawn',
    skills: ['sk_gale_slash', 'sk_guard_shout'],
    skillProgression: [
      { unlockLevel: 1, skillId: 'sk_gale_slash' },
      { unlockLevel: 1, skillId: 'sk_guard_shout' },
      { unlockLevel: 2, skillId: 'sk_whirlwind_slash' },
      { unlockLevel: 3, skillId: 'sk_flame_edge' },
      { unlockLevel: 5, skillId: 'sk_crimson_cleave' },
      { unlockLevel: 7, skillId: 'sk_lion_heart' },
    ],
    startEquip: {
      weapon: 'eq_bronze_sword',
      armor: 'eq_leather_mail',
      accessory: null,
    },
  },

  seria: {
    id: 'seria',
    name: '세리아',
    title: '루미나 정령사제',
    role: '회복·성령술사',
    element: 'holy',
    portraitId: 'seria',
    baseHp: 105,
    baseMp: 56,
    baseAtk: 12,
    baseDef: 11,
    baseMag: 24,
    baseSpd: 14,
    baseCrit: 0.08,
    baseEva: 0.07,
    mov: 3,
    rng: 2,
    minRng: 1,
    startCp: 25,
    growth: {
      hp: 16,
      mp: 9,
      atk: 1.6,
      def: 2.0,
      mag: 4.0,
      spd: 1.7,
    },
    sCraftId: 'sc_saint_miracle',
    skills: ['sk_heal_prayer', 'sk_holy_judgment'],
    skillProgression: [
      { unlockLevel: 1, skillId: 'sk_heal_prayer' },
      { unlockLevel: 1, skillId: 'sk_holy_judgment' },
      { unlockLevel: 3, skillId: 'sk_purify_breeze' },
      { unlockLevel: 4, skillId: 'sk_radiant_aegis' },
      { unlockLevel: 6, skillId: 'sk_celestial_choir' },
      { unlockLevel: 8, skillId: 'sk_seraph_ray' },
    ],
    startEquip: {
      weapon: 'eq_oak_staff',
      armor: 'eq_acolyte_robe',
      accessory: null,
    },
  },

  raven: {
    id: 'raven',
    name: '레이븐',
    title: '바람의 자유 용병',
    role: '원거리 궁수',
    element: 'physical',
    portraitId: 'raven',
    baseHp: 118,
    baseMp: 30,
    baseAtk: 22,
    baseDef: 12,
    baseMag: 10,
    baseSpd: 19,
    baseCrit: 0.16,
    baseEva: 0.12,
    mov: 4,
    rng: 4,
    minRng: 1,
    startCp: 35,
    growth: {
      hp: 18,
      mp: 4,
      atk: 3.8,
      def: 2.1,
      mag: 1.4,
      spd: 2.4,
    },
    sCraftId: 'sc_tempest_barrage',
    skills: ['sk_piercing_arrow', 'sk_venom_shot'],
    skillProgression: [
      { unlockLevel: 1, skillId: 'sk_piercing_arrow' },
      { unlockLevel: 2, skillId: 'sk_venom_shot' },
      { unlockLevel: 3, skillId: 'sk_pinning_bolt' },
      { unlockLevel: 5, skillId: 'sk_arrow_rain' },
      { unlockLevel: 7, skillId: 'sk_hawk_eye' },
    ],
    startEquip: {
      weapon: 'eq_hunter_bow',
      armor: 'eq_leather_mail',
      accessory: 'eq_lucky_coin',
    },
  },

  aira: {
    id: 'aira',
    name: '아이라',
    title: '실피드 원소마도사',
    role: '광역 마도사',
    element: 'lightning',
    portraitId: 'aira',
    baseHp: 98,
    baseMp: 64,
    baseAtk: 10,
    baseDef: 10,
    baseMag: 27,
    baseSpd: 16,
    baseCrit: 0.1,
    baseEva: 0.08,
    mov: 3,
    rng: 4,
    minRng: 1,
    startCp: 30,
    growth: {
      hp: 15,
      mp: 10,
      atk: 1.2,
      def: 1.8,
      mag: 4.5,
      spd: 2.0,
    },
    sCraftId: 'sc_astral_cataclysm',
    skills: ['sk_fire_bolt', 'sk_ice_lance'],
    skillProgression: [
      { unlockLevel: 1, skillId: 'sk_fire_bolt' },
      { unlockLevel: 2, skillId: 'sk_ice_lance' },
      { unlockLevel: 4, skillId: 'sk_thunder_arc' },
      { unlockLevel: 5, skillId: 'sk_arcane_surge' },
      { unlockLevel: 7, skillId: 'sk_meteor_flare' },
    ],
    startEquip: {
      weapon: 'eq_apprentice_tome',
      armor: 'eq_mage_coat',
      accessory: 'eq_spirit_ring',
    },
  },
});

function getStarterParty() {
  return [
    createHeroInstance(HERO_DEFS.kaien, 1),
    createHeroInstance(HERO_DEFS.seria, 1),
  ];
}

function createRecruitHero(heroId, level = null) {
  const def = HERO_DEFS[heroId];
  if (!def) {
    throw new Error(`Unknown heroId: ${heroId}`);
  }
  const defaultLv = heroId === 'raven' ? 3 : heroId === 'aira' ? 5 : 1;
  return createHeroInstance(def, level ?? defaultLv);
}

__exports.HERO_DEFS = HERO_DEFS;
__exports.getStarterParty = getStarterParty;
__exports.createRecruitHero = createRecruitHero;

  });

  // --- src/data/items.mjs ---
  __define('src/data/items.mjs', function(__require, __exports) {
// Item, Equipment, and Shop definitions for 《홍연의 성흔: 에스텔리아 연대기》

const ITEMS = Object.freeze({
  // =========================================================================
  // Consumables
  // =========================================================================
  it_herb_small: {
    id: 'it_herb_small',
    name: '약초',
    type: 'consumable',
    targetType: 'ally',
    shape: 'single',
    range: 2,
    price: 30,
    sellPrice: 15,
    effect: { healHp: 65 },
    sfx: 'heal',
    desc: '아군 1명의 HP를 65 회복한다.',
  },
  it_herb_medium: {
    id: 'it_herb_medium',
    name: '상급 약초',
    type: 'consumable',
    targetType: 'ally',
    shape: 'single',
    range: 2,
    price: 90,
    sellPrice: 45,
    effect: { healHp: 160 },
    sfx: 'heal',
    desc: '아군 1명의 HP를 160 회복한다.',
  },
  it_herb_high: {
    id: 'it_herb_high',
    name: '비전의 영약',
    type: 'consumable',
    targetType: 'ally',
    shape: 'single',
    range: 2,
    price: 220,
    sellPrice: 110,
    effect: { healHp: 350 },
    sfx: 'heal',
    desc: '아군 1명의 HP를 350 회복한다.',
  },
  it_ether_small: {
    id: 'it_ether_small',
    name: '마력수',
    type: 'consumable',
    targetType: 'ally',
    shape: 'single',
    range: 2,
    price: 60,
    sellPrice: 30,
    effect: { healMp: 28 },
    sfx: 'heal',
    desc: '아군 1명의 MP를 28 회복한다.',
  },
  it_ether_high: {
    id: 'it_ether_high',
    name: '고순도 에테르',
    type: 'consumable',
    targetType: 'ally',
    shape: 'single',
    range: 2,
    price: 180,
    sellPrice: 90,
    effect: { healMp: 75 },
    sfx: 'heal',
    desc: '아군 1명의 MP를 75 회복한다.',
  },
  it_revive_leaf: {
    id: 'it_revive_leaf',
    name: '생명의 잎사귀',
    type: 'consumable',
    targetType: 'ally',
    shape: 'single',
    range: 2,
    price: 200,
    sellPrice: 100,
    effect: { revive: true, healRatio: 0.5 },
    sfx: 'heal',
    desc: '전투 불능 상태의 아군을 최대 HP의 50%로 부활시킨다.',
  },
  it_panacea: {
    id: 'it_panacea',
    name: '만능 해독제',
    type: 'consumable',
    targetType: 'ally',
    shape: 'single',
    range: 2,
    price: 70,
    sellPrice: 35,
    effect: { cleanse: true, healHp: 30 },
    sfx: 'heal',
    desc: '아군 1명의 모든 상태이상을 해제하고 HP를 30 회복한다.',
  },
  it_fire_bomb: {
    id: 'it_fire_bomb',
    name: '홍염 폭탄',
    type: 'consumable',
    targetType: 'enemy',
    shape: 'cross',
    range: 3,
    price: 110,
    sellPrice: 55,
    effect: { damage: 95, element: 'fire', statusEffect: { id: 'burn', chance: 0.5, duration: 2 } },
    sfx: 'fire',
    desc: '십자 범위의 적에게 95의 화염 피해를 입히고 화상을 유발한다.',
  },

  // =========================================================================
  // Weapons (12)
  // =========================================================================
  eq_bronze_sword: {
    id: 'eq_bronze_sword',
    name: '청동 검',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['kaien'],
    price: 120,
    sellPrice: 60,
    stats: { atk: 7 },
    desc: '변경 기사단 제식 청동 장검. 공격력 +7.',
  },
  eq_steel_sword: {
    id: 'eq_steel_sword',
    name: '강철 장검',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['kaien'],
    price: 380,
    sellPrice: 190,
    stats: { atk: 15, crit: 0.04 },
    desc: '정교하게 단련된 강철 검. 공격력 +15, 치명타 +4%.',
  },
  eq_crimson_sword: {
    id: 'eq_crimson_sword',
    name: '홍연의 성검',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['kaien'],
    price: 1100,
    sellPrice: 550,
    stats: { atk: 26, mag: 6, crit: 0.08 },
    desc: '붉은 마력이 깃든 고대 명검. 공격력 +26, 마력 +6, 치명타 +8%.',
  },
  eq_oak_staff: {
    id: 'eq_oak_staff',
    name: '떡갈 지팡이',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['seria'],
    price: 120,
    sellPrice: 60,
    stats: { mag: 7, atk: 3 },
    desc: '성령 사제들이 지니는 기본 지팡이. 마력 +7, 공격력 +3.',
  },
  eq_silver_staff: {
    id: 'eq_silver_staff',
    name: '은빛 성령장',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['seria'],
    price: 400,
    sellPrice: 200,
    stats: { mag: 16, maxMp: 12 },
    desc: '은세공으로 성령 친화력을 높인 지팡이. 마력 +16, 최대 MP +12.',
  },
  eq_saint_staff: {
    id: 'eq_saint_staff',
    name: '아스트라 지팡이',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['seria'],
    price: 1150,
    sellPrice: 575,
    stats: { mag: 26, maxMp: 24, def: 4 },
    desc: '성녀의 축복이 깃든 보구. 마력 +26, 최대 MP +24, 방어력 +4.',
  },
  eq_hunter_bow: {
    id: 'eq_hunter_bow',
    name: '사냥꾼의 활',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['raven'],
    price: 260,
    sellPrice: 130,
    stats: { atk: 12, crit: 0.06 },
    desc: '탄성이 뛰어난 장궁. 공격력 +12, 치명타 +6%.',
  },
  eq_composite_bow: {
    id: 'eq_composite_bow',
    name: '강궁 복합활',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['raven'],
    price: 540,
    sellPrice: 270,
    stats: { atk: 19, spd: 3, crit: 0.08 },
    desc: '뼈와 목재를 결합한 고속 연사 활. 공격력 +19, 속도 +3, 치명타 +8%.',
  },
  eq_sylph_bow: {
    id: 'eq_sylph_bow',
    name: '실피드 바람활',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['raven'],
    price: 1200,
    sellPrice: 600,
    stats: { atk: 27, spd: 5, crit: 0.12 },
    desc: '바람 정령의 가호가 깃든 명궁. 공격력 +27, 속도 +5, 치명타 +12%.',
  },
  eq_apprentice_tome: {
    id: 'eq_apprentice_tome',
    name: '견습 마도서',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['aira'],
    price: 320,
    sellPrice: 160,
    stats: { mag: 13, maxMp: 10 },
    desc: '기본 원소 술식이 기록된 마도서. 마력 +13, 최대 MP +10.',
  },
  eq_sage_tome: {
    id: 'eq_sage_tome',
    name: '현자의 마도서',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['aira'],
    price: 720,
    sellPrice: 360,
    stats: { mag: 22, maxMp: 18, spd: 2 },
    desc: '고위 정령술이 담긴 양피지 서적. 마력 +22, 최대 MP +18, 속도 +2.',
  },
  eq_astral_tome: {
    id: 'eq_astral_tome',
    name: '성흔의 고대서',
    type: 'equipment',
    slot: 'weapon',
    allowedHeroes: ['aira'],
    price: 1300,
    sellPrice: 650,
    stats: { mag: 30, maxMp: 28, crit: 0.06 },
    desc: '성흔의 이치를 기록한 비전서. 마력 +30, 최대 MP +28, 치명타 +6%.',
  },

  // =========================================================================
  // Armors (8)
  // =========================================================================
  eq_leather_mail: {
    id: 'eq_leather_mail',
    name: '가죽 흉갑',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['kaien', 'raven'],
    price: 110,
    sellPrice: 55,
    stats: { def: 6, maxHp: 15 },
    desc: '가볍고 튼튼한 가죽 갑옷. 방어력 +6, 최대 HP +15.',
  },
  eq_iron_brigandine: {
    id: 'eq_iron_brigandine',
    name: '철제 브리간딘',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['kaien', 'raven'],
    price: 360,
    sellPrice: 180,
    stats: { def: 13, maxHp: 35 },
    desc: '강철판을 덧댄 실전용 갑주. 방어력 +13, 최대 HP +35.',
  },
  eq_knight_plate: {
    id: 'eq_knight_plate',
    name: '왕립 기사 갑주',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['kaien'],
    price: 920,
    sellPrice: 460,
    stats: { def: 22, maxHp: 65 },
    desc: '최정예 기사에게 수여되는 백은 갑주. 방어력 +22, 최대 HP +65.',
  },
  eq_acolyte_robe: {
    id: 'eq_acolyte_robe',
    name: '수습 사제복',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['seria', 'aira'],
    price: 110,
    sellPrice: 55,
    stats: { def: 5, mag: 3, maxMp: 8 },
    desc: '성령의 가호가 깃든 백색 법의. 방어력 +5, 마력 +3, 최대 MP +8.',
  },
  eq_mage_coat: {
    id: 'eq_mage_coat',
    name: '마도사 외투',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['seria', 'aira'],
    price: 420,
    sellPrice: 210,
    stats: { def: 11, mag: 7, maxMp: 16 },
    desc: '마력 저항 직물로 짠 외투. 방어력 +11, 마력 +7, 최대 MP +16.',
  },
  eq_saint_robe: {
    id: 'eq_saint_robe',
    name: '성녀의 법의',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['seria', 'aira'],
    price: 980,
    sellPrice: 490,
    stats: { def: 18, mag: 12, maxMp: 26, maxHp: 40 },
    desc: '성흔의 재앙을 막아내는 고대 법의. 방어력 +18, 마력 +12, 최대 MP +26, 최대 HP +40.',
  },
  eq_ranger_vest: {
    id: 'eq_ranger_vest',
    name: '유격대 가죽조끼',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['raven'],
    price: 440,
    sellPrice: 220,
    stats: { def: 12, spd: 3, eva: 0.05 },
    desc: '기동성을 살린 정찰병용 복장. 방어력 +12, 속도 +3, 회피 +5%.',
  },
  eq_sylph_cloak: {
    id: 'eq_sylph_cloak',
    name: '실피드의 망토',
    type: 'equipment',
    slot: 'armor',
    allowedHeroes: ['kaien', 'seria', 'raven', 'aira'],
    price: 950,
    sellPrice: 475,
    stats: { def: 16, spd: 5, eva: 0.08, maxHp: 35 },
    desc: '바람 결계가 서린 전천후 망토. 방어력 +16, 속도 +5, 회피 +8%, 최대 HP +35.',
  },

  // =========================================================================
  // Accessories (6)
  // =========================================================================
  eq_spirit_ring: {
    id: 'eq_spirit_ring',
    name: '정령의 반지',
    type: 'equipment',
    slot: 'accessory',
    allowedHeroes: ['kaien', 'seria', 'raven', 'aira'],
    price: 350,
    sellPrice: 175,
    stats: { maxMp: 18, mag: 6 },
    desc: '마력의 흐름을 증폭시키는 반지. 최대 MP +18, 마력 +6.',
  },
  eq_gale_boots: {
    id: 'eq_gale_boots',
    name: '질풍의 장화',
    type: 'equipment',
    slot: 'accessory',
    allowedHeroes: ['kaien', 'seria', 'raven', 'aira'],
    price: 650,
    sellPrice: 325,
    stats: { mov: 1, spd: 4 },
    desc: '전장에서 한 걸음 더 앞서 나아가게 하는 마법 장화. 이동력 +1, 속도 +4.',
  },
  eq_power_crest: {
    id: 'eq_power_crest',
    name: '투사의 문장',
    type: 'equipment',
    slot: 'accessory',
    allowedHeroes: ['kaien', 'seria', 'raven', 'aira'],
    price: 580,
    sellPrice: 290,
    stats: { atk: 9, crit: 0.05 },
    desc: '용맹한 전사의 혼이 담긴 문장. 공격력 +9, 치명타 +5%.',
  },
  eq_crimson_pendant: {
    id: 'eq_crimson_pendant',
    name: '홍연의 펜던트',
    type: 'equipment',
    slot: 'accessory',
    allowedHeroes: ['kaien', 'seria', 'raven', 'aira'],
    price: 1000,
    sellPrice: 500,
    stats: { maxHp: 55, atk: 6, mag: 6, def: 6 },
    desc: '고대 에스텔리아 왕가의 유물. 최대 HP +55, 공/마/방 +6.',
  },
  eq_guard_talisman: {
    id: 'eq_guard_talisman',
    name: '수호의 부적',
    type: 'equipment',
    slot: 'accessory',
    allowedHeroes: ['kaien', 'seria', 'raven', 'aira'],
    price: 340,
    sellPrice: 170,
    stats: { def: 7, maxHp: 30 },
    desc: '단단한 방호 결계를 두르는 부적. 방어력 +7, 최대 HP +30.',
  },
  eq_lucky_coin: {
    id: 'eq_lucky_coin',
    name: '행운의 금화',
    type: 'equipment',
    slot: 'accessory',
    allowedHeroes: ['kaien', 'seria', 'raven', 'aira'],
    price: 420,
    sellPrice: 210,
    stats: { crit: 0.08, eva: 0.05 },
    desc: '모험가들 사이에서 행운을 부른다고 전해지는 금화. 치명타 +8%, 회피 +5%.',
  },

  // =========================================================================
  // Key Items (3)
  // =========================================================================
  key_moon_herb: {
    id: 'key_moon_herb',
    name: '달빛약초',
    type: 'key',
    price: 0,
    sellPrice: 0,
    desc: '바람결 가도 강가에서 자라는 영롱한 약초. 연금 조합의 귀한 재료.',
  },
  key_merchant_lockbox: {
    id: 'key_merchant_lockbox',
    name: '상단의 보물함',
    type: 'key',
    price: 0,
    sellPrice: 0,
    desc: '실피드 숲에 떨어진 엘름하트 상단의 봉인된 금고.',
  },
  key_sylph_crest: {
    id: 'key_sylph_crest',
    name: '실피드의 문장',
    type: 'key',
    price: 0,
    sellPrice: 0,
    desc: '숲의 정령이 인정한 자에게 내리는 고대의 증표.',
  },
});

const SHOP_STOCK = Object.freeze({
  weapon: [
    'eq_bronze_sword',
    'eq_steel_sword',
    'eq_oak_staff',
    'eq_silver_staff',
    'eq_hunter_bow',
    'eq_composite_bow',
    'eq_apprentice_tome',
    'eq_sage_tome',
    'eq_leather_mail',
    'eq_iron_brigandine',
    'eq_knight_plate',
    'eq_acolyte_robe',
    'eq_mage_coat',
    'eq_ranger_vest',
    'eq_guard_talisman',
    'eq_spirit_ring',
    'eq_power_crest',
  ],
  item: [
    'it_herb_small',
    'it_herb_medium',
    'it_herb_high',
    'it_ether_small',
    'it_ether_high',
    'it_revive_leaf',
    'it_panacea',
    'it_fire_bomb',
  ],
});

function getItem(id) {
  return ITEMS[id] || null;
}

__exports.ITEMS = ITEMS;
__exports.SHOP_STOCK = SHOP_STOCK;
__exports.getItem = getItem;

  });

  // --- src/data/maps.mjs ---
  __define('src/data/maps.mjs', function(__require, __exports) {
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

const MAPS = Object.freeze({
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

function getMap(mapId) {
  return MAPS[mapId] || null;
}

__exports.MAPS = MAPS;
__exports.getMap = getMap;

  });

  // --- src/gfx/palette.mjs ---
  __define('src/gfx/palette.mjs', function(__require, __exports) {
// 32-bit JRPG Pixel Art Color Ramps inspired by The Legend of Heroes IV & Astonishia Story R
// Each ramp progresses from [0: specular highlight, 1: light, 2: midtone, 3: shadow, 4: dark colored outline]

const PALETTE = Object.freeze({
  // Skin tones
  skin: Object.freeze(['#fff2e2', '#fcd6b8', '#eab08a', '#be7c5e', '#592e28']),
  skinTan: Object.freeze(['#f8dcc4', '#e3b38c', '#c68963', '#965c3e', '#472318']),
  skinPale: Object.freeze(['#fff5f8', '#f0dee4', '#d4bac4', '#a08492', '#462c3b']),
  blush: '#f59894',
  hairHighlight: '#fffef6',

  // Hero, NPC & Boss Hair Ramps
  hairAuburn: Object.freeze(['#ff9c6e', '#e05838', '#ad3324', '#721d1c', '#380c12']),
  hairBlonde: Object.freeze(['#fff8ca', '#f8de7a', '#dfb248', '#ae7a26', '#583712']),
  hairSilver: Object.freeze(['#f6faff', '#d2def4', '#9aaed0', '#637398', '#2c3450']),
  hairChestnut: Object.freeze(['#d28e5c', '#a25e36', '#763e24', '#4e2416', '#28100c']),
  hairValen: Object.freeze(['#ffffff', '#e8eaf8', '#bcc2dc', '#7d83a4', '#383652']),
  hairBrown: Object.freeze(['#c09262', '#92643e', '#684226', '#452616', '#24120a']),
  hairDark: Object.freeze(['#707896', '#4a506c', '#30344c', '#1e2034', '#10101d']),

  // Cloth, Armor & Trim
  crimson: Object.freeze(['#ff8690', '#e63c52', '#b81e36', '#7a1026', '#3d0716']),
  navy: Object.freeze(['#7eaaff', '#4270d6', '#274494', '#192a62', '#0d1438']),
  steel: Object.freeze(['#f2f8ff', '#c4d4ea', '#8a9ebb', '#586886', '#262f42']),
  emerald: Object.freeze(['#92f2ac', '#48c274', '#268e52', '#165c36', '#0a2e1d']),
  gold: Object.freeze(['#fff8b4', '#f6d458', '#d09e2a', '#966816', '#4a2e08']),
  ivory: Object.freeze(['#ffffff', '#f6f1e4', '#d8cfba', '#a89e8c', '#524942']),
  purple: Object.freeze(['#e2a2ff', '#a860ea', '#7236b0', '#481c78', '#210a3b']),
  leather: Object.freeze(['#dca472', '#ae7044', '#7e4a28', '#542d16', '#2a1409']),
  goblin: Object.freeze(['#b8de70', '#7eb244', '#548028', '#345418', '#182b0b']),
  bone: Object.freeze(['#fffdf2', '#e4dec6', '#bab195', '#877d64', '#423a2e']),
  slime: Object.freeze(['#bcf8ff', '#5ed4ff', '#2a98e6', '#165eb2', '#0a2b62']),
  abyss: Object.freeze(['#ffc6e8', '#ff3d80', '#aa1450', '#580834', '#24031c']),

  // Environment Tiles & Architecture (LoH4 / Astonishia Story R)
  grass: Object.freeze(['#a4e264', '#6ec046', '#469434', '#2a6624', '#163a18']),
  leaf: Object.freeze(['#c6f47e', '#88d650', '#4ea43c', '#2e722c', '#18441e']),
  pine: Object.freeze(['#76d08e', '#409a64', '#266644', '#16402c', '#0b2218']),
  dirt: Object.freeze(['#f0d4a4', '#d4b078', '#b08952', '#826036', '#4a341a']),
  cobble: Object.freeze(['#e6cba4', '#c5a276', '#9e7c54', '#725536', '#3d2c1c']),
  water: Object.freeze(['#dcf8ff', '#62d4ff', '#2b94e0', '#1c5ea8', '#10346c']),
  wood: Object.freeze(['#e8b67c', '#be844c', '#8e5a2e', '#60381a', '#321b0c']),
  stone: Object.freeze(['#d4dce8', '#a0acc0', '#6d7890', '#485068', '#222638']),
  slate: Object.freeze(['#78748e', '#4e4a64', '#302c44', '#1c182c', '#0c0a14']),
  roofRed: Object.freeze(['#ff947c', '#dc5246', '#a82f2f', '#701b22', '#380b10']),
  roofBlue: Object.freeze(['#92beff', '#4a78ce', '#2e4e98', '#1c326a', '#0e183a']),
  roofGold: Object.freeze(['#fff29e', '#eab838', '#bd821c', '#824e10', '#442406']),
  ruinMoss: Object.freeze(['#96c872', '#64964c', '#426b36', '#284522', '#142412']),
  carpetRed: Object.freeze(['#ff8890', '#da384c', '#a61c32', '#6e1022', '#3a0612']),
  carpetBlue: Object.freeze(['#8cb4ff', '#4074d6', '#244a9a', '#162d66', '#0b1638']),
  curbStone: Object.freeze(['#ffffff', '#ebe7dc', '#c9c2b2', '#948d7e', '#4d463e']),
  ruinsStone: Object.freeze(['#a8aebf', '#7d8398', '#545a70', '#383d50', '#1d202e']),
  sanctumStone: Object.freeze(['#72688d', '#4c4465', '#302945', '#1d172e', '#0e0a19']),
  mortarIvory: '#eef2ec',

  // Elements & FX
  fire: Object.freeze(['#fff6c8', '#ffc43d', '#ff6b26', '#cc2418', '#5c080a']),
  ice: Object.freeze(['#ffffff', '#b8f4ff', '#58ccff', '#2882d6', '#143b78']),
  lightning: Object.freeze(['#ffffff', '#fff27a', '#66e6ff', '#2e90e8', '#1c3c82']),
  holy: Object.freeze(['#ffffff', '#fff4b8', '#ffdb58', '#d49a26', '#6b420c']),
  dark: Object.freeze(['#f0b8ff', '#b24aff', '#6e16b8', '#3a0866', '#16022e']),
  heal: Object.freeze(['#e8fff0', '#8affb8', '#34d878', '#16964c', '#0a4826']),

  // Shadows, Outlines, and Tactical Grid Overlays
  shadow: 'rgba(12, 10, 26, 0.42)',
  shadowDeep: 'rgba(10, 8, 22, 0.68)',
  castShadow: 'rgba(10, 12, 24, 0.28)',
  outlineDark: '#161424',
  uiMove: 'rgba(48, 206, 255, 0.34)',
  uiMoveBorder: '#74e8ff',
  uiAttack: 'rgba(255, 168, 42, 0.36)',
  uiAttackBorder: '#ffd068',
  uiAoe: 'rgba(255, 86, 60, 0.42)',
  uiAoeBorder: '#ffe26a',
  uiDanger: 'rgba(230, 32, 64, 0.46)',
  uiDangerBorder: '#ff4868',
  uiActive: '#ffe468',
  hpGreen: '#44dc6e',
  hpEnemy: '#ef4456',
  mpBlue: '#4aa6ff',
  cpGold: '#ffbe3b',
});

/**
 * Converts a 6-digit #RRGGBB hex string into an rgba() CSS string.
 */
function hexToRgba(hex, alpha = 1) {
  const clean = typeof hex === 'string' && hex.startsWith('#') ? hex.slice(1) : 'ffffff';
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const a = typeof alpha === 'number' && Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 1;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

__exports.PALETTE = PALETTE;
__exports.hexToRgba = hexToRgba;

  });

  // --- src/gfx/surface.mjs ---
  __define('src/gfx/surface.mjs', function(__require, __exports) {
let customSurfaceFactory = null;
let surfaceEpoch = 1;

/**
 * Returns finite number or fallback (prevents NaN/Infinity in canvas draw calls).
 */
function safeNum(val, fallback = 0) {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

/**
 * Returns rounded finite integer or fallback.
 */
function safeInt(val, fallback = 0) {
  return typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
}

function createNoopContext(width, height) {
  const noop = () => {};
  const grad = () => ({ addColorStop: noop });
  return {
    canvas: { width, height },
    fillStyle: '#000000',
    strokeStyle: '#000000',
    globalAlpha: 1,
    lineWidth: 1,
    font: '10px monospace',
    textAlign: 'left',
    textBaseline: 'top',
    imageSmoothingEnabled: false,
    fillRect: noop,
    clearRect: noop,
    strokeRect: noop,
    drawImage: noop,
    fillText: noop,
    strokeText: noop,
    measureText: (t) => ({ width: String(t || '').length * 6 }),
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    createLinearGradient: grad,
    createRadialGradient: grad,
  };
}

/**
 * Registers a custom offscreen surface factory (used by headless Node tests).
 */
function setSurfaceFactory(fn) {
  customSurfaceFactory = typeof fn === 'function' ? fn : null;
  surfaceEpoch += 1;
}

/**
 * Restores default browser document.createElement('canvas') behavior.
 */
function resetSurfaceFactory() {
  customSurfaceFactory = null;
  surfaceEpoch += 1;
}

/**
 * Returns current surface factory epoch so sprite/tile caches can auto-invalidate.
 */
function getSurfaceEpoch() {
  return surfaceEpoch;
}

/**
 * Creates a crisp 2D pixel surface with imageSmoothingEnabled = false.
 */
function createSurface(width, height) {
  const w = Math.max(1, safeInt(width, 32));
  const h = Math.max(1, safeInt(height, 32));

  let surface = null;
  if (customSurfaceFactory) {
    surface = customSurfaceFactory(w, h);
    if (surface && typeof surface === 'object') {
      if (surface.width === undefined) surface.width = w;
      if (surface.height === undefined) surface.height = h;
    }
  } else if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    surface = canvas;
  } else {
    const ctx = createNoopContext(w, h);
    surface = {
      width: w,
      height: h,
      getContext() {
        return ctx;
      },
    };
  }

  if (surface && typeof surface.getContext === 'function') {
    const ctx = surface.getContext('2d');
    if (ctx && 'imageSmoothingEnabled' in ctx) {
      ctx.imageSmoothingEnabled = false;
    }
  }
  return surface;
}

/**
 * Safe ImageData / RGBA buffer creator that works in browser and headless Node.
 */
function createColorImageData(widthOrCtx, heightOrW, rgbaOrH = [0, 0, 0, 0]) {
  let ctx = null;
  let w = 1;
  let h = 1;
  let rgba = [0, 0, 0, 0];

  if (typeof widthOrCtx === 'object' && widthOrCtx !== null && typeof widthOrCtx.createImageData === 'function') {
    ctx = widthOrCtx;
    w = Math.max(1, safeInt(heightOrW, 1));
    h = Math.max(1, safeInt(rgbaOrH, 1));
  } else {
    w = Math.max(1, safeInt(widthOrCtx, 1));
    h = Math.max(1, safeInt(heightOrW, 1));
    if (Array.isArray(rgbaOrH)) {
      rgba = rgbaOrH;
    }
  }

  if (ctx) {
    return ctx.createImageData(w, h);
  }
  if (typeof ImageData !== 'undefined') {
    const img = new ImageData(w, h);
    if (rgba[0] || rgba[1] || rgba[2] || rgba[3]) {
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = rgba[0];
        img.data[i + 1] = rgba[1];
        img.data[i + 2] = rgba[2];
        img.data[i + 3] = rgba[3];
      }
    }
    return img;
  }
  const data = new Uint8ClampedArray(w * h * 4);
  if (rgba[0] || rgba[1] || rgba[2] || rgba[3]) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = rgba[0];
      data[i + 1] = rgba[1];
      data[i + 2] = rgba[2];
      data[i + 3] = rgba[3];
    }
  }
  return { width: w, height: h, data };
}

/**
 * Plots a single crisp 1x1 pixel via fillRect (no ImageData dependency).
 */
function px(ctx, x, y, color) {
  if (!ctx || !color) return;
  const rx = safeInt(x, NaN);
  const ry = safeInt(y, NaN);
  if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, 1, 1);
}

/**
 * Draws a crisp filled rectangle via fillRect.
 */
function rect(ctx, x, y, w, h, color) {
  if (!ctx || !color) return;
  const rx = safeInt(x, NaN);
  const ry = safeInt(y, NaN);
  const rw = safeInt(w, 0);
  const rh = safeInt(h, 0);
  if (!Number.isFinite(rx) || !Number.isFinite(ry) || rw <= 0 || rh <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, rw, rh);
}

/**
 * Draws a horizontal pixel span of length `len`.
 */
function hline(ctx, x, y, len, color) {
  rect(ctx, x, y, len, 1, color);
}

/**
 * Draws a vertical pixel span of length `len`.
 */
function vline(ctx, x, y, len, color) {
  rect(ctx, x, y, 1, len, color);
}

/**
 * Draws a 1px crisp rectangular outline.
 */
function outlineRect(ctx, x, y, w, h, color) {
  if (!ctx || !color || w <= 0 || h <= 0) return;
  hline(ctx, x, y, w, color);
  hline(ctx, x, y + h - 1, w, color);
  vline(ctx, x, y, h, color);
  vline(ctx, x + w - 1, y, h, color);
}

/**
 * Draws a crisp pixelated filled ellipse using horizontal fillRect scanlines.
 */
function ellipseFill(ctx, cx, cy, rx, ry, color) {
  if (!ctx || !color) return;
  const x0 = safeNum(cx, NaN);
  const y0 = safeNum(cy, NaN);
  const arx = Math.max(0.5, safeNum(rx, 1));
  const ary = Math.max(0.5, safeNum(ry, 1));
  if (!Number.isFinite(x0) || !Number.isFinite(y0)) return;

  ctx.fillStyle = color;
  const minY = Math.floor(y0 - ary);
  const maxY = Math.ceil(y0 + ary);
  for (let y = minY; y <= maxY; y += 1) {
    const dy = (y + 0.5 - y0) / ary;
    const inside = 1 - dy * dy;
    if (inside < 0) continue;
    const span = Math.floor(arx * Math.sqrt(inside));
    const sx = Math.round(x0 - span);
    const width = Math.max(1, span * 2 + 1);
    ctx.fillRect(sx, y, width, 1);
  }
}

/**
 * Draws a crisp pixelated filled circle using horizontal fillRect scanlines.
 */
function circleFill(ctx, cx, cy, r, color) {
  ellipseFill(ctx, cx, cy, r, r, color);
}

/**
 * Renders an ASCII/character pixel matrix using horizontal run-length fillRect batching.
 */
function drawPixelGrid(ctx, ox, oy, rows, colorMap, scale = 1) {
  if (!ctx || !Array.isArray(rows) || !colorMap) return;
  const bx = safeInt(ox, 0);
  const by = safeInt(oy, 0);
  const s = Math.max(1, safeInt(scale, 1));

  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    if (!row) continue;
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const color = colorMap[ch];
      if (!color || ch === '.' || ch === ' ') {
        x += 1;
        continue;
      }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) {
        run += 1;
      }
      ctx.fillStyle = color;
      ctx.fillRect(bx + x * s, by + y * s, run * s, s);
      x += run;
    }
  }
}

__exports.safeNum = safeNum;
__exports.safeInt = safeInt;
__exports.setSurfaceFactory = setSurfaceFactory;
__exports.resetSurfaceFactory = resetSurfaceFactory;
__exports.getSurfaceEpoch = getSurfaceEpoch;
__exports.createSurface = createSurface;
__exports.createColorImageData = createColorImageData;
__exports.px = px;
__exports.rect = rect;
__exports.hline = hline;
__exports.vline = vline;
__exports.outlineRect = outlineRect;
__exports.ellipseFill = ellipseFill;
__exports.circleFill = circleFill;
__exports.drawPixelGrid = drawPixelGrid;

  });

  // --- src/gfx/spriteGenerator.mjs ---
  __define('src/gfx/spriteGenerator.mjs', function(__require, __exports) {
const { DIRS, EMOTE_TYPES } = __require('src/core/constants.mjs');
const { PALETTE, hexToRgba } = __require('src/gfx/palette.mjs');
const {
  createSurface,
  getSurfaceEpoch,
  px,
  rect,
  hline,
  vline,
  ellipseFill,
  circleFill,
  drawPixelGrid,
} = __require('src/gfx/surface.mjs');

const SPRITE_IDS = Object.freeze([
  // Heroes (32x48)
  'kaien',
  'seria',
  'raven',
  'aira',
  // NPCs & Statues (32x48)
  'npc_guild',
  'npc_blacksmith',
  'npc_smith',
  'npc_merchant',
  'npc_priest',
  'npc_guard',
  'npc_villager_m',
  'npc_villager_f',
  'npc_girl',
  'npc_elder',
  'npc_bard',
  'goddess_statue',
  'statue_goddess',
  'statue_fairy',
  // Enemies (32x48) & Bosses (48x64)
  'slime_azure',
  'slime_king',
  'wolf_wild',
  'bandit_scout',
  'goblin_raider',
  'treant_wild',
  'skeleton_knight',
  'cult_mage',
  'cult_captain',
  'stone_gargoyle',
  'abyssal_crystal',
  'boss_corrupted_treant',
  'boss_valen',
  'boss_valen_p2',
  // Props (32x32 or 32x48)
  'chest_closed',
  'chest_open',
  'switch_off',
  'switch_on',
  'herb_node',
  'tablet_node',
  'lockbox_node',
]);

const KNOWN_SPRITE_SET = new Set(SPRITE_IDS);

let cachedEpoch = -1;
const spriteCache = new Map();
const emoteCache = new Map();

function syncCacheEpoch() {
  const epoch = getSurfaceEpoch();
  if (epoch !== cachedEpoch) {
    spriteCache.clear();
    emoteCache.clear();
    cachedEpoch = epoch;
  }
}

function clearSpriteCache() {
  spriteCache.clear();
  emoteCache.clear();
}

// ---------- Low-level 32-bit JRPG Character Pixel Helpers ----------

function drawShadow(ctx, cx, cy, rx = 8, ry = 3) {
  ellipseFill(ctx, cx, cy, rx, ry, PALETTE.shadow);
  ellipseFill(ctx, cx, cy, Math.max(2, rx - 3), Math.max(1, ry - 1), PALETTE.shadowDeep);
}

/**
 * Draws a crisp 32-bit rounded-corner shape with dark colored outline and 1px bevel shading.
 */
function drawOutlinedRect(ctx, x, y, w, h, fill, outline, hi = null, shade = null) {
  rect(ctx, x, y + 1, w, h - 2, outline);
  rect(ctx, x + 1, y, w - 2, h, outline);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  if (hi && w > 3) hline(ctx, x + 1, y + 1, w - 2, hi);
  if (shade && h > 3) hline(ctx, x + 1, y + h - 2, w - 2, shade);
}

const BLACKSMITH_CFG = {
  skin: PALETTE.skinTan,
  hair: PALETTE.hairDark,
  hairStyle: 'bandana',
  headband: PALETTE.crimson,
  eyeColor: '#362418',
  tunic: PALETTE.stone,
  trim: PALETTE.leather,
  apron: PALETTE.leather,
  pants: PALETTE.slate,
  boots: PALETTE.leather,
  weapon: 'hammer',
  weaponColor: PALETTE.steel,
  castElement: 'fire',
};

const HUMANOID_CONFIGS = {
  kaien: {
    skin: PALETTE.skin,
    hair: PALETTE.hairAuburn,
    hairStyle: 'spiky',
    eyeColor: '#b85c18',
    rosyCheeks: true,
    tunic: PALETTE.navy,
    trim: PALETTE.gold,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    armor: PALETTE.steel,
    scarf: PALETTE.crimson,
    weapon: 'sword',
    weaponColor: PALETTE.steel,
    castElement: 'fire',
  },
  seria: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBlonde,
    hairStyle: 'long_braid',
    eyeColor: '#2ea86e',
    rosyCheeks: true,
    tunic: PALETTE.ivory,
    trim: PALETTE.gold,
    pants: PALETTE.ivory,
    boots: PALETTE.leather,
    sash: PALETTE.navy,
    brooch: PALETTE.crimson,
    robe: true,
    weapon: 'staff',
    weaponColor: PALETTE.ice,
    castElement: 'holy',
  },
  raven: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairSilver,
    hairStyle: 'swept',
    eyeColor: '#7e48d8',
    tunic: PALETTE.navy,
    trim: PALETTE.gold,
    pants: PALETTE.slate,
    boots: PALETTE.slate,
    cape: PALETTE.navy,
    collar: true,
    quiver: true,
    weapon: 'bow',
    weaponColor: PALETTE.wood,
    castElement: 'dark',
  },
  aira: {
    skin: PALETTE.skin,
    hair: PALETTE.hairChestnut,
    hairStyle: 'bob_feather',
    eyeColor: '#c48622',
    rosyCheeks: true,
    tunic: PALETTE.emerald,
    trim: PALETTE.leather,
    armor: PALETTE.leather,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    featherClip: PALETTE.emerald,
    weapon: 'rod',
    weaponColor: PALETTE.lightning,
    castElement: 'lightning',
  },
  npc_guild: {
    skin: PALETTE.skinTan,
    hair: PALETTE.hairBrown,
    hairStyle: 'short',
    beard: PALETTE.hairBrown,
    eyeColor: '#483020',
    tunic: PALETTE.crimson,
    trim: PALETTE.gold,
    pants: PALETTE.leather,
    boots: PALETTE.leather,
    cape: PALETTE.leather,
    weapon: 'none',
    castElement: 'fire',
  },
  npc_blacksmith: BLACKSMITH_CFG,
  npc_smith: BLACKSMITH_CFG,
  npc_merchant: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBrown,
    hairStyle: 'beret',
    headband: PALETTE.emerald,
    eyeColor: '#3e5e2e',
    rosyCheeks: true,
    tunic: PALETTE.emerald,
    trim: PALETTE.gold,
    pants: PALETTE.dirt,
    boots: PALETTE.leather,
    pack: true,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_priest: {
    skin: PALETTE.skin,
    hair: PALETTE.hairSilver,
    hairStyle: 'short',
    eyeColor: '#3d72b8',
    tunic: PALETTE.ivory,
    trim: PALETTE.gold,
    sash: PALETTE.gold,
    pants: PALETTE.ivory,
    boots: PALETTE.wood,
    robe: true,
    weapon: 'staff',
    weaponColor: PALETTE.gold,
    castElement: 'holy',
  },
  npc_guard: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBrown,
    hairStyle: 'helmet',
    eyeColor: '#283858',
    tunic: PALETTE.navy,
    trim: PALETTE.steel,
    armor: PALETTE.steel,
    pants: PALETTE.slate,
    boots: PALETTE.steel,
    weapon: 'spear',
    weaponColor: PALETTE.steel,
    castElement: 'holy',
  },
  npc_villager_m: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBrown,
    hairStyle: 'spiky',
    eyeColor: '#483424',
    tunic: PALETTE.wood,
    trim: PALETTE.ivory,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_villager_f: {
    skin: PALETTE.skin,
    hair: PALETTE.hairAuburn,
    hairStyle: 'long_braid',
    eyeColor: '#3c789c',
    rosyCheeks: true,
    tunic: PALETTE.roofBlue,
    trim: PALETTE.ivory,
    apron: PALETTE.ivory,
    pants: PALETTE.roofBlue,
    boots: PALETTE.leather,
    robe: true,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_girl: {
    skin: PALETTE.skin,
    hair: PALETTE.hairChestnut,
    hairStyle: 'twintails',
    eyeColor: '#3e8e68',
    rosyCheeks: true,
    tunic: PALETTE.crimson,
    trim: PALETTE.ivory,
    apron: PALETTE.ivory,
    pants: PALETTE.ivory,
    boots: PALETTE.leather,
    robe: true,
    basket: true,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_elder: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairValen,
    hairStyle: 'bald_side',
    beard: PALETTE.hairValen,
    eyeColor: '#485878',
    tunic: PALETTE.emerald,
    trim: PALETTE.gold,
    pants: PALETTE.emerald,
    boots: PALETTE.leather,
    robe: true,
    weapon: 'cane',
    weaponColor: PALETTE.wood,
    castElement: 'holy',
  },
  npc_bard: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBlonde,
    hairStyle: 'beret',
    eyeColor: '#4b68c8',
    rosyCheeks: true,
    tunic: PALETTE.purple,
    trim: PALETTE.gold,
    cape: PALETTE.navy,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    weapon: 'lute',
    weaponColor: PALETTE.wood,
    castElement: 'holy',
  },
  bandit_scout: {
    skin: PALETTE.skinTan,
    hair: PALETTE.hairDark,
    hairStyle: 'hood',
    mask: PALETTE.crimson,
    eyeColor: '#e85838',
    tunic: PALETTE.leather,
    trim: PALETTE.crimson,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    cape: PALETTE.slate,
    weapon: 'dagger',
    weaponColor: PALETTE.steel,
    castElement: 'dark',
    isEnemy: true,
  },
  cult_mage: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairDark,
    hairStyle: 'hood_deep',
    eyeColor: '#ff3b7d',
    tunic: PALETTE.purple,
    trim: PALETTE.crimson,
    pants: PALETTE.slate,
    boots: PALETTE.slate,
    robe: true,
    stigma: true,
    weapon: 'staff',
    weaponColor: PALETTE.abyss,
    castElement: 'dark',
    isEnemy: true,
  },
  cult_captain: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairValen,
    hairStyle: 'horned_helm',
    eyeColor: '#ff2b4a',
    tunic: PALETTE.slate,
    trim: PALETTE.crimson,
    armor: PALETTE.slate,
    cape: PALETTE.crimson,
    pants: PALETTE.slate,
    boots: PALETTE.steel,
    stigma: true,
    weapon: 'greatsword',
    weaponColor: PALETTE.crimson,
    castElement: 'dark',
    isEnemy: true,
  },
};

function drawHumanoidWeapon(ctx, cfg, x, y, mode = 'idle', facing = 'right') {
  const dir = facing === 'left' ? -1 : 1;
  const col = cfg.weaponColor || PALETTE.steel;
  const wType = cfg.weapon || 'none';
  if (wType === 'none') return;

  if (wType === 'sword' || wType === 'greatsword' || wType === 'dagger') {
    const len = wType === 'greatsword' ? 14 : wType === 'dagger' ? 7 : 11;
    px(ctx, x, y, PALETTE.gold[4]);
    rect(ctx, x - dir, y - 1, 2, 2, PALETTE.gold[2]);
    rect(ctx, x - 1, y - 2, 3, 2, PALETTE.gold[1]);
    if (mode === 'attack') {
      for (let i = 1; i <= len; i += 1) {
        const bx = x + dir * i;
        const by = y - Math.floor(i * 0.45);
        px(ctx, bx, by - 1, col[4]);
        px(ctx, bx, by + 1, col[4]);
        px(ctx, bx, by, i > len - 3 ? col[0] : col[1]);
      }
      for (let a = -5; a <= 5; a += 1) {
        const sx = x + dir * (len - Math.abs(a) * 0.6 + 2);
        const sy = y - 3 + a;
        px(ctx, sx, sy, Math.abs(a) < 2 ? '#ffffff' : col[0]);
        px(ctx, sx - dir, sy, col[2]);
      }
    } else if (mode === 'cast') {
      vline(ctx, x, y - len - 2, len, col[1]);
      vline(ctx, x - dir, y - len - 1, len - 1, col[4]);
      px(ctx, x, y - len - 2, '#ffffff');
    } else {
      for (let i = 1; i <= len; i += 1) {
        const bx = x + dir * Math.floor(i * 0.7);
        const by = y - i;
        px(ctx, bx + dir, by, col[4]);
        px(ctx, bx, by - 1, col[4]);
        px(ctx, bx, by, i % 3 === 0 ? col[0] : col[1]);
      }
    }
  } else if (wType === 'staff' || wType === 'rod' || wType === 'spear' || wType === 'cane') {
    const shaftLen = wType === 'cane' ? 12 : 18;
    const topY = mode === 'cast' ? y - shaftLen - 3 : y - shaftLen + 2;
    vline(ctx, x - 1, topY + 2, shaftLen, PALETTE.wood[4]);
    vline(ctx, x, topY + 2, shaftLen, wType === 'spear' ? PALETTE.wood[2] : PALETTE.wood[1]);
    if (wType === 'spear') {
      rect(ctx, x - 1, topY - 4, 3, 5, PALETTE.steel[4]);
      vline(ctx, x, topY - 5, 6, PALETTE.steel[0]);
    } else if (wType !== 'cane') {
      rect(ctx, x - 2, topY - 2, 5, 5, col[4]);
      rect(ctx, x - 1, topY - 1, 3, 3, col[2]);
      px(ctx, x, topY - 1, col[0]);
      px(ctx, x, topY, '#ffffff');
    } else {
      hline(ctx, x - 1, topY + 1, 3, PALETTE.gold[2]);
    }
  } else if (wType === 'bow') {
    const bx = x + dir * 2;
    const by = y - 6;
    px(ctx, bx - dir, by - 6, PALETTE.wood[4]);
    px(ctx, bx, by - 5, PALETTE.wood[1]);
    vline(ctx, bx + dir, by - 4, 9, PALETTE.wood[2]);
    px(ctx, bx, by + 5, PALETTE.wood[1]);
    px(ctx, bx - dir, by + 6, PALETTE.wood[4]);
    vline(ctx, bx - dir, by - 5, 11, PALETTE.ivory[1]);
    if (mode === 'attack') {
      hline(ctx, bx - dir, by, 7, PALETTE.ivory[0]);
      px(ctx, bx + dir * 5, by, PALETTE.gold[0]);
    }
  } else if (wType === 'hammer') {
    vline(ctx, x, y - 10, 12, PALETTE.wood[2]);
    rect(ctx, x - 3, y - 14, 7, 5, PALETTE.steel[4]);
    rect(ctx, x - 2, y - 13, 5, 3, PALETTE.steel[1]);
    hline(ctx, x - 2, y - 13, 5, PALETTE.steel[0]);
  } else if (wType === 'lute') {
    ellipseFill(ctx, x + dir, y - 3, 3, 4, PALETTE.wood[4]);
    ellipseFill(ctx, x + dir, y - 3, 2, 3, PALETTE.wood[1]);
    px(ctx, x + dir, y - 3, PALETTE.wood[4]);
    vline(ctx, x + dir, y - 10, 5, PALETTE.wood[3]);
  }
}

function drawHumanoidFrame(ctx, cfg, dir, frameIdx, battleMode = null) {
  const isBattle = battleMode !== null;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;
  // Bouncy 2.2-head SD walk bob: step frames (0, 2) lift 1px!
  const bob = frameIdx === 1 ? 0 : -1;
  const lunge = battleMode === 'attack' ? 3 : battleMode === 'hit' ? -2 : 0;
  const facingDir = dir === 'left' ? -1 : 1;

  if (battleMode === 'down') {
    drawShadow(ctx, 16, 42, 11, 3);
    drawOutlinedRect(ctx, 5, 34, 12, 8, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
    drawOutlinedRect(ctx, 15, 30, 12, 12, cfg.skin[2], cfg.skin[4], cfg.skin[1], cfg.skin[3]);
    drawOutlinedRect(ctx, 16, 29, 11, 7, cfg.hair[2], cfg.hair[4], cfg.hair[0], cfg.hair[3]);
    if (cfg.scarf) {
      rect(ctx, 11, 35, 6, 3, cfg.scarf[2]);
      hline(ctx, 11, 35, 5, cfg.scarf[0]);
    }
    rect(ctx, 3, 37, 5, 4, cfg.boots[3]);
    return;
  }

  // 2.2-head SD layout: Head/Hair = y 6..23 (18x16), Torso = y 23..35, Legs/Boots = y 35..44
  const cx = 16 + (isBattle ? facingDir * lunge : 0);
  const headY = 6 + bob + (battleMode === 'hit' ? 1 : 0);
  const torsoY = 23 + bob;
  const legY = 35 + bob;

  // 1. Contact Ground Shadow
  drawShadow(ctx, cx, 45, 7, 2);

  // 2. Back Cape / Scarf tail
  const capeSway = stride * -1;
  if (cfg.cape && dir !== 'up') {
    const capeX = dir === 'down' ? cx - 6 : cx - facingDir * 6 + capeSway;
    drawOutlinedRect(ctx, capeX, torsoY + 1, 11, 15, cfg.cape[2], cfg.cape[4], cfg.cape[1], cfg.cape[3]);
  }
  if (cfg.scarf && dir !== 'up') {
    const tailX = dir === 'down' ? cx + 4 : cx - facingDir * 7 + capeSway;
    rect(ctx, tailX, torsoY + 1, 4, 8, cfg.scarf[4]);
    rect(ctx, tailX + 1, torsoY + 2, 2, 6, cfg.scarf[2]);
    px(ctx, tailX + 1, torsoY + 2, cfg.scarf[0]);
  }

  // 3. Sturdy Chibi Legs & Cuffed Boots
  if (dir === 'down' || dir === 'up') {
    const leftLift = frameIdx === 0 ? -2 : 0;
    const rightLift = frameIdx === 2 ? -2 : 0;
    if (!cfg.robe) {
      rect(ctx, cx - 5, legY, 4, 5 + leftLift, cfg.pants[2]);
      vline(ctx, cx - 5, legY, 5 + leftLift, cfg.pants[4]);
      drawOutlinedRect(ctx, cx - 6, legY + 4 + leftLift, 5, 5, cfg.boots[2], cfg.boots[4], cfg.boots[1], cfg.boots[3]);
      rect(ctx, cx + 1, legY, 4, 5 + rightLift, cfg.pants[2]);
      vline(ctx, cx + 4, legY, 5 + rightLift, cfg.pants[4]);
      drawOutlinedRect(ctx, cx + 1, legY + 4 + rightLift, 5, 5, cfg.boots[2], cfg.boots[4], cfg.boots[1], cfg.boots[3]);
    } else {
      drawOutlinedRect(ctx, cx - 6, legY - 1, 12, 9, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
      if (cfg.trim) hline(ctx, cx - 5, legY + 6, 10, cfg.trim[1]);
      if (frameIdx !== 1) {
        rect(ctx, cx + (frameIdx === 0 ? -4 : 1), legY + 7, 3, 3, cfg.boots[3]);
      }
    }
  } else {
    const backOffset = -stride * 2;
    const frontOffset = stride * 2;
    if (!cfg.robe) {
      rect(ctx, cx - 2 + backOffset, legY, 4, 5, cfg.pants[3]);
      drawOutlinedRect(ctx, cx - 2 + backOffset, legY + 4, 5, 5, cfg.boots[3], cfg.boots[4], cfg.boots[2], cfg.boots[4]);
      rect(ctx, cx - 2 + frontOffset, legY, 4, 5, cfg.pants[1]);
      drawOutlinedRect(ctx, cx - 2 + frontOffset, legY + 4, 5, 5, cfg.boots[2], cfg.boots[4], cfg.boots[0], cfg.boots[3]);
    } else {
      drawOutlinedRect(ctx, cx - 5, legY - 1, 10, 9, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
      if (cfg.trim) hline(ctx, cx - 4, legY + 6, 8, cfg.trim[1]);
      rect(ctx, cx - 1 + frontOffset, legY + 7, 3, 3, cfg.boots[3]);
    }
  }

  // 4. Cylindrical Shaded Torso, Armor, Pauldrons, Collar, Brooch, Apron, Scarf
  const torsoW = dir === 'down' || dir === 'up' ? 12 : 10;
  const torsoX = cx - Math.floor(torsoW / 2);
  drawOutlinedRect(ctx, torsoX, torsoY, torsoW, 13, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);

  if (dir === 'down' || dir === 'left' || dir === 'right') {
    // Cylindrical chest specular highlight strip
    rect(ctx, torsoX + 2, torsoY + 2, torsoW - 5, 7, cfg.tunic[1]);
    vline(ctx, torsoX + 3, torsoY + 2, 6, cfg.tunic[0]);
    if (cfg.apron) {
      rect(ctx, torsoX + 2, torsoY + 3, torsoW - 4, 9, cfg.apron[1]);
      hline(ctx, torsoX + 2, torsoY + 3, torsoW - 4, cfg.apron[0]);
    }
    if (cfg.sash) {
      rect(ctx, torsoX + 1, torsoY + 9, torsoW - 2, 2, cfg.sash[2]);
    }
    if (cfg.brooch) {
      rect(ctx, cx - 1, torsoY + 3, 2, 3, cfg.brooch[1]);
      px(ctx, cx - 1, torsoY + 3, '#ffffff');
    }
    if (cfg.stigma) {
      px(ctx, cx, torsoY + 5, PALETTE.crimson[0]);
      px(ctx, cx - 1, torsoY + 6, PALETTE.crimson[1]);
      px(ctx, cx + 1, torsoY + 6, PALETTE.crimson[1]);
      px(ctx, cx, torsoY + 7, PALETTE.crimson[2]);
    }
    hline(ctx, torsoX + 1, torsoY + 10, torsoW - 2, PALETTE.leather[4]);
    rect(ctx, cx - 1, torsoY + 10, 2, 2, cfg.trim ? cfg.trim[1] : PALETTE.gold[1]);
  }

  if (cfg.armor) {
    rect(ctx, torsoX + 1, torsoY + 1, torsoW - 2, 7, cfg.armor[2]);
    hline(ctx, torsoX + 2, torsoY + 2, torsoW - 4, cfg.armor[0]);
    drawOutlinedRect(ctx, torsoX - 2, torsoY, 4, 5, cfg.armor[1], cfg.armor[4], cfg.armor[0], cfg.armor[3]);
    drawOutlinedRect(ctx, torsoX + torsoW - 2, torsoY, 4, 5, cfg.armor[1], cfg.armor[4], cfg.armor[0], cfg.armor[3]);
  }
  if (cfg.collar) {
    rect(ctx, torsoX - 1, torsoY - 2, 3, 4, cfg.tunic[1]);
    rect(ctx, torsoX + torsoW - 2, torsoY - 2, 3, 4, cfg.tunic[1]);
    px(ctx, torsoX, torsoY - 2, PALETTE.gold[0]);
    px(ctx, torsoX + torsoW - 1, torsoY - 2, PALETTE.gold[0]);
  }
  if (cfg.trim && !cfg.armor) {
    hline(ctx, torsoX + 1, torsoY + 1, torsoW - 2, cfg.trim[1]);
  }
  if (cfg.scarf) {
    rect(ctx, torsoX + 1, torsoY - 1, torsoW - 2, 4, cfg.scarf[4]);
    rect(ctx, torsoX + 2, torsoY, torsoW - 4, 2, cfg.scarf[1]);
    hline(ctx, torsoX + 2, torsoY, Math.max(2, torsoW - 5), cfg.scarf[0]);
  }

  if (dir === 'up') {
    if (cfg.quiver) {
      drawOutlinedRect(ctx, cx + 1, torsoY + 1, 4, 9, PALETTE.leather[2], PALETTE.leather[4], PALETTE.leather[0], PALETTE.leather[3]);
      px(ctx, cx + 2, torsoY, PALETTE.ivory[0]);
      px(ctx, cx + 4, torsoY, PALETTE.crimson[1]);
    }
    if (cfg.pack) {
      drawOutlinedRect(ctx, cx - 4, torsoY + 1, 8, 9, PALETTE.leather[2], PALETTE.leather[4], PALETTE.leather[1], PALETTE.leather[3]);
    }
    if (cfg.cape) {
      drawOutlinedRect(ctx, cx - 6 + capeSway, torsoY + 1, 12, 16, cfg.cape[2], cfg.cape[4], cfg.cape[1], cfg.cape[3]);
    }
    if (cfg.scarf) {
      drawOutlinedRect(ctx, cx - 3 + capeSway, torsoY + 1, 6, 10, cfg.scarf[2], cfg.scarf[4], cfg.scarf[0], cfg.scarf[3]);
    }
  }

  // 5. Arms + Hands + Weapon / Flower Basket
  const armSwing = dir === 'down' || dir === 'up' ? stride : stride * facingDir;
  if (dir === 'down' || dir === 'up') {
    const lArmY = torsoY + 2 + armSwing;
    const rArmY = torsoY + 2 - armSwing;
    drawOutlinedRect(ctx, torsoX - 3, lArmY, 4, 7, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
    rect(ctx, torsoX - 2, lArmY + 5, 2, 2, cfg.skin[2]);
    drawOutlinedRect(ctx, torsoX + torsoW - 1, rArmY, 4, 7, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
    rect(ctx, torsoX + torsoW, rArmY + 5, 2, 2, cfg.skin[2]);
    if (cfg.basket && dir === 'down') {
      drawOutlinedRect(ctx, torsoX - 5, lArmY + 4, 5, 4, PALETTE.wood[2], PALETTE.wood[4]);
      px(ctx, torsoX - 4, lArmY + 3, PALETTE.crimson[0]);
      px(ctx, torsoX - 2, lArmY + 3, PALETTE.gold[0]);
    }
    if (dir === 'down' && cfg.weapon !== 'none') {
      drawHumanoidWeapon(ctx, cfg, torsoX + torsoW + 1, rArmY + 5, 'idle', 'right');
    }
  } else {
    const armY = battleMode === 'cast' ? torsoY - 3 : torsoY + 3;
    const handX = cx + facingDir * (battleMode === 'attack' ? 6 : 4) + armSwing;
    drawOutlinedRect(ctx, cx - 2, armY, 5, 7, cfg.tunic[1], cfg.tunic[4], cfg.tunic[0], cfg.tunic[3]);
    rect(ctx, handX, armY + 4, 3, 3, cfg.skin[1]);
    if (cfg.weapon !== 'none') {
      drawHumanoidWeapon(ctx, cfg, handX + facingDir, armY + 5, battleMode || 'idle', dir);
    }
  }

  // 6. 2.2-Head Chibi SD Head (Rounded dome crown + tapered chin + 2x4 Expressive Eyes + Crown Specular Halo)
  const headX = cx - 9;
  const faceX = cx - 7;
  // Base head silhouette with tapered chin
  rect(ctx, faceX + 2, headY + 3, 10, 12, cfg.skin[4]);
  rect(ctx, faceX, headY + 5, 14, 8, cfg.skin[4]);
  rect(ctx, faceX + 1, headY + 4, 12, 10, cfg.skin[2]);
  rect(ctx, faceX + 2, headY + 13, 10, 2, cfg.skin[2]);
  rect(ctx, faceX + 3, headY + 14, 8, 1, cfg.skin[3]);
  rect(ctx, faceX + 2, headY + 5, 10, 8, cfg.skin[1]);
  hline(ctx, faceX + 3, headY + 4, 8, cfg.skin[0]);

  if (dir === 'down') {
    // Expressive 2x4 eyes with dark lash, white catchlight & rosy cheek pixels
    const eyeY = headY + 8;
    // Left eye (2x4)
    hline(ctx, cx - 5, eyeY, 3, cfg.hair[4]);
    rect(ctx, cx - 5, eyeY + 1, 2, 3, PALETTE.ivory[0]);
    rect(ctx, cx - 4, eyeY + 1, 2, 3, cfg.eyeColor);
    px(ctx, cx - 5, eyeY + 1, '#ffffff');
    px(ctx, cx - 4, eyeY + 3, PALETTE.outlineDark);
    // Right eye (2x4)
    hline(ctx, cx + 2, eyeY, 3, cfg.hair[4]);
    rect(ctx, cx + 3, eyeY + 1, 2, 3, PALETTE.ivory[0]);
    rect(ctx, cx + 2, eyeY + 1, 2, 3, cfg.eyeColor);
    px(ctx, cx + 4, eyeY + 1, '#ffffff');
    px(ctx, cx + 3, eyeY + 3, PALETTE.outlineDark);

    // Rosy cheek pixels + soft mouth
    if (cfg.rosyCheeks) {
      px(ctx, cx - 6, eyeY + 4, PALETTE.blush);
      px(ctx, cx + 5, eyeY + 4, PALETTE.blush);
    }
    px(ctx, cx, eyeY + 5, cfg.skin[3]);

    if (cfg.mask) {
      rect(ctx, faceX + 1, eyeY + 3, 12, 4, cfg.mask[2]);
      hline(ctx, faceX + 2, eyeY + 3, 10, cfg.mask[0]);
    }
    if (cfg.beard) {
      rect(ctx, cx - 4, eyeY + 4, 8, 4, cfg.beard[2]);
      hline(ctx, cx - 3, eyeY + 7, 6, cfg.beard[4]);
    }
  } else if (dir === 'left' || dir === 'right') {
    const eyeX = cx + facingDir * 2;
    const eyeY = headY + 8;
    hline(ctx, eyeX - 1, eyeY, 3, cfg.hair[4]);
    rect(ctx, eyeX, eyeY + 1, 2, 3, PALETTE.ivory[0]);
    rect(ctx, eyeX + (facingDir > 0 ? 0 : 0), eyeY + 1, 2, 3, cfg.eyeColor);
    px(ctx, eyeX + (facingDir > 0 ? 1 : 0), eyeY + 1, '#ffffff');
    px(ctx, eyeX + (facingDir > 0 ? 0 : 1), eyeY + 3, PALETTE.outlineDark);
    if (cfg.rosyCheeks) {
      px(ctx, eyeX - facingDir * 2, eyeY + 4, PALETTE.blush);
    }
    px(ctx, cx - facingDir * 4, eyeY + 2, cfg.skin[3]);
    if (cfg.mask) {
      rect(ctx, faceX + 1, eyeY + 3, 12, 4, cfg.mask[2]);
    }
    if (cfg.beard) {
      rect(ctx, cx - 2 + facingDir * 2, eyeY + 4, 5, 4, cfg.beard[2]);
    }
  }

  // Hair Volume (18x16) + Curved Specular Crown Halo
  const hRamp = cfg.hair;
  if (cfg.hairStyle === 'helmet' || cfg.hairStyle === 'horned_helm') {
    drawOutlinedRect(ctx, headX + 1, headY, 16, 10, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);
    hline(ctx, headX + 4, headY + 2, 10, '#ffffff');
    if (cfg.hairStyle === 'helmet') {
      rect(ctx, cx - 2, headY - 3, 4, 4, PALETTE.navy[1]);
      px(ctx, cx - 1, headY - 3, PALETTE.navy[0]);
    } else {
      rect(ctx, headX - 1, headY - 3, 4, 6, PALETTE.crimson[1]);
      rect(ctx, headX + 15, headY - 3, 4, 6, PALETTE.crimson[1]);
      hline(ctx, headX + 4, headY + 7, 10, PALETTE.crimson[2]);
    }
  } else if (cfg.hairStyle === 'hood' || cfg.hairStyle === 'hood_deep') {
    const hood = cfg.tunic;
    drawOutlinedRect(ctx, headX, headY, 18, 12, hood[2], hood[4], hood[1], hood[3]);
    if (dir === 'up') {
      drawOutlinedRect(ctx, headX, headY, 18, 16, hood[2], hood[4], hood[1], hood[3]);
    } else if (cfg.hairStyle === 'hood_deep') {
      rect(ctx, headX + 3, headY + 5, 12, 5, PALETTE.slate[4]);
      px(ctx, cx - 3, headY + 9, cfg.eyeColor);
      px(ctx, cx + 2, headY + 9, cfg.eyeColor);
    }
  } else {
    // Rounded dome hair crown (10 -> 14 -> 16 -> 18) + specular band
    hline(ctx, headX + 4, headY - 1, 10, hRamp[4]);
    hline(ctx, headX + 3, headY, 12, hRamp[4]);
    hline(ctx, headX + 4, headY, 10, hRamp[1]);
    hline(ctx, headX + 2, headY + 1, 14, hRamp[4]);
    hline(ctx, headX + 3, headY + 1, 12, hRamp[2]);
    rect(ctx, headX + 1, headY + 2, 16, 5, hRamp[2]);
    rect(ctx, headX, headY + 3, 18, 4, hRamp[2]);
    vline(ctx, headX + 1, headY + 2, 1, hRamp[4]);
    vline(ctx, headX + 16, headY + 2, 1, hRamp[4]);
    vline(ctx, headX, headY + 3, 4, hRamp[4]);
    vline(ctx, headX + 17, headY + 3, 4, hRamp[4]);
    // Curved bright specular hair-highlight halo across crown
    hline(ctx, headX + 4, headY + 2, 10, hRamp[0]);
    px(ctx, headX + 3, headY + 3, hRamp[0]);
    px(ctx, headX + 14, headY + 3, hRamp[0]);
    hline(ctx, headX + 6, headY + 2, 4, PALETTE.hairHighlight);

    if (dir === 'up') {
      drawOutlinedRect(ctx, headX + 1, headY, 16, 16, hRamp[2], hRamp[4], hRamp[1], hRamp[3]);
      hline(ctx, headX + 4, headY + 2, 10, hRamp[0]);
      hline(ctx, headX + 6, headY + 2, 4, PALETTE.hairHighlight);
      if (cfg.hairStyle === 'long_braid') {
        drawOutlinedRect(ctx, cx - 4, headY + 11, 8, 11, hRamp[2], hRamp[4], hRamp[1], hRamp[3]);
      } else if (cfg.hairStyle === 'twintails') {
        drawOutlinedRect(ctx, headX - 1, headY + 8, 4, 10, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
        drawOutlinedRect(ctx, headX + 15, headY + 8, 4, 10, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
      }
    } else if (dir === 'down') {
      // Thick parted bangs & side locks framing cheeks
      rect(ctx, headX + 1, headY + 5, 3, 9, hRamp[2]);
      vline(ctx, headX, headY + 5, 8, hRamp[4]);
      rect(ctx, headX + 14, headY + 5, 3, 9, hRamp[2]);
      vline(ctx, headX + 17, headY + 5, 8, hRamp[4]);
      rect(ctx, cx - 5, headY + 6, 3, 3, hRamp[1]);
      rect(ctx, cx + 2, headY + 6, 3, 3, hRamp[1]);
      px(ctx, cx - 1, headY + 7, hRamp[2]);
      px(ctx, cx + 1, headY + 7, hRamp[2]);

      if (cfg.hairStyle === 'spiky' || cfg.hairStyle === 'swept') {
        px(ctx, headX + 2, headY - 1, hRamp[2]);
        px(ctx, cx, headY - 2, hRamp[1]);
        px(ctx, cx + 1, headY - 1, hRamp[2]);
        px(ctx, headX + 14, headY - 1, hRamp[2]);
      }
      if (cfg.hairStyle === 'long_braid') {
        rect(ctx, headX + 1, headY + 9, 3, 11, hRamp[3]);
        rect(ctx, headX + 14, headY + 9, 3, 11, hRamp[3]);
      }
      if (cfg.hairStyle === 'twintails') {
        drawOutlinedRect(ctx, headX - 1, headY + 8, 3, 9, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
        drawOutlinedRect(ctx, headX + 16, headY + 8, 3, 9, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
        px(ctx, headX, headY + 7, PALETTE.crimson[1]);
        px(ctx, headX + 17, headY + 7, PALETTE.crimson[1]);
      }
    } else {
      const backHairX = dir === 'right' ? headX + 1 : headX + 11;
      rect(ctx, backHairX, headY + 5, 6, 10, hRamp[2]);
      px(ctx, cx + facingDir * 4, headY + 7, hRamp[1]);
      if (cfg.hairStyle === 'twintails' || cfg.hairStyle === 'long_braid') {
        const ptX = cx - facingDir * 8 + capeSway;
        drawOutlinedRect(ctx, ptX, headY + 7, 4, 11, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
      }
    }

    if (cfg.featherClip) {
      px(ctx, headX + 13, headY + 2, cfg.featherClip[0]);
      px(ctx, headX + 14, headY + 1, cfg.featherClip[1]);
      px(ctx, headX + 15, headY, cfg.featherClip[0]);
    }
    if (cfg.headband) {
      hline(ctx, headX + 2, headY + 4, 14, cfg.headband[1]);
      hline(ctx, headX + 4, headY + 4, 10, cfg.headband[0]);
    }
    if (cfg.hairStyle === 'beret') {
      drawOutlinedRect(ctx, headX + 1, headY - 2, 15, 5, cfg.tunic[2], cfg.tunic[4], cfg.tunic[0], cfg.tunic[3]);
      px(ctx, headX + 14, headY - 3, PALETTE.gold[0]);
    }
  }

  // 7. Battle Mode Overlays
  if (battleMode === 'cast') {
    const elem = PALETTE[cfg.castElement] || PALETTE.holy;
    px(ctx, cx - 10, headY + 3, elem[0]);
    px(ctx, cx + 10, headY + 5, elem[1]);
    px(ctx, cx - 9, torsoY + 7, elem[2]);
    px(ctx, cx + 9, torsoY + 1, elem[0]);
    hline(ctx, cx - 8, 44, 16, elem[1]);
  } else if (battleMode === 'hit') {
    px(ctx, cx - 8, torsoY + 2, '#ffffff');
    px(ctx, cx + 8, torsoY + 5, PALETTE.crimson[0]);
    px(ctx, cx - 6, headY + 5, '#ffffff');
  }
}

// ---------- Dedicated Non-Humanoid Monster & Statue Painters ----------

function drawGoddessStatue(ctx) {
  drawShadow(ctx, 16, 45, 11, 3);
  drawOutlinedRect(ctx, 5, 38, 22, 8, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  drawOutlinedRect(ctx, 7, 34, 18, 5, PALETTE.ivory[2], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  hline(ctx, 9, 36, 14, PALETTE.gold[1]);
  drawOutlinedRect(ctx, 3, 17, 7, 13, PALETTE.ivory[2], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  drawOutlinedRect(ctx, 22, 17, 7, 13, PALETTE.ivory[2], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  drawOutlinedRect(ctx, 10, 17, 12, 18, PALETTE.ivory[1], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  rect(ctx, 14, 21, 4, 3, PALETTE.ivory[0]);
  vline(ctx, 15, 24, 9, PALETTE.gold[1]);
  ellipseFill(ctx, 16, 9, 7, 6, PALETTE.gold[1]);
  ellipseFill(ctx, 16, 9, 5, 4, PALETTE.ice[1]);
  drawOutlinedRect(ctx, 11, 7, 10, 10, PALETTE.ivory[1], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[2]);
  hline(ctx, 13, 12, 2, PALETTE.stone[3]);
  hline(ctx, 17, 12, 2, PALETTE.stone[3]);
  px(ctx, 8, 6, PALETTE.ice[0]);
  px(ctx, 23, 5, PALETTE.gold[0]);
}

function drawFairyStatue(ctx) {
  drawShadow(ctx, 16, 45, 11, 3);
  // Mossy Sylphid shrine pedestal
  drawOutlinedRect(ctx, 5, 37, 22, 9, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, 7, 38, 6, 3, PALETTE.ruinMoss[1]);
  rect(ctx, 19, 41, 6, 3, PALETTE.ruinMoss[2]);
  // Translucent emerald/aqua sylph wings
  drawOutlinedRect(ctx, 3, 14, 8, 15, PALETTE.heal[1], PALETTE.emerald[4], PALETTE.heal[0], PALETTE.emerald[2]);
  drawOutlinedRect(ctx, 21, 14, 8, 15, PALETTE.heal[1], PALETTE.emerald[4], PALETTE.heal[0], PALETTE.emerald[2]);
  // Carved maiden body & glowing spirit crystal
  drawOutlinedRect(ctx, 10, 17, 12, 20, PALETTE.ivory[1], PALETTE.emerald[4], PALETTE.ivory[0], PALETTE.ivory[2]);
  circleFill(ctx, 16, 23, 3, PALETTE.heal[0]);
  px(ctx, 16, 23, '#ffffff');
  drawOutlinedRect(ctx, 11, 7, 10, 10, PALETTE.ivory[0], PALETTE.emerald[4], '#ffffff', PALETTE.ivory[2]);
  px(ctx, 13, 12, PALETTE.emerald[3]);
  px(ctx, 18, 12, PALETTE.emerald[3]);
  px(ctx, 7, 8, PALETTE.heal[0]);
  px(ctx, 25, 9, PALETTE.heal[0]);
}

function drawSlimeFrame(ctx, isKing, dir, frameIdx, battleMode = null) {
  const ramp = isKing ? PALETTE.navy : PALETTE.slime;
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const squish = battleMode === 'down' ? 5 : frameIdx === 1 ? 1 : 0;
  const lift = frameIdx === 0 || frameIdx === 2 ? -2 : 0;
  const cy = (battleMode === 'down' ? 40 : 35) + lift;

  drawShadow(ctx, cx, 45, 10, 3);
  if (battleMode === 'down') {
    ellipseFill(ctx, cx, 41, 12, 4, ramp[4]);
    ellipseFill(ctx, cx, 40, 11, 3, ramp[2]);
    ellipseFill(ctx, cx - 3, 39, 4, 1, ramp[0]);
    return;
  }

  const rx = 10 + squish;
  const ry = Math.max(5, 9 - squish);
  ellipseFill(ctx, cx, cy, rx + 1, ry + 1, ramp[4]);
  ellipseFill(ctx, cx, cy, rx, ry, ramp[2]);
  ellipseFill(ctx, cx, cy - 1, rx - 2, ry - 2, ramp[1]);
  rect(ctx, cx - 5, cy - ry + 2, 4, 2, ramp[0]);
  px(ctx, cx - 6, cy - ry + 3, '#ffffff');

  if (dir !== 'up') {
    const off = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
    const eyeCol = isKing ? PALETTE.gold[0] : '#ffffff';
    rect(ctx, cx - 4 + off, cy - 1, 2, 3, PALETTE.outlineDark);
    rect(ctx, cx + 2 + off, cy - 1, 2, 3, PALETTE.outlineDark);
    px(ctx, cx - 4 + off, cy - 1, eyeCol);
    px(ctx, cx + 2 + off, cy - 1, eyeCol);
  }

  if (isKing) {
    const crY = cy - ry - 4;
    rect(ctx, cx - 6, crY, 12, 5, PALETTE.gold[4]);
    rect(ctx, cx - 5, crY + 2, 10, 2, PALETTE.gold[1]);
    px(ctx, cx - 5, crY, PALETTE.gold[0]);
    px(ctx, cx, crY - 1, PALETTE.gold[0]);
    px(ctx, cx + 4, crY, PALETTE.gold[0]);
    px(ctx, cx, crY + 2, PALETTE.crimson[1]);
  }

  if (battleMode === 'cast') {
    px(ctx, cx - 11, cy - 6, PALETTE.ice[0]);
    px(ctx, cx + 11, cy - 4, PALETTE.ice[1]);
  }
}

function drawWolfFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 1 : 0;
  const f = dir === 'right' ? 1 : -1;
  drawShadow(ctx, cx, 45, 11, 3);

  if (battleMode === 'down') {
    ellipseFill(ctx, cx, 40, 11, 5, PALETTE.stone[4]);
    ellipseFill(ctx, cx, 39, 9, 4, PALETTE.stone[2]);
    return;
  }

  const bodyY = 29 + bob;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;
  rect(ctx, cx - 7 + stride, bodyY + 7, 3, 7, PALETTE.stone[3]);
  rect(ctx, cx + 4 - stride, bodyY + 7, 3, 7, PALETTE.stone[3]);
  rect(ctx, cx - 4 - stride, bodyY + 7, 3, 8, PALETTE.stone[2]);
  rect(ctx, cx + 1 + stride, bodyY + 7, 3, 8, PALETTE.stone[2]);

  drawOutlinedRect(ctx, cx - 9, bodyY, 18, 9, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  drawOutlinedRect(ctx, cx - f * 10, bodyY + 1, 5, 4, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[3]);

  const hx = dir === 'down' || dir === 'up' ? cx - 5 : cx + f * 4 - 4;
  drawOutlinedRect(ctx, hx, bodyY - 7, 10, 9, PALETTE.stone[1], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, hx + 1, bodyY - 10, 3, 4, PALETTE.stone[4]);
  px(ctx, hx + 2, bodyY - 9, PALETTE.stone[0]);
  rect(ctx, hx + 6, bodyY - 10, 3, 4, PALETTE.stone[4]);
  px(ctx, hx + 7, bodyY - 9, PALETTE.stone[0]);
  if (dir !== 'up') {
    px(ctx, hx + (f > 0 ? 7 : 2), bodyY - 4, PALETTE.gold[0]);
    if (dir === 'down') px(ctx, hx + 7, bodyY - 4, PALETTE.gold[0]);
    if (battleMode === 'attack') {
      px(ctx, hx + (f > 0 ? 9 : 0), bodyY - 1, '#ffffff');
    }
  }
}

function drawGoblinFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 0 : -1;
  const f = dir === 'right' ? 1 : -1;
  drawShadow(ctx, cx, 45, 8, 2);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 8, 36, 15, 7, PALETTE.goblin[2], PALETTE.goblin[4]);
    return;
  }

  const headY = 12 + bob;
  const torsoY = 26 + bob;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;

  rect(ctx, cx - 5, torsoY + 9, 4, 7 + stride, PALETTE.goblin[3]);
  rect(ctx, cx + 1, torsoY + 9, 4, 7 - stride, PALETTE.goblin[3]);
  drawOutlinedRect(ctx, cx - 6, torsoY, 12, 10, PALETTE.leather[2], PALETTE.leather[4], PALETTE.leather[1], PALETTE.leather[3]);

  const clubX = cx + f * 7;
  vline(ctx, clubX, torsoY - 5, 11, PALETTE.wood[2]);
  rect(ctx, clubX - 2, torsoY - 8, 5, 5, PALETTE.wood[4]);
  rect(ctx, clubX - 1, torsoY - 7, 3, 3, PALETTE.wood[1]);
  px(ctx, clubX - 2, torsoY - 6, PALETTE.steel[0]);

  // Chibi oversized green goblin head + long pointed ears
  drawOutlinedRect(ctx, cx - 7, headY, 14, 13, PALETTE.goblin[2], PALETTE.goblin[4], PALETTE.goblin[0], PALETTE.goblin[3]);
  rect(ctx, cx - 11, headY + 4, 4, 3, PALETTE.goblin[1]);
  rect(ctx, cx + 7, headY + 4, 4, 3, PALETTE.goblin[1]);
  if (dir !== 'up') {
    px(ctx, cx - 3, headY + 6, PALETTE.gold[0]);
    px(ctx, cx + 2, headY + 6, PALETTE.gold[0]);
    hline(ctx, cx - 2, headY + 10, 5, PALETTE.ivory[0]);
  }
}

function drawSkeletonKnightFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 0 : -1;
  drawShadow(ctx, cx, 45, 8, 2);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 7, 37, 16, 6, PALETTE.bone[2], PALETTE.bone[4]);
    rect(ctx, 18, 34, 7, 7, PALETTE.bone[1]);
    return;
  }

  const headY = 8 + bob;
  const torsoY = 23 + bob;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;

  drawOutlinedRect(ctx, cx - 6, torsoY + 1, 12, 15, PALETTE.crimson[3], PALETTE.crimson[4], PALETTE.crimson[2], PALETTE.crimson[4]);
  rect(ctx, cx - 4, torsoY + 11, 3, 9 + stride, PALETTE.bone[2]);
  rect(ctx, cx + 1, torsoY + 11, 3, 9 - stride, PALETTE.bone[2]);
  rect(ctx, cx - 5, torsoY + 17, 4, 5, PALETTE.steel[3]);
  rect(ctx, cx + 1, torsoY + 17, 4, 5, PALETTE.steel[3]);

  drawOutlinedRect(ctx, cx - 5, torsoY, 10, 12, PALETTE.steel[3], PALETTE.steel[4], PALETTE.steel[1], PALETTE.steel[4]);
  hline(ctx, cx - 3, torsoY + 3, 6, PALETTE.bone[1]);
  hline(ctx, cx - 3, torsoY + 6, 6, PALETTE.bone[1]);
  drawOutlinedRect(ctx, cx - 8, torsoY, 4, 5, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);
  drawOutlinedRect(ctx, cx + 4, torsoY, 4, 5, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);

  drawOutlinedRect(ctx, cx - 6, headY, 12, 14, PALETTE.bone[1], PALETTE.bone[4], PALETTE.bone[0], PALETTE.bone[3]);
  if (dir !== 'up') {
    rect(ctx, cx - 4, headY + 6, 3, 3, PALETTE.outlineDark);
    rect(ctx, cx + 1, headY + 6, 3, 3, PALETTE.outlineDark);
    px(ctx, cx - 3, headY + 7, PALETTE.ice[1]);
    px(ctx, cx + 2, headY + 7, PALETTE.ice[1]);
    hline(ctx, cx - 2, headY + 11, 5, PALETTE.bone[3]);
  }
  drawHumanoidWeapon(ctx, { weapon: 'sword', weaponColor: PALETTE.steel }, cx - 7, torsoY + 6, battleMode || 'idle', 'left');
}

function drawTreantFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 1 : 0;
  drawShadow(ctx, cx, 45, 10, 3);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 5, 34, 22, 10, PALETTE.wood[3], PALETTE.wood[4]);
    return;
  }

  drawOutlinedRect(ctx, cx - 7, 17 + bob, 14, 24, PALETTE.wood[2], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  rect(ctx, cx - 9, 36 + bob, 5, 7, PALETTE.wood[3]);
  rect(ctx, cx + 4, 36 + bob, 5, 7, PALETTE.wood[3]);
  drawOutlinedRect(ctx, cx - 12, 22 + bob, 5, 9, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  drawOutlinedRect(ctx, cx + 7, 22 + bob, 5, 9, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  ellipseFill(ctx, cx, 13 + bob, 11, 7, PALETTE.leaf[4]);
  ellipseFill(ctx, cx, 12 + bob, 10, 6, PALETTE.leaf[2]);
  ellipseFill(ctx, cx - 2, 10 + bob, 6, 3, PALETTE.leaf[0]);

  if (dir !== 'up') {
    rect(ctx, cx - 4, 23 + bob, 2, 2, PALETTE.gold[0]);
    rect(ctx, cx + 2, 23 + bob, 2, 2, PALETTE.gold[0]);
    rect(ctx, cx - 2, 27 + bob, 4, 3, PALETTE.wood[4]);
  }
}

function drawGargoyleFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const hover = frameIdx === 1 ? -1 : 1;
  drawShadow(ctx, cx, 45, 9, 2);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 6, 36, 20, 8, PALETTE.stone[3], PALETTE.stone[4]);
    return;
  }

  const cy = 22 + hover;
  drawOutlinedRect(ctx, cx - 14, cy - 6, 8, 12, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[4]);
  drawOutlinedRect(ctx, cx + 6, cy - 6, 8, 12, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[4]);
  drawOutlinedRect(ctx, cx - 6, cy - 2, 12, 15, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, cx - 5, cy + 12, 4, 7, PALETTE.stone[3]);
  rect(ctx, cx + 1, cy + 12, 4, 7, PALETTE.stone[3]);
  drawOutlinedRect(ctx, cx - 5, cy - 12, 10, 10, PALETTE.stone[1], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, cx - 6, cy - 16, 3, 5, PALETTE.stone[4]);
  rect(ctx, cx + 3, cy - 16, 3, 5, PALETTE.stone[4]);
  if (dir !== 'up') {
    px(ctx, cx - 3, cy - 8, PALETTE.crimson[0]);
    px(ctx, cx + 2, cy - 8, PALETTE.crimson[0]);
  }
}

function drawAbyssalCrystalFrame(ctx, frameIdx, battleMode = null) {
  const cx = 16;
  const floatY = frameIdx === 1 ? -2 : 0;
  drawShadow(ctx, cx, 44, 8, 2);
  if (battleMode === 'down') {
    rect(ctx, 10, 39, 12, 4, PALETTE.abyss[3]);
    px(ctx, 13, 38, PALETTE.abyss[1]);
    return;
  }
  const topY = 10 + floatY;
  for (let row = 0; row < 26; row += 1) {
    const halfW = row < 13 ? Math.floor((row + 2) * 0.7) : Math.floor((26 - row + 1) * 0.7);
    hline(ctx, cx - halfW - 1, topY + row, halfW * 2 + 2, PALETTE.abyss[4]);
    hline(ctx, cx - halfW, topY + row, halfW * 2, row % 2 === 0 ? PALETTE.abyss[2] : PALETTE.abyss[3]);
    if (halfW > 2) {
      hline(ctx, cx - halfW + 1, topY + row, Math.max(1, halfW - 1), PALETTE.abyss[1]);
    }
  }
  circleFill(ctx, cx, topY + 13, 3, PALETTE.abyss[0]);
  px(ctx, cx, topY + 13, '#ffffff');
  px(ctx, cx - 10, topY + 9 + (frameIdx % 2), PALETTE.abyss[0]);
  px(ctx, cx + 10, topY + 16 - (frameIdx % 2), PALETTE.abyss[0]);
}

// ---------- 48x64 Boss Painters ----------

function drawBossCorruptedTreant(ctx, dir, frameIdx, battleMode = null) {
  const cx = 24 + (battleMode === 'attack' ? -4 : battleMode === 'hit' ? 3 : 0);
  const bob = frameIdx === 1 ? 1 : 0;
  drawShadow(ctx, cx, 59, 17, 4);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 8, 44, 32, 14, PALETTE.wood[3], PALETTE.wood[4]);
    ellipseFill(ctx, cx, 46, 14, 6, PALETTE.abyss[3]);
    return;
  }

  drawOutlinedRect(ctx, cx - 12, 24 + bob, 24, 33, PALETTE.wood[2], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  drawOutlinedRect(ctx, cx - 16, 48 + bob, 8, 10, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[2], PALETTE.wood[4]);
  drawOutlinedRect(ctx, cx + 8, 48 + bob, 8, 10, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[2], PALETTE.wood[4]);

  drawOutlinedRect(ctx, cx - 21, 26 + bob, 9, 18, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[4]);
  drawOutlinedRect(ctx, cx + 12, 26 + bob, 9, 18, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[4]);
  vline(ctx, cx - 16, 29 + bob, 10, PALETTE.abyss[1]);
  vline(ctx, cx + 16, 29 + bob, 10, PALETTE.abyss[1]);

  ellipseFill(ctx, cx, 16 + bob, 18, 11, PALETTE.leaf[4]);
  ellipseFill(ctx, cx, 15 + bob, 16, 9, PALETTE.leaf[3]);
  ellipseFill(ctx, cx - 4, 12 + bob, 10, 5, PALETTE.leaf[2]);
  circleFill(ctx, cx - 8, 14 + bob, 2, PALETTE.abyss[1]);
  circleFill(ctx, cx + 8, 16 + bob, 2, PALETTE.abyss[1]);
  circleFill(ctx, cx + 1, 10 + bob, 2, PALETTE.abyss[0]);

  if (dir !== 'up') {
    rect(ctx, cx - 6, 30 + bob, 3, 3, PALETTE.abyss[0]);
    rect(ctx, cx + 3, 30 + bob, 3, 3, PALETTE.abyss[0]);
    rect(ctx, cx - 1, 26 + bob, 3, 3, PALETTE.crimson[0]);
    rect(ctx, cx - 4, 37 + bob, 8, 5, PALETTE.abyss[4]);
    hline(ctx, cx - 3, 38 + bob, 6, PALETTE.abyss[1]);
  }
}

function drawBossValen(ctx, phase2, dir, frameIdx, battleMode = null) {
  const cx = 24 + (battleMode === 'attack' ? -4 : battleMode === 'hit' ? 3 : 0);
  const bob = frameIdx === 1 ? 0 : -1;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;
  const f = dir === 'right' ? 1 : -1;

  drawShadow(ctx, cx, 60, 13, 3);
  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 10, 48, 26, 10, PALETTE.slate[2], PALETTE.slate[4]);
    drawOutlinedRect(ctx, 28, 45, 10, 10, PALETTE.hairValen[2], PALETTE.hairValen[4]);
    return;
  }

  if (phase2) {
    const auraShift = frameIdx % 2;
    ellipseFill(ctx, cx, 36 + bob, 19 + auraShift, 22, hexToRgba(PALETTE.abyss[2], 0.42));
    ellipseFill(ctx, cx, 34 + bob, 14, 18, hexToRgba(PALETTE.crimson[1], 0.35));
    for (let i = -14; i <= 14; i += 7) {
      vline(ctx, cx + i, 12 + Math.abs(i % 3) + bob, 8, PALETTE.abyss[1]);
      px(ctx, cx + i, 10 + bob, PALETTE.abyss[0]);
    }
  }

  const headY = 8 + bob;
  const torsoY = 27 + bob;
  const legY = 43 + bob;

  // Flowing crimson cloak + high collar
  drawOutlinedRect(ctx, cx - 11 + stride, torsoY + 1, 22, 25, PALETTE.crimson[2], PALETTE.crimson[4], PALETTE.crimson[1], PALETTE.crimson[3]);
  rect(ctx, cx - 10, torsoY - 3, 4, 6, PALETTE.crimson[2]);
  rect(ctx, cx + 6, torsoY - 3, 4, 6, PALETTE.crimson[2]);

  rect(ctx, cx - 6, legY, 4, 11 + stride, PALETTE.slate[3]);
  rect(ctx, cx + 2, legY, 4, 11 - stride, PALETTE.slate[3]);
  drawOutlinedRect(ctx, cx - 7, legY + 9 + stride, 5, 7, PALETTE.steel[3], PALETTE.steel[4], PALETTE.steel[1], PALETTE.steel[4]);
  drawOutlinedRect(ctx, cx + 2, legY + 9 - stride, 5, 7, PALETTE.steel[3], PALETTE.steel[4], PALETTE.steel[1], PALETTE.steel[4]);

  drawOutlinedRect(ctx, cx - 8, torsoY, 16, 17, PALETTE.slate[2], PALETTE.slate[4], PALETTE.slate[0], PALETTE.slate[3]);
  vline(ctx, cx - 1, torsoY + 2, 14, PALETTE.gold[1]);
  vline(ctx, cx, torsoY + 2, 14, PALETTE.crimson[1]);
  drawOutlinedRect(ctx, cx - 12, torsoY, 6, 7, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);
  drawOutlinedRect(ctx, cx + 6, torsoY, 6, 7, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);

  if (phase2) {
    circleFill(ctx, cx, torsoY + 7, 2, PALETTE.abyss[0]);
    px(ctx, cx, torsoY + 7, '#ffffff');
  }

  const swordX = dir === 'right' ? cx + 11 : cx - 11;
  drawHumanoidWeapon(
    ctx,
    { weapon: 'greatsword', weaponColor: phase2 ? PALETTE.abyss : PALETTE.crimson },
    swordX,
    torsoY + 9,
    battleMode || 'idle',
    dir === 'right' ? 'right' : 'left'
  );

  // Chibi-proportioned head + silver-white hair + dark winged brow-circlet
  drawOutlinedRect(ctx, cx - 8, headY + 2, 16, 16, PALETTE.skinPale[2], PALETTE.skinPale[4], PALETTE.skinPale[1], PALETTE.skinPale[3]);
  drawOutlinedRect(ctx, cx - 9, headY - 1, 18, 8, PALETTE.hairValen[2], PALETTE.hairValen[4], PALETTE.hairValen[0], PALETTE.hairValen[3]);
  hline(ctx, cx - 5, headY + 1, 10, '#ffffff');
  // Winged dark steel crown/circlet matching Valen portrait
  drawOutlinedRect(ctx, cx - 9, headY + 3, 18, 4, PALETTE.slate[2], PALETTE.slate[4], PALETTE.steel[1], PALETTE.slate[4]);
  px(ctx, cx - 10, headY + 1, PALETTE.steel[2]);
  px(ctx, cx + 9, headY + 1, PALETTE.steel[2]);
  px(ctx, cx, headY + 4, PALETTE.crimson[1]);

  if (dir === 'up') {
    drawOutlinedRect(ctx, cx - 9, headY - 1, 18, 19, PALETTE.hairValen[2], PALETTE.hairValen[4], PALETTE.hairValen[0], PALETTE.hairValen[3]);
  } else {
    rect(ctx, cx - 9, headY + 6, 3, 13, PALETTE.hairValen[2]);
    rect(ctx, cx + 6, headY + 6, 3, 13, PALETTE.hairValen[2]);
    const eyeOff = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    rect(ctx, cx - 4 + eyeOff, headY + 10, 2, 3, PALETTE.crimson[0]);
    rect(ctx, cx + 2 + eyeOff, headY + 10, 2, 3, PALETTE.crimson[0]);
    px(ctx, cx - 4 + eyeOff, headY + 10, '#ffffff');
    px(ctx, cx + 2 + eyeOff, headY + 10, '#ffffff');
  }
  if (battleMode === 'cast' || phase2) {
    px(ctx, cx - 14 + f, headY + 4, PALETTE.abyss[0]);
    px(ctx, cx + 14 + f, headY + 9, PALETTE.abyss[1]);
  }
}

// ---------- Prop Painters (32x32 or 32x48) ----------

function drawPropSurface(spriteId) {
  const isTablet = spriteId === 'tablet_node';
  const w = 32;
  const h = isTablet ? 48 : 32;
  const surf = createSurface(w, h);
  const ctx = surf.getContext('2d');

  if (spriteId === 'chest_closed' || spriteId === 'chest_open') {
    drawShadow(ctx, 16, 28, 11, 3);
    drawOutlinedRect(ctx, 5, 13, 22, 15, PALETTE.wood[2], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
    vline(ctx, 8, 14, 13, PALETTE.gold[2]);
    vline(ctx, 23, 14, 13, PALETTE.gold[2]);
    hline(ctx, 6, 19, 20, PALETTE.gold[1]);
    if (spriteId === 'chest_closed') {
      hline(ctx, 7, 15, 18, PALETTE.wood[0]);
      rect(ctx, 14, 18, 4, 4, PALETTE.gold[0]);
      px(ctx, 15, 20, PALETTE.outlineDark);
    } else {
      drawOutlinedRect(ctx, 5, 7, 22, 8, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
      rect(ctx, 7, 14, 18, 5, PALETTE.slate[4]);
      hline(ctx, 7, 19, 18, PALETTE.gold[0]);
    }
  } else if (spriteId === 'switch_off' || spriteId === 'switch_on') {
    const on = spriteId === 'switch_on';
    const orb = on ? PALETTE.emerald : PALETTE.stone;
    drawShadow(ctx, 16, 28, 10, 3);
    drawOutlinedRect(ctx, 7, 18, 18, 11, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
    drawOutlinedRect(ctx, 10, 10, 12, 10, PALETTE.slate[2], PALETTE.slate[4], PALETTE.slate[0], PALETTE.slate[3]);
    circleFill(ctx, 16, 14, 4, orb[4]);
    circleFill(ctx, 16, 14, 3, orb[1]);
    px(ctx, 15, 13, on ? '#ffffff' : orb[0]);
    if (on) {
      px(ctx, 9, 8, PALETTE.emerald[0]);
      px(ctx, 22, 8, PALETTE.emerald[0]);
      px(ctx, 16, 5, '#ffffff');
    }
  } else if (spriteId === 'herb_node') {
    drawShadow(ctx, 16, 27, 9, 3);
    drawOutlinedRect(ctx, 8, 16, 7, 10, PALETTE.emerald[2], PALETTE.emerald[4], PALETTE.emerald[0], PALETTE.emerald[3]);
    drawOutlinedRect(ctx, 17, 16, 7, 10, PALETTE.emerald[2], PALETTE.emerald[4], PALETTE.emerald[0], PALETTE.emerald[3]);
    drawOutlinedRect(ctx, 12, 13, 8, 13, PALETTE.heal[2], PALETTE.heal[4], PALETTE.heal[0], PALETTE.heal[3]);
    circleFill(ctx, 11, 13, 2, PALETTE.ice[1]);
    circleFill(ctx, 20, 14, 2, PALETTE.ice[1]);
    circleFill(ctx, 16, 10, 2, '#ffffff');
  } else if (spriteId === 'tablet_node') {
    drawShadow(ctx, 16, 44, 11, 3);
    drawOutlinedRect(ctx, 6, 34, 20, 11, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[4]);
    drawOutlinedRect(ctx, 8, 8, 16, 28, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
    hline(ctx, 11, 14, 10, PALETTE.ice[1]);
    hline(ctx, 11, 19, 8, PALETTE.ice[0]);
    hline(ctx, 12, 24, 9, PALETTE.ice[1]);
    hline(ctx, 11, 29, 7, PALETTE.gold[1]);
  } else if (spriteId === 'lockbox_node') {
    drawShadow(ctx, 16, 28, 10, 3);
    drawOutlinedRect(ctx, 6, 12, 20, 16, PALETTE.navy[2], PALETTE.navy[4], PALETTE.navy[1], PALETTE.navy[3]);
    hline(ctx, 7, 14, 18, PALETTE.gold[1]);
    hline(ctx, 7, 25, 18, PALETTE.gold[2]);
    rect(ctx, 13, 18, 6, 5, PALETTE.gold[0]);
    px(ctx, 16, 20, PALETTE.crimson[1]);
  }

  return surf;
}

// ---------- Emote Bubbles (20x20) ----------

const EMOTE_GRIDS = {
  '!': [
    '........rrrr........',
    '........rrrr........',
    '........ryyr........',
    '........rrrr........',
    '........rrrr........',
    '.........rr.........',
    '.........rr.........',
    '....................',
    '........rrrr........',
    '........ryyr........',
  ],
  '?': [
    '.......bbbbbb.......',
    '......bbcbbbbb......',
    '......bb....bb......',
    '............bb......',
    '..........bbb.......',
    '.........bbb........',
    '.........bb.........',
    '....................',
    '.........bb.........',
    '.........bb.........',
  ],
  '...': [
    '....................',
    '....................',
    '....................',
    '....................',
    '....ss...ss...ss....',
    '....dd...dd...dd....',
    '....................',
    '....................',
    '....................',
    '....................',
  ],
  heart: [
    '....................',
    '....rrr......rrr....',
    '...rpppr....rpppr...',
    '..rpppppr..rpppppr..',
    '..rppppppppppppppr..',
    '...rppppppppppppr...',
    '....rppppppppppr....',
    '.....rppppppppr.....',
    '......rppppppr......',
    '........rppr........',
  ],
  anger: [
    '...rr..........rr...',
    '....rr........rr....',
    '..rrrrr......rrrrr..',
    '....................',
    '....................',
    '..rrrrr......rrrrr..',
    '....rr........rr....',
    '...rr..........rr...',
    '....................',
    '....................',
  ],
  sweat: [
    '.........cc.........',
    '........cccc........',
    '.......ccwwcc.......',
    '......cccwwccc......',
    '.....ccccwccccc.....',
    '.....cccccccccc.....',
    '.....cccbbbcccc.....',
    '......ccbbbbcc......',
    '.......cccccc.......',
    '....................',
  ],
};

function buildEmoteSurface(type) {
  const surf = createSurface(20, 20);
  const ctx = surf.getContext('2d');

  rect(ctx, 2, 1, 16, 14, PALETTE.navy[4]);
  rect(ctx, 1, 2, 18, 12, PALETTE.navy[4]);
  rect(ctx, 2, 2, 16, 12, PALETTE.ivory[0]);
  hline(ctx, 3, 13, 14, PALETTE.ivory[2]);
  rect(ctx, 8, 14, 4, 2, PALETTE.navy[4]);
  rect(ctx, 9, 14, 2, 2, PALETTE.ivory[0]);
  rect(ctx, 9, 16, 2, 2, PALETTE.navy[4]);

  const grid = EMOTE_GRIDS[type] || EMOTE_GRIDS['!'];
  const colorMap = {
    r: PALETTE.crimson[1],
    y: PALETTE.gold[0],
    b: PALETTE.navy[1],
    c: PALETTE.ice[2],
    w: '#ffffff',
    s: PALETTE.stone[1],
    d: PALETTE.stone[3],
    p: PALETTE.abyss[1],
  };
  drawPixelGrid(ctx, 0, 3, grid, colorMap, 1);
  return surf;
}

/**
 * Returns a cached 20x20 emote bubble surface for '!', '?', '...', 'heart', 'anger', or 'sweat'.
 */
function getEmoteSurface(type) {
  syncCacheEpoch();
  const key = EMOTE_TYPES.includes(type) ? type : '!';
  if (emoteCache.has(key)) {
    return emoteCache.get(key);
  }
  const surf = buildEmoteSurface(key);
  emoteCache.set(key, surf);
  return surf;
}

// ---------- Unified Sprite Sheet Builder & Cache ----------

function buildSingleFrame(spriteId, dir, frameIdx, battleMode) {
  const isBoss =
    spriteId === 'boss_corrupted_treant' ||
    spriteId === 'boss_valen' ||
    spriteId === 'boss_valen_p2';
  const w = isBoss ? 48 : 32;
  const h = isBoss ? 64 : 48;
  const surf = createSurface(w, h);
  const ctx = surf.getContext('2d');

  if (spriteId === 'goddess_statue' || spriteId === 'statue_goddess') {
    drawGoddessStatue(ctx);
  } else if (spriteId === 'statue_fairy') {
    drawFairyStatue(ctx);
  } else if (spriteId === 'slime_azure') {
    drawSlimeFrame(ctx, false, dir, frameIdx, battleMode);
  } else if (spriteId === 'slime_king') {
    drawSlimeFrame(ctx, true, dir, frameIdx, battleMode);
  } else if (spriteId === 'wolf_wild') {
    drawWolfFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'goblin_raider') {
    drawGoblinFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'skeleton_knight') {
    drawSkeletonKnightFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'treant_wild') {
    drawTreantFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'stone_gargoyle') {
    drawGargoyleFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'abyssal_crystal') {
    drawAbyssalCrystalFrame(ctx, frameIdx, battleMode);
  } else if (spriteId === 'boss_corrupted_treant') {
    drawBossCorruptedTreant(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'boss_valen') {
    drawBossValen(ctx, false, dir, frameIdx, battleMode);
  } else if (spriteId === 'boss_valen_p2') {
    drawBossValen(ctx, true, dir, frameIdx, battleMode);
  } else {
    const cfg = HUMANOID_CONFIGS[spriteId] || HUMANOID_CONFIGS.npc_villager_m;
    drawHumanoidFrame(ctx, cfg, dir, frameIdx, battleMode);
  }

  return surf;
}

function isPropSprite(spriteId) {
  return (
    spriteId === 'chest_closed' ||
    spriteId === 'chest_open' ||
    spriteId === 'switch_off' ||
    spriteId === 'switch_on' ||
    spriteId === 'herb_node' ||
    spriteId === 'tablet_node' ||
    spriteId === 'lockbox_node'
  );
}

function isEnemySprite(spriteId) {
  return (
    spriteId === 'slime_azure' ||
    spriteId === 'slime_king' ||
    spriteId === 'wolf_wild' ||
    spriteId === 'bandit_scout' ||
    spriteId === 'goblin_raider' ||
    spriteId === 'treant_wild' ||
    spriteId === 'skeleton_knight' ||
    spriteId === 'cult_mage' ||
    spriteId === 'cult_captain' ||
    spriteId === 'stone_gargoyle' ||
    spriteId === 'abyssal_crystal' ||
    spriteId === 'boss_corrupted_treant' ||
    spriteId === 'boss_valen' ||
    spriteId === 'boss_valen_p2'
  );
}

function buildSpriteSheet(spriteId) {
  const resolvedId = KNOWN_SPRITE_SET.has(spriteId) ? spriteId : 'npc_villager_m';

  if (isPropSprite(resolvedId)) {
    const base = drawPropSurface(resolvedId);
    return {
      id: resolvedId,
      width: base.width,
      height: base.height,
      battleFacing: 'right',
      frames: {
        down: [base, base, base],
        left: [base, base, base],
        right: [base, base, base],
        up: [base, base, base],
      },
      battle: {
        idle: base,
        attack: base,
        cast: base,
        hit: base,
        down: base,
      },
    };
  }

  const isBoss =
    resolvedId === 'boss_corrupted_treant' ||
    resolvedId === 'boss_valen' ||
    resolvedId === 'boss_valen_p2';
  const width = isBoss ? 48 : 32;
  const height = isBoss ? 64 : 48;
  const battleFacing = isEnemySprite(resolvedId) ? 'left' : 'right';

  const frames = {};
  for (const dir of DIRS) {
    frames[dir] = [
      buildSingleFrame(resolvedId, dir, 0, null),
      buildSingleFrame(resolvedId, dir, 1, null),
      buildSingleFrame(resolvedId, dir, 2, null),
    ];
  }

  const battle = {
    idle: buildSingleFrame(resolvedId, battleFacing, 1, 'idle'),
    attack: buildSingleFrame(resolvedId, battleFacing, 0, 'attack'),
    cast: buildSingleFrame(resolvedId, battleFacing, 1, 'cast'),
    hit: buildSingleFrame(resolvedId, battleFacing, 1, 'hit'),
    down: buildSingleFrame(resolvedId, battleFacing, 1, 'down'),
  };

  return {
    id: resolvedId,
    width,
    height,
    battleFacing,
    frames,
    battle,
  };
}

const SPRITE_ALIASES = Object.freeze({
  valen: 'boss_valen',
  valen_p2: 'boss_valen_p2',
});

/**
 * Returns a cached sprite sheet for any hero, NPC, enemy, boss, or prop ID.
 */
function getSpriteSheet(spriteId) {
  syncCacheEpoch();
  const aliased = SPRITE_ALIASES[spriteId] || spriteId;
  const cacheKey = KNOWN_SPRITE_SET.has(aliased) ? aliased : '__fallback__';
  if (spriteCache.has(cacheKey)) {
    return spriteCache.get(cacheKey);
  }
  const sheet = buildSpriteSheet(aliased);
  spriteCache.set(cacheKey, sheet);
  return sheet;
}

__exports.SPRITE_IDS = SPRITE_IDS;
__exports.clearSpriteCache = clearSpriteCache;
__exports.getEmoteSurface = getEmoteSurface;
__exports.getSpriteSheet = getSpriteSheet;

  });

  // --- src/gfx/tileGenerator.mjs ---
  __define('src/gfx/tileGenerator.mjs', function(__require, __exports) {
const { TILE_SIZE } = __require('src/core/constants.mjs');
const { PALETTE, hexToRgba } = __require('src/gfx/palette.mjs');
const {
  createSurface,
  getSurfaceEpoch,
  px,
  rect,
  hline,
  vline,
  outlineRect,
  ellipseFill,
  circleFill,
} = __require('src/gfx/surface.mjs');

const TILE_NAMES = Object.freeze([
  'grass',           // 0
  'grass_flower',    // 1
  'dirt',            // 2
  'cobble',          // 3
  'water',           // 4
  'bridge',          // 5
  'stone_floor',     // 6
  'stone_wall',      // 7
  'sanctum_floor',   // 8
  'abyss_chasm',     // 9
  'vine_bridge',     // 10
  'cathedral_floor', // 11
  'wood_floor',      // 12
  'ruin_wall',       // 13
]);

const KNOWN_GROUND_IDS = Object.freeze([
  'grass',
  'grass_flower',
  'dirt',
  'dirt_path',
  'cobble',
  'stone_floor',
  'cathedral_floor',
  'carpet_red',
  'carpet_blue',
  'wood_floor',
  'water',
  'bridge',
  'wood_bridge',
  'vine_bridge',
  'wall_stone',
  'stone_wall',
  'wall_wood',
  'tree_base',
  'hedge',
  'cliff',
  'ruins_floor',
  'wall_ruins',
  'ruin_wall',
  'sanctum_floor',
  'wall_sanctum',
  'abyss_chasm',
]);

const KNOWN_DECOR_IDS = Object.freeze([
  'tree_trunk',
  'tree_canopy',
  'pine_trunk',
  'pine_canopy',
  'house_wall',
  'house_door',
  'house_window',
  'roof_red',
  'roof_blue',
  'roof_gold',
  'cathedral_wall',
  'cathedral_glass',
  'fountain',
  'torch_wall',
  'signpost',
  'sign',
  'bush',
  'rock',
  'pillar',
  'pillar_base',
  'pillar_top',
  'altar',
  'barrier_seal',
  'gate_closed',
  'gate_open',
  'vine_barrier',
  'vine_bridge',
  'fence',
  'wooden_fence',
  'barrel',
  'crate',
  'shop_counter',
  'flower_planter',
  'lamp',
  'statue',
  'brazier',
  'stairs_up',
  'stairs_down',
]);

const DECOR_IDS = KNOWN_DECOR_IDS;

const KNOWN_GROUND_SET = new Set(KNOWN_GROUND_IDS);
const KNOWN_DECOR_SET = new Set(KNOWN_DECOR_IDS);

const OVERHEAD_ONLY_IDS = new Set([
  'tree_canopy',
  'pine_canopy',
  'roof_red',
  'roof_blue',
  'roof_gold',
  'pillar_top',
]);

let cachedEpoch = -1;
const tileCache = new Map();
const decorCache = new Map();

function syncCacheEpoch() {
  const epoch = getSurfaceEpoch();
  if (epoch !== cachedEpoch) {
    tileCache.clear();
    decorCache.clear();
    cachedEpoch = epoch;
  }
}

function normalizeTileName(tileId) {
  if (typeof tileId === 'number' && Number.isFinite(tileId)) {
    const idx = Math.floor(tileId);
    return TILE_NAMES[idx] || 'grass';
  }
  if (typeof tileId === 'string') {
    if (KNOWN_GROUND_SET.has(tileId)) return tileId;
    if (tileId === 'void') return 'void';
    const parsed = Number(tileId);
    if (Number.isInteger(parsed) && TILE_NAMES[parsed]) {
      return TILE_NAMES[parsed];
    }
  }
  return 'grass';
}

// ---------- Ground Tile Painters (32x32) ----------

function drawGrassBase(ctx, v) {
  const g = PALETTE.grass;
  rect(ctx, 0, 0, 32, 32, g[2]);
  const patches = [
    [[2, 3, 7, 4], [19, 15, 7, 5], [8, 23, 6, 4], [24, 4, 5, 4]],
    [[11, 2, 6, 4], [3, 18, 7, 4], [22, 22, 6, 5], [16, 8, 5, 3]],
    [[5, 9, 7, 4], [20, 4, 6, 5], [13, 24, 7, 4], [2, 25, 5, 4]],
    [[15, 13, 8, 5], [2, 5, 5, 4], [23, 19, 6, 4], [7, 17, 5, 4]],
  ][v];
  rect(ctx, patches[0][0], patches[0][1], patches[0][2], patches[0][3], g[1]);
  rect(ctx, patches[1][0], patches[1][1], patches[1][2], patches[1][3], g[1]);
  rect(ctx, patches[2][0], patches[2][1], patches[2][2], patches[2][3], g[3]);
  rect(ctx, patches[3][0], patches[3][1], patches[3][2], patches[3][3], g[3]);

  const bladeSets = [
    [[4, 6], [14, 5], [25, 10], [9, 17], [21, 20], [12, 28], [27, 26]],
    [[7, 4], [22, 7], [12, 13], [27, 15], [5, 22], [18, 25], [25, 29]],
    [[3, 10], [17, 6], [26, 12], [11, 20], [22, 23], [6, 28], [15, 27]],
    [[6, 8], [19, 4], [28, 9], [4, 18], [15, 16], [23, 27], [10, 25]],
  ][v];
  for (const [bx, by] of bladeSets) {
    px(ctx, bx, by, g[3]);
    px(ctx, bx - 1, by - 1, g[0]);
    px(ctx, bx + 1, by - 1, g[1]);
    px(ctx, bx, by - 2, g[0]);
  }
  // Warm earth micro-specks
  px(ctx, (5 + v * 7) % 30, (14 + v * 5) % 30, PALETTE.dirt[2]);
  px(ctx, (21 + v * 3) % 30, (9 + v * 11) % 30, PALETTE.dirt[3]);
}

function drawDirtGravel(ctx, v, isPath) {
  const d = PALETTE.dirt;
  rect(ctx, 0, 0, 32, 32, isPath ? d[1] : d[2]);
  // Soft undulating organic gravel patches
  const ox = (v * 5) % 12;
  const oy = (v * 7) % 12;
  rect(ctx, 2 + ox, 3 + oy, 9, 5, isPath ? d[0] : d[1]);
  rect(ctx, (18 + ox) % 22, (16 + oy) % 24, 8, 6, isPath ? d[2] : d[3]);
  rect(ctx, (6 + oy) % 24, (22 + ox) % 24, 7, 4, d[2]);

  // Grainy sandy pebbles
  for (let i = 0; i < 14; i += 1) {
    const px0 = ((i * 11 + v * 7 + i * v * 3) % 29) + 1;
    const py0 = ((i * 17 + v * 5 + i * 3) % 29) + 1;
    px(ctx, px0, py0, i % 3 === 0 ? d[0] : i % 3 === 1 ? d[3] : d[2]);
    if (i % 4 === 0) {
      px(ctx, px0 + 1, py0 + 1, d[3]);
    }
  }
}

function drawDiamondCobble(ctx, v) {
  const c = PALETTE.cobble;
  rect(ctx, 0, 0, 32, 32, c[4]); // Deep mortar bed
  for (let y = 0; y < 32; y += 1) {
    for (let x = 0; x < 32; x += 1) {
      const u = (x + y) & 15;
      const w = (x - y + 64) & 15;
      if (u === 0 || w === 0) {
        // Dark mortar line already c[4]
        continue;
      }
      const cu = Math.floor((x + y) / 16);
      const cw = Math.floor((x - y + 64) / 16);
      const cellHash = ((cu * 7 + cw * 13 + v * 3) & 7);
      let col = cellHash < 2 ? c[1] : cellHash < 6 ? c[2] : c[3];
      if (u === 1 || w === 1) {
        col = c[0]; // Top-left 1px highlight bevel
      } else if (u === 15 || w === 15) {
        col = c[3]; // Bottom-right bevel shadow
      } else if (((x * 13 + y * 19 + v * 5) & 31) === 0) {
        col = c[1]; // Fine mineral grain
      }
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawIvoryMortarStoneWall(ctx, v) {
  const st = PALETTE.stone;
  const mortar = PALETTE.mortarIvory;
  // Bright ivory mortar bed on wall face
  rect(ctx, 0, 0, 32, 32, mortar);

  // Top beveled stone parapet cap (y = 0..8)
  rect(ctx, 0, 0, 32, 9, st[2]);
  hline(ctx, 0, 0, 32, st[0]);
  hline(ctx, 0, 1, 32, st[1]);
  hline(ctx, 0, 7, 32, st[3]);
  hline(ctx, 0, 8, 32, st[4]);
  vline(ctx, (10 + v * 6) % 30, 1, 6, st[3]);
  vline(ctx, (24 + v * 4) % 30, 1, 6, st[3]);

  // Rounded shaded river cobbles embedded in ivory mortar
  const cobbleRows = [
    { y: 12, off: 0, rx: 4, ry: 3 },
    { y: 19, off: 5, rx: 4, ry: 3 },
    { y: 26, off: 1, rx: 4, ry: 3 },
  ];
  for (let r = 0; r < cobbleRows.length; r += 1) {
    const row = cobbleRows[r];
    for (let cIdx = -1; cIdx <= 3; cIdx += 1) {
      const cx = cIdx * 10 + row.off + 4 + ((r + v + cIdx) % 2);
      const cy = row.y;
      if (cx + row.rx < 0 || cx - row.rx >= 32) continue;
      ellipseFill(ctx, Math.max(2, Math.min(29, cx)), cy, row.rx, row.ry, st[4]);
      ellipseFill(ctx, Math.max(2, Math.min(29, cx)), cy, row.rx - 1, row.ry - 1, (r + cIdx) % 2 === 0 ? st[2] : st[1]);
      px(ctx, Math.max(1, Math.min(30, cx - 1)), cy - 1, st[0]);
    }
  }
  hline(ctx, 0, 31, 32, st[4]);
}

function drawWoodHalfTimberWall(ctx, v) {
  const iv = PALETTE.ivory;
  const wd = PALETTE.wood;
  const st = PALETTE.stone;

  // Stucco plaster wall
  rect(ctx, 0, 0, 32, 32, iv[1]);
  hline(ctx, 0, 1, 32, iv[0]);
  // Stone plinth at bottom (y=26..31)
  rect(ctx, 0, 26, 32, 6, st[2]);
  hline(ctx, 0, 26, 32, st[1]);
  hline(ctx, 0, 31, 32, st[4]);
  vline(ctx, 10, 27, 4, st[3]);
  vline(ctx, 22, 27, 4, st[3]);

  // Oak timber frame
  rect(ctx, 0, 0, 32, 3, wd[3]);
  hline(ctx, 0, 0, 32, wd[2]);
  vline(ctx, 0, 0, 26, wd[3]);
  vline(ctx, 1, 0, 26, wd[2]);
  vline(ctx, 30, 0, 26, wd[2]);
  vline(ctx, 31, 0, 26, wd[3]);
  rect(ctx, 0, 23, 32, 3, wd[3]);

  if (v % 2 === 1) {
    // Glowing mullioned cottage window with flower box
    rect(ctx, 7, 6, 18, 13, wd[4]);
    rect(ctx, 8, 7, 16, 11, PALETTE.gold[1]);
    rect(ctx, 9, 8, 6, 4, PALETTE.gold[0]);
    vline(ctx, 15, 7, 11, wd[3]);
    hline(ctx, 8, 12, 16, wd[3]);
    rect(ctx, 6, 19, 20, 4, wd[2]);
    px(ctx, 9, 18, PALETTE.crimson[1]);
    px(ctx, 15, 18, PALETTE.gold[0]);
    px(ctx, 21, 18, PALETTE.crimson[0]);
  } else {
    // Classic half-timbered cross-beams
    vline(ctx, 15, 3, 20, wd[2]);
    vline(ctx, 16, 3, 20, wd[3]);
    hline(ctx, 2, 12, 28, wd[2]);
    for (let i = 0; i < 9; i += 1) {
      px(ctx, 3 + i, 4 + i, wd[2]);
      px(ctx, 28 - i, 4 + i, wd[2]);
    }
  }
}

function drawWoodBridge(ctx) {
  const wd = PALETTE.wood;
  const st = PALETTE.stone;
  const wt = PALETTE.water;

  // Deep water rim top & bottom
  rect(ctx, 0, 0, 32, 32, wt[4]);
  hline(ctx, 0, 1, 32, wt[2]);
  hline(ctx, 0, 30, 32, wt[2]);

  // Timber deck planks
  rect(ctx, 0, 3, 32, 26, wd[4]);
  for (let x = 1; x < 31; x += 5) {
    rect(ctx, x, 5, 4, 22, wd[2]);
    vline(ctx, x, 5, 22, wd[1]);
    vline(ctx, x + 3, 5, 22, wd[3]);
    px(ctx, x + 1, 7, st[3]);
    px(ctx, x + 1, 24, st[3]);
  }

  // Iron chain side-rails
  hline(ctx, 0, 4, 32, st[3]);
  hline(ctx, 0, 27, 32, st[3]);
  for (let x = 2; x < 30; x += 4) {
    rect(ctx, x, 3, 2, 2, st[1]);
    rect(ctx, x, 27, 2, 2, st[1]);
  }

  // Carved stone bollards at bridge corners
  for (const [bx, by] of [[1, 1], [27, 1], [1, 26], [27, 26]]) {
    rect(ctx, bx, by, 4, 5, st[4]);
    rect(ctx, bx + 1, by + 1, 2, 3, st[1]);
    px(ctx, bx + 1, by + 1, st[0]);
  }
}

function drawTileSurface(name, frame, variant) {
  const surf = createSurface(TILE_SIZE, TILE_SIZE);
  const ctx = surf.getContext('2d');
  const f = ((frame % 3) + 3) % 3;
  const v = ((variant % 4) + 4) % 4;

  if (name === 'grass') {
    drawGrassBase(ctx, v);
  } else if (name === 'grass_flower') {
    drawGrassBase(ctx, v);
    const flowers = [
      [6 + (v % 2), 8, PALETTE.gold[0], PALETTE.ivory[0]],
      [21, 7 + (v % 2), PALETTE.crimson[0], PALETTE.gold[0]],
      [14, 19, PALETTE.ice[1], PALETTE.gold[0]],
      [25, 24, PALETTE.ivory[0], PALETTE.gold[1]],
      [7, 25, PALETTE.crimson[1], PALETTE.ivory[0]],
    ];
    for (const [fx, fy, petal, center] of flowers) {
      px(ctx, fx, fy + 2, PALETTE.grass[4]);
      px(ctx, fx - 1, fy, petal);
      px(ctx, fx + 1, fy, petal);
      px(ctx, fx, fy - 1, petal);
      px(ctx, fx, fy + 1, petal);
      px(ctx, fx, fy, center);
    }
  } else if (name === 'dirt_path' || name === 'dirt') {
    drawDirtGravel(ctx, v, name === 'dirt_path');
  } else if (name === 'cobble') {
    drawDiamondCobble(ctx, v);
  } else if (name === 'water') {
    const w = PALETTE.water;
    rect(ctx, 0, 0, 32, 32, w[3]);
    rect(ctx, 0, 3, 32, 9, w[2]);
    rect(ctx, 0, 19, 32, 9, w[2]);
    const shift = f * 5;
    for (let row = 0; row < 4; row += 1) {
      const y = row * 8 + 2;
      const x = (row * 9 + shift) % 24;
      hline(ctx, x, y, 7, w[1]);
      hline(ctx, x + 2, y, 3, w[0]);
      hline(ctx, (x + 15) % 26, y + 4, 5, w[1]);
    }
    px(ctx, (6 + f * 7) % 30, 12, '#ffffff');
    px(ctx, (20 + f * 6) % 30, 26, '#ffffff');
  } else if (name === 'bridge' || name === 'wood_bridge') {
    drawWoodBridge(ctx);
  } else if (name === 'vine_bridge') {
    const em = PALETTE.emerald;
    const wt = PALETTE.water;
    rect(ctx, 0, 0, 32, 32, wt[4]);
    rect(ctx, 0, 3, 32, 26, em[4]);
    for (let x = 0; x < 32; x += 4) {
      rect(ctx, x, 4, 3, 24, em[2]);
      hline(ctx, x, 7 + (x % 8), 4, em[1]);
      hline(ctx, x, 20 - (x % 8), 4, em[0]);
    }
    hline(ctx, 0, 3, 32, em[0]);
    hline(ctx, 0, 28, 32, em[3]);
    px(ctx, 8, 12, PALETTE.heal[0]);
    px(ctx, 22, 18, PALETTE.heal[0]);
  } else if (name === 'stone_floor') {
    const s = PALETTE.stone;
    rect(ctx, 0, 0, 32, 32, s[3]);
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        const sx = c * 16 + 1;
        const sy = r * 16 + 1;
        rect(ctx, sx, sy, 14, 14, (r + c + v) % 2 === 0 ? s[2] : s[1]);
        hline(ctx, sx, sy, 14, s[0]);
        vline(ctx, sx, sy, 14, s[0]);
        hline(ctx, sx, sy + 13, 14, s[4]);
        vline(ctx, sx + 13, sy, 14, s[4]);
      }
    }
    px(ctx, 6 + v * 3, 7, s[4]);
    px(ctx, 7 + v * 3, 8, s[4]);
    px(ctx, 22, 24, PALETTE.ruinMoss[2]);
  } else if (name === 'cathedral_floor') {
    const iv = PALETTE.ivory;
    const gd = PALETTE.gold;
    rect(ctx, 0, 0, 32, 32, iv[3]);
    rect(ctx, 1, 1, 14, 14, iv[0]);
    rect(ctx, 17, 1, 14, 14, iv[1]);
    rect(ctx, 1, 17, 14, 14, iv[1]);
    rect(ctx, 17, 17, 14, 14, iv[0]);
    for (const [cx, cy] of [[16, 16], [0, 0], [31, 0], [0, 31], [31, 31]]) {
      rect(ctx, Math.max(0, cx - 2), Math.max(0, cy - 2), 4, 4, gd[2]);
      px(ctx, cx, cy, gd[0]);
    }
  } else if (name === 'carpet_red' || name === 'carpet_blue') {
    const rp = name === 'carpet_red' ? PALETTE.carpetRed : PALETTE.carpetBlue;
    const gd = PALETTE.gold;
    rect(ctx, 0, 0, 32, 32, rp[3]);
    rect(ctx, 1, 1, 30, 30, rp[2]);
    outlineRect(ctx, 2, 2, 28, 28, gd[2]);
    outlineRect(ctx, 3, 3, 26, 26, rp[1]);
    // Woven diamond medallion
    rect(ctx, 12, 12, 8, 8, rp[3]);
    rect(ctx, 13, 13, 6, 6, rp[1]);
    px(ctx, 15, 15, gd[0]);
    px(ctx, 16, 16, gd[0]);
  } else if (name === 'wood_floor') {
    const wd = PALETTE.wood;
    rect(ctx, 0, 0, 32, 32, wd[4]);
    for (let row = 0; row < 4; row += 1) {
      const y = row * 8;
      rect(ctx, 0, y + 1, 32, 6, (row + v) % 2 === 0 ? wd[1] : wd[2]);
      hline(ctx, 0, y + 1, 32, wd[0]);
      const seam = ((row * 9 + v * 7 + 12) % 26) + 3;
      vline(ctx, seam, y + 1, 6, wd[4]);
      px(ctx, seam - 2, y + 3, wd[3]);
      px(ctx, seam + 2, y + 4, wd[3]);
    }
  } else if (name === 'wall_stone' || name === 'stone_wall') {
    drawIvoryMortarStoneWall(ctx, v);
  } else if (name === 'wall_wood') {
    drawWoodHalfTimberWall(ctx, v);
  } else if (name === 'tree_base') {
    drawGrassBase(ctx, v);
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 22, 13, 8, PALETTE.shadow);
    rect(ctx, 9, 0, 14, 24, wd[4]);
    rect(ctx, 10, 0, 12, 23, wd[2]);
    vline(ctx, 12, 0, 22, wd[1]);
    vline(ctx, 19, 0, 23, wd[3]);
    rect(ctx, 6, 20, 6, 6, wd[3]);
    rect(ctx, 20, 20, 6, 6, wd[3]);
    px(ctx, 8, 21, PALETTE.ruinMoss[1]);
    px(ctx, 23, 22, PALETTE.ruinMoss[1]);
  } else if (name === 'hedge') {
    const cb = PALETTE.curbStone;
    const lf = PALETTE.leaf;
    drawGrassBase(ctx, v);
    // White sculpted stone curb base
    rect(ctx, 1, 22, 30, 9, cb[4]);
    rect(ctx, 2, 23, 28, 7, cb[1]);
    hline(ctx, 2, 23, 28, cb[0]);
    // Dense manicured shrub top
    ellipseFill(ctx, 16, 14, 14, 11, lf[4]);
    ellipseFill(ctx, 16, 13, 13, 10, lf[2]);
    ellipseFill(ctx, 11, 10, 6, 5, lf[1]);
    ellipseFill(ctx, 21, 11, 6, 5, lf[1]);
    px(ctx, 10, 8, lf[0]);
    px(ctx, 20, 9, lf[0]);
    px(ctx, 16, 14, PALETTE.crimson[0]);
  } else if (name === 'cliff') {
    const st = PALETTE.stone;
    const d = PALETTE.dirt;
    const g = PALETTE.grass;
    rect(ctx, 0, 0, 32, 32, d[4]);
    // Grassy overhang lip
    rect(ctx, 0, 0, 32, 8, g[2]);
    hline(ctx, 0, 0, 32, g[0]);
    hline(ctx, 0, 6, 32, g[3]);
    for (let tx = 2; tx < 30; tx += 5) {
      px(ctx, tx + (v % 2), 7, g[2]);
      px(ctx, tx + 1, 8, g[4]);
    }
    // Craggy multi-layer rock ledges
    rect(ctx, 0, 8, 32, 24, d[3]);
    ellipseFill(ctx, 8, 16, 7, 6, st[4]);
    ellipseFill(ctx, 8, 15, 6, 5, d[2]);
    hline(ctx, 4, 11, 7, d[0]);
    ellipseFill(ctx, 23, 18, 8, 7, st[4]);
    ellipseFill(ctx, 23, 17, 7, 6, d[2]);
    hline(ctx, 18, 12, 8, d[0]);
    ellipseFill(ctx, 14, 26, 9, 5, d[4]);
    ellipseFill(ctx, 14, 25, 8, 4, d[2]);
    hline(ctx, 9, 22, 8, d[1]);
    px(ctx, 16, 15, st[4]);
  } else if (name === 'ruins_floor') {
    const rs = PALETTE.ruinsStone;
    const m = PALETTE.ruinMoss;
    rect(ctx, 0, 0, 32, 32, rs[4]);
    rect(ctx, 1, 1, 14, 14, rs[2]);
    rect(ctx, 17, 1, 14, 14, rs[3]);
    rect(ctx, 1, 17, 14, 14, rs[3]);
    rect(ctx, 17, 17, 14, 14, rs[2]);
    hline(ctx, 1, 1, 14, rs[1]);
    hline(ctx, 17, 17, 14, rs[1]);
    // Ancient cracks & moss
    px(ctx, 6, 8, rs[4]);
    px(ctx, 7, 9, rs[4]);
    rect(ctx, 19 + v, 4, 4, 3, m[2]);
    px(ctx, 20 + v, 4, m[0]);
    px(ctx, 4, 24, m[1]);
  } else if (name === 'wall_ruins' || name === 'ruin_wall') {
    const rs = PALETTE.ruinsStone;
    const m = PALETTE.ruinMoss;
    rect(ctx, 0, 0, 32, 32, rs[4]);
    rect(ctx, 0, 0, 32, 7, rs[1]);
    hline(ctx, 0, 0, 32, rs[0]);
    rect(ctx, 1, 8, 14, 10, rs[2]);
    rect(ctx, 17, 8, 14, 10, rs[3]);
    rect(ctx, 1, 20, 20, 11, rs[3]);
    rect(ctx, 23, 20, 8, 11, rs[2]);
    rect(ctx, 2, 7, 6, 4, m[2]);
    px(ctx, 3, 8, m[0]);
    rect(ctx, 21, 24, 5, 4, m[2]);
    // Embedded glowing sconce
    rect(ctx, 14, 15, 4, 6, PALETTE.slate[4]);
    rect(ctx, 14, 11, 4, 4, PALETTE.fire[2]);
    rect(ctx, 15, 11, 2, 3, PALETTE.fire[0]);
  } else if (name === 'sanctum_floor') {
    const ss = PALETTE.sanctumStone;
    const ab = PALETTE.abyss;
    rect(ctx, 0, 0, 32, 32, ss[3]);
    rect(ctx, 1, 1, 30, 30, ss[2]);
    outlineRect(ctx, 2, 2, 28, 28, ss[4]);
    outlineRect(ctx, 5, 5, 22, 22, PALETTE.purple[3]);
    px(ctx, 5, 5, ab[1]);
    px(ctx, 26, 5, ab[1]);
    px(ctx, 5, 26, ab[1]);
    px(ctx, 26, 26, ab[1]);
    rect(ctx, 14, 14, 4, 4, PALETTE.purple[2]);
    px(ctx, 15, 15, ab[0]);
  } else if (name === 'wall_sanctum') {
    const ss = PALETTE.sanctumStone;
    const ab = PALETTE.abyss;
    rect(ctx, 0, 0, 32, 32, ss[4]);
    rect(ctx, 0, 0, 32, 8, ss[1]);
    hline(ctx, 0, 0, 32, ss[0]);
    rect(ctx, 2, 10, 12, 18, ss[2]);
    rect(ctx, 18, 10, 12, 18, ss[2]);
    // Glowing crimson stigma rune strip
    hline(ctx, 3, 14, 26, ab[3]);
    rect(ctx, 14, 12, 4, 8, ab[2]);
    px(ctx, 15, 15, ab[0]);
    hline(ctx, 0, 30, 32, ss[4]);
  } else if (name === 'abyss_chasm') {
    const ab = PALETTE.abyss;
    const sl = PALETTE.slate;
    rect(ctx, 0, 0, 32, 32, sl[4]);
    rect(ctx, 2, 2, 28, 28, '#080410');
    const riftColor = f === 0 ? ab[2] : f === 1 ? ab[1] : ab[0];
    hline(ctx, 4, 8 + f, 10, ab[3]);
    hline(ctx, 7, 9 + f, 5, riftColor);
    hline(ctx, 16, 21 - f, 11, ab[3]);
    hline(ctx, 19, 20 - f, 6, riftColor);
    px(ctx, 12, 15, ab[1]);
    px(ctx, 24, 11, riftColor);
  } else if (name === 'void') {
    rect(ctx, 0, 0, 32, 32, '#0a0b14');
  } else {
    drawGrassBase(ctx, v);
  }

  return surf;
}

/**
 * Returns a cached 32x32 ground tile surface for numeric (0..13) or string tile IDs.
 */
function getTileSurface(tileId, animFrame = 0, variant = 0) {
  syncCacheEpoch();
  const name = normalizeTileName(tileId);
  const isAnim = name === 'water' || name === 'abyss_chasm';
  const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
  const v = isAnim ? 0 : (((Math.floor(variant) || 0) % 4) + 4) % 4;
  const key = `${name}:${f}:${v}`;
  if (tileCache.has(key)) {
    return tileCache.get(key);
  }
  const surf = drawTileSurface(name, f, v);
  tileCache.set(key, surf);
  return surf;
}

// ---------- Decor & Overhead Painters ----------

function drawDecorSurface(decorId, frame) {
  const isCanopy = decorId === 'tree_canopy' || decorId === 'pine_canopy';
  const isFountain = decorId === 'fountain';
  const w = isCanopy ? 56 : isFountain ? 48 : 32;
  const h = isCanopy ? 48 : isFountain ? 48 : 32;
  const surf = createSurface(w, h);
  const ctx = surf.getContext('2d');
  const f = ((frame % 3) + 3) % 3;

  if (decorId === 'tree_trunk') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 10, 3, PALETTE.shadow);
    rect(ctx, 10, 0, 12, 27, wd[4]);
    rect(ctx, 11, 0, 10, 26, wd[2]);
    vline(ctx, 12, 0, 25, wd[1]);
    vline(ctx, 19, 0, 26, wd[3]);
    rect(ctx, 7, 23, 5, 5, wd[3]);
    rect(ctx, 20, 23, 5, 5, wd[3]);
    px(ctx, 9, 23, PALETTE.ruinMoss[1]);
    px(ctx, 22, 24, PALETTE.ruinMoss[1]);
  } else if (decorId === 'tree_canopy') {
    const lf = PALETTE.leaf;
    // 56x48 lush 6-tone overlapping leaf clusters with deep underside shadow
    ellipseFill(ctx, 28, 28, 25, 17, lf[4]);
    ellipseFill(ctx, 16, 28, 13, 12, lf[4]);
    ellipseFill(ctx, 40, 28, 13, 12, lf[4]);
    ellipseFill(ctx, 28, 23, 23, 15, lf[3]);
    ellipseFill(ctx, 15, 22, 11, 10, lf[2]);
    ellipseFill(ctx, 41, 22, 11, 10, lf[2]);
    ellipseFill(ctx, 28, 17, 17, 12, lf[2]);
    ellipseFill(ctx, 20, 14, 10, 8, lf[1]);
    ellipseFill(ctx, 36, 15, 9, 7, lf[1]);
    ellipseFill(ctx, 27, 9, 10, 6, lf[0]);
    ellipseFill(ctx, 17, 11, 5, 3, lf[0]);
    px(ctx, 24, 7, '#e2ffa0');
    px(ctx, 34, 10, lf[0]);
    px(ctx, 14, 17, lf[0]);
    px(ctx, 41, 18, lf[1]);
  } else if (decorId === 'pine_trunk') {
    const wd = PALETTE.wood;
    const pn = PALETTE.pine;
    ellipseFill(ctx, 16, 28, 9, 3, PALETTE.shadow);
    rect(ctx, 12, 6, 8, 22, wd[4]);
    rect(ctx, 13, 6, 6, 21, wd[3]);
    vline(ctx, 14, 6, 21, wd[2]);
    ellipseFill(ctx, 16, 8, 12, 6, pn[4]);
    ellipseFill(ctx, 16, 7, 10, 5, pn[2]);
  } else if (decorId === 'pine_canopy') {
    const pn = PALETTE.pine;
    for (let y = 3; y < 44; y += 1) {
      const tier = y % 13;
      const half = Math.min(25, Math.floor(y * 0.45 + tier * 0.75));
      hline(ctx, 28 - half, y, half * 2, pn[4]);
      if (half > 2) {
        hline(ctx, 28 - half + 1, y, half * 2 - 2, y < 18 ? pn[1] : pn[2]);
        hline(ctx, 28 - half + 2, y, Math.max(1, half - 2), pn[0]);
      }
    }
  } else if (decorId === 'house_wall') {
    drawWoodHalfTimberWall(ctx, 0);
  } else if (decorId === 'house_door') {
    const wd = PALETTE.wood;
    rect(ctx, 0, 0, 32, 32, PALETTE.ivory[1]);
    rect(ctx, 0, 28, 32, 4, PALETTE.stone[3]);
    rect(ctx, 6, 6, 20, 25, wd[4]);
    rect(ctx, 8, 8, 16, 23, wd[2]);
    vline(ctx, 12, 8, 22, wd[3]);
    vline(ctx, 16, 8, 22, wd[3]);
    vline(ctx, 20, 8, 22, wd[3]);
    rect(ctx, 20, 18, 2, 3, PALETTE.gold[0]);
    hline(ctx, 7, 30, 18, PALETTE.stone[1]);
  } else if (decorId === 'house_window') {
    drawWoodHalfTimberWall(ctx, 1);
  } else if (decorId === 'roof_red' || decorId === 'roof_blue' || decorId === 'roof_gold') {
    const rf =
      decorId === 'roof_red'
        ? PALETTE.roofRed
        : decorId === 'roof_blue'
          ? PALETTE.roofBlue
          : PALETTE.roofGold;
    rect(ctx, 0, 0, 32, 32, rf[3]);
    for (let y = 0; y < 32; y += 6) {
      hline(ctx, 0, y, 32, rf[4]);
      rect(ctx, 0, y + 1, 32, 4, rf[2]);
      hline(ctx, 0, y + 1, 32, rf[0]);
      hline(ctx, 0, y + 2, 32, rf[1]);
      for (let x = (y % 12 === 0 ? 0 : 4); x < 32; x += 8) {
        vline(ctx, x, y + 1, 4, rf[4]);
      }
    }
    hline(ctx, 0, 31, 32, rf[4]);
  } else if (decorId === 'cathedral_wall') {
    const iv = PALETTE.ivory;
    rect(ctx, 0, 0, 32, 32, iv[2]);
    rect(ctx, 0, 0, 32, 4, PALETTE.gold[2]);
    hline(ctx, 0, 1, 32, PALETTE.gold[0]);
    for (let x = 4; x < 30; x += 8) {
      rect(ctx, x, 5, 4, 24, iv[1]);
      vline(ctx, x, 5, 24, iv[0]);
      vline(ctx, x + 3, 5, 24, iv[3]);
    }
    rect(ctx, 0, 28, 32, 4, iv[3]);
  } else if (decorId === 'cathedral_glass') {
    rect(ctx, 0, 0, 32, 32, PALETTE.ivory[2]);
    rect(ctx, 5, 3, 22, 26, PALETTE.navy[4]);
    rect(ctx, 7, 5, 18, 22, PALETTE.water[2]);
    rect(ctx, 13, 6, 6, 20, PALETTE.gold[1]);
    rect(ctx, 8, 12, 16, 5, PALETTE.crimson[1]);
    circleFill(ctx, 16, 14, 4, PALETTE.gold[0]);
    px(ctx, 16, 14, '#ffffff');
  } else if (decorId === 'fountain') {
    const st = PALETTE.stone;
    const wt = PALETTE.water;
    // 48x48 tiered marble fountain with animated water arcs
    ellipseFill(ctx, 24, 30, 22, 16, PALETTE.shadow);
    ellipseFill(ctx, 24, 27, 21, 15, st[4]);
    ellipseFill(ctx, 24, 26, 20, 14, st[1]);
    ellipseFill(ctx, 24, 25, 18, 12, st[0]);
    ellipseFill(ctx, 24, 26, 16, 10, wt[3]);
    ellipseFill(ctx, 24, 25, 14, 8, wt[2]);
    // Animated water ripples in pool
    hline(ctx, 13 + f, 28, 7, wt[1]);
    hline(ctx, 27 - f, 30, 8, wt[1]);
    // Central carved pedestal & upper tier
    rect(ctx, 20, 13, 8, 15, st[4]);
    rect(ctx, 21, 13, 6, 14, st[1]);
    vline(ctx, 22, 13, 13, st[0]);
    ellipseFill(ctx, 24, 15, 9, 4, st[4]);
    ellipseFill(ctx, 24, 14, 8, 3, st[0]);
    ellipseFill(ctx, 24, 14, 5, 2, wt[1]);
    // Central spout & arcing water jets
    rect(ctx, 22, 8, 4, 6, st[2]);
    px(ctx, 23, 4 + (f % 2), '#ffffff');
    px(ctx, 24, 3 + (f % 2), wt[0]);
    px(ctx, 19, 7 + f, wt[0]);
    px(ctx, 28, 7 + f, wt[0]);
    px(ctx, 16, 11 + ((f + 1) % 3), '#ffffff');
    px(ctx, 31, 11 + ((f + 1) % 3), '#ffffff');
    px(ctx, 14, 20 + f, wt[0]);
    px(ctx, 33, 20 + f, wt[0]);
  } else if (decorId === 'torch_wall') {
    rect(ctx, 0, 0, 32, 32, PALETTE.stone[3]);
    rect(ctx, 13, 15, 6, 10, PALETTE.slate[4]);
    rect(ctx, 12, 13, 8, 3, PALETTE.slate[2]);
    const hShift = f === 1 ? -1 : f === 2 ? 1 : 0;
    circleFill(ctx, 16, 10, 4, PALETTE.fire[2]);
    circleFill(ctx, 16 + hShift, 9, 2, PALETTE.fire[1]);
    px(ctx, 16 + hShift, 8, PALETTE.fire[0]);
  } else if (decorId === 'signpost' || decorId === 'sign') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 7, 2, PALETTE.shadow);
    rect(ctx, 14, 12, 4, 16, wd[4]);
    rect(ctx, 15, 12, 2, 15, wd[2]);
    rect(ctx, 5, 6, 22, 11, wd[4]);
    rect(ctx, 6, 7, 20, 9, wd[1]);
    hline(ctx, 6, 7, 20, wd[0]);
    hline(ctx, 8, 10, 14, wd[3]);
    hline(ctx, 8, 13, 10, wd[3]);
  } else if (decorId === 'bush') {
    const lf = PALETTE.leaf;
    ellipseFill(ctx, 16, 26, 12, 4, PALETTE.shadow);
    ellipseFill(ctx, 16, 18, 12, 9, lf[4]);
    ellipseFill(ctx, 16, 17, 11, 8, lf[2]);
    ellipseFill(ctx, 12, 14, 6, 5, lf[1]);
    ellipseFill(ctx, 20, 15, 5, 4, lf[1]);
    px(ctx, 11, 12, lf[0]);
    px(ctx, 19, 13, lf[0]);
    px(ctx, 22, 18, PALETTE.crimson[0]);
  } else if (decorId === 'rock') {
    const st = PALETTE.stone;
    ellipseFill(ctx, 16, 27, 12, 4, PALETTE.shadow);
    ellipseFill(ctx, 16, 19, 11, 8, st[4]);
    ellipseFill(ctx, 15, 18, 10, 7, st[2]);
    ellipseFill(ctx, 13, 15, 6, 4, st[1]);
    hline(ctx, 10, 13, 5, st[0]);
    px(ctx, 20, 22, PALETTE.ruinMoss[2]);
  } else if (decorId === 'pillar' || decorId === 'pillar_base') {
    const st = PALETTE.stone;
    ellipseFill(ctx, 16, 28, 11, 3, PALETTE.shadow);
    rect(ctx, 6, 22, 20, 9, st[4]);
    rect(ctx, 7, 23, 18, 7, st[2]);
    hline(ctx, 7, 23, 18, st[0]);
    rect(ctx, 9, 0, 14, 23, st[4]);
    rect(ctx, 10, 0, 12, 23, st[2]);
    vline(ctx, 12, 0, 23, st[0]);
    vline(ctx, 19, 0, 23, st[3]);
  } else if (decorId === 'pillar_top') {
    const st = PALETTE.stone;
    rect(ctx, 4, 2, 24, 10, st[4]);
    rect(ctx, 5, 3, 22, 8, st[1]);
    hline(ctx, 5, 3, 22, st[0]);
    rect(ctx, 9, 12, 14, 20, st[4]);
    rect(ctx, 10, 12, 12, 20, st[2]);
    vline(ctx, 12, 12, 20, st[0]);
  } else if (decorId === 'altar') {
    const sl = PALETTE.slate;
    ellipseFill(ctx, 16, 28, 13, 3, PALETTE.shadow);
    rect(ctx, 3, 10, 26, 18, sl[4]);
    rect(ctx, 4, 11, 24, 16, sl[2]);
    hline(ctx, 4, 11, 24, sl[0]);
    rect(ctx, 11, 13, 10, 14, PALETTE.crimson[2]);
    hline(ctx, 12, 13, 8, PALETTE.gold[1]);
    circleFill(ctx, 16, 19, 2, PALETTE.abyss[0]);
  } else if (decorId === 'barrier_seal') {
    const ab = PALETTE.abyss;
    rect(ctx, 0, 0, 32, 32, hexToRgba(ab[3], 0.48));
    outlineRect(ctx, 2, 2, 28, 28, ab[1]);
    circleFill(ctx, 16, 16, 7 + (f % 2), hexToRgba(ab[1], 0.55));
    circleFill(ctx, 16, 16, 4, ab[0]);
    px(ctx, 16, 16, '#ffffff');
  } else if (decorId === 'gate_closed') {
    const st = PALETTE.stone;
    rect(ctx, 0, 0, 32, 32, st[4]);
    rect(ctx, 2, 2, 28, 4, st[2]);
    hline(ctx, 2, 2, 28, st[0]);
    for (let x = 4; x < 30; x += 6) {
      rect(ctx, x, 6, 3, 25, st[3]);
      vline(ctx, x, 6, 25, st[1]);
    }
    hline(ctx, 2, 14, 28, st[2]);
    hline(ctx, 2, 24, 28, st[2]);
    rect(ctx, 13, 13, 6, 5, PALETTE.gold[2]);
    px(ctx, 15, 15, PALETTE.crimson[1]);
  } else if (decorId === 'gate_open') {
    const st = PALETTE.stone;
    // Open iron gate posts flanking carpet
    rect(ctx, 0, 0, 6, 32, st[4]);
    rect(ctx, 1, 1, 4, 30, st[2]);
    rect(ctx, 26, 0, 6, 32, st[4]);
    rect(ctx, 27, 1, 4, 30, st[2]);
    hline(ctx, 0, 0, 32, st[3]);
  } else if (decorId === 'vine_barrier') {
    const lf = PALETTE.leaf;
    const ab = PALETTE.abyss;
    ellipseFill(ctx, 16, 16, 14, 11, lf[4]);
    for (let i = 0; i < 6; i += 1) {
      hline(ctx, 3, 6 + i * 4, 26, lf[2]);
      hline(ctx, 4, 5 + i * 4, 24, lf[1]);
    }
    px(ctx, 9, 10, ab[1]);
    px(ctx, 21, 16, ab[1]);
    px(ctx, 14, 22, ab[0]);
  } else if (decorId === 'vine_bridge') {
    const em = PALETTE.emerald;
    hline(ctx, 0, 4, 32, em[0]);
    hline(ctx, 0, 27, 32, em[0]);
    for (let x = 2; x < 30; x += 6) {
      px(ctx, x, 6, PALETTE.heal[0]);
      px(ctx, x + 2, 25, PALETTE.heal[0]);
    }
  } else if (decorId === 'fence' || decorId === 'wooden_fence') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 13, 2, PALETTE.shadow);
    rect(ctx, 0, 12, 32, 4, wd[4]);
    rect(ctx, 0, 13, 32, 2, wd[1]);
    rect(ctx, 0, 20, 32, 4, wd[4]);
    rect(ctx, 0, 21, 32, 2, wd[2]);
    // Carved balustrade posts
    rect(ctx, 3, 5, 5, 24, wd[4]);
    rect(ctx, 4, 6, 3, 22, wd[1]);
    px(ctx, 5, 5, wd[0]);
    rect(ctx, 24, 5, 5, 24, wd[4]);
    rect(ctx, 25, 6, 3, 22, wd[1]);
    px(ctx, 26, 5, wd[0]);
  } else if (decorId === 'barrel') {
    const wd = PALETTE.wood;
    const st = PALETTE.steel;
    ellipseFill(ctx, 16, 28, 10, 3, PALETTE.shadow);
    // Curved oak staves
    ellipseFill(ctx, 16, 17, 10, 12, wd[4]);
    ellipseFill(ctx, 16, 17, 9, 11, wd[2]);
    rect(ctx, 11, 7, 4, 20, wd[1]);
    vline(ctx, 12, 8, 18, wd[0]);
    vline(ctx, 16, 7, 20, wd[3]);
    vline(ctx, 20, 8, 18, wd[3]);
    // Barrel lid
    ellipseFill(ctx, 16, 9, 7, 3, wd[1]);
    ellipseFill(ctx, 16, 9, 5, 2, wd[0]);
    // Iron hoops
    hline(ctx, 7, 13, 18, st[4]);
    hline(ctx, 7, 14, 18, st[2]);
    hline(ctx, 7, 22, 18, st[4]);
    hline(ctx, 7, 23, 18, st[2]);
  } else if (decorId === 'crate') {
    const wd = PALETTE.wood;
    ellipseFill(ctx, 16, 28, 11, 3, PALETTE.shadow);
    rect(ctx, 5, 7, 22, 21, wd[4]);
    rect(ctx, 6, 8, 20, 19, wd[2]);
    hline(ctx, 6, 8, 20, wd[0]);
    outlineRect(ctx, 8, 10, 16, 15, wd[3]);
    for (let i = 0; i < 12; i += 1) {
      px(ctx, 9 + i, 11 + i, wd[1]);
      px(ctx, 10 + i, 11 + i, wd[3]);
    }
    px(ctx, 7, 9, PALETTE.steel[1]);
    px(ctx, 24, 9, PALETTE.steel[1]);
  } else if (decorId === 'shop_counter') {
    const wd = PALETTE.wood;
    const iv = PALETTE.ivory;
    ellipseFill(ctx, 16, 28, 15, 3, PALETTE.shadow);
    rect(ctx, 1, 9, 30, 19, wd[4]);
    rect(ctx, 2, 10, 28, 5, wd[0]); // Countertop highlight
    rect(ctx, 2, 15, 28, 12, wd[2]);
    // Cloth runner & open merchant ledger book + ink bottle
    rect(ctx, 6, 10, 9, 6, iv[0]);
    hline(ctx, 7, 12, 3, PALETTE.slate[3]);
    hline(ctx, 11, 12, 3, PALETTE.slate[3]);
    rect(ctx, 20, 7, 5, 6, PALETTE.slime[2]);
    px(ctx, 22, 6, PALETTE.gold[0]);
  } else if (decorId === 'flower_planter') {
    const st = PALETTE.stone;
    const lf = PALETTE.leaf;
    ellipseFill(ctx, 16, 27, 13, 3, PALETTE.shadow);
    rect(ctx, 3, 16, 26, 12, st[4]);
    rect(ctx, 4, 17, 24, 10, st[2]);
    hline(ctx, 4, 17, 24, st[0]);
    hline(ctx, 4, 26, 24, st[3]);
    rect(ctx, 5, 19, 22, 3, PALETTE.dirt[4]);
    ellipseFill(ctx, 16, 14, 11, 7, lf[4]);
    ellipseFill(ctx, 11, 14, 6, 5, lf[3]);
    ellipseFill(ctx, 21, 14, 6, 5, lf[3]);
    ellipseFill(ctx, 16, 12, 8, 5, lf[2]);
    ellipseFill(ctx, 13, 10, 4, 3, lf[1]);
    ellipseFill(ctx, 19, 11, 4, 3, lf[1]);
    px(ctx, 13, 9, lf[0]);
    px(ctx, 20, 10, lf[0]);
    for (const [fx, fy, col] of [[9, 13, PALETTE.crimson[0]], [16, 10, PALETTE.gold[0]], [23, 13, PALETTE.ice[1]]]) {
      px(ctx, fx, fy, col);
      px(ctx, fx + 1, fy, col);
      px(ctx, fx, fy - 1, '#ffffff');
    }
  } else if (decorId === 'lamp') {
    const st = PALETTE.slate;
    const gd = PALETTE.gold;
    ellipseFill(ctx, 16, 29, 7, 2, PALETTE.shadow);
    rect(ctx, 12, 24, 8, 5, PALETTE.stone[3]);
    rect(ctx, 15, 11, 2, 14, st[3]);
    rect(ctx, 12, 4, 8, 8, st[4]);
    rect(ctx, 13, 5, 6, 6, gd[1]);
    rect(ctx, 14, 6, 4, 4, gd[0]);
    px(ctx, 15, 7, '#ffffff');
    hline(ctx, 11, 3, 10, st[2]);
  } else if (decorId === 'statue') {
    const iv = PALETTE.ivory;
    const st = PALETTE.stone;
    ellipseFill(ctx, 16, 28, 11, 3, PALETTE.shadow);
    rect(ctx, 6, 21, 20, 8, st[4]);
    rect(ctx, 7, 22, 18, 6, st[1]);
    hline(ctx, 8, 23, 16, PALETTE.gold[1]);
    // Wings & sculpted robe
    rect(ctx, 7, 8, 5, 10, iv[2]);
    rect(ctx, 20, 8, 5, 10, iv[2]);
    rect(ctx, 12, 9, 8, 13, iv[0]);
    circleFill(ctx, 16, 6, 3, iv[0]);
    px(ctx, 16, 2, PALETTE.gold[0]);
  } else if (decorId === 'brazier') {
    const gd = PALETTE.gold;
    const fr = PALETTE.fire;
    ellipseFill(ctx, 16, 28, 10, 3, PALETTE.shadow);
    rect(ctx, 9, 21, 3, 7, PALETTE.slate[4]);
    rect(ctx, 20, 21, 3, 7, PALETTE.slate[4]);
    rect(ctx, 7, 15, 18, 7, gd[4]);
    rect(ctx, 8, 16, 16, 5, gd[2]);
    hline(ctx, 8, 16, 16, gd[0]);
    const shift = f === 1 ? -1 : f === 2 ? 1 : 0;
    circleFill(ctx, 16, 12, 5, fr[2]);
    circleFill(ctx, 16 + shift, 10, 3, fr[1]);
    px(ctx, 16 + shift, 7, fr[0]);
    px(ctx, 13 - shift, 6, fr[0]);
  } else if (decorId === 'stairs_up' || decorId === 'stairs_down') {
    const st = PALETTE.stone;
    const up = decorId === 'stairs_up';
    rect(ctx, 0, 0, 32, 32, st[4]);
    for (let step = 0; step < 5; step += 1) {
      const y = step * 6 + 1;
      const shadeIdx = up ? Math.min(3, step) : Math.max(0, 3 - step);
      rect(ctx, 2, y, 28, 5, st[shadeIdx]);
      hline(ctx, 2, y, 28, up ? st[0] : st[2]);
    }
  } else {
    // Safety net (should never be reached for any KNOWN_DECOR_IDS)
    rect(ctx, 4, 4, 24, 24, PALETTE.stone[2]);
    outlineRect(ctx, 4, 4, 24, 24, PALETTE.stone[4]);
  }

  return surf;
}

/**
 * Returns a cached decor or overhead surface for any decorId.
 */
function getOverheadSurface(decorId, animFrame = 0) {
  syncCacheEpoch();
  const id = KNOWN_DECOR_SET.has(decorId) ? decorId : '__fallback__';
  const isAnim = id === 'torch_wall' || id === 'fountain' || id === 'barrier_seal' || id === 'brazier';
  const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
  const key = `${id}:${f}`;
  if (decorCache.has(key)) {
    return decorCache.get(key);
  }
  const surf = drawDecorSurface(id, f);
  decorCache.set(key, surf);
  return surf;
}

__exports.TILE_NAMES = TILE_NAMES;
__exports.KNOWN_GROUND_IDS = KNOWN_GROUND_IDS;
__exports.KNOWN_DECOR_IDS = KNOWN_DECOR_IDS;
__exports.DECOR_IDS = DECOR_IDS;
__exports.OVERHEAD_ONLY_IDS = OVERHEAD_ONLY_IDS;
__exports.normalizeTileName = normalizeTileName;
__exports.getTileSurface = getTileSurface;
__exports.getOverheadSurface = getOverheadSurface;

  });

  // --- src/gfx/particles.mjs ---
  __define('src/gfx/particles.mjs', function(__require, __exports) {
const {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  DISPLAY_WIDTH,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
} = __require('src/core/constants.mjs');
const { PALETTE, hexToRgba } = __require('src/gfx/palette.mjs');
const { safeNum, safeInt } = __require('src/gfx/surface.mjs');

const MAX_AMBIENT = 48;

class ParticleSystem {
  constructor() {
    this.particles = [];
    this.slashes = [];
    this.arrows = [];
    this.rings = [];
    this.bolts = [];
    this.floatingTexts = [];
    this.banners = [];
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this._seed = 1337;
  }

  _rand() {
    this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  clear() {
    this.particles.length = 0;
    this.slashes.length = 0;
    this.arrows.length = 0;
    this.rings.length = 0;
    this.bolts.length = 0;
    this.floatingTexts.length = 0;
    this.banners.length = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
  }

  /**
   * Spawns ambient leaves (woods) or glowing embers (ruins/sanctum) within viewport bounds.
   */
  spawnAmbient(kind = 'leaves', camX = 0, camY = 0, viewW = VIRTUAL_WIDTH, viewH = VIRTUAL_HEIGHT) {
    const cx = safeNum(camX, 0);
    const cy = safeNum(camY, 0);
    const vw = Math.max(160, safeNum(viewW, VIRTUAL_WIDTH));
    const vh = Math.max(120, safeNum(viewH, VIRTUAL_HEIGHT));
    const ambientCount = this.particles.reduce((acc, p) => acc + (p.ambient ? 1 : 0), 0);
    if (ambientCount >= MAX_AMBIENT) return;

    if (kind === 'embers') {
      const ramp = PALETTE.fire;
      this.particles.push({
        ambient: true,
        kind: 'embers',
        x: cx + this._rand() * vw,
        y: cy + vh * (0.4 + this._rand() * 0.65),
        vx: (this._rand() - 0.5) * 14,
        vy: -(16 + this._rand() * 24),
        size: this._rand() > 0.65 ? 2 : 1,
        life: 0,
        maxLife: 1.6 + this._rand() * 1.4,
        phase: this._rand() * Math.PI * 2,
        color: this._rand() > 0.5 ? ramp[1] : ramp[2],
        glow: ramp[0],
      });
    } else {
      const cols = [PALETTE.leaf[0], PALETTE.leaf[1], PALETTE.gold[1]];
      this.particles.push({
        ambient: true,
        kind: 'leaves',
        x: cx + this._rand() * (vw + 60),
        y: cy - 8 + this._rand() * 40,
        vx: -(12 + this._rand() * 18),
        vy: 14 + this._rand() * 18,
        size: 2,
        life: 0,
        maxLife: 3.2 + this._rand() * 2.0,
        phase: this._rand() * Math.PI * 2,
        color: cols[Math.floor(this._rand() * cols.length)],
        glow: PALETTE.leaf[0],
      });
    }
  }

  /**
   * Spawns a crisp diagonal blade slash arc + metallic hit sparks at (vx, vy).
   */
  spawnSlash(vx, vy, color = '#ffffff') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    const col = color || '#ffffff';

    this.slashes.push({
      x,
      y,
      color: col,
      angle: this._rand() > 0.5 ? 1 : -1,
      life: 0,
      maxLife: 0.30,
    });

    for (let i = 0; i < 12; i += 1) {
      const ang = (Math.PI * 2 * i) / 12 + this._rand() * 0.4;
      const spd = 48 + this._rand() * 82;
      this.particles.push({
        ambient: false,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: i % 3 === 0 ? 2 : 1,
        life: 0,
        maxLife: 0.25 + this._rand() * 0.22,
        phase: 0,
        color: i % 2 === 0 ? '#ffffff' : col,
        gravity: 95,
      });
    }
  }

  /**
   * Spawns pixel dust puffs behind footsteps or dash takeoffs.
   */
  spawnDust(vx, vy, count = 4, color = '#d6c29f') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        ambient: false,
        x: x + (this._rand() - 0.5) * 10,
        y: y + (this._rand() - 0.5) * 4,
        vx: (this._rand() - 0.5) * 26,
        vy: -(8 + this._rand() * 14),
        size: i % 2 === 0 ? 3 : 2,
        life: 0,
        maxLife: 0.26 + this._rand() * 0.14,
        phase: 0,
        color: i === 0 ? '#efe3cb' : color,
        gravity: -8,
      });
    }
  }

  /**
   * Spawns a luminous elemental casting ring under a unit's feet.
   */
  spawnCastCircle(vx, vy, element = 'holy') {
    const key = element in PALETTE ? element : 'holy';
    const ramp = PALETTE[key] || PALETTE.holy;
    this.rings.push({
      x: safeNum(vx, 0),
      y: safeNum(vy, 0),
      element: key,
      colorOuter: ramp[2],
      colorInner: ramp[0],
      maxRadius: 19,
      life: 0,
      maxLife: 0.34,
    });
    for (let i = 0; i < 8; i += 1) {
      this.particles.push({
        ambient: false,
        x: safeNum(vx, 0) + (this._rand() - 0.5) * 20,
        y: safeNum(vy, 0) + 2,
        vx: (this._rand() - 0.5) * 10,
        vy: -(24 + this._rand() * 26),
        size: 2,
        life: 0,
        maxLife: 0.32 + this._rand() * 0.16,
        phase: 0,
        color: ramp[i % 2],
        gravity: 0,
      });
    }
  }

  _gridToPixel(col, row, yRatio = 0.56) {
    return {
      x: BATTLE_ORIGIN_X + (safeNum(col, 0) + 0.5) * BATTLE_CELL_W,
      y: BATTLE_ORIGIN_Y + (safeNum(row, 0) + yRatio) * BATTLE_CELL_H,
    };
  }

  /**
   * Translates high-level BattleEngine VFX IDs and grid coordinates into crisp pixel-art effects.
   */
  spawnBattleVfx(vfxId, col, row, opts = {}) {
    const id = String(vfxId || 'hit');
    const center = this._gridToPixel(col, row, 0.54);
    const feet = this._gridToPixel(col, row, 0.85);

    if (id === 'walk_dust' || id === 'dash_dust') {
      this.spawnDust(feet.x, feet.y, id === 'dash_dust' ? 6 : 3);
      return;
    }

    if (id === 'cast_circle') {
      this.spawnCastCircle(feet.x, feet.y, opts.element || 'holy');
      return;
    }

    if (id === 'arrow_fly') {
      const from = this._gridToPixel(opts.fromCol ?? col, opts.fromRow ?? row, 0.5);
      const duration = Math.max(0.12, Math.min(0.32, safeNum(opts.duration, 0.2)));
      const dist = Math.hypot(center.x - from.x, center.y - from.y);
      const arrowLife = Math.max(0.10, duration);
      this.arrows.push({
        x1: from.x,
        y1: from.y,
        x2: center.x,
        y2: center.y,
        life: 0,
        maxLife: dist > 1 ? arrowLife : 0.14,
        bursted: false,
      });
      return;
    }

    if (id === 'slash' || id === 'hit' || id === 'claw') {
      this.spawnSlash(center.x, center.y, id === 'claw' ? PALETTE.crimson[0] : '#ffffff');
      if (opts.isCrit) this.triggerShake(3.5, 0.22);
    } else if (id === 'slash_red' || id === 'fire_slash') {
      this.spawnSlash(center.x, center.y, PALETTE.crimson[1]);
      this.spawnSlash(center.x, center.y, PALETTE.fire[1]);
      if (id === 'fire_slash') this.spawnMagic(center.x, center.y, 'fire');
      this.triggerShake(3, 0.2);
    } else if (id === 'slash_cyan') {
      this.spawnSlash(center.x, center.y, PALETTE.ice[1]);
      this.spawnSlash(center.x, center.y, PALETTE.ice[0]);
      this.triggerShake(3, 0.2);
    } else if (id === 'stone_slam' || id === 'slime_splash') {
      this.spawnMagic(center.x, center.y, id === 'slime_splash' ? 'ice' : 'fire');
      this.spawnDust(feet.x, feet.y, 7);
      this.triggerShake(3, 0.22);
    } else if (id.startsWith('arrow_')) {
      const colAccent = id === 'arrow_venom' ? PALETTE.dark[1] : id === 'arrow_heavy' ? PALETTE.gold[0] : PALETTE.emerald[0];
      this.spawnSlash(center.x, center.y, colAccent);
      if (id === 'arrow_venom') this.spawnMagic(center.x, center.y, 'dark');
    } else if (id.includes('fire') || id === 'meteor_flare') {
      this.spawnMagic(center.x, center.y, 'fire');
      if (id === 'meteor_flare' || id === 'fire_burst') this.triggerShake(4.5, 0.28);
    } else if (id.includes('ice')) {
      this.spawnMagic(center.x, center.y, 'ice');
    } else if (id.includes('thunder') || id === 'lightning') {
      this.spawnMagic(center.x, center.y, 'lightning');
      this.triggerShake(3.5, 0.22);
    } else if (id.includes('holy') || id.includes('shield') || id === 'buff_gold') {
      this.spawnMagic(center.x, center.y, 'holy');
    } else if (id.includes('dark') || id === 'buff_arcane') {
      this.spawnMagic(center.x, center.y, 'dark');
    } else if (id.includes('heal') || id === 'roots' || id === 'buff_emerald') {
      this.spawnMagic(center.x, center.y, 'heal');
    } else if (id.includes('buff_crimson')) {
      this.spawnMagic(center.x, center.y, 'fire');
    } else if (id.startsWith('scraft_')) {
      const elem = id === 'scraft_holy' ? 'holy'
        : id === 'scraft_wind' ? 'heal'
        : id === 'scraft_astral' ? 'lightning'
        : id === 'scraft_abyss' ? 'dark'
        : 'fire';
      this.spawnSlash(center.x, center.y, '#ffe875');
      this.spawnSlash(center.x, center.y, PALETTE[elem === 'heal' ? 'emerald' : elem][0]);
      this.spawnMagic(center.x, center.y, elem);
      this.triggerShake(5.5, 0.34);
    } else {
      this.spawnSlash(center.x, center.y, '#ffffff');
    }
  }

  emit(vfxId, col, row, opts = {}) {
    this.spawnBattleVfx(vfxId, col, row, opts);
  }

  spawn(vfxId, col, row, opts = {}) {
    this.spawnBattleVfx(vfxId, col, row, opts);
  }

  /**
   * Spawns an animated feathered arrow from (x1, y1) to (x2, y2).
   */
  spawnArrow(x1, y1, x2, y2) {
    const sx = safeNum(x1, 0);
    const sy = safeNum(y1, 0);
    const ex = safeNum(x2, sx);
    const ey = safeNum(y2, sy);
    const dist = Math.hypot(ex - sx, ey - sy);
    const duration = Math.max(0.16, Math.min(0.45, dist / 650));

    this.arrows.push({
      x1: sx,
      y1: sy,
      x2: ex,
      y2: ey,
      life: 0,
      maxLife: duration,
      bursted: false,
    });
  }

  /**
   * Spawns element-specific pixel magic bursts ('fire'|'ice'|'lightning'|'holy'|'dark'|'heal').
   */
  spawnMagic(vx, vy, element = 'fire') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    const key = element in PALETTE ? element : 'fire';
    const ramp = PALETTE[key] || PALETTE.fire;

    this.rings.push({
      x,
      y,
      element: key,
      colorOuter: ramp[2],
      colorInner: ramp[0],
      maxRadius: key === 'holy' || key === 'dark' ? 28 : 22,
      life: 0,
      maxLife: 0.45,
    });

    if (key === 'lightning') {
      // Jagged sky-to-target thunderbolts
      for (let b = 0; b < 2; b += 1) {
        const pts = [];
        const startX = x + (b === 0 ? -6 : 6);
        let curX = startX;
        let curY = y - 84;
        for (let seg = 0; seg <= 6; seg += 1) {
          pts.push({ x: curX, y: curY });
          curX = x + (seg < 5 ? (this._rand() - 0.5) * 18 : 0);
          curY = y - 84 + ((seg + 1) / 6) * 84;
        }
        this.bolts.push({
          points: pts,
          color: ramp[1],
          core: '#ffffff',
          life: 0,
          maxLife: 0.3,
        });
      }
    }

    const count = key === 'heal' ? 14 : 18;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + this._rand() * 0.3;
      const spd = key === 'heal' ? 18 + this._rand() * 26 : 30 + this._rand() * 64;
      this.particles.push({
        ambient: false,
        x: x + (key === 'heal' ? (this._rand() - 0.5) * 20 : 0),
        y: y + (key === 'heal' ? 10 : 0),
        vx: key === 'heal' ? (this._rand() - 0.5) * 14 : Math.cos(ang) * spd,
        vy: key === 'heal' ? -(28 + this._rand() * 34) : Math.sin(ang) * spd,
        size: i % 3 === 0 ? 3 : 2,
        life: 0,
        maxLife: 0.4 + this._rand() * 0.35,
        phase: this._rand() * 6,
        color: ramp[i % 3],
        gravity: key === 'fire' ? -24 : key === 'ice' ? 40 : 0,
      });
    }
  }

  /**
   * Spawns floating damage/heal/status text at (vx, vy).
   */
  spawnFloatingText(vx, vy, text, color = '#ffffff') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    if (text === undefined || text === null || String(text).length === 0) return;

    this.floatingTexts.push({
      x,
      y,
      vy: -34,
      text: String(text),
      color: color || '#ffffff',
      life: 0,
      maxLife: 0.95,
    });
  }

  /**
   * Triggers decaying screen shake.
   */
  triggerShake(intensity = 4, duration = 0.25) {
    const mag = Math.max(0, safeNum(intensity, 0));
    const dur = Math.max(0.01, safeNum(duration, 0.2));
    if (mag >= this.shakeIntensity || this.shakeTime >= this.shakeDuration) {
      this.shakeIntensity = mag;
      this.shakeDuration = dur;
      this.shakeTime = 0;
    }
  }

  /**
   * Returns current screen shake { x, y } integer pixel offset.
   */
  getShakeOffset() {
    if (this.shakeDuration <= 0 || this.shakeTime >= this.shakeDuration || this.shakeIntensity <= 0) {
      return { x: 0, y: 0 };
    }
    const ratio = 1 - this.shakeTime / this.shakeDuration;
    const amp = this.shakeIntensity * ratio;
    const ox = Math.round((Math.sin(this.shakeTime * 75) + (this._rand() - 0.5)) * amp * 0.7);
    const oy = Math.round((Math.cos(this.shakeTime * 63) + (this._rand() - 0.5)) * amp * 0.7);
    return { x: safeInt(ox, 0), y: safeInt(oy, 0) };
  }

  /**
   * Triggers a dramatic JRPG banner overlay ('BACK ATTACK!', 'CRITICAL!', etc.).
   */
  triggerBanner(text, color = PALETTE.gold[0]) {
    if (!text) return;
    this.banners.push({
      text: String(text),
      color: color || PALETTE.gold[0],
      life: 0,
      maxLife: 1.55,
    });
  }

  /**
   * Advances all active particles, projectiles, texts, banners, and screen shake.
   */
  update(dt) {
    const step = Math.max(0, Math.min(0.1, safeNum(dt, 0)));
    if (step <= 0) return;

    if (this.shakeDuration > 0 && this.shakeTime < this.shakeDuration) {
      this.shakeTime += step;
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += step;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'leaves') {
        p.x += (p.vx + Math.sin(p.life * 4 + p.phase) * 14) * step;
        p.y += p.vy * step;
      } else {
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.gravity) p.vy += p.gravity * step;
      }
    }

    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      this.slashes[i].life += step;
      if (this.slashes[i].life >= this.slashes[i].maxLife) {
        this.slashes.splice(i, 1);
      }
    }

    for (let i = this.arrows.length - 1; i >= 0; i -= 1) {
      const a = this.arrows[i];
      a.life += step;
      if (a.life >= a.maxLife) {
        if (!a.bursted) {
          a.bursted = true;
          this.spawnSlash(a.x2, a.y2, PALETTE.gold[0]);
        }
        this.arrows.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      this.rings[i].life += step;
      if (this.rings[i].life >= this.rings[i].maxLife) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.bolts.length - 1; i >= 0; i -= 1) {
      this.bolts[i].life += step;
      if (this.bolts[i].life >= this.bolts[i].maxLife) {
        this.bolts.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life += step;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * step;
      ft.vy += 42 * step;
    }

    for (let i = this.banners.length - 1; i >= 0; i -= 1) {
      this.banners[i].life += step;
      if (this.banners[i].life >= this.banners[i].maxLife) {
        this.banners.splice(i, 1);
      }
    }
  }

  /**
   * Renders world/battle-space particles, projectiles, magic bursts, and floating texts.
   */
  render(ctx, camX = 0, camY = 0) {
    if (!ctx) return;
    const ox = safeNum(camX, 0);
    const oy = safeNum(camY, 0);

    if (typeof ctx.save === 'function') ctx.save();

    // 1. Magic expanding pixel rings
    for (const r of this.rings) {
      const t = r.life / r.maxLife;
      const alpha = Math.max(0, 1 - t);
      const rad = Math.max(2, Math.round(r.maxRadius * (0.25 + 0.75 * t)));
      const cx = safeInt(r.x - ox, 0);
      const cy = safeInt(r.y - oy, 0);
      ctx.globalAlpha = alpha;
      for (let a = 0; a < 16; a += 1) {
        const ang = (Math.PI * 2 * a) / 16 + t * 2;
        const px0 = safeInt(cx + Math.cos(ang) * rad, 0);
        const py0 = safeInt(cy + Math.sin(ang) * rad * 0.68, 0);
        ctx.fillStyle = a % 2 === 0 ? r.colorInner : r.colorOuter;
        ctx.fillRect(px0 - 1, py0 - 1, 3, 3);
      }
    }

    // 2. Lightning bolts
    for (const b of this.bolts) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.globalAlpha = alpha;
      for (let i = 0; i < b.points.length - 1; i += 1) {
        const p1 = b.points[i];
        const p2 = b.points[i + 1];
        const steps = 6;
        for (let s = 0; s <= steps; s += 1) {
          const u = s / steps;
          const bx = safeInt(p1.x + (p2.x - p1.x) * u - ox, 0);
          const by = safeInt(p1.y + (p2.y - p1.y) * u - oy, 0);
          ctx.fillStyle = b.color;
          ctx.fillRect(bx - 1, by - 1, 3, 3);
          ctx.fillStyle = b.core;
          ctx.fillRect(bx, by, 1, 2);
        }
      }
    }

    // 3. Slash arcs (bold double-thickness crescent sweep)
    for (const s of this.slashes) {
      const t = s.life / s.maxLife;
      const alpha = Math.max(0, 1 - t);
      ctx.globalAlpha = alpha;
      const cx = safeInt(s.x - ox, 0);
      const cy = safeInt(s.y - oy, 0);
      for (let i = -16; i <= 16; i += 1) {
        const prog = (i + 16) / 32;
        if (prog > Math.min(1, t * 2.8)) continue;
        const arcBow = Math.sin(prog * Math.PI) * 6;
        const sx = safeInt(cx + i * 1.4 - arcBow * 0.45 * s.angle, 0);
        const sy = safeInt(cy + i * s.angle * 1.3 - arcBow, 0);
        ctx.fillStyle = s.color === '#ffffff' ? '#ff6454' : s.color;
        ctx.fillRect(sx - 2, sy - 2, 5, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
    }

    // 4. Feathered arrows (crisp bright wind-tipped arrow + speed streak)
    for (const a of this.arrows) {
      const t = Math.min(1, a.life / a.maxLife);
      const curX = safeInt(a.x1 + (a.x2 - a.x1) * t - ox, 0);
      const curY = safeInt(a.y1 + (a.y2 - a.y1) * t - Math.sin(t * Math.PI) * 14 - oy, 0);
      const dx = a.x2 - a.x1;
      const dy = a.y2 - a.y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;

      ctx.globalAlpha = 1;
      // Glowing wind wake behind arrow
      for (let k = 16; k >= 8; k -= 2) {
        const px = safeInt(curX - ux * k, 0);
        const py = safeInt(curY - uy * k, 0);
        ctx.fillStyle = 'rgba(200, 255, 220, 0.55)';
        ctx.fillRect(px - 1, py - 1, 3, 2);
      }
      // Shaft + steel tip + fletching with dark outline
      ctx.fillStyle = PALETTE.outlineDark;
      ctx.fillRect(safeInt(curX - ux * 7, 0) - 1, safeInt(curY - uy * 7, 0) - 1, 10, 4);
      ctx.fillStyle = PALETTE.wood[1];
      ctx.fillRect(safeInt(curX - ux * 5, 0), safeInt(curY - uy * 5, 0), 7, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(curX, curY - 1, 4, 3);
      ctx.fillStyle = PALETTE.emerald[0];
      ctx.fillRect(safeInt(curX - ux * 8, 0), safeInt(curY - uy * 8, 0) - 1, 3, 3);
    }

    // 5. General particles (sparks, leaves, embers, magic motes)
    const cullW = safeNum(ctx.canvas?.width, VIRTUAL_WIDTH);
    const cullH = safeNum(ctx.canvas?.height, VIRTUAL_HEIGHT);
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = p.ambient ? Math.sin(Math.min(1, t) * Math.PI) * 0.85 : Math.max(0, 1 - t);
      const px0 = safeInt(p.x - ox, 0);
      const py0 = safeInt(p.y - oy, 0);
      if (px0 < -16 || px0 > cullW + 16 || py0 < -16 || py0 > cullH + 16) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = p.color;
      ctx.fillRect(px0, py0, p.size, p.size);
      if (p.glow && p.size >= 2) {
        ctx.fillStyle = p.glow;
        ctx.fillRect(px0, py0, 1, 1);
      }
    }

    // 6. Floating damage / heal / status text
    ctx.globalAlpha = 1;
    if (typeof ctx.fillText === 'function') {
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ft of this.floatingTexts) {
        const t = ft.life / ft.maxLife;
        ctx.globalAlpha = t > 0.7 ? Math.max(0, (1 - t) / 0.3) : 1;
        const tx = safeInt(ft.x - ox, 0);
        const ty = safeInt(ft.y - oy, 0);
        ctx.fillStyle = PALETTE.outlineDark;
        ctx.fillText(ft.text, tx + 1, ty + 1);
        ctx.fillText(ft.text, tx - 1, ty);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, tx, ty);
      }
    }

    ctx.globalAlpha = 1;
    if (typeof ctx.restore === 'function') ctx.restore();
  }

  /**
   * Renders screen-space dramatic banners (e.g. 'BACK ATTACK!', 'CRITICAL!', 'PHASE 2').
   */
  renderScreenOverlays(ctx) {
    if (!ctx || this.banners.length === 0) return;

    const canvasW = safeNum(ctx.canvas?.width, VIRTUAL_WIDTH);
    const scale = canvasW >= DISPLAY_WIDTH ? 2 : 1;
    const width = canvasW;

    if (typeof ctx.save === 'function') ctx.save();

    for (let idx = 0; idx < this.banners.length; idx += 1) {
      const b = this.banners[idx];
      const t = b.life / b.maxLife;
      const alpha = t < 0.12 ? t / 0.12 : t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1;
      const slideX = t < 0.14 ? (1 - t / 0.14) * 60 * scale : 0;

      const barH = 26 * scale;
      const barY = (36 + idx * 30) * scale;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      // Royal navy / crimson translucent banner bar with gold border
      ctx.fillStyle = 'rgba(14, 18, 44, 0.86)';
      ctx.fillRect(0, barY, width, barH);
      ctx.fillStyle = b.color;
      ctx.fillRect(0, barY, width, 2 * scale);
      ctx.fillRect(0, barY + barH - 2 * scale, width, 2 * scale);

      if (typeof ctx.fillText === 'function') {
        ctx.font = `bold ${14 * scale}px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tx = safeInt(width * 0.5 + slideX, width * 0.5);
        const ty = safeInt(barY + barH * 0.5 + 1, barY + 13 * scale);
        ctx.fillStyle = '#090a18';
        ctx.fillText(b.text, tx + 2 * scale, ty + 2 * scale);
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, tx, ty);
      }
    }

    ctx.globalAlpha = 1;
    if (typeof ctx.restore === 'function') ctx.restore();
  }
}

__exports.ParticleSystem = ParticleSystem;

  });

  // --- src/gfx/renderer.mjs ---
  __define('src/gfx/renderer.mjs', function(__require, __exports) {
const {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  TILE_SIZE,
  BATTLE_COLS,
  BATTLE_ROWS,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
} = __require('src/core/constants.mjs');
const { PALETTE } = __require('src/gfx/palette.mjs');
const { createSurface, safeNum, safeInt } = __require('src/gfx/surface.mjs');
const { getSpriteSheet, getEmoteSurface } = __require('src/gfx/spriteGenerator.mjs');
const {
  getTileSurface,
  getOverheadSurface,
  normalizeTileName,
  OVERHEAD_ONLY_IDS,
} = __require('src/gfx/tileGenerator.mjs');
const { ParticleSystem } = __require('src/gfx/particles.mjs');

const HD_SCALE = 2;
const snapHd = (v) => Math.round(safeNum(v, 0) * HD_SCALE) / HD_SCALE;

const FLYING_SPRITES = new Set([
  'cult_mage',
  'stone_gargoyle',
  'abyssal_crystal',
  'boss_valen_p2',
]);

const SLIME_SPRITES = new Set([
  'slime_azure',
  'slime_king',
]);

const STATUS_BADGE_COLORS = Object.freeze({
  poison: '#a84ce6',
  burn: '#ff5d2e',
  slow: '#56a8ff',
  stun: '#ffe14c',
  atk_up: '#ff7066',
  def_up: '#68b6ff',
  mag_up: '#c27dff',
  shield: '#76f2b4',
});

const PROP_BASE_DECOR = new Set([
  'house_wall',
  'house_door',
  'house_window',
  'cathedral_wall',
  'cathedral_glass',
  'torch_wall',
  'stairs_up',
  'stairs_down',
  'gate_closed',
  'gate_open',
  'vine_barrier',
  'vine_bridge',
]);

const SOLID_SHADOW_GROUNDS = new Set([
  'wall_stone',
  'stone_wall',
  'wall_wood',
  'wall_ruins',
  'ruin_wall',
  'wall_sanctum',
  'cliff',
  'tree_base',
  'hedge',
]);

const SOLID_SHADOW_DECORS = new Set([
  'house_wall',
  'house_door',
  'house_window',
  'cathedral_wall',
  'cathedral_glass',
  'pillar',
  'pillar_base',
  'gate_closed',
]);

const SOLID_SHADOW_OVERHEADS = new Set([
  'roof_red',
  'roof_blue',
  'roof_gold',
]);

const BRIDGE_OR_WATER = new Set([
  'water',
  'bridge',
  'wood_bridge',
  'vine_bridge',
  'void',
]);

const STONE_BANK_GROUNDS = new Set([
  'cobble',
  'stone_floor',
  'cathedral_floor',
  'wall_stone',
  'stone_wall',
  'wall_wood',
  'ruins_floor',
  'wall_ruins',
  'ruin_wall',
  'sanctum_floor',
  'wall_sanctum',
]);

const ANIMATED_DECOR_SET = new Set([
  'torch_wall',
  'fountain',
  'barrier_seal',
  'brazier',
]);

const PORTRAIT_ALIASES = Object.freeze({
  boss_valen: 'valen',
  boss_valen_p2: 'valen',
  valen_p2: 'valen',
  npc_blacksmith: 'npc_smith',
  npc_villager_f: 'npc_girl',
  goddess_statue: 'statue_goddess',
  statue_fairy: 'statue_goddess',
});

const SPRITE_ALIASES = Object.freeze({
  valen: 'boss_valen',
  valen_p2: 'boss_valen_p2',
});

function readGridCell(layer, tx, ty, cols) {
  if (!layer) return null;
  if (Array.isArray(layer[ty])) {
    return layer[ty][tx] ?? null;
  }
  if (Array.isArray(layer)) {
    return layer[ty * cols + tx] ?? null;
  }
  return null;
}

function normalizeBattleTheme(rawTheme) {
  const s = String(rawTheme || 'road').toLowerCase();
  if (s.includes('sanctum')) return 'sanctum';
  if (s.includes('ruin')) return 'ruins';
  if (s.includes('wood') || s.includes('forest')) return 'woods';
  return 'road';
}

function normalizeCellList(collection) {
  const out = [];
  if (!collection) return out;
  const items = collection instanceof Set || Array.isArray(collection)
    ? Array.from(collection)
    : collection instanceof Map
      ? Array.from(collection.values())
      : typeof collection === 'object'
        ? Object.values(collection)
        : [];

  for (const item of items) {
    if (typeof item === 'string' && item.includes(',')) {
      const [xs, ys] = item.split(',');
      const x = Number(xs);
      const y = Number(ys);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        out.push({ x: Math.round(x), y: Math.round(y) });
      }
    } else if (item && typeof item === 'object') {
      const x = safeNum(item.gx ?? item.col ?? item.x, NaN);
      const y = safeNum(item.gy ?? item.row ?? item.y, NaN);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        out.push({ x: Math.round(x), y: Math.round(y) });
      }
    }
  }
  return out;
}

class Renderer {
  constructor(displayCanvas, assets = globalThis.__GAME_ASSETS__) {
    this.displayCanvas = displayCanvas || null;
    this.displayCtx =
      this.displayCanvas && typeof this.displayCanvas.getContext === 'function'
        ? this.displayCanvas.getContext('2d')
        : null;

    this.hdScale = HD_SCALE;
    this.virtualSurface = createSurface(VIRTUAL_WIDTH * HD_SCALE, VIRTUAL_HEIGHT * HD_SCALE);
    this.virtualCtx =
      this.virtualSurface && typeof this.virtualSurface.getContext === 'function'
        ? this.virtualSurface.getContext('2d')
        : null;

    this.displayWidth = DISPLAY_WIDTH;
    this.displayHeight = DISPLAY_HEIGHT;
    this.uiOffsetX = 0;
    this.fieldViewWidth = VIRTUAL_WIDTH;
    this.fieldViewHeight = VIRTUAL_HEIGHT;
    this.fieldSurface = this.virtualSurface;
    this.fieldCtx = this.virtualCtx;
    this._lastRenderKind = 'field';
    this._lastBattleTheme = 'road';

    if (this.displayCtx && 'imageSmoothingEnabled' in this.displayCtx) {
      this.displayCtx.imageSmoothingEnabled = false;
    }
    if (this.virtualCtx && 'imageSmoothingEnabled' in this.virtualCtx) {
      this.virtualCtx.imageSmoothingEnabled = false;
    }

    this.assets = assets || globalThis.__GAME_ASSETS__ || {};
    this.particles = new ParticleSystem();
    this._imageCache = new Map();
    this._backdropCache = new Map();
  }

  setViewportLayout({
    displayWidth = DISPLAY_WIDTH,
    displayHeight = DISPLAY_HEIGHT,
    fieldViewWidth = VIRTUAL_WIDTH,
    fieldViewHeight = VIRTUAL_HEIGHT,
  } = {}) {
    const dw = Math.max(DISPLAY_WIDTH, safeInt(displayWidth, DISPLAY_WIDTH));
    const dh = Math.max(DISPLAY_HEIGHT, safeInt(displayHeight, DISPLAY_HEIGHT));
    const fvw = Math.max(320, Math.min(896, safeInt(fieldViewWidth, VIRTUAL_WIDTH)));
    const fvh = Math.max(180, Math.min(540, safeInt(fieldViewHeight, VIRTUAL_HEIGHT)));

    this.displayWidth = dw;
    this.displayHeight = dh;
    this.uiOffsetX = Math.floor((dw - DISPLAY_WIDTH) * 0.5);
    this.fieldViewWidth = fvw;
    this.fieldViewHeight = fvh;

    if (this.displayCanvas && (this.displayCanvas.width !== dw || this.displayCanvas.height !== dh)) {
      this.displayCanvas.width = dw;
      this.displayCanvas.height = dh;
      if (this.displayCtx && 'imageSmoothingEnabled' in this.displayCtx) {
        this.displayCtx.imageSmoothingEnabled = false;
      }
    }

    if (fvw === VIRTUAL_WIDTH && fvh === VIRTUAL_HEIGHT) {
      this.fieldSurface = this.virtualSurface;
      this.fieldCtx = this.virtualCtx;
    } else if (
      !this.fieldSurface ||
      this.fieldSurface === this.virtualSurface ||
      this.fieldSurface.width !== fvw * HD_SCALE ||
      this.fieldSurface.height !== fvh * HD_SCALE
    ) {
      this.fieldSurface = createSurface(fvw * HD_SCALE, fvh * HD_SCALE);
      this.fieldCtx =
        this.fieldSurface && typeof this.fieldSurface.getContext === 'function'
          ? this.fieldSurface.getContext('2d')
          : null;
      if (this.fieldCtx && 'imageSmoothingEnabled' in this.fieldCtx) {
        this.fieldCtx.imageSmoothingEnabled = false;
      }
    }

    return {
      displayWidth: dw,
      displayHeight: dh,
      uiOffsetX: this.uiOffsetX,
      fieldViewWidth: fvw,
      fieldViewHeight: fvh,
    };
  }

  getDisplayContext() {
    return this.displayCtx;
  }

  getVirtualContext() {
    return this.virtualCtx;
  }

  getParticleSystem() {
    return this.particles;
  }

  _getAssetStore() {
    if (this.assets && (this.assets.tiles || this.assets.portraits || this.assets.sprites || this.assets.itemIcons)) {
      return this.assets;
    }
    return globalThis.__GAME_ASSETS__ || this.assets || {};
  }

  _loadCachedImage(cacheKey, dataUri) {
    if (!dataUri || typeof Image === 'undefined') {
      return null;
    }
    if (this._imageCache.has(cacheKey)) {
      return this._imageCache.get(cacheKey);
    }
    const img = new Image();
    img.onerror = () => {
      this._imageCache.set(cacheKey, null);
    };
    img.src = dataUri;
    this._imageCache.set(cacheKey, img);
    return img;
  }

  _resolveBakedImage(cacheKey, dataUri) {
    const img = this._loadCachedImage(cacheKey, dataUri);
    if (img && img.complete === true && safeNum(img.naturalWidth, 0) > 0) {
      return img;
    }
    return null;
  }

  getPortraitImage(portraitId) {
    if (!portraitId) return null;
    const normalizedId = PORTRAIT_ALIASES[portraitId] || portraitId;
    const store = this._getAssetStore();
    const uri = store?.portraits?.[normalizedId];
    return this._loadCachedImage(`portrait:${normalizedId}`, uri);
  }

  getItemIconImage(itemId) {
    if (!itemId) return null;
    const store = this._getAssetStore();
    const uri = store?.itemIcons?.[itemId];
    return this._loadCachedImage(`itemicon:${itemId}`, uri);
  }

  getTitleBgImage() {
    const store = this._getAssetStore();
    const uri = store?.titleBg;
    return this._loadCachedImage('titleBg', uri);
  }

  _resolveGroundDrawable(tileId, animFrame, variant) {
    const normName = normalizeTileName(tileId);
    const isAnim = normName === 'water' || normName === 'abyss_chasm';
    const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
    const v = isAnim ? f : (((Math.floor(variant) || 0) % 4) + 4) % 4;
    const store = this._getAssetStore();
    const uri = store?.tiles?.[`${normName}_${v}`] || store?.tiles?.[normName];
    const baked = this._resolveBakedImage(`tile:${normName}:${v}`, uri);
    if (baked) return baked;
    return getTileSurface(tileId ?? 0, animFrame, variant);
  }

  _getAssetScale() {
    const store = this._getAssetStore();
    return Math.max(1, safeInt(store?.hdScale, 1));
  }

  _resolveDecorDrawable(decorId, animFrame) {
    const isAnim = ANIMATED_DECOR_SET.has(decorId);
    const f = isAnim ? (((Math.floor(animFrame) || 0) % 3) + 3) % 3 : 0;
    const fallback = getOverheadSurface(decorId, animFrame);
    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const uri = isAnim
      ? (store?.decors?.[`${decorId}_${f}`] || store?.decors?.[decorId])
      : store?.decors?.[decorId];
    const baked = this._resolveBakedImage(`decor:${decorId}:${f}`, uri);
    if (baked) {
      return {
        drawSrc: baked,
        width: Math.max(1, Math.round(safeNum(baked.naturalWidth, fallback.width * assetScale) / assetScale)),
        height: Math.max(1, Math.round(safeNum(baked.naturalHeight, fallback.height * assetScale) / assetScale)),
      };
    }
    return {
      drawSrc: fallback,
      width: fallback.width,
      height: fallback.height,
    };
  }

  _resolveSpriteFieldDrawable(spriteId, dir, frameIdx) {
    const sheet = getSpriteSheet(spriteId);
    const resolvedId = SPRITE_ALIASES[spriteId] || sheet.id;
    const frameArr = sheet.frames[dir] || sheet.frames.down;
    const fIdx = safeInt(frameIdx, 1) % frameArr.length;
    const fallback = frameArr[fIdx];

    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const entry = store?.sprites?.[resolvedId];
    const dirArr = entry?.frames?.[dir] || entry?.frames?.down;
    const uri = Array.isArray(dirArr) && dirArr.length > 0 ? dirArr[fIdx % dirArr.length] : null;
    const baked = this._resolveBakedImage(`sprite:${resolvedId}:${dir}:${fIdx}`, uri);
    if (baked) {
      return {
        sheet,
        drawSrc: baked,
        width: Math.max(1, Math.round(safeNum(baked.naturalWidth, (entry?.width ?? fallback.width) * assetScale) / assetScale)),
        height: Math.max(1, Math.round(safeNum(baked.naturalHeight, (entry?.height ?? fallback.height) * assetScale) / assetScale)),
      };
    }
    return {
      sheet,
      drawSrc: fallback,
      width: fallback.width,
      height: fallback.height,
    };
  }

  _resolveSpriteBattleDrawable(spriteId, poseKey) {
    const sheet = getSpriteSheet(spriteId);
    const resolvedId = SPRITE_ALIASES[spriteId] || sheet.id;
    const fallback = sheet.battle[poseKey] || sheet.battle.idle;

    const store = this._getAssetStore();
    const assetScale = this._getAssetScale();
    const entry = store?.sprites?.[resolvedId];
    const uri = entry?.battle?.[poseKey] || entry?.battle?.idle;
    const baked = this._resolveBakedImage(`sprite:${resolvedId}:battle:${poseKey}`, uri);
    if (baked) {
      return {
        sheet,
        drawSrc: baked,
        width: Math.max(1, Math.round(safeNum(baked.naturalWidth, (entry?.width ?? fallback.width) * assetScale) / assetScale)),
        height: Math.max(1, Math.round(safeNum(baked.naturalHeight, (entry?.height ?? fallback.height) * assetScale) / assetScale)),
      };
    }
    return {
      sheet,
      drawSrc: fallback,
      width: fallback.width,
      height: fallback.height,
    };
  }

  beginFrame() {
    if (this.virtualCtx) {
      if ('imageSmoothingEnabled' in this.virtualCtx) {
        this.virtualCtx.imageSmoothingEnabled = false;
      }
      if (typeof this.virtualCtx.clearRect === 'function') {
        this.virtualCtx.clearRect(0, 0, VIRTUAL_WIDTH * HD_SCALE, VIRTUAL_HEIGHT * HD_SCALE);
      }
    }
    if (this.fieldCtx && this.fieldCtx !== this.virtualCtx) {
      if ('imageSmoothingEnabled' in this.fieldCtx) {
        this.fieldCtx.imageSmoothingEnabled = false;
      }
      if (typeof this.fieldCtx.clearRect === 'function') {
        this.fieldCtx.clearRect(0, 0, this.fieldViewWidth * HD_SCALE, this.fieldViewHeight * HD_SCALE);
      }
    }
    if (this.displayCtx) {
      if ('imageSmoothingEnabled' in this.displayCtx) {
        this.displayCtx.imageSmoothingEnabled = false;
      }
      if (typeof this.displayCtx.clearRect === 'function') {
        this.displayCtx.clearRect(0, 0, this.displayWidth, this.displayHeight);
      }
    }
  }

  // ---------- Field Renderer ----------

  _resolveFieldCamera(worldEngine, gameState, mapCols, mapRows, viewW = this.fieldViewWidth, viewH = this.fieldViewHeight) {
    const vw = Math.max(160, safeInt(viewW, VIRTUAL_WIDTH));
    const vh = Math.max(120, safeInt(viewH, VIRTUAL_HEIGHT));
    const worldW = Math.max(vw, mapCols * TILE_SIZE);
    const worldH = Math.max(vh, mapRows * TILE_SIZE);
    const camFromEngine =
      typeof worldEngine?.getCamera === 'function'
        ? worldEngine.getCamera()
        : worldEngine?.camera;

    let camX = safeNum(camFromEngine?.x ?? worldEngine?.camX, NaN);
    let camY = safeNum(camFromEngine?.y ?? worldEngine?.camY, NaN);

    if (!Number.isFinite(camX) || !Number.isFinite(camY)) {
      const px = safeNum(gameState?.world?.x, 0);
      const py = safeNum(gameState?.world?.y, 0);
      camX = px + TILE_SIZE * 0.5 - vw * 0.5;
      camY = py + TILE_SIZE * 0.5 - vh * 0.5;
    }

    const shake = this.particles.getShakeOffset();
    camX = Math.max(0, Math.min(worldW - vw, snapHd(camX))) + shake.x;
    camY = Math.max(0, Math.min(worldH - vh, snapHd(camY))) + shake.y;
    return { camX: snapHd(camX), camY: snapHd(camY) };
  }

  _drawRadialLight(ctx, cx, cy, radius, colorCore, colorMid) {
    const x = safeInt(cx, 0);
    const y = safeInt(cy, 0);
    const r = Math.max(8, safeInt(radius, 32));
    if (typeof ctx.createRadialGradient === 'function' && typeof ctx.arc === 'function') {
      ctx.save();
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, colorCore);
      grad.addColorStop(0.5, colorMid);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = colorMid;
      ctx.fillRect(x - Math.floor(r * 0.5), y - Math.floor(r * 0.5), r, r);
    }
  }

  _getEffectiveCell(
    worldEngine,
    gameState,
    map,
    groundLayer,
    decorLayer,
    overheadLayer,
    tx,
    ty,
    mapCols,
    mapRows
  ) {
    if (tx < 0 || ty < 0 || tx >= mapCols || ty >= mapRows) {
      return { ground: 'void', decor: null, overhead: null, solid: true };
    }
    if (typeof worldEngine?.getEffectiveTile === 'function') {
      const eff = worldEngine.getEffectiveTile(gameState, map, tx, ty);
      if (eff && typeof eff === 'object') {
        return {
          ground: eff.ground ?? readGridCell(groundLayer, tx, ty, mapCols) ?? 'grass',
          decor: eff.decor !== undefined ? eff.decor : readGridCell(decorLayer, tx, ty, mapCols),
          overhead: eff.overhead !== undefined ? eff.overhead : readGridCell(overheadLayer, tx, ty, mapCols),
          solid: Boolean(eff.solid),
        };
      }
      return {
        ground: eff ?? 'grass',
        decor: readGridCell(decorLayer, tx, ty, mapCols),
        overhead: readGridCell(overheadLayer, tx, ty, mapCols),
        solid: Boolean(readGridCell(map.collision, tx, ty, mapCols)),
      };
    }
    return {
      ground: readGridCell(groundLayer, tx, ty, mapCols) ?? 'grass',
      decor: readGridCell(decorLayer, tx, ty, mapCols),
      overhead: readGridCell(overheadLayer, tx, ty, mapCols),
      solid: Boolean(readGridCell(map.collision, tx, ty, mapCols)),
    };
  }

  _isShadowCaster(cell) {
    if (!cell || cell.ground === 'void') return false;
    return (
      SOLID_SHADOW_GROUNDS.has(cell.ground) ||
      SOLID_SHADOW_DECORS.has(cell.decor) ||
      SOLID_SHADOW_OVERHEADS.has(cell.overhead)
    );
  }

  _drawTileTransitions(ctx, cell, north, south, west, east, sx, sy) {
    const g = cell.ground;

    // 1. Water shorelines (LoH4 2.5D recessed stone canal masonry wall & riverbank lip)
    if (g === 'water') {
      if (!BRIDGE_OR_WATER.has(north.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(north.ground);
        if (isStone) {
          // Deep 3D stone canal retaining wall (coping + masonry face + water cast shadow)
          ctx.fillStyle = PALETTE.stone[0];
          ctx.fillRect(sx, sy, TILE_SIZE, 1.5);
          ctx.fillStyle = PALETTE.stone[2];
          ctx.fillRect(sx, sy + 1.5, TILE_SIZE, 4.5);
          ctx.fillStyle = PALETTE.stone[4];
          ctx.fillRect(sx, sy + 6, TILE_SIZE, 1);
          ctx.fillStyle = PALETTE.stone[3];
          ctx.fillRect(sx + 8, sy + 1.5, 1, 4.5);
          ctx.fillRect(sx + 22, sy + 1.5, 1, 4.5);
          ctx.fillStyle = 'rgba(6, 16, 40, 0.46)';
          ctx.fillRect(sx, sy + 7, TILE_SIZE, 3.5);
        } else {
          ctx.fillStyle = PALETTE.grass[2];
          ctx.fillRect(sx, sy, TILE_SIZE, 1.5);
          ctx.fillStyle = PALETTE.dirt[2];
          ctx.fillRect(sx, sy + 1.5, TILE_SIZE, 3);
          ctx.fillStyle = PALETTE.dirt[4];
          ctx.fillRect(sx, sy + 4.5, TILE_SIZE, 1);
          ctx.fillStyle = 'rgba(8, 18, 42, 0.38)';
          ctx.fillRect(sx, sy + 5.5, TILE_SIZE, 3);
        }
      }
      if (!BRIDGE_OR_WATER.has(south.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(south.ground);
        ctx.fillStyle = isStone ? PALETTE.stone[2] : PALETTE.dirt[3];
        ctx.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);
        ctx.fillStyle = PALETTE.water[1];
        ctx.fillRect(sx + 2, sy + TILE_SIZE - 3, TILE_SIZE - 4, 1);
      }
      if (!BRIDGE_OR_WATER.has(west.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(west.ground);
        ctx.fillStyle = isStone ? PALETTE.stone[2] : PALETTE.dirt[2];
        ctx.fillRect(sx, sy, 2, TILE_SIZE);
        ctx.fillStyle = 'rgba(8, 18, 42, 0.25)';
        ctx.fillRect(sx + 2, sy, 2, TILE_SIZE);
      }
      if (!BRIDGE_OR_WATER.has(east.ground)) {
        const isStone = STONE_BANK_GROUNDS.has(east.ground);
        ctx.fillStyle = isStone ? PALETTE.stone[2] : PALETTE.dirt[2];
        ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, TILE_SIZE);
      }
      return;
    }

    // 2. Organic meadow fringe along dirt paths (staggered grass tufts)
    if (g === 'dirt_path' || g === 'dirt') {
      const isGrass = (c) => c.ground === 'grass' || c.ground === 'grass_flower';
      if (isGrass(north)) {
        ctx.fillStyle = PALETTE.grass[2];
        ctx.fillRect(sx + 1, sy, 8, 3);
        ctx.fillRect(sx + 11, sy, 6, 2);
        ctx.fillRect(sx + 19, sy, 11, 3);
        ctx.fillStyle = PALETTE.grass[1];
        ctx.fillRect(sx + 3, sy, 4, 2);
        ctx.fillRect(sx + 22, sy, 5, 2);
      }
      if (isGrass(south)) {
        ctx.fillStyle = PALETTE.grass[3];
        ctx.fillRect(sx + 2, sy + TILE_SIZE - 3, 9, 3);
        ctx.fillRect(sx + 14, sy + TILE_SIZE - 2, 5, 2);
        ctx.fillRect(sx + 20, sy + TILE_SIZE - 3, 10, 3);
        ctx.fillStyle = PALETTE.grass[2];
        ctx.fillRect(sx + 4, sy + TILE_SIZE - 2, 5, 1);
      }
      if (isGrass(west)) {
        ctx.fillStyle = PALETTE.grass[2];
        ctx.fillRect(sx, sy + 2, 3, 9);
        ctx.fillRect(sx, sy + 14, 2, 5);
        ctx.fillRect(sx, sy + 21, 3, 9);
      }
      if (isGrass(east)) {
        ctx.fillStyle = PALETTE.grass[3];
        ctx.fillRect(sx + TILE_SIZE - 3, sy + 3, 3, 10);
        ctx.fillRect(sx + TILE_SIZE - 2, sy + 16, 2, 4);
        ctx.fillRect(sx + TILE_SIZE - 3, sy + 21, 3, 8);
      }
    }

    // 3. Stone curb trim along cobble courtyard borders
    if (g === 'cobble') {
      const isSoft = (c) => c.ground === 'grass' || c.ground === 'grass_flower' || c.ground === 'dirt_path';
      if (isSoft(north)) {
        ctx.fillStyle = PALETTE.cobble[0];
        ctx.fillRect(sx, sy, TILE_SIZE, 2);
      }
      if (isSoft(south)) {
        ctx.fillStyle = PALETTE.cobble[3];
        ctx.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);
      }
      if (isSoft(west)) {
        ctx.fillStyle = PALETTE.cobble[0];
        ctx.fillRect(sx, sy, 2, TILE_SIZE);
      }
      if (isSoft(east)) {
        ctx.fillStyle = PALETTE.cobble[3];
        ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, TILE_SIZE);
      }
    }
  }

  _buildFollowers(worldEngine, gameState) {
    if (typeof worldEngine?.getFollowerPositions === 'function') {
      const res = worldEngine.getFollowerPositions(gameState);
      if (Array.isArray(res)) {
        const party = gameState?.party || [];
        return res.map((f, idx) => ({
          id: f.heroId || f.id || party[idx + 1]?.id,
          spriteId: f.spriteId || f.heroId || f.id || party[idx + 1]?.spriteId || party[idx + 1]?.id,
          x: safeNum(f.x, 0),
          y: safeNum(f.y, 0),
          dir: f.dir || 'down',
        }));
      }
    }
    if (typeof worldEngine?.getFollowers === 'function') {
      const res = worldEngine.getFollowers(gameState);
      if (Array.isArray(res)) return res;
    }
    if (Array.isArray(worldEngine?.followers)) {
      return worldEngine.followers;
    }
    const party = gameState?.party;
    if (!Array.isArray(party) || party.length <= 1) return [];
    const trail = Array.isArray(gameState?.world?.trail) ? gameState.world.trail : [];
    const out = [];
    for (let i = 1; i < party.length; i += 1) {
      const hero = party[i];
      const trailIdx = Math.min(trail.length - 1, i * 12);
      const pt = trail[trailIdx] || gameState?.world;
      if (!pt) continue;
      out.push({
        id: hero.id,
        spriteId: hero.spriteId || hero.id,
        x: safeNum(pt.x, gameState?.world?.x ?? 0),
        y: safeNum(pt.y, gameState?.world?.y ?? 0),
        dir: pt.dir || gameState?.world?.dir || 'down',
      });
    }
    return out;
  }

  renderField(worldEngine, gameState, time = 0) {
    this._lastRenderKind = 'field';
    const ctx = this.fieldCtx || this.virtualCtx;
    if (!ctx) return;

    const viewW = this.fieldViewWidth;
    const viewH = this.fieldViewHeight;
    const safeTime = safeNum(time, 0);
    const map =
      (typeof worldEngine?.getMapForState === 'function' ? worldEngine.getMapForState(gameState) : null) ||
      (typeof worldEngine?.getCurrentMap === 'function' ? worldEngine.getCurrentMap() : null) ||
      (typeof worldEngine?.getMap === 'function' ? worldEngine.getMap() : null) ||
      worldEngine?.currentMap ||
      worldEngine?.activeMap ||
      worldEngine?.map ||
      null;

    if (typeof ctx.save === 'function') ctx.save();
    if (typeof ctx.scale === 'function') ctx.scale(HD_SCALE, HD_SCALE);

    if (!map) {
      ctx.fillStyle = PALETTE.navy[4];
      ctx.fillRect(0, 0, viewW, viewH);
      this.particles.render(ctx, 0, 0);
      this.particles.renderScreenOverlays(ctx);
      if (typeof ctx.restore === 'function') ctx.restore();
      return;
    }

    const groundLayer = map.ground || map.tiles || map.layers?.ground || [];
    const decorLayer = map.decor || map.layers?.decor || null;
    const overheadLayer = map.overhead || map.layers?.overhead || null;

    const mapRows = safeInt(map.height ?? map.rows, Array.isArray(groundLayer) ? groundLayer.length : 12);
    const mapCols = safeInt(
      map.width ?? map.cols,
      Array.isArray(groundLayer[0]) ? groundLayer[0].length : 20
    );

    const { camX, camY } = this._resolveFieldCamera(worldEngine, gameState, mapCols, mapRows, viewW, viewH);
    const animFrame = Math.floor(safeTime * 4) % 3;

    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endCol = Math.min(mapCols - 1, Math.floor((camX + viewW - 1) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endRow = Math.min(mapRows - 1, Math.floor((camY + viewH - 1) / TILE_SIZE));

    ctx.fillStyle = PALETTE.slate[4];
    ctx.fillRect(0, 0, viewW, viewH);

    const cellAt = (tx, ty) =>
      this._getEffectiveCell(
        worldEngine,
        gameState,
        map,
        groundLayer,
        decorLayer,
        overheadLayer,
        tx,
        ty,
        mapCols,
        mapRows
      );

    const ySortList = [];
    const overheadDraws = [];
    const torchPositions = [];
    const lampPositions = [];
    const gateOpen = Boolean(gameState?.flags?.sanctumGateOpen);

    // 1. Ground tiles, edge transitions, 3/4 cast shadows & decor/overhead collection
    for (let ty = startRow; ty <= endRow; ty += 1) {
      for (let tx = startCol; tx <= endCol; tx += 1) {
        const cell = cellAt(tx, ty);
        const north = cellAt(tx, ty - 1);
        const south = cellAt(tx, ty + 1);
        const west = cellAt(tx - 1, ty);
        const east = cellAt(tx + 1, ty);

        const variant = ((tx * 7 + ty * 13) & 3);
        const tileDrawable = this._resolveGroundDrawable(cell.ground, animFrame, variant);
        const sx = snapHd(tx * TILE_SIZE - camX);
        const sy = snapHd(ty * TILE_SIZE - camY);
        if (tileDrawable && typeof ctx.drawImage === 'function') {
          ctx.drawImage(tileDrawable, sx, sy, TILE_SIZE, TILE_SIZE);
        }

        // Auto edge transitions & water canal/riverbank coping
        this._drawTileTransitions(ctx, cell, north, south, west, east, sx, sy);

        // 3/4 cast drop-shadows onto adjacent walkable tiles (7px South, 5px East)
        const selfIsCastReceiver =
          !this._isShadowCaster(cell) &&
          cell.ground !== 'water' &&
          cell.ground !== 'abyss_chasm' &&
          cell.ground !== 'void';
        if (selfIsCastReceiver) {
          const nCaster = this._isShadowCaster(north);
          const wCaster = this._isShadowCaster(west);
          if (nCaster) {
            ctx.fillStyle = PALETTE.castShadow;
            ctx.fillRect(sx, sy, TILE_SIZE, 7);
          }
          if (wCaster) {
            ctx.fillStyle = 'rgba(10, 12, 24, 0.24)';
            const topOff = nCaster ? 7 : 0;
            ctx.fillRect(sx, sy + topOff, 5, TILE_SIZE - topOff);
          }
        }

        if (cell.ground === 13 || cell.ground === 'ruin_wall' || cell.ground === 'wall_ruins') {
          torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 12 });
        }

        const decorId = cell.decor;
        if (decorId && decorId !== 'none' && decorId !== 'empty') {
          if (decorId === 'barrier_seal' && gateOpen) {
            // Barrier seal opens when Sanctum Gate flag is set
          } else if (decorId === 'fountain') {
            // Handled in unified 2x2 fountain cluster pass below so 2x2 plazas don't double-draw
          } else if (OVERHEAD_ONLY_IDS.has(decorId)) {
            overheadDraws.push({ decorId, tx, ty });
          } else if (PROP_BASE_DECOR.has(decorId)) {
            const dec = this._resolveDecorDrawable(decorId, animFrame);
            if (dec.drawSrc && typeof ctx.drawImage === 'function') {
              const dx = snapHd(tx * TILE_SIZE + (TILE_SIZE - dec.width) * 0.5 - camX);
              const dy = snapHd((ty + 1) * TILE_SIZE - dec.height - camY);
              ctx.drawImage(dec.drawSrc, dx, dy, dec.width, dec.height);
            }
            if (decorId === 'torch_wall') {
              torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 10 });
            }
          } else {
            const dec = this._resolveDecorDrawable(decorId, animFrame);
            ySortList.push({
              kind: 'decor',
              drawSrc: dec.drawSrc,
              width: dec.width,
              height: dec.height,
              x: tx * TILE_SIZE,
              y: ty * TILE_SIZE,
              sortY: (ty + 1) * TILE_SIZE,
            });
            if (decorId === 'brazier' || decorId === 'altar') {
              torchPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 10 });
            } else if (decorId === 'lamp') {
              lampPositions.push({ x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 7 });
            }
          }
        }

        const overId = cell.overhead;
        if (overId && overId !== 'none' && overId !== 'empty') {
          overheadDraws.push({ decorId: overId, tx, ty });
        }
      }
    }

    // Unified fountain handling (supports both 2x2 fountain clusters and standalone fountains)
    const visitedFountains = new Set();
    for (let ty = Math.max(0, startRow - 1); ty <= endRow; ty += 1) {
      for (let tx = Math.max(0, startCol - 1); tx <= endCol; tx += 1) {
        const key = `${tx},${ty}`;
        if (visitedFountains.has(key)) continue;
        if (cellAt(tx, ty).decor !== 'fountain') continue;

        const is2x2 =
          cellAt(tx + 1, ty).decor === 'fountain' &&
          cellAt(tx, ty + 1).decor === 'fountain' &&
          cellAt(tx + 1, ty + 1).decor === 'fountain';

        if (is2x2) {
          visitedFountains.add(key);
          visitedFountains.add(`${tx + 1},${ty}`);
          visitedFountains.add(`${tx},${ty + 1}`);
          visitedFountains.add(`${tx + 1},${ty + 1}`);
          const dec = this._resolveDecorDrawable('fountain', animFrame);
          // Subtle octagonal stone rim under 2x2 fountain cluster (keeps diamond cobble visible!)
          const px0 = safeInt(tx * TILE_SIZE + 8 - camX, 0);
          const py0 = safeInt(ty * TILE_SIZE + 10 - camY, 0);
          ctx.fillStyle = 'rgba(14, 10, 20, 0.28)';
          ctx.fillRect(px0 + 4, py0 + 2, 40, 44);
          ctx.fillRect(px0, py0 + 6, 48, 36);
          ySortList.push({
            kind: 'decor',
            drawSrc: dec.drawSrc,
            width: dec.width,
            height: dec.height,
            x: tx * TILE_SIZE + Math.floor(TILE_SIZE * 0.5),
            y: ty * TILE_SIZE + Math.floor(TILE_SIZE * 0.75),
            sortY: (ty + 2) * TILE_SIZE,
          });
        } else if (tx >= startCol && ty >= startRow) {
          visitedFountains.add(key);
          const dec = this._resolveDecorDrawable('fountain', animFrame);
          ySortList.push({
            kind: 'decor',
            drawSrc: dec.drawSrc,
            width: dec.width,
            height: dec.height,
            x: tx * TILE_SIZE,
            y: ty * TILE_SIZE,
            sortY: (ty + 1) * TILE_SIZE,
          });
        }
      }
    }

    // 2. Collect Y-sorted interactive props, NPCs, symbol enemies, followers & leader
    const openedChests = gameState?.world?.openedChests || {};
    const switches = gameState?.world?.switches || {};
    const collectedNodes = gameState?.world?.collectedNodes || {};
    const defeatedSymbols = gameState?.world?.defeatedSymbols || {};
    const flags = gameState?.flags || {};

    const chests = map.chests || worldEngine?.chests || [];
    for (const ch of chests) {
      if (!ch) continue;
      const x = safeNum(ch.px, safeNum(ch.x, safeNum(ch.tx, 0)) * TILE_SIZE);
      const y = safeNum(ch.py, safeNum(ch.y, safeNum(ch.ty, 0)) * TILE_SIZE);
      const isOpen = Boolean(ch.opened || openedChests[ch.id]);
      const sp = this._resolveSpriteFieldDrawable(isOpen ? 'chest_open' : 'chest_closed', 'down', 0);
      ySortList.push({ kind: 'prop', drawSrc: sp.drawSrc, width: sp.width, height: sp.height, x, y, sortY: y + TILE_SIZE });
    }

    const switchList = map.switches || worldEngine?.switches || [];
    for (const sw of switchList) {
      if (!sw) continue;
      const x = safeNum(sw.px, safeNum(sw.x, safeNum(sw.tx, 0)) * TILE_SIZE);
      const y = safeNum(sw.py, safeNum(sw.y, safeNum(sw.ty, 0)) * TILE_SIZE);
      const isOn = Boolean(sw.active || sw.on || switches[sw.id]);
      const sp = this._resolveSpriteFieldDrawable(isOn ? 'switch_on' : 'switch_off', 'down', 0);
      let orbTint = null;
      if (sw.puzzleGroup === 'ruins_resonance') {
        orbTint = isOn ? 'rgba(255, 68, 96, 0.72)' : 'rgba(72, 180, 255, 0.62)';
      } else if (sw.puzzleGroup === 'woods_spirit_trio' && isOn) {
        orbTint = sw.tone === 'dawn'
          ? 'rgba(110, 232, 255, 0.72)'
          : sw.tone === 'noon'
            ? 'rgba(255, 220, 96, 0.76)'
            : 'rgba(216, 128, 255, 0.72)';
      }
      ySortList.push({
        kind: 'prop',
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        sortY: y + TILE_SIZE,
        orbTint,
      });
    }

    const NODE_SPRITE_ALIASES = {
      herb: 'herb_node',
      tablet: 'tablet_node',
      lockbox: 'lockbox_node',
    };
    const nodes = [...(map.nodes || []), ...(map.tablets || []), ...(worldEngine?.nodes || [])];
    for (const node of nodes) {
      if (!node) continue;
      const rawKind = node.spriteId || node.kind || 'herb_node';
      const spriteId = NODE_SPRITE_ALIASES[rawKind] || rawKind;
      if (spriteId !== 'tablet_node' && (node.collected || collectedNodes[node.id])) continue;
      const x = safeNum(node.px, safeNum(node.x, safeNum(node.tx, 0)) * TILE_SIZE);
      const y = safeNum(node.py, safeNum(node.y, safeNum(node.ty, 0)) * TILE_SIZE);
      const sp = this._resolveSpriteFieldDrawable(spriteId, 'down', 0);
      ySortList.push({ kind: 'prop', drawSrc: sp.drawSrc, width: sp.width, height: sp.height, x, y, sortY: y + TILE_SIZE });
    }

    const liveNpcs =
      typeof worldEngine?.getActiveNpcs === 'function'
        ? worldEngine.getActiveNpcs(gameState)
        : null;
    const npcs = liveNpcs || map.npcs || worldEngine?.npcs || [];
    for (const npc of npcs) {
      if (!npc || npc.visible === false) continue;
      if (npc.requireFlag && !flags[npc.requireFlag]) continue;
      if (npc.hideFlag && flags[npc.hideFlag]) continue;
      if (!liveNpcs && typeof worldEngine?.isEntityVisible === 'function' && !worldEngine.isEntityVisible(npc, gameState)) {
        continue;
      }
      const x = safeNum(npc.px, safeNum(npc.x, safeNum(npc.tx, 0)) * TILE_SIZE);
      const y = safeNum(npc.py, safeNum(npc.y, safeNum(npc.ty, 0)) * TILE_SIZE);
      const dir = npc.dir || 'down';
      const spId = npc.spriteId || npc.id;
      const frame = npc.moving ? safeInt(npc.animFrame, 1) : 1;
      const breathBob = !npc.moving && !String(spId).includes('statue')
        ? (Math.sin(safeTime * 2.8 + (x + y) * 0.05) > 0.65 ? -0.5 : 0)
        : 0;
      const sp = this._resolveSpriteFieldDrawable(spId, dir, frame);
      ySortList.push({
        kind: 'actor',
        id: npc.id,
        spriteId: spId,
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        bobY: breathBob,
        sortY: y + TILE_SIZE,
        emote: npc.emote || null,
      });
    }

    const leaderX = safeNum(gameState?.world?.x, 0);
    const leaderY = safeNum(gameState?.world?.y, 0);
    const graceActive = safeNum(worldEngine?.postBattleGraceTimer, 0) > 0;

    const liveSymbols =
      typeof worldEngine?.getActiveSymbols === 'function'
        ? worldEngine.getActiveSymbols(gameState)
        : null;
    const symbols = liveSymbols || map.symbols || map.enemies || worldEngine?.symbols || [];
    const symbolsArePixelCoords = Boolean(liveSymbols);
    for (const sym of symbols) {
      if (!sym || sym.defeated || defeatedSymbols[sym.id]) continue;
      if (sym.requireFlag && !flags[sym.requireFlag]) continue;
      if (sym.hideFlag && flags[sym.hideFlag]) continue;
      const x = symbolsArePixelCoords
        ? safeNum(sym.x, 0)
        : safeNum(sym.px, safeNum(sym.x, safeNum(sym.tx, 0)) * TILE_SIZE);
      const y = symbolsArePixelCoords
        ? safeNum(sym.y, 0)
        : safeNum(sym.py, safeNum(sym.y, safeNum(sym.ty, 0)) * TILE_SIZE);
      const dir = sym.dir || 'down';
      const animRate = sym.chasing ? 7.5 : (safeNum(sym.pauseTimer, 0) > 0 ? 2.0 : 4.5);
      const stepIdx = [0, 1, 2, 1][Math.floor(safeTime * animRate) % 4];
      const symSpriteId = sym.spriteId || sym.enemySpriteId || sym.enemyId || 'slime_azure';
      const sp = this._resolveSpriteFieldDrawable(symSpriteId, dir, stepIdx);
      const emote = sym.emote || (sym.alertState === 'chase' || sym.alert || sym.chasing ? '!' : null);

      // Draw subtle 154-degree forward stealth vision cone when patrolling near player
      const distToLeader = Math.hypot(x - leaderX, y - leaderY);
      if (!sym.chasing && !graceActive && distToLeader < TILE_SIZE * 7.5 && typeof ctx.arc === 'function') {
        const cx = snapHd(x + TILE_SIZE * 0.5 - camX);
        const cy = snapHd(y + TILE_SIZE * 0.65 - camY);
        const sightR = (safeNum(sym.sightRange, 4) * TILE_SIZE) * 0.80;
        const baseAng = dir === 'right' ? 0 : dir === 'down' ? Math.PI * 0.5 : dir === 'left' ? Math.PI : -Math.PI * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, sightR, baseAng - 1.32, baseAng + 1.32);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 164, 72, 0.11)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 196, 108, 0.24)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
        ctx.restore();
      }

      // Species-specific organic micro-motion (flying sine float, slime squash/stretch, alert jump)
      const phase = (x * 0.07 + y * 0.11);
      let bobY = 0;
      let squashX = 1;
      let squashY = 1;
      if (safeNum(sym.alertJump, 0) > 0) {
        bobY -= Math.sin(Math.min(1, sym.alertJump / 0.32) * Math.PI) * 7;
      } else if (FLYING_SPRITES.has(symSpriteId)) {
        bobY = -3 + Math.sin(safeTime * 3.8 + phase) * 2.2;
      } else if (SLIME_SPRITES.has(symSpriteId)) {
        const jelly = Math.sin(safeTime * (sym.chasing ? 9.0 : 5.2) + phase) * 0.075;
        squashX = 1 + jelly;
        squashY = 1 - jelly;
      }

      ySortList.push({
        kind: 'actor',
        id: sym.id,
        spriteId: symSpriteId,
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        bobY,
        squashX,
        squashY,
        sortY: y + TILE_SIZE,
        emote,
      });
    }

    const activeEmote = worldEngine?.activeEmote || gameState?.activeEmote || null;
    const isMoving = Boolean(worldEngine?.isMoving || worldEngine?.moving);
    const walkStep = isMoving ? [0, 1, 2, 1][Math.floor(safeTime * 8) % 4] : 1;
    const heroAlpha = graceActive ? (0.62 + 0.32 * Math.sin(safeTime * 22)) : 1;
    const idleHeroBob = !isMoving && Math.sin(safeTime * 3.2) > 0.65 ? -0.5 : 0;

    const followers = this._buildFollowers(worldEngine, gameState);
    for (const fol of followers) {
      const dir = fol.dir || 'down';
      const frame = safeInt(fol.animFrame, walkStep);
      const sp = this._resolveSpriteFieldDrawable(fol.spriteId || fol.id, dir, frame);
      const x = safeNum(fol.x, 0);
      const y = safeNum(fol.y, 0);
      const emote = activeEmote && activeEmote.targetId === fol.id ? activeEmote.type : fol.emote || null;
      ySortList.push({
        kind: 'actor',
        id: fol.id,
        drawSrc: sp.drawSrc,
        width: sp.width,
        height: sp.height,
        x,
        y,
        bobY: idleHeroBob,
        alpha: heroAlpha,
        sortY: y + TILE_SIZE,
        emote,
      });
    }

    // Leader (Kaien)
    const leader = gameState?.party?.[0];
    const leaderDir = gameState?.world?.dir || 'down';
    const leaderFrame = safeInt(worldEngine?.walkFrame, walkStep);
    const leaderSp = this._resolveSpriteFieldDrawable(leader?.spriteId || leader?.id || 'kaien', leaderDir, leaderFrame);
    const leaderEmote =
      activeEmote && (activeEmote.targetId === 'player' || activeEmote.targetId === leader?.id)
        ? activeEmote.type
        : null;

    ySortList.push({
      kind: 'actor',
      id: leader?.id || 'kaien',
      drawSrc: leaderSp.drawSrc,
      width: leaderSp.width,
      height: leaderSp.height,
      x: leaderX,
      y: leaderY,
      bobY: idleHeroBob,
      alpha: heroAlpha,
      sortY: leaderY + TILE_SIZE,
      emote: leaderEmote,
    });

    // 3. Y-Sorted Entity Pass
    ySortList.sort((a, b) => a.sortY - b.sortY);
    for (const item of ySortList) {
      if (!item.drawSrc || typeof ctx.drawImage !== 'function') continue;
      const w = safeNum(item.width, TILE_SIZE) * safeNum(item.squashX, 1);
      const h = safeNum(item.height, TILE_SIZE) * safeNum(item.squashY, 1);
      const drawX = snapHd(item.x + (TILE_SIZE - w) * 0.5 - camX);
      const drawY = snapHd(item.y + TILE_SIZE - h + safeNum(item.bobY, 0) - camY);
      const useAlpha = item.alpha !== undefined && item.alpha < 0.999;
      if (useAlpha && typeof ctx.save === 'function') {
        ctx.save();
        ctx.globalAlpha = Math.max(0.25, Math.min(1, item.alpha));
      }
      ctx.drawImage(item.drawSrc, drawX, drawY, w, h);
      if (useAlpha && typeof ctx.restore === 'function') {
        ctx.restore();
      }

      if (item.orbTint) {
        this._drawRadialLight(
          ctx,
          drawX + w * 0.5,
          drawY + h * 0.24,
          18 + Math.sin(safeTime * 4.5 + item.x) * 2,
          item.orbTint,
          'rgba(255, 255, 255, 0.05)'
        );
      }

      if (item.emote) {
        const emoteSurf = getEmoteSurface(item.emote);
        if (emoteSurf) {
          const bob = Math.round(Math.sin(safeTime * 6) * 2);
          const ex = snapHd(item.x + (TILE_SIZE - emoteSurf.width) * 0.5 - camX);
          const ey = snapHd(drawY - emoteSurf.height + 2 + bob);
          ctx.drawImage(emoteSurf, ex, ey, emoteSurf.width, emoteSurf.height);
        }
      }
    }

    // 4. Overhead Canopy / Roof Pass (with canopy fade when party walks underneath & subtle wind sway)
    const overStartCol = Math.max(0, startCol - 1);
    const overEndCol = Math.min(mapCols - 1, endCol + 1);
    const overStartRow = Math.max(0, startRow - 1);
    const overEndRow = Math.min(mapRows - 1, endRow + 1);
    for (let ty = overStartRow; ty <= overEndRow; ty += 1) {
      for (let tx = overStartCol; tx <= overEndCol; tx += 1) {
        if (ty >= startRow && ty <= endRow && tx >= startCol && tx <= endCol) continue;
        const c = cellAt(tx, ty);
        if (c.decor && OVERHEAD_ONLY_IDS.has(c.decor)) {
          overheadDraws.push({ decorId: c.decor, tx, ty });
        }
        if (c.overhead && c.overhead !== 'none' && c.overhead !== 'empty') {
          overheadDraws.push({ decorId: c.overhead, tx, ty });
        }
      }
    }

    const playerCenterPxX = leaderX + TILE_SIZE * 0.5;
    const playerCenterPxY = leaderY + TILE_SIZE * 0.5;
    for (const ov of overheadDraws) {
      const dec = this._resolveDecorDrawable(ov.decorId, animFrame);
      if (!dec.drawSrc || typeof ctx.drawImage !== 'function') continue;
      const isCanopy = ov.decorId === 'tree_canopy' || ov.decorId === 'pine_canopy';
      const sway = isCanopy ? Math.sin(safeTime * 1.6 + ov.tx * 0.8 + ov.ty * 0.5) * 0.75 : 0;
      const worldBoxX = ov.tx * TILE_SIZE + (TILE_SIZE - dec.width) * 0.5;
      const worldBoxY = (ov.ty + 1) * TILE_SIZE - dec.height;
      const playerUnderThis =
        isCanopy &&
        playerCenterPxX >= worldBoxX + 4 &&
        playerCenterPxX <= worldBoxX + dec.width - 4 &&
        playerCenterPxY >= worldBoxY + 6 &&
        playerCenterPxY <= worldBoxY + dec.height + 6;

      const dx = snapHd(worldBoxX + sway - camX);
      const dy = snapHd(worldBoxY - camY);
      if (playerUnderThis && typeof ctx.save === 'function') {
        ctx.save();
        ctx.globalAlpha = 0.50;
        ctx.drawImage(dec.drawSrc, dx, dy, dec.width, dec.height);
        ctx.restore();
      } else {
        ctx.drawImage(dec.drawSrc, dx, dy, dec.width, dec.height);
      }

      // Roof eave & ridge trim polish where roof borders non-roof
      if (ov.decorId.startsWith('roof_')) {
        const southOver = cellAt(ov.tx, ov.ty + 1).overhead;
        const northOver = cellAt(ov.tx, ov.ty - 1).overhead;
        if (!southOver || !String(southOver).startsWith('roof_')) {
          ctx.fillStyle = PALETTE.wood[4];
          ctx.fillRect(dx, dy + dec.height - 2, dec.width, 2);
        }
        if (!northOver || !String(northOver).startsWith('roof_')) {
          ctx.fillStyle = PALETTE.gold[0];
          ctx.fillRect(dx, dy, dec.width, 1);
        }
      }
    }

    // 5. Atmospheric Lighting Pass (warm town sunlight, forest sunbeams, dungeon torchlight)
    const mapIdStr = String(map.id || gameState?.world?.mapId || '').toLowerCase();
    const themeStr = String(map.theme || '').toLowerCase();
    const isWoods = mapIdStr.includes('wood') || themeStr === 'woods';
    const isRuins = mapIdStr.includes('ruin') || themeStr === 'ruins';
    const isSanctum = mapIdStr.includes('sanctum') || themeStr === 'sanctum';

    if (isWoods) {
      // Diagonal dappled sunbeams drifting gently across Sylphid Woods
      const drift = Math.sin(safeTime * 0.6) * 14;
      if (typeof ctx.beginPath === 'function' && typeof ctx.moveTo === 'function') {
        ctx.save();
        ctx.fillStyle = 'rgba(210, 255, 175, 0.08)';
        for (let baseX = 90; baseX < viewW; baseX += 195) {
          const bx = safeInt(baseX + drift, 0);
          ctx.beginPath();
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx + 54, 0);
          ctx.lineTo(bx + 150, viewH);
          ctx.lineTo(bx + 84, viewH);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (isRuins || isSanctum) {
      ctx.fillStyle = isSanctum ? 'rgba(18, 4, 22, 0.28)' : 'rgba(10, 8, 22, 0.24)';
      ctx.fillRect(0, 0, viewW, viewH);

      const extraLights = map.torches || map.lights || [];
      for (const l of extraLights) {
        if (!l) continue;
        torchPositions.push({
          x: safeNum(l.x, safeNum(l.tx, 0) * TILE_SIZE + 16),
          y: safeNum(l.y, safeNum(l.ty, 0) * TILE_SIZE + 16),
        });
      }

      const flicker = Math.sin(safeTime * 11) * 4 + Math.cos(safeTime * 17) * 2;
      for (const tp of torchPositions) {
        const lx = tp.x - camX;
        const ly = tp.y - camY;
        if (lx < -80 || lx > viewW + 80 || ly < -80 || ly > viewH + 80) continue;
        this._drawRadialLight(
          ctx,
          lx,
          ly,
          56 + flicker,
          isSanctum ? 'rgba(255, 114, 96, 0.28)' : 'rgba(255, 192, 92, 0.28)',
          isSanctum ? 'rgba(200, 46, 82, 0.12)' : 'rgba(255, 124, 36, 0.12)'
        );
      }

      this._drawRadialLight(
        ctx,
        leaderX + 16 - camX,
        leaderY + 12 - camY,
        68,
        'rgba(255, 226, 168, 0.16)',
        'rgba(180, 196, 255, 0.06)'
      );
    } else {
      // Warm golden sunlight wash + glowing streetlamps in town / road
      ctx.fillStyle = 'rgba(255, 224, 148, 0.04)';
      ctx.fillRect(0, 0, viewW, viewH);
      for (const lp of lampPositions) {
        const lx = lp.x - camX;
        const ly = lp.y - camY;
        if (lx < -60 || lx > viewW + 60 || ly < -60 || ly > viewH + 60) continue;
        this._drawRadialLight(
          ctx,
          lx,
          ly,
          44,
          'rgba(255, 234, 148, 0.20)',
          'rgba(255, 186, 76, 0.07)'
        );
      }
    }

    // 6. World Particles & Screen Overlays
    this.particles.render(ctx, camX, camY);
    this.particles.renderScreenOverlays(ctx);
    if (typeof ctx.restore === 'function') ctx.restore();
  }

  // ---------- Battle Renderer (10x6 Pixel-Art Tactical Battlefield) ----------

  _paintTileFieldBlock(ctx, tileId, x0, y0, w, h, animFrame = 0) {
    for (let py = y0; py < y0 + h; py += TILE_SIZE) {
      for (let px = x0; px < x0 + w; px += TILE_SIZE) {
        const tx = Math.floor(px / TILE_SIZE);
        const ty = Math.floor(py / TILE_SIZE);
        const v = (tx * 7 + ty * 13) & 3;
        const surf = getTileSurface(tileId, animFrame, v);
        if (surf && typeof ctx.drawImage === 'function') {
          ctx.drawImage(surf, safeInt(px, 0), safeInt(py, 0));
        }
      }
    }
  }

  _getBattleBackdrop(theme) {
    const store = this._getAssetStore();
    const bakedBg = this._resolveBakedImage(`battleBg:${theme}`, store?.battleBgs?.[theme]);
    if (bakedBg) {
      return bakedBg;
    }
    if (this._backdropCache.has(theme)) {
      return this._backdropCache.get(theme);
    }
    const surf = createSurface(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    const ctx = surf.getContext('2d');

    const gridW = BATTLE_COLS * BATTLE_CELL_W;
    const gridH = BATTLE_ROWS * BATTLE_CELL_H;

    if (theme === 'woods') {
      // Enchanted Sylphid forest clearing
      this._paintTileFieldBlock(ctx, 'grass', 0, 60, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 60);
      this._paintTileFieldBlock(ctx, 'grass_flower', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'dirt_path', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'grass_flower', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 4, gridW, BATTLE_CELL_H * 2);

      // Forest backdrop horizon
      ctx.fillStyle = '#13281d';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 68);
      ctx.fillStyle = '#1e422c';
      ctx.fillRect(0, 18, VIRTUAL_WIDTH, 50);
      for (let x = 20; x < VIRTUAL_WIDTH; x += 68) {
        const treeSurf = getTileSurface('tree_base', 0, (x >> 3) & 3);
        const canopy = getOverheadSurface('tree_canopy', 0);
        if (treeSurf && typeof ctx.drawImage === 'function') {
          ctx.drawImage(treeSurf, x, 36);
        }
        if (canopy && typeof ctx.drawImage === 'function') {
          ctx.drawImage(canopy, x - 12, 2);
        }
      }
      // Side giant canopy border & spirit rocks
      const rock = getOverheadSurface('rock', 0);
      const bush = getOverheadSurface('bush', 0);
      if (rock && typeof ctx.drawImage === 'function') {
        ctx.drawImage(rock, 24, 156);
        ctx.drawImage(rock, 586, 210);
      }
      if (bush && typeof ctx.drawImage === 'function') {
        ctx.drawImage(bush, 28, 248);
        ctx.drawImage(bush, 580, 128);
      }
      // Sunbeam shafts
      ctx.fillStyle = 'rgba(186, 255, 168, 0.08)';
      ctx.fillRect(140, 0, 52, VIRTUAL_HEIGHT);
      ctx.fillRect(420, 0, 64, VIRTUAL_HEIGHT);
    } else if (theme === 'ruins') {
      // Ashen ancient dungeon colonnade
      this._paintTileFieldBlock(ctx, 'ruins_floor', 0, 64, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 64);
      this._paintTileFieldBlock(ctx, 'carpet_red', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);

      ctx.fillStyle = '#141522';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 68);
      for (let x = 0; x < VIRTUAL_WIDTH; x += TILE_SIZE) {
        const wTile = getTileSurface('wall_ruins', 0, (x >> 5) & 3);
        if (wTile && typeof ctx.drawImage === 'function') {
          ctx.drawImage(wTile, x, 34);
        }
      }
      for (let x = 44; x < VIRTUAL_WIDTH; x += 116) {
        const pBase = getOverheadSurface('pillar_base', 0);
        const pTop = getOverheadSurface('pillar_top', 0);
        if (pBase && typeof ctx.drawImage === 'function') ctx.drawImage(pBase, x, 38);
        if (pTop && typeof ctx.drawImage === 'function') ctx.drawImage(pTop, x, 8);
      }
    } else if (theme === 'sanctum') {
      // Obsidian abyssal altar & crimson rift chasm
      this._paintTileFieldBlock(ctx, 'sanctum_floor', 0, 64, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 64);
      this._paintTileFieldBlock(ctx, 'carpet_red', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);

      ctx.fillStyle = '#120714';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 68);
      for (let x = 0; x < VIRTUAL_WIDTH; x += TILE_SIZE) {
        const isRift = x >= 224 && x < 416;
        const tile = getTileSurface(isRift ? 'abyss_chasm' : 'wall_sanctum', 1, 0);
        if (tile && typeof ctx.drawImage === 'function') {
          ctx.drawImage(tile, x, 34);
        }
      }
      const brazier = getOverheadSurface('brazier', 1);
      if (brazier && typeof ctx.drawImage === 'function') {
        for (const bx of [32, 128, 480, 576]) {
          ctx.drawImage(brazier, bx, 44);
        }
      }
    } else {
      // 'road': Sunlit horizon, distant mountains, meadow grass & gravel roadway
      ctx.fillStyle = '#233b68';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, 26);
      ctx.fillStyle = '#3a629c';
      ctx.fillRect(0, 24, VIRTUAL_WIDTH, 22);
      ctx.fillStyle = '#74a8dc';
      ctx.fillRect(0, 44, VIRTUAL_WIDTH, 24);
      // Distant mountain silhouettes & cloud wisps
      ctx.fillStyle = '#e8f4ff';
      ctx.fillRect(92, 18, 64, 7);
      ctx.fillRect(388, 14, 84, 8);
      for (let x = 0; x < VIRTUAL_WIDTH; x += 84) {
        ctx.fillStyle = '#31446c';
        ctx.fillRect(x + 8, 38, 60, 28);
        ctx.fillRect(x + 22, 28, 30, 12);
      }

      // Riverbank along top border & meadow/roadway across tactical grid
      this._paintTileFieldBlock(ctx, 'grass', 0, 64, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 64);
      this._paintTileFieldBlock(ctx, 'water', 0, 56, VIRTUAL_WIDTH, 24);
      this._paintTileFieldBlock(ctx, 'grass_flower', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'dirt_path', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 2, gridW, BATTLE_CELL_H * 2);
      this._paintTileFieldBlock(ctx, 'grass', BATTLE_ORIGIN_X, BATTLE_ORIGIN_Y + BATTLE_CELL_H * 4, gridW, BATTLE_CELL_H * 2);

      // Roadside oak trees & bushes framing sidelines
      for (const [tx, ty] of [[16, 110], [592, 110], [20, 232], [588, 232]]) {
        const tree = getTileSurface('tree_base', 0, 0);
        const canopy = getOverheadSurface('tree_canopy', 0);
        if (tree && typeof ctx.drawImage === 'function') ctx.drawImage(tree, tx, ty);
        if (canopy && typeof ctx.drawImage === 'function') ctx.drawImage(canopy, tx - 12, ty - 26);
      }
    }

    this._backdropCache.set(theme, surf);
    return surf;
  }

  _drawBattleGrid(ctx, theme, battleEngine, hoverState, units, time) {
    const gridW = BATTLE_COLS * BATTLE_CELL_W;
    const gridH = BATTLE_ROWS * BATTLE_CELL_H;

    // Subtle carved tactical frame around pixel-art arena
    ctx.fillStyle = PALETTE.outlineDark;
    ctx.fillRect(BATTLE_ORIGIN_X - 3, BATTLE_ORIGIN_Y - 3, gridW + 6, gridH + 6);
    ctx.fillStyle = theme === 'sanctum' ? PALETTE.abyss[2] : PALETTE.gold[2];
    ctx.fillRect(BATTLE_ORIGIN_X - 2, BATTLE_ORIGIN_Y - 2, gridW + 4, gridH + 4);

    // Redraw backdrop inside frame or paint crisp translucent checkerboard + grid lines over the real terrain
    const bgSurf = this._getBattleBackdrop(theme);
    if (bgSurf && typeof ctx.drawImage === 'function') {
      ctx.drawImage(
        bgSurf,
        BATTLE_ORIGIN_X,
        BATTLE_ORIGIN_Y,
        gridW,
        gridH,
        BATTLE_ORIGIN_X,
        BATTLE_ORIGIN_Y,
        gridW,
        gridH
      );
    }

    // Subtle translucent grid modulation so real pixel-art ground shines through
    for (let r = 0; r < BATTLE_ROWS; r += 1) {
      for (let c = 0; c < BATTLE_COLS; c += 1) {
        const cx = BATTLE_ORIGIN_X + c * BATTLE_CELL_W;
        const cy = BATTLE_ORIGIN_Y + r * BATTLE_CELL_H;
        const isAlt = (r + c) % 2 === 0;
        ctx.fillStyle = isAlt ? 'rgba(255, 255, 255, 0.04)' : 'rgba(8, 10, 20, 0.08)';
        ctx.fillRect(cx, cy, BATTLE_CELL_W, BATTLE_CELL_H);
        ctx.fillStyle = 'rgba(255, 242, 204, 0.22)';
        ctx.fillRect(cx + BATTLE_CELL_W - 1, cy, 1, BATTLE_CELL_H);
        ctx.fillRect(cx, cy + BATTLE_CELL_H - 1, BATTLE_CELL_W, 1);
      }
    }

    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    const drawCellHighlight = (gx, gy, fill, border) => {
      if (gx < 0 || gx >= BATTLE_COLS || gy < 0 || gy >= BATTLE_ROWS) return;
      const cx = BATTLE_ORIGIN_X + gx * BATTLE_CELL_W;
      const cy = BATTLE_ORIGIN_Y + gy * BATTLE_CELL_H;
      ctx.fillStyle = fill;
      ctx.fillRect(cx + 1, cy + 1, BATTLE_CELL_W - 2, BATTLE_CELL_H - 2);
      ctx.fillStyle = border;
      ctx.fillRect(cx + 1, cy + 1, BATTLE_CELL_W - 2, 2);
      ctx.fillRect(cx + 1, cy + BATTLE_CELL_H - 3, BATTLE_CELL_W - 2, 2);
      ctx.fillRect(cx + 1, cy + 1, 2, BATTLE_CELL_H - 2);
      ctx.fillRect(cx + BATTLE_CELL_W - 3, cy + 1, 2, BATTLE_CELL_H - 2);
    };

    const moveCells = normalizeCellList(
      battleEngine?.reachableTiles ||
        battleEngine?.moveTiles ||
        battleEngine?.highlights?.move
    );
    for (const cell of moveCells) {
      drawCellHighlight(cell.x, cell.y, PALETTE.uiMove, PALETTE.uiMoveBorder);
    }

    const movePath = Array.isArray(battleEngine?.previewMovePath) ? battleEngine.previewMovePath : [];
    if (movePath.length > 0 && battleEngine?.activeUnit) {
      const pts = [{ col: battleEngine.activeUnit.col, row: battleEngine.activeUnit.row }, ...movePath];
      for (let i = 0; i < pts.length; i += 1) {
        const pt = pts[i];
        const px0 = BATTLE_ORIGIN_X + (pt.col + 0.5) * BATTLE_CELL_W;
        const py0 = BATTLE_ORIGIN_Y + (pt.row + 0.58) * BATTLE_CELL_H;
        if (i + 1 < pts.length) {
          const nxt = pts[i + 1];
          const px1 = BATTLE_ORIGIN_X + (nxt.col + 0.5) * BATTLE_CELL_W;
          const py1 = BATTLE_ORIGIN_Y + (nxt.row + 0.58) * BATTLE_CELL_H;
          for (let s = 1; s <= 3; s += 1) {
            const u = s / 4;
            const dx = Math.round(px0 + (px1 - px0) * u);
            const dy = Math.round(py0 + (py1 - py0) * u);
            ctx.fillStyle = PALETTE.outlineDark;
            ctx.fillRect(dx - 2, dy - 2, 4, 4);
            ctx.fillStyle = '#9cf8ff';
            ctx.fillRect(dx - 1, dy - 1, 2, 2);
          }
        }
        ctx.fillStyle = PALETTE.outlineDark;
        ctx.fillRect(Math.round(px0) - 3, Math.round(py0) - 3, 6, 6);
        ctx.fillStyle = i === pts.length - 1 ? '#ffe875' : '#ffffff';
        ctx.fillRect(Math.round(px0) - 2, Math.round(py0) - 2, 4, 4);
      }
    }

    const attackCells = normalizeCellList(
      battleEngine?.attackableTiles ||
        battleEngine?.attackTiles ||
        battleEngine?.skillTiles ||
        battleEngine?.highlights?.attack
    );
    for (const cell of attackCells) {
      drawCellHighlight(cell.x, cell.y, PALETTE.uiAttack, PALETTE.uiAttackBorder);
    }

    const dangerCells = normalizeCellList(
      battleEngine?.telegraphedTiles ||
        battleEngine?.dangerTiles ||
        battleEngine?.pendingAoE ||
        battleEngine?.warnings ||
        battleEngine?.telegraphs ||
        battleEngine?.dangerZones ||
        battleEngine?.highlights?.danger
    );
    const dangerFill = `rgba(235, 28, 60, ${(0.32 + pulse * 0.28).toFixed(2)})`;
    for (const cell of dangerCells) {
      drawCellHighlight(cell.x, cell.y, dangerFill, PALETTE.uiDangerBorder);
      const cx = BATTLE_ORIGIN_X + cell.x * BATTLE_CELL_W + Math.floor(BATTLE_CELL_W * 0.5);
      const cy = BATTLE_ORIGIN_Y + cell.y * BATTLE_CELL_H + Math.floor(BATTLE_CELL_H * 0.5);
      ctx.fillStyle = '#ffe6ec';
      ctx.fillRect(cx - 1, cy - 6, 2, 7);
      ctx.fillRect(cx - 1, cy + 3, 2, 2);
    }

    const aoeCells = normalizeCellList(
      hoverState?.aoeTiles ||
        hoverState?.previewTiles ||
        hoverState?.aoe ||
        battleEngine?.previewAoETiles ||
        battleEngine?.aoePreviewTiles ||
        battleEngine?.previewTiles ||
        battleEngine?.highlights?.aoe
    );
    const aoeFill = `rgba(255, 118, 48, ${(0.34 + pulse * 0.26).toFixed(2)})`;
    for (const cell of aoeCells) {
      drawCellHighlight(cell.x, cell.y, aoeFill, PALETTE.uiAoeBorder);
    }

    const hoverCell = hoverState?.cell || hoverState?.hoverCell || hoverState;
    const hx = safeNum(hoverCell?.gx ?? hoverCell?.col ?? hoverCell?.x, NaN);
    const hy = safeNum(hoverCell?.gy ?? hoverCell?.row ?? hoverCell?.y, NaN);
    if (Number.isFinite(hx) && Number.isFinite(hy)) {
      const gx = Math.round(hx);
      const gy = Math.round(hy);
      if (gx >= 0 && gx < BATTLE_COLS && gy >= 0 && gy < BATTLE_ROWS) {
        const cx = BATTLE_ORIGIN_X + gx * BATTLE_CELL_W;
        const cy = BATTLE_ORIGIN_Y + gy * BATTLE_CELL_H;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + 1, cy + 1, 7, 2);
        ctx.fillRect(cx + 1, cy + 1, 2, 7);
        ctx.fillRect(cx + BATTLE_CELL_W - 8, cy + 1, 7, 2);
        ctx.fillRect(cx + BATTLE_CELL_W - 3, cy + 1, 2, 7);
        ctx.fillRect(cx + 1, cy + BATTLE_CELL_H - 3, 7, 2);
        ctx.fillRect(cx + 1, cy + BATTLE_CELL_H - 8, 2, 7);
        ctx.fillRect(cx + BATTLE_CELL_W - 8, cy + BATTLE_CELL_H - 3, 7, 2);
        ctx.fillRect(cx + BATTLE_CELL_W - 3, cy + BATTLE_CELL_H - 8, 2, 7);
      }
    }

    const activeUnit =
      (typeof battleEngine?.getActiveUnit === 'function' ? battleEngine.getActiveUnit() : null) ||
      battleEngine?.activeUnit ||
      (battleEngine?.activeUnitId ? units.find((u) => u && u.id === battleEngine.activeUnitId) : null);
    if (activeUnit) {
      const ax = safeNum(activeUnit.gx ?? activeUnit.col ?? activeUnit.x, NaN);
      const ay = safeNum(activeUnit.gy ?? activeUnit.row ?? activeUnit.y, NaN);
      if (Number.isFinite(ax) && Number.isFinite(ay)) {
        drawCellHighlight(
          Math.round(ax),
          Math.round(ay),
          `rgba(255, 224, 88, ${(0.22 + pulse * 0.16).toFixed(2)})`,
          PALETTE.uiActive
        );
      }
    }
  }

  renderBattle(battleEngine, hoverState = null, time = 0) {
    this._lastRenderKind = 'battle';
    const ctx = this.virtualCtx;
    if (!ctx) return;

    const safeTime = safeNum(time, 0);
    const theme = normalizeBattleTheme(
      battleEngine?.theme || battleEngine?.backdrop || battleEngine?.mapTheme
    );
    this._lastBattleTheme = theme;
    const shake = this.particles.getShakeOffset();

    if (typeof ctx.save === 'function') ctx.save();
    if (typeof ctx.scale === 'function') ctx.scale(HD_SCALE, HD_SCALE);
    if (typeof ctx.translate === 'function' && (shake.x !== 0 || shake.y !== 0)) {
      ctx.translate(shake.x, shake.y);
    }

    let units = [];
    if (typeof battleEngine?.getUnits === 'function') {
      units = battleEngine.getUnits() || [];
    } else if (Array.isArray(battleEngine?.units)) {
      units = battleEngine.units;
    } else if (battleEngine) {
      units = [...(battleEngine.allies || []), ...(battleEngine.enemies || [])];
    }

    // 1. Pixel-Art Battle Backdrop (1280x720 HD drawn across 640x360 logical = 1:1 physical pixels!)
    const bgSurf = this._getBattleBackdrop(theme);
    if (bgSurf && typeof ctx.drawImage === 'function') {
      ctx.drawImage(bgSurf, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    // 2. 10x6 Tactical Grid & Highlights over the real terrain
    this._drawBattleGrid(ctx, theme, battleEngine, hoverState, units, safeTime);

    // 3. Collect Obstacles & Units for Y-sorting
    const renderItems = [];
    const animFrame = Math.floor(safeTime * 4) % 3;

    const obstacles = battleEngine?.obstacles || battleEngine?.grid?.obstacleList || [];
    for (const obs of obstacles) {
      if (!obs) continue;
      const gx = safeNum(obs.gx ?? obs.col ?? obs.x, NaN);
      const gy = safeNum(obs.gy ?? obs.row ?? obs.y, NaN);
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) continue;
      const decorId =
        obs.decorId ||
        obs.type ||
        (theme === 'woods' ? 'tree_trunk' : theme === 'sanctum' ? 'pillar_base' : 'rock');
      const dec = this._resolveDecorDrawable(decorId, animFrame);
      renderItems.push({
        kind: 'obstacle',
        gx,
        gy,
        drawSrc: dec.drawSrc,
        width: dec.width,
        height: dec.height,
        sortY: gy * BATTLE_CELL_H + 10,
      });
    }

    for (const unit of units) {
      if (!unit || unit.removed) continue;
      const gx = safeNum(unit.animGx ?? unit.visualX ?? unit.gx ?? unit.col ?? unit.x, NaN);
      const gy = safeNum(unit.animGy ?? unit.visualY ?? unit.gy ?? unit.row ?? unit.y, NaN);
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) continue;

      const isEnemy =
        unit.team === 'enemy' ||
        unit.side === 'enemy' ||
        unit.faction === 'enemy' ||
        Boolean(unit.isEnemy) ||
        unit.isPlayer === false;
      const baseSprite = unit.spriteId || unit.id || (isEnemy ? 'slime_azure' : 'kaien');
      const spriteId =
        baseSprite === 'boss_valen' && (unit.phase === 2 || unit.isPhase2 || battleEngine?.valenPhase2)
          ? 'boss_valen_p2'
          : baseSprite;
      const visibleHp = safeNum(unit.displayHp ?? unit.hp, 0);
      const poseKey = visibleHp <= 0 && safeNum(unit.flashTimer, 0) <= 0 && unit.animPose !== 'hit'
        ? 'down'
        : unit.animPose || unit.pose || 'idle';
      const facing = unit.facing || unit.dir || (isEnemy ? 'left' : 'right');
      const walkDir = facing === 'up' || facing === 'down' || facing === 'left' || facing === 'right'
        ? facing
        : (isEnemy ? 'left' : 'right');
      const useDirectionalFrame =
        poseKey === 'walk' ||
        (poseKey === 'idle' && visibleHp > 0 && (walkDir === 'up' || (!isEnemy && walkDir === 'down')));
      const resolved = useDirectionalFrame
        ? this._resolveSpriteFieldDrawable(spriteId, walkDir, poseKey === 'walk' ? safeInt(unit.walkFrame, 1) : 1)
        : this._resolveSpriteBattleDrawable(spriteId, poseKey);

      renderItems.push({
        kind: 'unit',
        unit,
        isEnemy,
        spriteId,
        poseKey,
        useDirectionalFrame,
        visibleHp,
        sheet: resolved.sheet,
        drawSrc: resolved.drawSrc,
        width: resolved.width,
        height: resolved.height,
        facing: walkDir,
        gx,
        gy,
        sortY: gy * BATTLE_CELL_H + (visibleHp <= 0 ? 5 : 20),
      });
    }

    renderItems.sort((a, b) => a.sortY - b.sortY);

    // 4. Draw Y-sorted Obstacles and Battle Units
    for (const item of renderItems) {
      const centerX = BATTLE_ORIGIN_X + (item.gx + 0.5) * BATTLE_CELL_W;
      const footY = BATTLE_ORIGIN_Y + (item.gy + 0.88) * BATTLE_CELL_H;

      if (item.kind === 'obstacle') {
        if (item.drawSrc && typeof ctx.drawImage === 'function') {
          const dx = snapHd(centerX - item.width * 0.5);
          const dy = snapHd(footY - item.height + 2);
          ctx.drawImage(item.drawSrc, dx, dy, item.width, item.height);
        }
        continue;
      }

      const { unit, isEnemy, spriteId, poseKey, useDirectionalFrame, visibleHp, sheet, drawSrc, width, height, facing } = item;

      // Tactical 4-Way Facing Ring & Directional Arrowhead under alive units (makes front/side/back unmistakable!)
      if (visibleHp > 0 && typeof ctx.beginPath === 'function' && typeof ctx.ellipse === 'function') {
        const ringColor = isEnemy ? 'rgba(255, 84, 112, 0.72)' : 'rgba(110, 214, 255, 0.72)';
        const backArcColor = isEnemy ? 'rgba(109, 255, 179, 0.65)' : 'rgba(255, 224, 120, 0.38)';
        const fAng = facing === 'right' ? 0 : facing === 'down' ? Math.PI * 0.5 : facing === 'left' ? Math.PI : -Math.PI * 0.5;
        ctx.save();
        // Exposed back arc indicator on enemies so back-stab opportunities read instantly
        if (isEnemy) {
          ctx.beginPath();
          ctx.ellipse(centerX, footY - 1.5, 14, 5.5, 0, fAng + Math.PI - 0.85, fAng + Math.PI + 0.85);
          ctx.strokeStyle = backArcColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        // Front facing arc
        ctx.beginPath();
        ctx.ellipse(centerX, footY - 1.5, 14, 5.5, 0, fAng - 0.9, fAng + 0.9);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Crisp directional chevron tip pointing in `facing`
        const tipX = centerX + Math.cos(fAng) * 18;
        const tipY = (footY - 1.5) + Math.sin(fAng) * 7.5;
        const perpX = -Math.sin(fAng) * 3.2;
        const perpY = Math.cos(fAng) * 2.2;
        const baseX = centerX + Math.cos(fAng) * 13.5;
        const baseY = (footY - 1.5) + Math.sin(fAng) * 5.2;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(baseX + perpX, baseY + perpY);
        ctx.lineTo(baseX - perpX, baseY - perpY);
        ctx.closePath();
        ctx.fillStyle = isEnemy ? '#ff8ca3' : '#ffe885';
        ctx.fill();
        ctx.strokeStyle = PALETTE.outlineDark;
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }

      // Render stepping path trail behind actively walking units
      if (poseKey === 'walk' && Array.isArray(unit.walkTrail) && unit.walkTrail.length > 0) {
        const pts = [...unit.walkTrail, { col: item.gx, row: item.gy }];
        for (let i = 0; i < pts.length; i += 1) {
          const ptx = BATTLE_ORIGIN_X + (pts[i].col + 0.5) * BATTLE_CELL_W;
          const pty = BATTLE_ORIGIN_Y + (pts[i].row + 0.82) * BATTLE_CELL_H;
          if (i + 1 < pts.length) {
            const nx = BATTLE_ORIGIN_X + (pts[i + 1].col + 0.5) * BATTLE_CELL_W;
            const ny = BATTLE_ORIGIN_Y + (pts[i + 1].row + 0.82) * BATTLE_CELL_H;
            for (let s = 1; s <= 2; s += 1) {
              const u = s / 3;
              const dx = safeInt(ptx + (nx - ptx) * u, 0);
              const dy = safeInt(pty + (ny - pty) * u, 0);
              ctx.fillStyle = PALETTE.outlineDark;
              ctx.fillRect(dx - 2, dy - 2, 4, 4);
              ctx.fillStyle = '#9cf8ff';
              ctx.fillRect(dx - 1, dy - 1, 2, 2);
            }
          }
          ctx.fillStyle = PALETTE.outlineDark;
          ctx.fillRect(safeInt(ptx, 0) - 2, safeInt(pty, 0) - 2, 5, 5);
          ctx.fillStyle = '#ffe875';
          ctx.fillRect(safeInt(ptx, 0) - 1, safeInt(pty, 0) - 1, 3, 3);
        }
      }

      // Render motion afterimages during fast melee lunges / S-Crafts
      if (Array.isArray(unit.afterimages) && unit.afterimages.length > 0 && typeof ctx.drawImage === 'function') {
        for (const ghost of unit.afterimages) {
          const gPose = ghost.poseKey || 'attack';
          const gDir = ghost.facing || facing;
          const gRes = gPose === 'walk'
            ? this._resolveSpriteFieldDrawable(spriteId, gDir, safeInt(ghost.walkFrame, 1))
            : this._resolveSpriteBattleDrawable(spriteId, gPose);
          if (!gRes?.drawSrc) continue;
          const gcx = BATTLE_ORIGIN_X + (safeNum(ghost.gx, item.gx) + 0.5) * BATTLE_CELL_W;
          const gfy = BATTLE_ORIGIN_Y + (safeNum(ghost.gy, item.gy) + 0.88) * BATTLE_CELL_H;
          const gdy = safeInt(gfy - gRes.height + 4 + safeNum(ghost.offsetY, 0), 0);
          const gFlip = gPose !== 'walk' && (
            (gDir === 'left' && gRes.sheet.battleFacing === 'right') ||
            (gDir === 'right' && gRes.sheet.battleFacing === 'left')
          );
          if (typeof ctx.save === 'function') ctx.save();
          ctx.globalAlpha = Math.max(0.08, Math.min(0.65, safeNum(ghost.alpha, 0.35)));
          if (gFlip && typeof ctx.scale === 'function') {
            ctx.translate(snapHd(gcx), 0);
            ctx.scale(-1, 1);
            ctx.drawImage(gRes.drawSrc, snapHd(-gRes.width * 0.5), gdy, gRes.width, gRes.height);
          } else {
            ctx.drawImage(gRes.drawSrc, snapHd(gcx - gRes.width * 0.5), gdy, gRes.width, gRes.height);
          }
          if (typeof ctx.restore === 'function') ctx.restore();
        }
      }

      const idHash = String(unit.id || spriteId).length * 1.37;
      let idleBob = 0;
      let squashX = 1;
      let squashY = 1;
      if (poseKey === 'idle' && visibleHp > 0) {
        if (FLYING_SPRITES.has(spriteId)) {
          idleBob = Math.sin(safeTime * 4.0 + idHash) * 2.2;
        } else if (SLIME_SPRITES.has(spriteId)) {
          const jelly = Math.sin(safeTime * 5.2 + idHash) * 0.065;
          squashX = 1 + jelly;
          squashY = 1 - jelly;
        } else {
          idleBob = Math.sin(safeTime * 3.8 + idHash) > 0.55 ? -0.75 : 0;
        }
      }
      const shakeJitter = unit.shakeTimer > 0 && unit.flashTimer > 0
        ? (Math.sin(safeTime * 95) >= 0 ? 1 : -1)
        : 0;
      const drawW = width * squashX;
      const drawH = height * squashY;
      const yOffset = safeNum(unit.animOffsetY, 0) + idleBob;
      const drawX = snapHd(centerX - drawW * 0.5 + shakeJitter);
      const drawY = snapHd(footY - drawH + 4 + yOffset);

      // Field directional frames already match left/right/up/down facing; battle poses mirror via battleFacing
      const shouldFlip = !useDirectionalFrame && (
        (facing === 'left' && sheet.battleFacing === 'right') ||
        (facing === 'right' && sheet.battleFacing === 'left')
      );

      if (drawSrc && typeof ctx.drawImage === 'function') {
        if (shouldFlip && typeof ctx.save === 'function' && typeof ctx.scale === 'function') {
          ctx.save();
          ctx.translate(snapHd(centerX + shakeJitter), 0);
          ctx.scale(-1, 1);
          ctx.drawImage(drawSrc, snapHd(-drawW * 0.5), drawY, drawW, drawH);
          ctx.restore();
        } else {
          ctx.drawImage(drawSrc, drawX, drawY, drawW, drawH);
        }
      }

      const fx = safeInt(
        facing === 'left'
          ? centerX - 16
          : facing === 'right'
            ? centerX + 13
            : centerX - 1,
        0
      );
      const fy = safeInt(
        facing === 'up' ? footY - 8 : facing === 'down' ? footY + 1 : footY - 3,
        0
      );
      ctx.fillStyle = PALETTE.outlineDark;
      ctx.fillRect(fx - 1, fy - 1, 5, 5);
      ctx.fillStyle = isEnemy ? PALETTE.crimson[0] : PALETTE.gold[0];
      ctx.fillRect(fx, fy, 3, 3);

      if (visibleHp > 0) {
        const maxHp = Math.max(1, safeNum(unit.maxHp, 100));
        const hpRatio = Math.max(0, Math.min(1, visibleHp / maxHp));
        const barW = 34;
        const barX = safeInt(centerX - barW * 0.5, 0);
        const barY = safeInt(Math.max(BATTLE_ORIGIN_Y - 8, drawY - 4), 0);

        ctx.fillStyle = PALETTE.outlineDark;
        ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
        ctx.fillStyle = '#1b1e30';
        ctx.fillRect(barX, barY, barW, 3);
        ctx.fillStyle = isEnemy ? PALETTE.hpEnemy : PALETTE.hpGreen;
        ctx.fillRect(barX, barY, Math.max(1, Math.round(barW * hpRatio)), 3);

        const statuses = Array.isArray(unit.statuses)
          ? unit.statuses
          : unit.statuses && typeof unit.statuses === 'object'
            ? Object.keys(unit.statuses).filter((k) => unit.statuses[k])
            : [];
        for (let i = 0; i < Math.min(4, statuses.length); i += 1) {
          const st = statuses[i];
          const stId = typeof st === 'string' ? st : st?.id;
          const badgeCol = STATUS_BADGE_COLORS[stId] || PALETTE.gold[0];
          const bx = barX + i * 6;
          const by = barY - 6;
          ctx.fillStyle = PALETTE.outlineDark;
          ctx.fillRect(bx, by, 5, 5);
          ctx.fillStyle = badgeCol;
          ctx.fillRect(bx + 1, by + 1, 3, 3);
        }
      }
    }

    // 5. Battle Particles & Banners
    this.particles.render(ctx, 0, 0);
    this.particles.renderScreenOverlays(ctx);

    if (typeof ctx.restore === 'function') ctx.restore();
  }

  // ---------- 2x Nearest-Neighbor Display Blit ----------

  drawWidescreenBackdrop(bgDrawable = null) {
    if (!this.displayCtx || this.uiOffsetX <= 0) return;
    const ctx = this.displayCtx;
    const dw = this.displayWidth;
    const dh = this.displayHeight;
    const ox = this.uiOffsetX;

    ctx.fillStyle = '#120a09';
    ctx.fillRect(0, 0, dw, dh);

    if (bgDrawable && typeof ctx.drawImage === 'function') {
      try {
        ctx.drawImage(bgDrawable, 0, 0, dw, dh);
      } catch {
        // Ignore incomplete drawable
      }
    }

    ctx.fillStyle = 'rgba(10, 6, 5, 0.56)';
    ctx.fillRect(0, 0, ox, dh);
    ctx.fillRect(ox + DISPLAY_WIDTH, 0, Math.max(0, dw - (ox + DISPLAY_WIDTH)), dh);

    ctx.fillStyle = 'rgba(179, 136, 68, 0.35)';
    ctx.fillRect(Math.max(0, ox - 1), 0, 1, dh);
    ctx.fillRect(Math.min(dw - 1, ox + DISPLAY_WIDTH), 0, 1, dh);
  }

  blitToDisplay() {
    if (!this.displayCtx || !this.virtualSurface) return;
    if ('imageSmoothingEnabled' in this.displayCtx) {
      this.displayCtx.imageSmoothingEnabled = false;
    }
    if (typeof this.displayCtx.drawImage !== 'function') return;

    if (this._lastRenderKind === 'field') {
      const src = this.fieldSurface || this.virtualSurface;
      this.displayCtx.drawImage(
        src,
        0,
        0,
        this.fieldViewWidth * HD_SCALE,
        this.fieldViewHeight * HD_SCALE,
        0,
        0,
        this.displayWidth,
        this.displayHeight
      );
      return;
    }

    if (this.uiOffsetX > 0) {
      this.drawWidescreenBackdrop(this._getBattleBackdrop(this._lastBattleTheme));
    }
    this.displayCtx.drawImage(
      this.virtualSurface,
      0,
      0,
      VIRTUAL_WIDTH * HD_SCALE,
      VIRTUAL_HEIGHT * HD_SCALE,
      this.uiOffsetX,
      0,
      DISPLAY_WIDTH,
      DISPLAY_HEIGHT
    );
  }
}

__exports.Renderer = Renderer;

  });

  // --- src/audio/soundEngine.mjs ---
  __define('src/audio/soundEngine.mjs', function(__require, __exports) {
const { BGM_IDS, SFX_IDS } = __require('src/core/constants.mjs');

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 32-step (8th-note = 4 bars of 4/4) FM/Chiptune BGM arrangements
const BGM_TRACKS = Object.freeze({
  title: {
    bpm: 94,
    leadWave: 'triangle',
    fmRatio: 2,
    fmDepth: 85,
    lead: [
      62, null, 69, null, 65, null, 64, 62,
      65, null, 67, null, 69, null, null, null,
      70, null, 69, 67, 65, null, 64, null,
      62, null, 64, null, 61, null, null, null,
    ],
    pad: [
      [50, 57, 62], null, null, null, null, null, null, null,
      [46, 53, 58], null, null, null, null, null, null, null,
      [48, 55, 60], null, null, null, null, null, null, null,
      [45, 52, 57], null, null, null, [45, 52, 55], null, null, null,
    ],
    bass: [
      38, null, 45, null, 38, null, 45, null,
      34, null, 41, null, 34, null, 41, null,
      36, null, 43, null, 36, null, 43, null,
      33, null, 40, null, 33, null, 40, null,
    ],
    drums: [
      'k', null, null, null, 'h', null, null, null,
      'k', null, null, null, 'h', null, null, null,
      'k', null, null, null, 'h', null, null, null,
      'k', null, null, null, 'h', null, 'h', null,
    ],
  },
  town: {
    bpm: 106,
    leadWave: 'triangle',
    fmRatio: 1,
    fmDepth: 32,
    lead: [
      60, null, 64, 67, 72, null, 71, 67,
      69, null, 67, 64, 62, null, null, null,
      64, null, 67, 69, 67, null, 64, 60,
      62, null, 65, 64, 60, null, null, null,
    ],
    pad: [
      [48, 52, 55], null, null, null, null, null, null, null,
      [45, 48, 52], null, null, null, null, null, null, null,
      [41, 45, 48], null, null, null, null, null, null, null,
      [43, 47, 50], null, null, null, null, null, null, null,
    ],
    bass: [
      36, null, 43, null, 36, null, 43, null,
      33, null, 40, null, 33, null, 40, null,
      29, null, 36, null, 29, null, 36, null,
      31, null, 38, null, 31, null, 38, null,
    ],
    drums: [
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, 's', null, 'h', null,
    ],
  },
  field: {
    bpm: 124,
    leadWave: 'square',
    fmRatio: 1,
    fmDepth: 95,
    lead: [
      67, null, 71, 74, 79, null, 78, 74,
      76, null, 74, 71, 74, null, null, null,
      72, null, 71, 69, 67, null, 69, 71,
      69, null, 66, null, 67, null, null, null,
    ],
    pad: [
      [43, 47, 50], null, null, null, null, null, null, null,
      [40, 43, 47], null, null, null, null, null, null, null,
      [48, 52, 55], null, null, null, null, null, null, null,
      [50, 54, 57], null, null, null, null, null, null, null,
    ],
    bass: [
      43, 43, null, 43, 47, null, 50, null,
      40, 40, null, 40, 43, null, 47, null,
      36, 36, null, 36, 40, null, 43, null,
      38, 38, null, 38, 45, null, 50, null,
    ],
    drums: [
      'k', null, 'h', null, 's', null, 'h', null,
      'k', 'k', 'h', null, 's', null, 'h', null,
      'k', null, 'h', null, 's', null, 'h', null,
      'k', null, 'h', 'k', 's', null, 's', 'h',
    ],
  },
  woods: {
    bpm: 98,
    leadWave: 'sine',
    fmRatio: 3,
    fmDepth: 120,
    lead: [
      64, null, 71, null, 69, 67, 66, null,
      67, null, 64, null, 62, null, null, null,
      64, 67, 71, null, 74, null, 73, 71,
      69, null, 67, 66, 64, null, null, null,
    ],
    pad: [
      [40, 47, 52], null, null, null, null, null, null, null,
      [45, 52, 57], null, null, null, null, null, null, null,
      [48, 55, 60], null, null, null, null, null, null, null,
      [47, 54, 59], null, null, null, null, null, null, null,
    ],
    bass: [
      40, null, null, 47, 40, null, 47, null,
      45, null, null, 52, 45, null, 52, null,
      36, null, null, 43, 36, null, 43, null,
      35, null, null, 42, 35, null, 42, null,
    ],
    drums: [
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, 'h', null, 'h', null,
    ],
  },
  dungeon: {
    bpm: 112,
    leadWave: 'sawtooth',
    fmRatio: 2.5,
    fmDepth: 110,
    lead: [
      57, null, 60, null, 64, null, 65, 64,
      60, null, 59, null, 57, null, null, null,
      62, null, 65, null, 64, 62, 60, null,
      59, null, 56, null, 57, null, null, null,
    ],
    pad: [
      [45, 48, 52], null, null, null, null, null, null, null,
      [41, 45, 48], null, null, null, null, null, null, null,
      [38, 41, 45], null, null, null, null, null, null, null,
      [40, 44, 47], null, null, null, null, null, null, null,
    ],
    bass: [
      33, null, 33, null, 45, null, 33, null,
      29, null, 29, null, 41, null, 29, null,
      38, null, 38, null, 50, null, 38, null,
      40, null, 40, null, 44, null, 40, null,
    ],
    drums: [
      'k', null, null, 'h', 's', null, null, 'h',
      'k', null, 'k', null, 's', null, 'h', null,
      'k', null, null, 'h', 's', null, null, 'h',
      'k', null, 's', null, 'k', 's', 'h', null,
    ],
  },
  battle: {
    bpm: 144,
    leadWave: 'square',
    fmRatio: 2,
    fmDepth: 150,
    lead: [
      64, 67, 71, null, 72, 71, 69, 67,
      71, null, 69, 67, 66, null, 67, 69,
      72, 71, 69, 67, 69, 67, 66, 64,
      67, null, 66, null, 64, null, 71, null,
    ],
    pad: [
      [40, 47, 52], null, null, null, null, null, null, null,
      [36, 43, 48], null, null, null, null, null, null, null,
      [38, 45, 50], null, null, null, null, null, null, null,
      [35, 42, 47], null, null, null, null, null, null, null,
    ],
    bass: [
      40, 52, 40, 52, 40, 52, 40, 52,
      36, 48, 36, 48, 36, 48, 36, 48,
      38, 50, 38, 50, 38, 50, 38, 50,
      35, 47, 35, 47, 35, 47, 38, 50,
    ],
    drums: [
      'k', 'h', 's', 'h', 'k', 'h', 's', 'h',
      'k', 'h', 's', 'k', 'k', 'h', 's', 'h',
      'k', 'h', 's', 'h', 'k', 'h', 's', 'h',
      'k', 'k', 's', 'h', 'k', 's', 's', 'c',
    ],
  },
  boss: {
    bpm: 158,
    leadWave: 'sawtooth',
    fmRatio: 1,
    fmDepth: 210,
    lead: [
      60, 63, 67, 72, 71, 67, 68, 67,
      65, 67, 68, 72, 74, null, 71, null,
      72, 75, 74, 72, 71, 68, 67, 65,
      63, 65, 67, 71, 72, null, null, null,
    ],
    pad: [
      [36, 43, 48], null, null, null, null, null, null, null,
      [32, 39, 44], null, null, null, null, null, null, null,
      [29, 36, 41], null, null, null, null, null, null, null,
      [31, 38, 43], null, null, null, null, null, null, null,
    ],
    bass: [
      36, 36, 48, 36, 36, 36, 48, 36,
      32, 32, 44, 32, 32, 32, 44, 32,
      29, 29, 41, 29, 29, 29, 41, 29,
      31, 31, 43, 31, 31, 38, 43, 47,
    ],
    drums: [
      'c', 'h', 's', 'h', 'k', 'k', 's', 'h',
      'k', 'h', 's', 'k', 'k', 'h', 's', 'h',
      'k', 'h', 's', 'h', 'k', 'k', 's', 'h',
      'k', 's', 'k', 's', 'k', 's', 's', 'c',
    ],
  },
  victory: {
    bpm: 132,
    leadWave: 'square',
    fmRatio: 1,
    fmDepth: 85,
    lead: [
      65, 65, 65, 69, 72, null, 70, 72,
      74, null, 72, 70, 69, null, null, null,
      67, 69, 70, 72, 74, null, 72, 69,
      67, null, 72, null, 69, null, null, null,
    ],
    pad: [
      [41, 45, 48], null, null, null, null, null, null, null,
      [46, 50, 53], null, null, null, null, null, null, null,
      [48, 52, 55], null, null, null, null, null, null, null,
      [41, 45, 48], null, null, null, null, null, null, null,
    ],
    bass: [
      41, null, 48, null, 41, null, 48, null,
      46, null, 53, null, 46, null, 53, null,
      48, null, 55, null, 48, null, 55, null,
      41, null, 48, null, 41, null, 48, null,
    ],
    drums: [
      'c', null, 'h', null, 's', null, 'h', null,
      'k', null, 'h', 'k', 's', null, 'h', null,
      'k', null, 'h', null, 's', null, 'h', null,
      'k', 'k', 's', null, 'k', null, 'c', null,
    ],
  },
});

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.volume = 0.45;
    this.currentBgmId = null;
    this.stepIndex = 0;
    this.nextStepTime = 0;
    this._timer = null;
    this._disposed = false;
  }

  _getAudioContextCtor() {
    if (typeof globalThis === 'undefined') return null;
    return globalThis.AudioContext || globalThis.webkitAudioContext || null;
  }

  unlock() {
    if (this._disposed) return false;
    const AudioCtx = this._getAudioContextCtor();
    if (!AudioCtx) return false;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.bgmGain.gain.value = 0.34;
        this.sfxGain.gain.value = 0.68;

        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Pre-bake 1s white noise buffer for percussion & elemental SFX
        const sampleRate = this.ctx.sampleRate || 44100;
        const buf = this.ctx.createBuffer(1, sampleRate, sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      } catch {
        this.ctx = null;
        return false;
      }
    }

    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }

    if (this.currentBgmId && !this._timer) {
      this._startSequencer();
    }
    return true;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._applyMasterGain();
    return this.muted;
  }

  setVolume(v) {
    const num = Number(v);
    if (!Number.isFinite(num)) return;
    this.volume = Math.max(0, Math.min(1, num));
    this._applyMasterGain();
  }

  _applyMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    const now = this.ctx.currentTime || 0;
    try {
      this.masterGain.gain.setValueAtTime(target, now);
    } catch {
      this.masterGain.gain.value = target;
    }
  }

  playBgm(bgmId) {
    if (this._disposed) return;
    if (!bgmId) {
      this.stopBgm();
      return;
    }
    if (!BGM_IDS.includes(bgmId) && !BGM_TRACKS[bgmId]) return;
    if (this.currentBgmId === bgmId && this._timer) return;

    this.currentBgmId = bgmId;
    this.stepIndex = 0;

    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
      this._startSequencer();
    }
  }

  setBgm(bgmId) {
    this.playBgm(bgmId);
  }

  stopBgm() {
    this.currentBgmId = null;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  _startSequencer() {
    if (this._timer) clearInterval(this._timer);
    if (!this.ctx || !this.currentBgmId) return;
    this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.02);
    this._timer = setInterval(() => this._scheduleAhead(), 45);
  }

  _scheduleAhead() {
    if (!this.ctx || !this.currentBgmId || this._disposed) return;
    if (this.ctx.state === 'suspended') return;
    const track = BGM_TRACKS[this.currentBgmId];
    if (!track) return;

    const stepSec = 60 / track.bpm / 2;
    const horizon = this.ctx.currentTime + 0.14;
    while (this.nextStepTime < horizon) {
      this._playTrackStep(track, this.stepIndex, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  _playTrackStep(track, step, t, stepSec) {
    const leadNote = track.lead?.[step];
    if (leadNote) {
      this._tone({
        freq: midiToFreq(leadNote),
        type: track.leadWave || 'triangle',
        startTime: t,
        duration: stepSec * 1.35,
        gain: 0.14,
        target: this.bgmGain,
        fmRatio: track.fmRatio || 2,
        fmDepth: track.fmDepth || 70,
        attack: 0.012,
        release: 0.08,
      });
    }

    const padChord = track.pad?.[step];
    if (Array.isArray(padChord)) {
      padChord.forEach((midi) => {
        this._tone({
          freq: midiToFreq(midi),
          type: 'sine',
          startTime: t,
          duration: stepSec * 7.6,
          gain: 0.045,
          target: this.bgmGain,
          attack: 0.06,
          release: 0.18,
        });
      });
    }

    const bassNote = track.bass?.[step];
    if (bassNote) {
      this._tone({
        freq: midiToFreq(bassNote),
        type: 'triangle',
        startTime: t,
        duration: stepSec * 0.9,
        gain: 0.18,
        target: this.bgmGain,
        fmRatio: 1,
        fmDepth: 25,
        attack: 0.008,
        release: 0.05,
      });
    }

    const drum = track.drums?.[step];
    if (drum) {
      this._playDrum(drum, t);
    }
  }

  _playDrum(kind, t) {
    if (!this.ctx || !this.bgmGain) return;
    if (kind === 'k') {
      this._tone({
        freq: 135,
        slideToFreq: 42,
        type: 'sine',
        startTime: t,
        duration: 0.12,
        gain: 0.24,
        target: this.bgmGain,
        attack: 0.003,
        release: 0.08,
      });
    } else if (kind === 's') {
      this._noise({
        startTime: t,
        duration: 0.09,
        gain: 0.12,
        filterType: 'highpass',
        filterFreq: 1100,
        target: this.bgmGain,
      });
      this._tone({
        freq: 185,
        slideToFreq: 95,
        type: 'triangle',
        startTime: t,
        duration: 0.07,
        gain: 0.09,
        target: this.bgmGain,
        attack: 0.002,
        release: 0.05,
      });
    } else if (kind === 'h') {
      this._noise({
        startTime: t,
        duration: 0.04,
        gain: 0.055,
        filterType: 'highpass',
        filterFreq: 5200,
        target: this.bgmGain,
      });
    } else if (kind === 'c') {
      this._noise({
        startTime: t,
        duration: 0.28,
        gain: 0.13,
        filterType: 'highpass',
        filterFreq: 3400,
        target: this.bgmGain,
      });
    }
  }

  _tone({
    freq,
    slideToFreq = null,
    type = 'triangle',
    startTime,
    duration = 0.12,
    gain = 0.18,
    target = null,
    fmRatio = 0,
    fmDepth = 0,
    attack = 0.008,
    release = 0.05,
  }) {
    if (!this.ctx || !target) return;
    try {
      const t0 = startTime ?? this.ctx.currentTime;
      const tEnd = t0 + Math.max(0.02, duration);
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), tEnd);
      }

      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(Math.max(0.001, gain), t0 + Math.min(attack, duration * 0.4));
      const releaseStart = Math.max(t0 + attack, tEnd - release);
      amp.gain.setValueAtTime(Math.max(0.001, gain), releaseStart);
      amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      let modOsc = null;
      if (fmRatio > 0 && fmDepth > 0) {
        modOsc = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();
        modOsc.type = 'sine';
        modOsc.frequency.setValueAtTime(freq * fmRatio, t0);
        modGain.gain.setValueAtTime(fmDepth, t0);
        modGain.gain.exponentialRampToValueAtTime(1, tEnd);
        modOsc.connect(modGain);
        modGain.connect(osc.frequency);
        modOsc.start(t0);
        modOsc.stop(tEnd + 0.02);
      }

      osc.connect(amp);
      amp.connect(target);
      osc.start(t0);
      osc.stop(tEnd + 0.02);
    } catch {
      // Ignore audio scheduling errors in restricted states
    }
  }

  _noise({
    startTime,
    duration = 0.1,
    gain = 0.15,
    filterType = 'bandpass',
    filterFreq = 1200,
    slideFilterTo = null,
    target = null,
  }) {
    if (!this.ctx || !this.noiseBuffer || !target) return;
    try {
      const t0 = startTime ?? this.ctx.currentTime;
      const tEnd = t0 + Math.max(0.02, duration);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, t0);
      if (slideFilterTo) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideFilterTo), tEnd);
      }

      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(Math.max(0.001, gain), t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      src.connect(filter);
      filter.connect(amp);
      amp.connect(target);
      src.start(t0);
      src.stop(tEnd + 0.02);
    } catch {
      // Ignore
    }
  }

  playSfx(sfxId) {
    if (this._disposed || !SFX_IDS.includes(sfxId)) return;
    if (!this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const t = this.ctx.currentTime || 0;
    const out = this.sfxGain;

    switch (sfxId) {
      case 'cursor':
        this._tone({ freq: 680, slideToFreq: 880, type: 'triangle', startTime: t, duration: 0.045, gain: 0.16, target: out });
        break;
      case 'confirm':
        this._tone({ freq: 523.25, type: 'triangle', startTime: t, duration: 0.07, gain: 0.18, target: out });
        this._tone({ freq: 783.99, type: 'triangle', startTime: t + 0.055, duration: 0.12, gain: 0.2, target: out });
        break;
      case 'cancel':
        this._tone({ freq: 440, slideToFreq: 260, type: 'triangle', startTime: t, duration: 0.11, gain: 0.18, target: out });
        break;
      case 'step':
        this._noise({ startTime: t, duration: 0.055, gain: 0.09, filterType: 'lowpass', filterFreq: 420, target: out });
        break;
      case 'chest':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._tone({ freq: f, type: 'triangle', startTime: t + idx * 0.065, duration: 0.16, gain: 0.2, fmRatio: 2, fmDepth: 60, target: out });
        });
        break;
      case 'switch':
        this._tone({ freq: 240, slideToFreq: 480, type: 'square', startTime: t, duration: 0.08, gain: 0.14, target: out });
        this._tone({ freq: 720, type: 'sine', startTime: t + 0.06, duration: 0.14, gain: 0.18, target: out });
        break;
      case 'slash':
        this._noise({ startTime: t, duration: 0.14, gain: 0.24, filterType: 'bandpass', filterFreq: 2400, slideFilterTo: 500, target: out });
        this._tone({ freq: 920, slideToFreq: 280, type: 'sawtooth', startTime: t, duration: 0.1, gain: 0.16, target: out });
        break;
      case 'crit':
        this._noise({ startTime: t, duration: 0.2, gain: 0.3, filterType: 'bandpass', filterFreq: 3200, slideFilterTo: 350, target: out });
        this._tone({ freq: 1180, slideToFreq: 210, type: 'sawtooth', startTime: t, duration: 0.16, gain: 0.24, fmRatio: 2, fmDepth: 190, target: out });
        this._tone({ freq: 150, slideToFreq: 45, type: 'sine', startTime: t + 0.02, duration: 0.18, gain: 0.3, target: out });
        break;
      case 'bow':
        this._tone({ freq: 520, slideToFreq: 220, type: 'triangle', startTime: t, duration: 0.08, gain: 0.2, target: out });
        this._noise({ startTime: t + 0.02, duration: 0.11, gain: 0.16, filterType: 'bandpass', filterFreq: 3600, slideFilterTo: 1200, target: out });
        break;
      case 'fire':
        this._noise({ startTime: t, duration: 0.28, gain: 0.28, filterType: 'bandpass', filterFreq: 900, slideFilterTo: 260, target: out });
        this._tone({ freq: 220, slideToFreq: 85, type: 'sawtooth', startTime: t, duration: 0.24, gain: 0.16, fmRatio: 1.5, fmDepth: 130, target: out });
        break;
      case 'ice':
        [1320, 1760, 2093, 2637].forEach((f, i) => {
          this._tone({ freq: f, type: 'sine', startTime: t + i * 0.035, duration: 0.18, gain: 0.14, fmRatio: 3, fmDepth: 160, target: out });
        });
        break;
      case 'thunder':
        this._noise({ startTime: t, duration: 0.28, gain: 0.32, filterType: 'highpass', filterFreq: 1600, slideFilterTo: 240, target: out });
        this._tone({ freq: 440, slideToFreq: 55, type: 'sawtooth', startTime: t, duration: 0.26, gain: 0.24, fmRatio: 2.3, fmDepth: 280, target: out });
        break;
      case 'heal':
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          this._tone({ freq: f, type: 'sine', startTime: t + i * 0.055, duration: 0.22, gain: 0.16, fmRatio: 2, fmDepth: 45, target: out });
        });
        break;
      case 'buff':
        this._tone({ freq: 392, slideToFreq: 784, type: 'triangle', startTime: t, duration: 0.22, gain: 0.18, fmRatio: 2, fmDepth: 90, target: out });
        this._tone({ freq: 587.33, type: 'sine', startTime: t + 0.1, duration: 0.2, gain: 0.14, target: out });
        break;
      case 'hit':
        this._tone({ freq: 165, slideToFreq: 42, type: 'sine', startTime: t, duration: 0.14, gain: 0.28, target: out });
        this._noise({ startTime: t, duration: 0.09, gain: 0.2, filterType: 'lowpass', filterFreq: 900, target: out });
        break;
      case 'levelup':
        [523.25, 659.25, 783.99, 880, 1046.5].forEach((f, i) => {
          this._tone({ freq: f, type: 'square', startTime: t + i * 0.075, duration: i === 4 ? 0.34 : 0.11, gain: 0.15, fmRatio: 1, fmDepth: 75, target: out });
        });
        break;
      case 'scraft':
        this._tone({ freq: 220, slideToFreq: 880, type: 'sawtooth', startTime: t, duration: 0.22, gain: 0.22, fmRatio: 2, fmDepth: 220, target: out });
        this._noise({ startTime: t + 0.18, duration: 0.34, gain: 0.32, filterType: 'bandpass', filterFreq: 1800, slideFilterTo: 220, target: out });
        [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
          this._tone({ freq: f, type: 'sawtooth', startTime: t + 0.2, duration: 0.42, gain: 0.14, fmRatio: 1, fmDepth: 120, target: out });
        });
        break;
      default:
        break;
    }
  }

  dispose() {
    this._disposed = true;
    this.stopBgm();
    if (this.ctx) {
      try {
        if (typeof this.ctx.close === 'function') {
          this.ctx.close().catch(() => {});
        }
      } catch {
        // Ignore
      }
      this.ctx = null;
    }
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
  }
}

__exports.SoundEngine = SoundEngine;

  });

  // --- src/data/quests.mjs ---
  __define('src/data/quests.mjs', function(__require, __exports) {
// Guild quest definitions for 《홍연의 성흔: 에스텔리아 연대기》

const QUESTS = Object.freeze({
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

function getQuest(id) {
  return QUESTS[id] || null;
}

function getAllQuests() {
  return Object.values(QUESTS);
}

__exports.QUESTS = QUESTS;
__exports.getQuest = getQuest;
__exports.getAllQuests = getAllQuests;

  });

  // --- src/world/worldEngine.mjs ---
  __define('src/world/worldEngine.mjs', function(__require, __exports) {
const { TILE_SIZE, DIR_VECTORS } = __require('src/core/constants.mjs');
const { nextLevelXp, createHeroInstance } = __require('src/core/contracts.mjs');
const { getMap } = __require('src/data/maps.mjs');
const { getQuest } = __require('src/data/quests.mjs');
const { HERO_DEFS } = __require('src/data/heroes.mjs');

const WALK_SPEED = 135;
const SPRINT_SPEED = 210;
const SYMBOL_PATROL_SPEED = 56;
const SYMBOL_CHASE_SPEED = 94;
const NPC_WANDER_SPEED = 26;
const FOLLOWER_SPACING_PX = 14;
const MAX_TRAIL_POINTS = 48;
const PLAYER_HALF_W = 10;
const PLAYER_HALF_H = 10;

const IDLE_LOOK_CYCLES = Object.freeze({
  down: ['down', 'left', 'down', 'right'],
  up: ['up', 'left', 'up', 'right'],
  left: ['left', 'up', 'left', 'down'],
  right: ['right', 'up', 'right', 'down'],
});

function dirFromDelta(dx, dy, fallback = 'down') {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

class WorldEngine {
  constructor() {
    this.symbolStates = new Map();
    this.npcStates = new Map();
    this._npcMapId = null;
    this.postBattleGraceTimer = 0;
    this.isMoving = false;
    this._blockedPortalCooldown = 0;
    this._activeTriggerCooldown = 0;
    this._firedTriggers = new Set();
    this._stepAccum = 0;
  }

  grantPostBattleGrace(seconds = 2.0) {
    this.postBattleGraceTimer = Math.max(this.postBattleGraceTimer, seconds);
  }

  getMapForState(state) {
    return getMap(state?.world?.mapId || 'elmheart_town');
  }

  initMap(state, mapId = null, spawnKey = 'default') {
    const targetId = mapId || state.world.mapId;
    const map = getMap(targetId);
    if (!map) {
      throw new Error(`Unknown mapId: ${targetId}`);
    }
    const spawn = map.spawns?.[spawnKey] || map.spawns?.default || { x: 2, y: 2, dir: 'down' };
    state.world.mapId = map.id;
    state.world.x = spawn.x * TILE_SIZE;
    state.world.y = spawn.y * TILE_SIZE;
    state.world.dir = spawn.dir || 'down';
    state.world.trail = this._buildInitialTrail(state.world.x, state.world.y, state.world.dir);
    this._firedTriggers.clear();
    this._blockedPortalCooldown = 0;
    this._initSymbolsForMap(map, state);
    this._initNpcsForMap(map);
    this._ensureRuinsResonanceInit(state, map);
    return map;
  }

  _buildInitialTrail(x, y, dir) {
    const vec = DIR_VECTORS[dir] || DIR_VECTORS.down;
    const trail = [];
    for (let i = 0; i < 12; i++) {
      trail.push({
        x: x - vec.dx * i * 4,
        y: y - vec.dy * i * 4,
        dir,
      });
    }
    return trail;
  }

  _initSymbolsForMap(map, state) {
    this.symbolStates.clear();
    for (const sym of map.symbols || []) {
      if (state.world.defeatedSymbols?.[sym.id]) continue;
      this.symbolStates.set(sym.id, {
        id: sym.id,
        groupId: sym.groupId,
        enemySpriteId: sym.enemySpriteId,
        x: sym.x * TILE_SIZE,
        y: sym.y * TILE_SIZE,
        dir: 'down',
        patrol: sym.patrol || [{ x: sym.x, y: sym.y }],
        patrolIdx: 0,
        sightRange: sym.sightRange ?? 4,
        chasing: false,
        alertTimer: 0,
        alertJump: 0,
        emote: null,
        pauseTimer: 0,
        animTime: 0,
      });
    }
  }

  _initNpcsForMap(map) {
    this.npcStates.clear();
    this._npcMapId = map.id;
    const npcs = map.npcs || [];
    for (let idx = 0; idx < npcs.length; idx += 1) {
      const npc = npcs[idx];
      const homeX = npc.x * TILE_SIZE;
      const homeY = npc.y * TILE_SIZE;
      this.npcStates.set(npc.id, {
        id: npc.id,
        npc,
        homeX,
        homeY,
        px: homeX,
        py: homeY,
        dir: npc.dir || 'down',
        baseDir: npc.dir || 'down',
        moving: false,
        animTime: 0,
        walkFrame: 1,
        pauseTimer: 1.0 + (idx % 3) * 0.7,
        lookTimer: 2.2 + (idx % 4) * 0.8,
        lookStep: 0,
        targetPx: null,
        targetPy: null,
      });
    }
  }

  _ensureRuinsResonanceInit(state, map) {
    if (!state?.world || !map?.switches?.length) return;
    const hasResonance = map.switches.some((sw) => sw.puzzleGroup === 'ruins_resonance');
    if (!hasResonance) return;
    if (!state.world.switches) state.world.switches = {};
    if (!state.world.switches._resInit) {
      for (const sw of map.switches) {
        if (sw.puzzleGroup === 'ruins_resonance') {
          state.world.switches[sw.id] = Boolean(sw.defaultOn);
        }
      }
      state.world.switches._resInit = true;
    }
  }

  ensureNpcsInitialized(state) {
    const map = this.getMapForState(state);
    if (!map) return;
    const npcs = map.npcs || [];
    if (this._npcMapId !== map.id || (this.npcStates.size === 0 && npcs.length > 0)) {
      this._initNpcsForMap(map);
    }
  }

  getActiveNpcs(state) {
    this.ensureNpcsInitialized(state);
    const flags = state?.flags || {};
    const list = [];
    for (const st of this.npcStates.values()) {
      const npc = st.npc;
      if (!npc || npc.visible === false) continue;
      if (npc.requireFlag && !flags[npc.requireFlag]) continue;
      if (npc.hideFlag && flags[npc.hideFlag]) continue;
      list.push({
        ...npc,
        px: st.px,
        py: st.py,
        dir: st.dir,
        moving: st.moving,
        animFrame: st.walkFrame,
        animTime: st.animTime,
      });
    }
    return list;
  }

  ensureSymbolsInitialized(state) {
    const map = this.getMapForState(state);
    if (!map) return;
    this.ensureNpcsInitialized(state);
    this._ensureRuinsResonanceInit(state, map);
    const expectedIds = (map.symbols || []).filter((s) => !state.world.defeatedSymbols?.[s.id]);
    if (this.symbolStates.size === 0 && expectedIds.length > 0) {
      this._initSymbolsForMap(map, state);
    }
  }

  getActiveSymbols(state) {
    this.ensureSymbolsInitialized(state);
    const list = [];
    for (const sym of this.symbolStates.values()) {
      if (!state.world.defeatedSymbols?.[sym.id]) {
        list.push(sym);
      }
    }
    return list;
  }

  isTileSolid(state, map, tx, ty) {
    if (!map) return true;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    let solid = Boolean(map.collision?.[ty]?.[tx]);
    if (solid && map.switches?.length) {
      for (const sw of map.switches) {
        if (!state.world.switches?.[sw.id] || !sw.opensTiles) continue;
        for (const tile of sw.opensTiles) {
          if (tile.x === tx && tile.y === ty) {
            solid = Boolean(tile.solid);
          }
        }
      }
    }
    return solid;
  }

  getEffectiveTile(state, map, tx, ty) {
    if (!map || tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) {
      return { ground: 'void', decor: null, overhead: null, solid: true };
    }
    let ground = map.ground[ty][tx];
    let decor = map.decor[ty][tx];
    let overhead = map.overhead[ty][tx];
    let solid = Boolean(map.collision[ty][tx]);

    if (map.switches?.length) {
      for (const sw of map.switches) {
        if (!state.world.switches?.[sw.id] || !sw.opensTiles) continue;
        for (const tile of sw.opensTiles) {
          if (tile.x === tx && tile.y === ty) {
            if (tile.ground !== undefined) ground = tile.ground;
            if (tile.decor !== undefined) decor = tile.decor;
            if (tile.overhead !== undefined) overhead = tile.overhead;
            solid = Boolean(tile.solid);
          }
        }
      }
    }

    return { ground, decor, overhead, solid };
  }

  _isRectWalkable(state, map, px, py) {
    const cx = px + TILE_SIZE / 2;
    const cy = py + TILE_SIZE / 2 + 4;
    const minX = cx - PLAYER_HALF_W;
    const maxX = cx + PLAYER_HALF_W;
    const minY = cy - PLAYER_HALF_H;
    const maxY = cy + PLAYER_HALF_H;

    const leftTile = Math.floor(minX / TILE_SIZE);
    const rightTile = Math.floor(maxX / TILE_SIZE);
    const topTile = Math.floor(minY / TILE_SIZE);
    const bottomTile = Math.floor(maxY / TILE_SIZE);

    for (let ty = topTile; ty <= bottomTile; ty++) {
      for (let tx = leftTile; tx <= rightTile; tx++) {
        if (this.isTileSolid(state, map, tx, ty)) return false;
      }
    }

    // Collide lightly with NPCs and solid world objects (unopened/opened chests, switches, nodes)
    const activeNpcs = this.getActiveNpcs(state);
    for (const npc of activeNpcs) {
      const ex = (npc.px ?? npc.x * TILE_SIZE) + TILE_SIZE / 2;
      const ey = (npc.py ?? npc.y * TILE_SIZE) + TILE_SIZE / 2 + 2;
      if (Math.abs(cx - ex) < 18 && Math.abs(cy - ey) < 16) {
        return false;
      }
    }
    const blockEntities = [
      ...(map.chests || []),
      ...(map.switches || []),
      ...(map.nodes || []),
    ];
    for (const ent of blockEntities) {
      const ex = ent.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = ent.y * TILE_SIZE + TILE_SIZE / 2 + 2;
      if (Math.abs(cx - ex) < 18 && Math.abs(cy - ey) < 16) {
        return false;
      }
    }
    return true;
  }

  _recordTrail(state, x, y, dir) {
    if (!Array.isArray(state.world.trail)) {
      state.world.trail = [];
    }
    const trail = state.world.trail;
    const head = trail[0];
    if (!head) {
      trail.unshift({ x, y, dir });
      return;
    }
    const dist = Math.hypot(x - head.x, y - head.y);
    if (dist >= 3.5) {
      trail.unshift({ x, y, dir });
      if (trail.length > MAX_TRAIL_POINTS) {
        trail.length = MAX_TRAIL_POINTS;
      }
    } else {
      head.dir = dir;
    }
  }

  getFollowerPositions(state) {
    const partyLen = state.party?.length || 1;
    const positions = [];
    const trail = state.world.trail || [];
    const leaderPt = {
      x: state.world.x,
      y: state.world.y,
      dir: state.world.dir || 'down',
    };

    for (let idx = 1; idx < partyLen; idx++) {
      const targetDist = idx * FOLLOWER_SPACING_PX;
      let accumulated = 0;
      let prev = leaderPt;
      let chosen = null;

      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i];
        const seg = Math.hypot(pt.x - prev.x, pt.y - prev.y);
        if (accumulated + seg >= targetDist && seg > 0.001) {
          const t = (targetDist - accumulated) / seg;
          chosen = {
            x: prev.x + (pt.x - prev.x) * t,
            y: prev.y + (pt.y - prev.y) * t,
            dir: pt.dir || prev.dir,
          };
          break;
        }
        accumulated += seg;
        prev = pt;
      }

      if (!chosen) {
        const tail = trail[trail.length - 1] || leaderPt;
        const vec = DIR_VECTORS[tail.dir || 'down'] || DIR_VECTORS.down;
        chosen = {
          x: tail.x - vec.dx * Math.max(0, targetDist - accumulated),
          y: tail.y - vec.dy * Math.max(0, targetDist - accumulated),
          dir: tail.dir || leaderPt.dir,
        };
      }
      positions.push(chosen);
    }
    return positions;
  }

  update(dt, input, state, callbacks = {}) {
    const map = this.getMapForState(state);
    if (!map) return;

    this.ensureSymbolsInitialized(state);
    if (this.postBattleGraceTimer > 0) {
      this.postBattleGraceTimer = Math.max(0, this.postBattleGraceTimer - dt);
    }
    if (this._blockedPortalCooldown > 0) {
      this._blockedPortalCooldown = Math.max(0, this._blockedPortalCooldown - dt);
    }
    if (this._activeTriggerCooldown > 0) {
      this._activeTriggerCooldown = Math.max(0, this._activeTriggerCooldown - dt);
    }

    // 1. Player movement with corner-sliding AABB
    this.isMoving = false;
    const move = input ? input.getMoveVector() : { dx: 0, dy: 0 };
    let dx = move.dx;
    let dy = move.dy;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      const speed = input?.isSprintHeld?.() ? SPRINT_SPEED : WALK_SPEED;
      const stepX = dx * speed * dt;
      const stepY = dy * speed * dt;

      state.world.dir = dirFromDelta(dx, dy, state.world.dir);

      let moved = false;
      const nextX = clamp(state.world.x + stepX, 0, (map.width - 1) * TILE_SIZE);
      if (this._isRectWalkable(state, map, nextX, state.world.y)) {
        state.world.x = nextX;
        moved = true;
      }

      const nextY = clamp(state.world.y + stepY, 0, (map.height - 1) * TILE_SIZE);
      if (this._isRectWalkable(state, map, state.world.x, nextY)) {
        state.world.y = nextY;
        moved = true;
      }

      this.isMoving = moved;
      if (moved) {
        this._recordTrail(state, state.world.x, state.world.y, state.world.dir);
        this._stepAccum += speed * dt;
        if (this._stepAccum >= 26) {
          this._stepAccum = 0;
          callbacks.onStep?.();
        }
      }
    }

    // 2. Check portal step-in
    const pTileX = Math.floor((state.world.x + TILE_SIZE / 2) / TILE_SIZE);
    const pTileY = Math.floor((state.world.y + TILE_SIZE / 2) / TILE_SIZE);

    for (const portal of map.portals || []) {
      if (portal.x === pTileX && portal.y === pTileY) {
        if (portal.requiresFlag && !state.flags?.[portal.requiresFlag]) {
          if (this._blockedPortalCooldown <= 0) {
            this._blockedPortalCooldown = 1.4;
            if (portal.blockedDialogueId) {
              callbacks.onDialogue?.(portal.blockedDialogueId, { portal });
            }
          }
          return;
        }
        const nextMap = this.initMap(state, portal.targetMap, portal.targetSpawn || 'default');
        callbacks.onMapChanged?.(nextMap, portal);
        return;
      }
    }

    // 3. Check zone triggers
    if (this._activeTriggerCooldown <= 0) {
      for (const trg of map.triggers || []) {
        if (trg.onceFlag && state.flags?.[trg.onceFlag]) continue;
        if (this._firedTriggers.has(trg.id)) continue;
        const w = trg.w || 1;
        const h = trg.h || 1;
        if (pTileX >= trg.x && pTileX < trg.x + w && pTileY >= trg.y && pTileY < trg.y + h) {
          this._firedTriggers.add(trg.id);
          this._activeTriggerCooldown = 0.6;
          callbacks.onTrigger?.(trg);
          return;
        }
      }
    }

    // 4. Update NPC wandering & idle animations
    this._updateNpcs(dt, state, map);

    // 5. Update symbol enemies (patrol + sight chase + preemptive/ambush check)
    this._updateSymbols(dt, state, map, callbacks);
  }

  _canNpcMoveTo(state, map, st, nextPx, nextPy) {
    const cx = nextPx + TILE_SIZE / 2;
    const cy = nextPy + TILE_SIZE / 2 + 4;
    const leftTile = Math.floor((cx - PLAYER_HALF_W) / TILE_SIZE);
    const rightTile = Math.floor((cx + PLAYER_HALF_W) / TILE_SIZE);
    const topTile = Math.floor((cy - PLAYER_HALF_H) / TILE_SIZE);
    const bottomTile = Math.floor((cy + PLAYER_HALF_H) / TILE_SIZE);

    for (let ty = topTile; ty <= bottomTile; ty += 1) {
      for (let tx = leftTile; tx <= rightTile; tx += 1) {
        if (this.isTileSolid(state, map, tx, ty)) return false;
      }
    }

    if (Math.hypot(nextPx - state.world.x, nextPy - state.world.y) < 22) {
      return false;
    }

    const centerCy = nextPy + TILE_SIZE / 2;
    const centerTx = Math.floor(cx / TILE_SIZE);
    const centerTy = Math.floor(centerCy / TILE_SIZE);
    const blockers = [
      ...(map.portals || []),
      ...(map.chests || []),
      ...(map.switches || []),
      ...(map.nodes || []),
      ...Object.values(map.spawns || {}),
    ];
    for (const ent of blockers) {
      if (ent.x === centerTx && ent.y === centerTy) return false;
      const ex = ent.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = ent.y * TILE_SIZE + TILE_SIZE / 2;
      if (Math.abs(cx - ex) < 20 && Math.abs(centerCy - ey) < 20) {
        return false;
      }
    }

    for (const other of this.npcStates.values()) {
      if (other.id === st.id) continue;
      if (Math.hypot(nextPx - other.px, nextPy - other.py) < 22) {
        return false;
      }
    }
    return true;
  }

  _updateNpcs(dt, state, map) {
    const flags = state?.flags || {};
    for (const st of this.npcStates.values()) {
      const npc = st.npc;
      if (!npc || npc.visible === false) continue;
      if (npc.requireFlag && !flags[npc.requireFlag]) continue;
      if (npc.hideFlag && flags[npc.hideFlag]) continue;

      st.animTime += dt;
      const wanderRadius = npc.wanderRadius || 0;

      if (wanderRadius > 0) {
        if (st.targetPx !== null && st.targetPy !== null) {
          const dx = st.targetPx - st.px;
          const dy = st.targetPy - st.py;
          const dist = Math.hypot(dx, dy);
          if (dist < 2) {
            st.px = st.targetPx;
            st.py = st.targetPy;
            st.targetPx = null;
            st.targetPy = null;
            st.moving = false;
            st.walkFrame = 1;
            st.pauseTimer = 1.5 + Math.abs(Math.sin(st.animTime * 13.7 + st.homeX)) * 1.5;
          } else {
            const step = Math.min(dist, NPC_WANDER_SPEED * dt);
            const nextPx = st.px + (dx / dist) * step;
            const nextPy = st.py + (dy / dist) * step;
            if (this._canNpcMoveTo(state, map, st, nextPx, nextPy)) {
              st.px = nextPx;
              st.py = nextPy;
              st.dir = dirFromDelta(dx, dy, st.dir);
              st.moving = true;
              st.walkFrame = [0, 1, 2, 1][Math.floor(st.animTime * 6) % 4];
            } else {
              st.targetPx = null;
              st.targetPy = null;
              st.moving = false;
              st.walkFrame = 1;
              st.pauseTimer = 1.5;
            }
          }
        } else {
          st.moving = false;
          st.walkFrame = 1;
          st.pauseTimer -= dt;
          if (st.pauseTimer <= 0) {
            const radiusPx = wanderRadius * TILE_SIZE;
            const seed = st.animTime * 1.7 + st.homeX * 0.13 + st.homeY * 0.29;
            for (let k = 0; k < 6; k += 1) {
              const angle = (seed + k * 1.047) * 2.3;
              const distFactor = 0.45 + 0.55 * Math.abs(Math.sin(seed * 1.9 + k * 2.1));
              const tx = st.homeX + Math.cos(angle) * radiusPx * distFactor;
              const ty = st.homeY + Math.sin(angle) * radiusPx * distFactor;
              if (this._canNpcMoveTo(state, map, st, tx, ty)) {
                st.targetPx = tx;
                st.targetPy = ty;
                break;
              }
            }
            if (st.targetPx === null) {
              st.pauseTimer = 1.5;
            }
          }
        }
      } else {
        st.moving = false;
        st.walkFrame = 1;
        if (npc.idleLook && !npc.isHealStatue && !npc.id?.startsWith('statue_')) {
          st.lookTimer -= dt;
          if (st.lookTimer <= 0) {
            st.lookStep = (st.lookStep + 1) % 4;
            const cycle = IDLE_LOOK_CYCLES[st.baseDir] || IDLE_LOOK_CYCLES.down;
            st.dir = cycle[st.lookStep];
            st.lookTimer = 2.4 + ((st.homeX + st.homeY) % 3) * 0.6;
          }
        }
      }
    }
  }

  _updateSymbols(dt, state, map, callbacks) {
    const playerCx = state.world.x + TILE_SIZE / 2;
    const playerCy = state.world.y + TILE_SIZE / 2;

    for (const sym of this.symbolStates.values()) {
      if (state.world.defeatedSymbols?.[sym.id]) continue;

      sym.animTime = (sym.animTime || 0) + dt;
      sym.alertJump = Math.max(0, (sym.alertJump || 0) - dt);
      sym.pauseTimer = Math.max(0, (sym.pauseTimer || 0) - dt);

      if (sym.alertTimer > 0) {
        sym.alertTimer = Math.max(0, sym.alertTimer - dt);
        if (sym.alertTimer === 0) sym.emote = null;
      }

      const symCx = sym.x + TILE_SIZE / 2;
      const symCy = sym.y + TILE_SIZE / 2;
      const toPx = playerCx - symCx;
      const toPy = playerCy - symCy;
      const distToPlayer = Math.hypot(toPx, toPy);
      const sightPx = (sym.sightRange || 4) * TILE_SIZE;
      const eVec = DIR_VECTORS[sym.dir || 'down'] || DIR_VECTORS.down;
      const dLen = Math.max(0.001, distToPlayer);
      const facingDot = eVec.dx * (toPx / dLen) + eVec.dy * (toPy / dLen);

      if (this.postBattleGraceTimer <= 0 && !sym.chasing && distToPlayer <= sightPx * 0.82 && facingDot > 0.22) {
        sym.chasing = true;
        sym.alertTimer = 0.85;
        sym.alertJump = 0.32;
        sym.emote = '!';
        callbacks.onSymbolAlert?.(sym);
      } else if (sym.chasing && distToPlayer > sightPx * 1.6) {
        sym.chasing = false;
        sym.emote = null;
      }

      if (sym.chasing) {
        const dx = playerCx - symCx;
        const dy = playerCy - symCy;
        const len = Math.max(0.001, Math.hypot(dx, dy));
        const vx = (dx / len) * SYMBOL_CHASE_SPEED * dt;
        const vy = (dy / len) * SYMBOL_CHASE_SPEED * dt;
        sym.dir = dirFromDelta(dx, dy, sym.dir);

        const nx = sym.x + vx;
        const ny = sym.y + vy;
        if (!this._isSymbolTileBlocked(state, map, nx, sym.y)) sym.x = nx;
        if (!this._isSymbolTileBlocked(state, map, sym.x, ny)) sym.y = ny;
      } else if (sym.patrol && sym.patrol.length > 1) {
        if (sym.pauseTimer <= 0) {
          const target = sym.patrol[sym.patrolIdx % sym.patrol.length];
          const tx = target.x * TILE_SIZE;
          const ty = target.y * TILE_SIZE;
          const dx = tx - sym.x;
          const dy = ty - sym.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 3) {
            sym.patrolIdx = (sym.patrolIdx + 1) % sym.patrol.length;
            sym.pauseTimer = 0.45;
          } else {
            sym.dir = dirFromDelta(dx, dy, sym.dir);
            const step = Math.min(dist, SYMBOL_PATROL_SPEED * dt);
            const ux = dx / dist;
            const uy = dy / dist;
            const weave = Math.sin(sym.animTime * 2.6) * 6 * dt;
            const wx = sym.x + ux * step - uy * weave;
            const wy = sym.y + uy * step + ux * weave;
            if (!this._isSymbolTileBlocked(state, map, wx, wy)) {
              sym.x = wx;
              sym.y = wy;
            } else {
              const bx = sym.x + ux * step;
              const by = sym.y + uy * step;
              if (!this._isSymbolTileBlocked(state, map, bx, sym.y)) sym.x = bx;
              if (!this._isSymbolTileBlocked(state, map, sym.x, by)) sym.y = by;
            }
          }
        }
      }

      // Encounter check
      if (this.postBattleGraceTimer <= 0) {
        const afterDist = Math.hypot(playerCx - (sym.x + TILE_SIZE / 2), playerCy - (sym.y + TILE_SIZE / 2));
        if (afterDist <= 22) {
          const advantage = this._computeEncounterAdvantage(state, sym);
          callbacks.onEncounter?.({
            symbolId: sym.id,
            groupId: sym.groupId,
            advantage,
          });
          return;
        }
      }
    }
  }

  _isSymbolTileBlocked(state, map, px, py) {
    const tx = Math.floor((px + TILE_SIZE / 2) / TILE_SIZE);
    const ty = Math.floor((py + TILE_SIZE / 2) / TILE_SIZE);
    return this.isTileSolid(state, map, tx, ty);
  }

  _computeEncounterAdvantage(state, sym) {
    const pVec = DIR_VECTORS[state.world.dir || 'down'] || DIR_VECTORS.down;
    const eVec = DIR_VECTORS[sym.dir || 'down'] || DIR_VECTORS.down;

    const toPlayerX = state.world.x - sym.x;
    const toPlayerY = state.world.y - sym.y;
    const len = Math.max(0.001, Math.hypot(toPlayerX, toPlayerY));
    const nx = toPlayerX / len;
    const ny = toPlayerY / len;

    // Player is behind enemy if enemy facing dot vector-to-player < -0.35
    const enemyFacingDot = eVec.dx * nx + eVec.dy * ny;
    if (enemyFacingDot < -0.35) {
      return 'preemptive';
    }
    // Enemy is behind player if player facing dot vector-to-enemy (= -nx, -ny) < -0.35
    const playerFacingDot = pVec.dx * -nx + pVec.dy * -ny;
    if (playerFacingDot < -0.35) {
      return 'ambush';
    }
    return 'normal';
  }

  _findFacingTarget(state, map) {
    if (!map) return null;
    this.ensureNpcsInitialized(state);

    const dirVec = DIR_VECTORS[state.world.dir || 'down'] || DIR_VECTORS.down;
    const playerCx = state.world.x + TILE_SIZE / 2;
    const playerCy = state.world.y + TILE_SIZE / 2;
    const probeX = playerCx + dirVec.dx * 26;
    const probeY = playerCy + dirVec.dy * 26;
    const targetTileX = Math.floor(probeX / TILE_SIZE);
    const targetTileY = Math.floor(probeY / TILE_SIZE);

    const matchesTile = (ent) => {
      if (ent.x === targetTileX && ent.y === targetTileY) return true;
      const ex = ent.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = ent.y * TILE_SIZE + TILE_SIZE / 2;
      return Math.hypot(probeX - ex, probeY - ey) <= 24;
    };

    for (const npc of this.getActiveNpcs(state)) {
      const liveDist = Math.hypot(probeX - (npc.px + TILE_SIZE / 2), probeY - (npc.py + TILE_SIZE / 2));
      if (matchesTile(npc) || liveDist <= 26) {
        return { kind: 'npc', entity: npc, playerCx, playerCy };
      }
    }
    for (const chest of map.chests || []) {
      if (matchesTile(chest)) {
        return { kind: 'chest', entity: chest, playerCx, playerCy };
      }
    }
    for (const sw of map.switches || []) {
      if (matchesTile(sw)) {
        return { kind: 'switch', entity: sw, playerCx, playerCy };
      }
    }
    for (const node of map.nodes || []) {
      if (matchesTile(node)) {
        return { kind: 'node', entity: node, playerCx, playerCy };
      }
    }
    return null;
  }

  getFacingInteraction(state) {
    const map = this.getMapForState(state);
    const hit = this._findFacingTarget(state, map);
    if (!hit) return null;

    const { kind, entity } = hit;
    if (kind === 'npc') {
      if (entity.isGuild) {
        return { kind: 'guild', actionLabel: '길드 의뢰', targetName: entity.name, x: entity.x, y: entity.y, px: entity.px, py: entity.py };
      }
      if (entity.shopType) {
        return {
          kind: 'shop',
          actionLabel: entity.shopType === 'weapon' ? '대장간' : '도구점',
          targetName: entity.name,
          x: entity.x,
          y: entity.y,
          px: entity.px,
          py: entity.py,
        };
      }
      if (entity.isHealStatue) {
        return { kind: 'heal', actionLabel: '기도·치유', targetName: entity.name, x: entity.x, y: entity.y, px: entity.px, py: entity.py };
      }
      return { kind: 'npc', actionLabel: '대화', targetName: entity.name, x: entity.x, y: entity.y, px: entity.px, py: entity.py };
    }

    if (kind === 'chest') {
      if (state.world.openedChests?.[entity.id]) return null;
      return { kind: 'chest', actionLabel: '보물상자 열기', targetName: '보물상자', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
    }

    if (kind === 'switch') {
      if (entity.puzzleGroup === 'woods_spirit_trio') {
        if (state.flags?.woodsSpiritPuzzleSolved || state.world.switches?.[entity.id]) return null;
        return { kind: 'switch', actionLabel: '정령석 깨우기', targetName: entity.name || '고대 장치', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
      }
      if (entity.puzzleGroup === 'ruins_resonance') {
        if (state.flags?.ruinsResonanceSolved) return null;
        return { kind: 'switch', actionLabel: '공명석 반전', targetName: entity.name || '고대 장치', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
      }
      if (state.world.switches?.[entity.id]) return null;
      return { kind: 'switch', actionLabel: '장치 작동', targetName: entity.name || '고대 장치', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
    }

    if (kind === 'node') {
      if (entity.kind === 'tablet') {
        return { kind: 'tablet', actionLabel: '비문 읽기', targetName: entity.name || '고대 비문', x: entity.x, y: entity.y, px: entity.x * TILE_SIZE, py: entity.y * TILE_SIZE };
      }
      if (state.world.collectedNodes?.[entity.id]) return null;
      return {
        kind: 'node',
        actionLabel: entity.kind === 'herb' ? '약초 채집' : '조사·회수',
        targetName: entity.name || '조사 지점',
        x: entity.x,
        y: entity.y,
        px: entity.x * TILE_SIZE,
        py: entity.y * TILE_SIZE,
      };
    }

    return null;
  }

  _interactSwitch(state, map, sw, callbacks) {
    if (sw.puzzleGroup === 'woods_spirit_trio') {
      if (state.flags?.woodsSpiritPuzzleSolved) {
        callbacks.onNotice?.('세 정령석이 조화로운 빛으로 공명하고 있다.');
        return true;
      }
      const trioStones = (map.switches || []).filter((s) => s.puzzleGroup === 'woods_spirit_trio');
      if (state.world.switches?.[sw.id]) {
        callbacks.onNotice?.('이미 깨어난 정령석이다.');
        return true;
      }
      const activeCount = trioStones.filter((s) => Boolean(state.world.switches?.[s.id])).length;
      if (sw.puzzleOrder === activeCount + 1) {
        state.world.switches[sw.id] = true;
        callbacks.onSwitchFlipped?.(sw);
        if (sw.puzzleOrder < 3) {
          callbacks.onNotice?.(`정령석이 맑은 음색으로 깨어났다! (${sw.puzzleOrder}/3)`);
        } else {
          state.flags.woodsSpiritPuzzleSolved = true;
          for (const h of state.party || []) {
            h.maxHp += 18;
            h.hp = h.maxHp;
            h.maxMp += 10;
            h.mp = h.maxMp;
          }
          state.inventory.it_ether_high = (state.inventory.it_ether_high || 0) + 1;
          state.gold = (state.gold || 0) + 150;
          callbacks.onDialogue?.('dlg_woods_spirit_solved', { switchObj: sw });
        }
      } else {
        for (const s of trioStones) {
          state.world.switches[s.id] = false;
        }
        callbacks.onSwitchFlipped?.(sw);
        callbacks.onNotice?.('순서가 어긋나 정령석의 빛이 모두 흩어졌다! (비석의 순서를 확인하세요)');
      }
      return true;
    }

    if (sw.puzzleGroup === 'ruins_resonance') {
      this._ensureRuinsResonanceInit(state, map);
      if (state.flags?.ruinsResonanceSolved) {
        callbacks.onNotice?.('사방 공명진이 완성되어 성흔의 빛으로 맥동하고 있다.');
        return true;
      }
      const resStones = (map.switches || [])
        .filter((s) => s.puzzleGroup === 'ruins_resonance')
        .sort((a, b) => (a.puzzleIndex ?? 0) - (b.puzzleIndex ?? 0));
      const idx = sw.puzzleIndex ?? 0;
      for (const stone of resStones) {
        if (Math.abs((stone.puzzleIndex ?? 0) - idx) <= 1) {
          state.world.switches[stone.id] = !Boolean(state.world.switches?.[stone.id]);
        }
      }
      callbacks.onSwitchFlipped?.(sw);

      const pattern = resStones.map((s) => Boolean(state.world.switches?.[s.id]));
      const solved = pattern.length === 4 && pattern[0] && !pattern[1] && !pattern[2] && pattern[3];
      if (solved) {
        state.flags.ruinsResonanceSolved = true;
        for (const h of state.party || []) {
          h.atk = (h.atk || 0) + 3;
          h.mag = (h.mag || 0) + 3;
        }
        state.inventory.eq_astral_tome = (state.inventory.eq_astral_tome || 0) + 1;
        callbacks.onDialogue?.('dlg_ruins_resonance_solved', { switchObj: sw });
      } else {
        const labels = pattern.map((on) => (on ? '홍연' : '창공')).join('·');
        callbacks.onNotice?.(`공명석 위상: [${labels}] (목표: 홍연·창공·창공·홍연)`);
      }
      return true;
    }

    if (state.world.switches?.[sw.id]) {
      callbacks.onNotice?.('이미 작동시킨 장치다.');
      return true;
    }
    state.world.switches[sw.id] = true;
    if (sw.setsFlag) {
      const reqs = sw.requiresAllSwitches || [sw.id];
      if (reqs.every((id) => Boolean(state.world.switches?.[id]))) {
        state.flags[sw.setsFlag] = true;
      }
    }
    callbacks.onSwitchFlipped?.(sw);
    if (sw.dialogueId) {
      callbacks.onDialogue?.(sw.dialogueId, { switchObj: sw });
    }
    return true;
  }

  interact(state, callbacks = {}) {
    const map = this.getMapForState(state);
    const hit = this._findFacingTarget(state, map);
    if (!hit) return false;

    const { kind, entity, playerCx, playerCy } = hit;

    if (kind === 'npc') {
      const st = this.npcStates.get(entity.id);
      if (st && !entity.isHealStatue && !entity.id?.startsWith('statue_')) {
        const npcCx = st.px + TILE_SIZE / 2;
        const npcCy = st.py + TILE_SIZE / 2;
        st.dir = dirFromDelta(playerCx - npcCx, playerCy - npcCy, st.dir);
        st.moving = false;
        st.walkFrame = 1;
        st.targetPx = null;
        st.targetPy = null;
        st.pauseTimer = Math.max(st.pauseTimer, 2.0);
      }
      if (entity.dialogueId) {
        callbacks.onDialogue?.(entity.dialogueId, { npc: entity });
      } else if (entity.isHealStatue) {
        this.healParty(state);
        callbacks.onHeal?.(entity);
      } else if (entity.shopType) {
        callbacks.onOpenShop?.(entity.shopType, entity);
      } else if (entity.isGuild) {
        callbacks.onOpenGuild?.(entity);
      }
      return true;
    }

    if (kind === 'chest') {
      if (state.world.openedChests?.[entity.id]) {
        callbacks.onNotice?.('이미 비어 있는 보물상자다.');
        return true;
      }
      state.world.openedChests[entity.id] = true;
      if (entity.itemId) {
        const qty = entity.qty || 1;
        state.inventory[entity.itemId] = (state.inventory[entity.itemId] || 0) + qty;
        this.recordQuestCollect(state, entity.itemId, qty);
      }
      if (entity.gold) {
        state.gold = (state.gold || 0) + entity.gold;
      }
      callbacks.onChestOpened?.(entity);
      return true;
    }

    if (kind === 'switch') {
      return this._interactSwitch(state, map, entity, callbacks);
    }

    if (kind === 'node') {
      if (entity.kind === 'tablet') {
        state.world.readTablets[entity.id] = true;
        this.recordQuestInteract(state, entity.id);
        callbacks.onNodeCollected?.(entity);
        if (entity.dialogueId) {
          callbacks.onDialogue?.(entity.dialogueId, { node: entity });
        }
        return true;
      }
      if (state.world.collectedNodes?.[entity.id]) {
        callbacks.onNotice?.('이미 조사한 장소다.');
        return true;
      }
      state.world.collectedNodes[entity.id] = true;
      if (entity.itemId) {
        const qty = entity.qty || 1;
        state.inventory[entity.itemId] = (state.inventory[entity.itemId] || 0) + qty;
        this.recordQuestCollect(state, entity.itemId, qty);
      }
      callbacks.onNodeCollected?.(entity);
      if (entity.dialogueId) {
        callbacks.onDialogue?.(entity.dialogueId, { node: entity });
      }
      return true;
    }

    return false;
  }

  healParty(state) {
    for (const hero of state.party || []) {
      hero.hp = hero.maxHp;
      hero.mp = hero.maxMp;
      hero.statuses = [];
    }
  }

  // =========================================================================
  // Quest Management
  // =========================================================================
  acceptQuest(state, questId) {
    const q = getQuest(questId);
    if (!q) return false;
    if (state.quests.completed?.[questId] || state.quests.active?.[questId]) {
      return false;
    }
    state.quests.active[questId] = true;
    if (state.quests.progress[questId] === undefined) {
      state.quests.progress[questId] = 0;
    }

    // Sync existing inventory / readTablets if already collected before accepting
    if (q.type === 'collect' && q.targetId) {
      const owned = state.inventory?.[q.targetId] || 0;
      state.quests.progress[questId] = Math.min(q.requiredCount, Math.max(state.quests.progress[questId], owned));
    } else if (q.type === 'interact' && Array.isArray(q.targetIds)) {
      const done = q.targetIds.filter((tid) => Boolean(state.world.readTablets?.[tid])).length;
      state.quests.progress[questId] = Math.min(q.requiredCount, Math.max(state.quests.progress[questId], done));
    }
    return true;
  }

  recordQuestKill(state, enemyId, count = 1) {
    if (!state?.quests?.active) return;
    for (const questId of Object.keys(state.quests.active)) {
      if (!state.quests.active[questId] || state.quests.completed?.[questId]) continue;
      const q = getQuest(questId);
      if (!q || q.type !== 'kill' || q.targetId !== enemyId) continue;
      const cur = state.quests.progress[questId] || 0;
      state.quests.progress[questId] = Math.min(q.requiredCount, cur + count);
    }
  }

  recordQuestCollect(state, itemId, count = 1) {
    if (!state?.quests) return;
    for (const questId of Object.keys(state.quests.active || {})) {
      if (!state.quests.active[questId] || state.quests.completed?.[questId]) continue;
      const q = getQuest(questId);
      if (!q || q.type !== 'collect' || q.targetId !== itemId) continue;
      const cur = state.quests.progress[questId] || 0;
      state.quests.progress[questId] = Math.min(q.requiredCount, cur + count);
    }
  }

  recordQuestInteract(state, targetId) {
    if (!state?.quests) return;
    for (const questId of Object.keys(state.quests.active || {})) {
      if (!state.quests.active[questId] || state.quests.completed?.[questId]) continue;
      const q = getQuest(questId);
      if (!q || q.type !== 'interact' || !Array.isArray(q.targetIds)) continue;
      if (!q.targetIds.includes(targetId)) continue;
      const done = q.targetIds.filter((tid) => Boolean(state.world.readTablets?.[tid])).length;
      state.quests.progress[questId] = Math.min(q.requiredCount, Math.max(state.quests.progress[questId] || 0, done));
    }
  }

  canTurnInQuest(state, questId) {
    const q = getQuest(questId);
    if (!q) return false;
    if (!state.quests.active?.[questId] || state.quests.completed?.[questId]) return false;
    return (state.quests.progress?.[questId] || 0) >= q.requiredCount;
  }

  claimQuestReward(state, questId) {
    if (!this.canTurnInQuest(state, questId)) return null;
    const q = getQuest(questId);
    state.quests.active[questId] = false;
    state.quests.completed[questId] = true;

    if (q.type === 'collect' && q.targetId && state.inventory?.[q.targetId]) {
      state.inventory[q.targetId] = Math.max(0, state.inventory[q.targetId] - q.requiredCount);
      if (state.inventory[q.targetId] === 0) {
        delete state.inventory[q.targetId];
      }
    }

    if (q.rewardGold) {
      state.gold = (state.gold || 0) + q.rewardGold;
    }
    for (const reward of q.rewardItems || []) {
      state.inventory[reward.itemId] = (state.inventory[reward.itemId] || 0) + (reward.qty || 1);
    }
    const levelUps = [];
    if (q.rewardXp && Array.isArray(state.party)) {
      for (const hero of state.party) {
        const ups = this._applyHeroXp(hero, q.rewardXp);
        if (ups > 0) levelUps.push({ heroId: hero.id, level: hero.level });
      }
    }

    return {
      quest: q,
      gold: q.rewardGold || 0,
      xp: q.rewardXp || 0,
      items: q.rewardItems || [],
      levelUps,
    };
  }

  _applyHeroXp(hero, xp) {
    hero.xp = (hero.xp || 0) + xp;
    let ups = 0;
    const def = HERO_DEFS[hero.id];
    while (hero.xp >= nextLevelXp(hero.level)) {
      hero.xp -= nextLevelXp(hero.level);
      hero.level += 1;
      ups += 1;
      if (def) {
        const rebuilt = createHeroInstance(def, hero.level);
        const hpGain = Math.max(0, rebuilt.maxHp - hero.maxHp);
        const mpGain = Math.max(0, rebuilt.maxMp - hero.maxMp);
        hero.maxHp = rebuilt.maxHp;
        hero.maxMp = rebuilt.maxMp;
        hero.hp = Math.min(hero.maxHp, (hero.hp || 0) + hpGain);
        hero.mp = Math.min(hero.maxMp, (hero.mp || 0) + mpGain);
        hero.atk = rebuilt.atk;
        hero.def = rebuilt.def;
        hero.mag = rebuilt.mag;
        hero.spd = rebuilt.spd;
        hero.skills = rebuilt.skills;
      }
    }
    return ups;
  }
}

__exports.WorldEngine = WorldEngine;

  });

  // --- src/data/skills.mjs ---
  __define('src/data/skills.mjs', function(__require, __exports) {
// Skill & Magic definitions for 《홍연의 성흔: 에스텔리아 연대기》

const SKILLS = Object.freeze({
  // =========================================================================
  // Kaien (전위 기사)
  // =========================================================================
  sk_gale_slash: {
    id: 'sk_gale_slash',
    name: '질풍참',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 20,
    targetType: 'enemy',
    shape: 'single',
    range: 1,
    minRange: 1,
    power: 1.48,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    ctbWeight: 88,
    vfx: 'slash_cyan',
    sfx: 'slash',
    desc: '바람을 가르는 빠른 일격으로 적 1명에게 물리 피해를 입힌다. (빠른 행동 회복)',
  },
  sk_whirlwind_slash: {
    id: 'sk_whirlwind_slash',
    name: '선풍회전참',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 25,
    targetType: 'enemy',
    shape: 'square3x3',
    range: 1,
    minRange: 0,
    centerOnSelf: true,
    power: 1.32,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    knockback: 1,
    ctbWeight: 108,
    vfx: 'slash_fire',
    sfx: 'slash',
    desc: '자신 주변 3×3의 적들을 회전 참격으로 베어 밀쳐낸다. 벽 충돌 시 추가 피해.',
  },
  sk_guard_shout: {
    id: 'sk_guard_shout',
    name: '수호의 포효',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 20,
    targetType: 'ally',
    shape: 'cross',
    range: 2,
    minRange: 0,
    power: 0,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: { id: 'def_up', duration: 3, value: 0.3 },
    delayAction: 0,
    hits: 1,
    vfx: 'buff_gold',
    sfx: 'buff',
    desc: '범위 내 아군의 방어력을 3턴간 크게 상승시킨다.',
  },
  sk_flame_edge: {
    id: 'sk_flame_edge',
    name: '홍련검',
    category: 'craft',
    element: 'fire',
    mpCost: 0,
    cpCost: 30,
    targetType: 'enemy',
    shape: 'single',
    range: 1,
    minRange: 1,
    power: 1.7,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'burn', chance: 0.65, duration: 3 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    knockback: 1,
    vfx: 'fire_slash',
    sfx: 'fire',
    desc: '불꽃을 휘감은 일격으로 화염 피해와 화상을 입히고 적을 1칸 밀쳐낸다.',
  },
  sk_crimson_cleave: {
    id: 'sk_crimson_cleave',
    name: '열화 횡베기',
    category: 'craft',
    element: 'fire',
    mpCost: 0,
    cpCost: 35,
    targetType: 'enemy',
    shape: 'line4',
    range: 1,
    minRange: 1,
    power: 1.55,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: null,
    delayAction: 12,
    hits: 1,
    bonusVsStatus: ['burn', 'slow', 'stun'],
    comboMult: 1.30,
    vfx: 'fire_wave',
    sfx: 'slash',
    desc: '직선상의 적들을 불태우며 행동을 지연시킨다. 화상·둔화·기절 대상에게 1.3배 연계 피해.',
  },
  sk_lion_heart: {
    id: 'sk_lion_heart',
    name: '사자왕의 패기',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 35,
    targetType: 'self',
    shape: 'self',
    range: 0,
    minRange: 0,
    power: 0,
    healRatio: 0.2,
    isMagic: false,
    statusEffect: null,
    buffEffect: { id: 'atk_up', duration: 3, value: 0.35 },
    delayAction: 0,
    hits: 1,
    grantCp: 15,
    ctbWeight: 80,
    vfx: 'buff_crimson',
    sfx: 'buff',
    desc: '투지를 끌어올려 HP와 CP 15를 회복하고 공격력을 3턴간 강화한다. (빠른 행동 회복)',
  },
  sc_crimson_dawn: {
    id: 'sc_crimson_dawn',
    name: 'S-크래프트: 홍연의 여명',
    category: 'scraft',
    element: 'fire',
    mpCost: 0,
    cpCost: 100,
    targetType: 'enemy',
    shape: 'cross',
    range: 2,
    minRange: 1,
    power: 2.85,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'burn', chance: 0.75, duration: 3 },
    buffEffect: null,
    delayAction: 15,
    hits: 3,
    vfx: 'scraft_crimson',
    sfx: 'scraft',
    desc: '성흔의 불꽃을 해방해 십자 범위의 적에게 3연속 필살 참격을 가한다.',
  },

  // =========================================================================
  // Seria (회복·성령술사)
  // =========================================================================
  sk_heal_prayer: {
    id: 'sk_heal_prayer',
    name: '성령의 기도',
    category: 'magic',
    element: 'holy',
    mpCost: 8,
    cpCost: 0,
    targetType: 'ally',
    shape: 'single',
    range: 3,
    minRange: 0,
    power: 1.35,
    healRatio: 0.5,
    isMagic: true,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    ctbWeight: 90,
    vfx: 'heal_green',
    sfx: 'heal',
    desc: '따스한 성령의 빛으로 아군 1명의 HP를 빠르게 회복한다. (빠른 행동 회복)',
  },
  sk_holy_judgment: {
    id: 'sk_holy_judgment',
    name: '홀리 라이트',
    category: 'magic',
    element: 'holy',
    mpCost: 10,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'single',
    range: 3,
    minRange: 1,
    power: 1.5,
    healRatio: 0,
    isMagic: true,
    statusEffect: null,
    buffEffect: null,
    delayAction: 18,
    hits: 1,
    vfx: 'holy_beam',
    sfx: 'heal',
    desc: '정화의 빛줄기로 적 1명에게 성속성 피해를 입히고 행동을 지연시킨다.',
  },
  sk_purify_breeze: {
    id: 'sk_purify_breeze',
    name: '정화의 바람',
    category: 'magic',
    element: 'holy',
    mpCost: 13,
    cpCost: 0,
    targetType: 'ally',
    shape: 'cross',
    range: 3,
    minRange: 0,
    power: 1.05,
    healRatio: 0.35,
    isMagic: true,
    cleanse: true,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    grantCp: 15,
    vfx: 'heal_cross',
    sfx: 'heal',
    desc: '십자 범위 아군의 HP와 CP 15를 회복하고 상태이상을 정화한다.',
  },
  sk_radiant_aegis: {
    id: 'sk_radiant_aegis',
    name: '빛의 장막',
    category: 'magic',
    element: 'holy',
    mpCost: 14,
    cpCost: 0,
    targetType: 'ally',
    shape: 'cross',
    range: 3,
    minRange: 0,
    power: 0,
    healRatio: 0,
    isMagic: true,
    statusEffect: null,
    buffEffect: { id: 'shield', duration: 2, value: 0.35 },
    delayAction: 0,
    hits: 1,
    vfx: 'shield_holy',
    sfx: 'buff',
    desc: '십자 범위 아군에게 2턴간 피해를 경감하는 성스러운 보호막을 씌운다.',
  },
  sk_celestial_choir: {
    id: 'sk_celestial_choir',
    name: '성역의 축복',
    category: 'magic',
    element: 'holy',
    mpCost: 22,
    cpCost: 0,
    targetType: 'ally',
    shape: 'all_allies',
    range: 6,
    minRange: 0,
    power: 1.5,
    healRatio: 0.55,
    isMagic: true,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'heal_all',
    sfx: 'heal',
    desc: '전장의 모든 아군에게 축복을 내려 HP를 대폭 회복시킨다.',
  },
  sk_seraph_ray: {
    id: 'sk_seraph_ray',
    name: '세라프 레이',
    category: 'magic',
    element: 'holy',
    mpCost: 24,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'cross',
    range: 4,
    minRange: 1,
    power: 1.9,
    healRatio: 0,
    isMagic: true,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    bonusVsStatus: ['burn', 'slow', 'stun', 'poison'],
    comboMult: 1.25,
    vfx: 'holy_burst',
    sfx: 'thunder',
    desc: '십자 범위 적들에게 성속성 심판 광선을 내린다. 상태이상 적에게 1.25배 연계 피해.',
  },
  sc_saint_miracle: {
    id: 'sc_saint_miracle',
    name: 'S-크래프트: 성녀의 기적',
    category: 'scraft',
    element: 'holy',
    mpCost: 0,
    cpCost: 100,
    targetType: 'ally',
    shape: 'all_allies',
    range: 6,
    minRange: 0,
    power: 2.2,
    healRatio: 0.85,
    isMagic: true,
    cleanse: true,
    revive: true,
    statusEffect: null,
    buffEffect: { id: 'def_up', duration: 3, value: 0.25 },
    delayAction: 0,
    hits: 1,
    vfx: 'scraft_holy',
    sfx: 'scraft',
    desc: '기적의 광휘로 쓰러진 아군까지 부활시키며 전체 HP를 대량 회복하고 방어력을 높인다.',
  },

  // =========================================================================
  // Raven (자유 용병·궁수)
  // =========================================================================
  sk_piercing_arrow: {
    id: 'sk_piercing_arrow',
    name: '관통 사격',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 20,
    targetType: 'enemy',
    shape: 'line4',
    range: 5,
    minRange: 1,
    power: 1.45,
    healRatio: 0,
    isMagic: false,
    armorPierce: 0.30,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'arrow_line',
    sfx: 'bow',
    desc: '방어력 30%를 무시하고 직선 4칸의 적들을 꿰뚫는 강력한 관통 화살을 쏜다.',
  },
  sk_venom_shot: {
    id: 'sk_venom_shot',
    name: '독침 화살',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 20,
    targetType: 'enemy',
    shape: 'single',
    range: 4,
    minRange: 2,
    power: 1.42,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'poison', chance: 0.75, duration: 3 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    bonusVsStatus: ['poison', 'slow', 'burn'],
    comboMult: 1.35,
    vfx: 'arrow_venom',
    sfx: 'bow',
    desc: '사거리 2~4에서 맹독 화살을 쏜다. 중독·둔화·화상 대상에게 1.35배 연계 피해.',
  },
  sk_pinning_bolt: {
    id: 'sk_pinning_bolt',
    name: '제압 사격',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 25,
    targetType: 'enemy',
    shape: 'single',
    range: 5,
    minRange: 2,
    power: 1.40,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'slow', chance: 0.65, duration: 2 },
    buffEffect: null,
    delayAction: 35,
    hits: 1,
    ctbWeight: 92,
    vfx: 'arrow_heavy',
    sfx: 'bow',
    desc: '사거리 2~5 저격으로 적의 행동을 -35 지연시키고 둔화시킨다.',
  },
  sk_arrow_rain: {
    id: 'sk_arrow_rain',
    name: '유성 화살비',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 35,
    targetType: 'enemy',
    shape: 'square3x3',
    range: 4,
    minRange: 2,
    power: 1.52,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 2,
    vfx: 'arrow_rain',
    sfx: 'bow',
    desc: '사거리 2~4의 3×3 범위에 화살 폭우를 퍼부어 2연속 광역 피해를 입힌다.',
  },
  sk_hawk_eye: {
    id: 'sk_hawk_eye',
    name: '매의 눈',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 25,
    targetType: 'self',
    shape: 'self',
    range: 0,
    minRange: 0,
    power: 0,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: { id: 'atk_up', duration: 3, value: 0.35 },
    delayAction: 0,
    hits: 1,
    grantCp: 20,
    ctbWeight: 78,
    vfx: 'buff_emerald',
    sfx: 'buff',
    desc: '집중력을 극한까지 끌어올려 3턴간 공격력을 강화하고 CP 20을 즉시 회복한다.',
  },
  sc_tempest_barrage: {
    id: 'sc_tempest_barrage',
    name: 'S-크래프트: 질풍노도 천공시',
    category: 'scraft',
    element: 'physical',
    mpCost: 0,
    cpCost: 100,
    targetType: 'enemy',
    shape: 'all_enemies',
    range: 6,
    minRange: 1,
    power: 2.55,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: null,
    delayAction: 20,
    hits: 4,
    vfx: 'scraft_wind',
    sfx: 'scraft',
    desc: '하늘을 뒤덮는 화살 폭풍으로 전장의 모든 적에게 4연격과 행동 지연을 선사한다.',
  },

  // =========================================================================
  // Aira (실피드 원소마도사)
  // =========================================================================
  sk_fire_bolt: {
    id: 'sk_fire_bolt',
    name: '이그니스 볼트',
    category: 'magic',
    element: 'fire',
    mpCost: 10,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'cross',
    range: 4,
    minRange: 1,
    power: 1.55,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'burn', chance: 0.55, duration: 3 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'fire_bolt',
    sfx: 'fire',
    desc: '십자 범위에 화염 폭발을 일으켜 화속성 피해와 화상을 입힌다.',
  },
  sk_ice_lance: {
    id: 'sk_ice_lance',
    name: '아이스 랜스',
    category: 'magic',
    element: 'ice',
    mpCost: 12,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'cross',
    range: 4,
    minRange: 1,
    power: 1.45,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'slow', chance: 0.75, duration: 2 },
    buffEffect: null,
    delayAction: 18,
    hits: 1,
    vfx: 'ice_lance',
    sfx: 'ice',
    desc: '십자 범위의 적을 빙창으로 꿰뚫어 둔화시키고 행동을 지연시킨다.',
  },
  sk_thunder_arc: {
    id: 'sk_thunder_arc',
    name: '라이트닝 아크',
    category: 'magic',
    element: 'lightning',
    mpCost: 16,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'line4',
    range: 4,
    minRange: 1,
    power: 1.55,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'stun', chance: 0.45, duration: 1 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    bonusVsStatus: ['slow', 'poison', 'burn'],
    comboMult: 1.35,
    vfx: 'thunder_arc',
    sfx: 'thunder',
    desc: '직선 4칸을 뇌전으로 관통해 기절을 유발한다. 상태이상 적에게 1.35배 연계 피해.',
  },
  sk_arcane_surge: {
    id: 'sk_arcane_surge',
    name: '마력 공명',
    category: 'magic',
    element: 'lightning',
    mpCost: 12,
    cpCost: 0,
    targetType: 'ally',
    shape: 'cross',
    range: 3,
    minRange: 0,
    power: 0,
    healRatio: 0,
    isMagic: true,
    statusEffect: null,
    buffEffect: { id: 'mag_up', duration: 3, value: 0.35 },
    delayAction: 0,
    hits: 1,
    grantCp: 15,
    ctbWeight: 80,
    vfx: 'buff_arcane',
    sfx: 'buff',
    desc: '십자 범위 아군의 마법 공격력을 3턴간 강화하고 CP 15를 회복한다. (빠른 행동 회복)',
  },
  sk_meteor_flare: {
    id: 'sk_meteor_flare',
    name: '크림슨 메테오',
    category: 'magic',
    element: 'fire',
    mpCost: 26,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'square3x3',
    range: 4,
    minRange: 1,
    power: 2.1,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'burn', chance: 0.55, duration: 2 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'meteor_flare',
    sfx: 'fire',
    desc: '하늘에서 작열하는 유성우를 내려 3x3 범위의 적을 잿더미로 만든다.',
  },
  sc_astral_cataclysm: {
    id: 'sc_astral_cataclysm',
    name: 'S-크래프트: 아스트랄 카타클리즘',
    category: 'scraft',
    element: 'lightning',
    mpCost: 0,
    cpCost: 100,
    targetType: 'enemy',
    shape: 'all_enemies',
    range: 6,
    minRange: 1,
    power: 2.8,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'stun', chance: 0.35, duration: 1 },
    buffEffect: null,
    delayAction: 0,
    hits: 3,
    vfx: 'scraft_astral',
    sfx: 'scraft',
    desc: '삼원소의 격류를 하나로 엮어 전장의 모든 적에게 궁극의 천벌을 내린다.',
  },

  // =========================================================================
  // Enemy & Boss Skills
  // =========================================================================
  sk_enemy_bite: {
    id: 'sk_enemy_bite',
    name: '맹수의 송곳니',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'single',
    range: 1,
    minRange: 1,
    power: 1.25,
    healRatio: 0,
    isMagic: false,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'claw',
    sfx: 'hit',
    desc: '날카로운 이빨로 상대를 물어뜯는다.',
  },
  sk_slime_splash: {
    id: 'sk_slime_splash',
    name: '점액 산성탄',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'cross',
    range: 2,
    minRange: 1,
    power: 1.05,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'slow', chance: 0.3, duration: 2 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'slime_splash',
    sfx: 'hit',
    desc: '끈적한 산성 점액을 흩뿌려 움직임을 둔화시킨다.',
  },
  sk_goblin_ambush: {
    id: 'sk_goblin_ambush',
    name: '기습 단검',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'single',
    range: 1,
    minRange: 1,
    power: 1.32,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'poison', chance: 0.35, duration: 2 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'slash_red',
    sfx: 'slash',
    desc: '독이 묻은 단검으로 빈틈을 찌른다.',
  },
  sk_treant_roots: {
    id: 'sk_treant_roots',
    name: '대지의 뿌리 속박',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'square3x3',
    range: 3,
    minRange: 1,
    power: 1.25,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'slow', chance: 0.45, duration: 2 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'roots',
    sfx: 'hit',
    desc: '거대한 나무뿌리가 솟아올라 넓은 범위를 후려친다.',
  },
  sk_spore_cloud: {
    id: 'sk_spore_cloud',
    name: '독포자 안개',
    category: 'magic',
    element: 'dark',
    mpCost: 10,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'cross',
    range: 3,
    minRange: 1,
    power: 1.12,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'poison', chance: 0.5, duration: 3 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'dark_mist',
    sfx: 'hit',
    desc: '사악한 포자를 흩뿌려 주변 적을 중독시킨다.',
  },
  sk_dark_lance: {
    id: 'sk_dark_lance',
    name: '암흑의 창',
    category: 'magic',
    element: 'dark',
    mpCost: 12,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'line4',
    range: 4,
    minRange: 1,
    power: 1.38,
    healRatio: 0,
    isMagic: true,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'dark_lance',
    sfx: 'thunder',
    desc: '어둠의 마력을 창 형태로 쏘아 직선상의 적을 관통한다.',
  },
  sk_stone_slam: {
    id: 'sk_stone_slam',
    name: '석화 강타',
    category: 'craft',
    element: 'physical',
    mpCost: 0,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'single',
    range: 1,
    minRange: 1,
    power: 1.45,
    healRatio: 0,
    isMagic: false,
    statusEffect: { id: 'stun', chance: 0.25, duration: 1 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'stone_slam',
    sfx: 'hit',
    desc: '육중한 돌주먹으로 내려쳐 대상을 기절시킨다.',
  },
  sk_enemy_heal: {
    id: 'sk_enemy_heal',
    name: '암흑 치유술',
    category: 'magic',
    element: 'dark',
    mpCost: 12,
    cpCost: 0,
    targetType: 'ally',
    shape: 'single',
    range: 3,
    minRange: 0,
    power: 1.1,
    healRatio: 0.35,
    isMagic: true,
    statusEffect: null,
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'dark_heal',
    sfx: 'heal',
    desc: '어둠의 기운으로 아군의 상처를 봉합한다.',
  },
  sk_crimson_stigma: {
    id: 'sk_crimson_stigma',
    name: '홍연의 성흔 개방',
    category: 'magic',
    element: 'fire',
    mpCost: 18,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'square3x3',
    range: 4,
    minRange: 1,
    power: 1.48,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'burn', chance: 0.5, duration: 2 },
    buffEffect: null,
    delayAction: 0,
    hits: 1,
    vfx: 'fire_burst',
    sfx: 'fire',
    desc: '붉은 성흔의 폭염을 일으켜 3x3 범위의 적들을 불태운다.',
  },
  sk_abyssal_nova: {
    id: 'sk_abyssal_nova',
    name: '심연의 대폭발',
    category: 'scraft',
    element: 'dark',
    mpCost: 0,
    cpCost: 0,
    targetType: 'enemy',
    shape: 'all_enemies',
    range: 6,
    minRange: 1,
    power: 1.65,
    healRatio: 0,
    isMagic: true,
    statusEffect: { id: 'burn', chance: 0.35, duration: 2 },
    buffEffect: null,
    delayAction: 10,
    hits: 2,
    vfx: 'scraft_abyss',
    sfx: 'scraft',
    desc: '성흔의 심연이 폭주하여 전장의 모든 존재를 집어삼킨다.',
  },
});

function getSkill(id) {
  return SKILLS[id] || null;
}

__exports.SKILLS = SKILLS;
__exports.getSkill = getSkill;

  });

  // --- src/data/enemies.mjs ---
  __define('src/data/enemies.mjs', function(__require, __exports) {
// Enemy definitions and tactical encounter groups for 《홍연의 성흔: 에스텔리아 연대기》

const ENEMIES = Object.freeze({
  slime_azure: {
    id: 'slime_azure',
    name: '푸른 슬라임',
    spriteId: 'slime_azure',
    width: 32,
    height: 32,
    isBoss: false,
    level: 1,
    hp: 78,
    mp: 12,
    atk: 16,
    def: 8,
    mag: 10,
    defMag: 7,
    spd: 10,
    mov: 3,
    rng: 1,
    xp: 22,
    gold: 25,
    weaknesses: ['fire', 'lightning'],
    resistances: ['ice'],
    skills: ['sk_slime_splash'],
    drops: [{ itemId: 'it_herb_small', chance: 0.35 }],
    aiRole: 'aggressive',
  },

  wolf_wild: {
    id: 'wolf_wild',
    name: '바람 늑대',
    spriteId: 'wolf_wild',
    width: 32,
    height: 32,
    isBoss: false,
    level: 2,
    hp: 96,
    mp: 10,
    atk: 20,
    def: 9,
    mag: 8,
    defMag: 8,
    spd: 15,
    mov: 4,
    rng: 1,
    xp: 28,
    gold: 34,
    weaknesses: ['fire'],
    resistances: [],
    skills: ['sk_enemy_bite'],
    drops: [{ itemId: 'it_herb_small', chance: 0.3 }],
    aiRole: 'flanker',
  },

  slime_king: {
    id: 'slime_king',
    name: '킹 슬라임',
    spriteId: 'slime_king',
    width: 32,
    height: 32,
    isBoss: false,
    level: 3,
    hp: 175,
    mp: 24,
    atk: 24,
    def: 13,
    mag: 16,
    defMag: 11,
    spd: 12,
    mov: 3,
    rng: 2,
    xp: 55,
    gold: 75,
    weaknesses: ['fire', 'lightning'],
    resistances: ['ice', 'physical'],
    skills: ['sk_slime_splash', 'sk_enemy_heal'],
    drops: [{ itemId: 'it_herb_medium', chance: 0.45 }],
    aiRole: 'support',
  },

  bandit_scout: {
    id: 'bandit_scout',
    name: '붉은 송곳니 척후',
    spriteId: 'bandit_scout',
    width: 32,
    height: 32,
    isBoss: false,
    level: 3,
    hp: 135,
    mp: 16,
    atk: 24,
    def: 12,
    mag: 10,
    defMag: 10,
    spd: 15,
    mov: 4,
    rng: 1,
    xp: 42,
    gold: 55,
    weaknesses: ['lightning'],
    resistances: [],
    skills: ['sk_goblin_ambush'],
    drops: [{ itemId: 'it_herb_small', chance: 0.4 }],
    aiRole: 'aggressive',
  },

  goblin_raider: {
    id: 'goblin_raider',
    name: '고블린 약탈자',
    spriteId: 'goblin_raider',
    width: 32,
    height: 32,
    isBoss: false,
    level: 4,
    hp: 155,
    mp: 18,
    atk: 26,
    def: 13,
    mag: 12,
    defMag: 10,
    spd: 16,
    mov: 4,
    rng: 1,
    xp: 48,
    gold: 62,
    weaknesses: ['fire', 'holy'],
    resistances: [],
    skills: ['sk_goblin_ambush'],
    drops: [{ itemId: 'it_panacea', chance: 0.25 }],
    aiRole: 'flanker',
  },

  treant_wild: {
    id: 'treant_wild',
    name: '오염된 숲정령',
    spriteId: 'treant_wild',
    width: 32,
    height: 32,
    isBoss: false,
    level: 5,
    hp: 215,
    mp: 30,
    atk: 28,
    def: 16,
    mag: 20,
    defMag: 14,
    spd: 13,
    mov: 3,
    rng: 2,
    xp: 70,
    gold: 85,
    weaknesses: ['fire'],
    resistances: ['ice', 'lightning'],
    skills: ['sk_treant_roots', 'sk_spore_cloud'],
    drops: [{ itemId: 'it_herb_medium', chance: 0.4 }],
    aiRole: 'bruiser',
  },

  skeleton_knight: {
    id: 'skeleton_knight',
    name: '잿빛 해골기사',
    spriteId: 'skeleton_knight',
    width: 32,
    height: 32,
    isBoss: false,
    level: 7,
    hp: 290,
    mp: 20,
    atk: 38,
    def: 23,
    mag: 16,
    defMag: 16,
    spd: 16,
    mov: 3,
    rng: 1,
    xp: 110,
    gold: 130,
    weaknesses: ['holy', 'fire'],
    resistances: ['dark', 'ice'],
    skills: ['sk_stone_slam'],
    drops: [{ itemId: 'it_herb_medium', chance: 0.35 }],
    aiRole: 'aggressive',
  },

  cult_mage: {
    id: 'cult_mage',
    name: '성흔교단 암흑술사',
    spriteId: 'cult_mage',
    width: 32,
    height: 32,
    isBoss: false,
    level: 8,
    hp: 255,
    mp: 75,
    atk: 22,
    def: 17,
    mag: 42,
    defMag: 24,
    spd: 18,
    mov: 3,
    rng: 4,
    xp: 125,
    gold: 150,
    weaknesses: ['holy', 'physical'],
    resistances: ['dark'],
    skills: ['sk_dark_lance', 'sk_enemy_heal'],
    drops: [{ itemId: 'it_ether_small', chance: 0.45 }],
    aiRole: 'caster',
  },

  stone_gargoyle: {
    id: 'stone_gargoyle',
    name: '유적의 석상 가고일',
    spriteId: 'stone_gargoyle',
    width: 32,
    height: 32,
    isBoss: false,
    level: 8,
    hp: 340,
    mp: 24,
    atk: 42,
    def: 26,
    mag: 22,
    defMag: 20,
    spd: 15,
    mov: 4,
    rng: 1,
    xp: 140,
    gold: 165,
    weaknesses: ['lightning', 'holy'],
    resistances: ['physical', 'fire'],
    skills: ['sk_stone_slam'],
    drops: [{ itemId: 'it_revive_leaf', chance: 0.25 }],
    aiRole: 'bruiser',
  },

  cult_captain: {
    id: 'cult_captain',
    name: '성흔교단 수호대장 카르곤',
    spriteId: 'cult_captain',
    width: 32,
    height: 32,
    isBoss: true,
    level: 9,
    hp: 920,
    mp: 60,
    atk: 48,
    def: 27,
    mag: 36,
    defMag: 23,
    spd: 19,
    mov: 3,
    rng: 2,
    xp: 360,
    gold: 520,
    weaknesses: ['holy'],
    resistances: ['dark', 'fire'],
    skills: ['sk_stone_slam', 'sk_dark_lance', 'sk_crimson_stigma'],
    drops: [{ itemId: 'it_herb_high', chance: 1.0 }],
    aiRole: 'boss',
  },

  boss_corrupted_treant: {
    id: 'boss_corrupted_treant',
    name: '타락한 수호목 엘더브랜치',
    spriteId: 'boss_corrupted_treant',
    width: 48,
    height: 64,
    isBoss: true,
    level: 6,
    hp: 1120,
    mp: 80,
    atk: 38,
    def: 21,
    mag: 30,
    defMag: 19,
    spd: 15,
    mov: 2,
    rng: 3,
    xp: 320,
    gold: 450,
    weaknesses: ['fire'],
    resistances: ['ice', 'dark'],
    skills: ['sk_treant_roots', 'sk_spore_cloud', 'sk_enemy_heal'],
    drops: [{ itemId: 'key_sylph_crest', chance: 1.0 }],
    aiRole: 'boss',
  },

  boss_valen: {
    id: 'boss_valen',
    name: '대사교 발렌',
    spriteId: 'boss_valen',
    width: 48,
    height: 64,
    isBoss: true,
    level: 11,
    hp: 2350,
    mp: 180,
    atk: 54,
    def: 29,
    mag: 58,
    defMag: 27,
    spd: 21,
    mov: 3,
    rng: 4,
    xp: 900,
    gold: 1500,
    weaknesses: ['holy'],
    resistances: ['dark', 'fire'],
    skills: ['sk_dark_lance', 'sk_crimson_stigma', 'sk_abyssal_nova'],
    hasPhase2: true,
    phase2: {
      triggerHpRatio: 0.45,
      healRatio: 0.4,
      dialogueId: 'dlg_valen_phase2',
      name: '폭주한 성흔의 사도 발렌',
      atkMult: 1.2,
      magMult: 1.25,
      spdBonus: 4,
      unlockSkills: ['sk_abyssal_nova', 'sk_crimson_stigma'],
    },
    drops: [{ itemId: 'eq_crimson_pendant', chance: 1.0 }],
    aiRole: 'boss',
  },

  abyssal_crystal: {
    id: 'abyssal_crystal',
    name: '심연의 수정',
    spriteId: 'abyssal_crystal',
    width: 32,
    height: 32,
    isBoss: false,
    level: 10,
    hp: 410,
    mp: 100,
    atk: 30,
    def: 22,
    mag: 44,
    defMag: 21,
    spd: 16,
    mov: 0,
    rng: 4,
    xp: 160,
    gold: 200,
    weaknesses: ['holy', 'physical'],
    resistances: ['dark', 'ice', 'lightning'],
    skills: ['sk_dark_lance', 'sk_enemy_heal'],
    drops: [{ itemId: 'it_ether_high', chance: 0.5 }],
    aiRole: 'turret',
  },
});

const ENEMY_GROUPS = Object.freeze({
  grp_road_slimes: {
    id: 'grp_road_slimes',
    name: '바람결 가도의 슬라임 무리',
    bgm: 'battle',
    isBoss: false,
    canFlee: true,
    members: [
      { enemyId: 'slime_azure', col: 7, row: 1 },
      { enemyId: 'slime_azure', col: 8, row: 3 },
      { enemyId: 'slime_azure', col: 7, row: 4 },
    ],
  },

  grp_road_wolves: {
    id: 'grp_road_wolves',
    name: '가도의 사냥 늑대 떼',
    bgm: 'battle',
    isBoss: false,
    canFlee: true,
    members: [
      { enemyId: 'wolf_wild', col: 7, row: 1 },
      { enemyId: 'wolf_wild', col: 7, row: 4 },
      { enemyId: 'slime_king', col: 8, row: 2 },
    ],
  },

  grp_road_ambush: {
    id: 'grp_road_ambush',
    name: '가도 매복 도적단',
    bgm: 'battle',
    isBoss: false,
    canFlee: false,
    members: [
      { enemyId: 'bandit_scout', col: 7, row: 1 },
      { enemyId: 'bandit_scout', col: 7, row: 4 },
      { enemyId: 'goblin_raider', col: 8, row: 2 },
    ],
  },

  grp_woods_patrol: {
    id: 'grp_woods_patrol',
    name: '실피드 숲의 타락 정령',
    bgm: 'battle',
    isBoss: false,
    canFlee: true,
    members: [
      { enemyId: 'treant_wild', col: 7, row: 1 },
      { enemyId: 'goblin_raider', col: 8, row: 3 },
      { enemyId: 'treant_wild', col: 7, row: 4 },
    ],
  },

  grp_woods_treant: {
    id: 'grp_woods_treant',
    name: '타락한 수호목 엘더브랜치',
    bgm: 'boss',
    isBoss: true,
    canFlee: false,
    members: [
      { enemyId: 'treant_wild', col: 7, row: 1 },
      { enemyId: 'boss_corrupted_treant', col: 8, row: 2 },
      { enemyId: 'treant_wild', col: 7, row: 4 },
    ],
  },

  grp_ruins_undead: {
    id: 'grp_ruins_undead',
    name: '잿빛 폐허의 수호병',
    bgm: 'battle',
    isBoss: false,
    canFlee: true,
    members: [
      { enemyId: 'skeleton_knight', col: 7, row: 1 },
      { enemyId: 'stone_gargoyle', col: 8, row: 3 },
      { enemyId: 'skeleton_knight', col: 7, row: 4 },
    ],
  },

  grp_ruins_cult: {
    id: 'grp_ruins_cult',
    name: '성흔교단 정찰대',
    bgm: 'battle',
    isBoss: false,
    canFlee: true,
    members: [
      { enemyId: 'skeleton_knight', col: 6, row: 2 },
      { enemyId: 'cult_mage', col: 8, row: 1 },
      { enemyId: 'cult_mage', col: 8, row: 4 },
    ],
  },

  grp_sanctum_captain: {
    id: 'grp_sanctum_captain',
    name: '성흔교단 수호대장 카르곤',
    bgm: 'boss',
    isBoss: true,
    canFlee: false,
    members: [
      { enemyId: 'skeleton_knight', col: 6, row: 1 },
      { enemyId: 'cult_captain', col: 8, row: 2 },
      { enemyId: 'cult_mage', col: 8, row: 4 },
    ],
  },

  grp_sanctum_valen: {
    id: 'grp_sanctum_valen',
    name: '대사교 발렌과 심연의 수정',
    bgm: 'boss',
    isBoss: true,
    canFlee: false,
    members: [
      { enemyId: 'abyssal_crystal', col: 8, row: 0 },
      { enemyId: 'boss_valen', col: 8, row: 2 },
      { enemyId: 'abyssal_crystal', col: 8, row: 5 },
    ],
  },
});

function getEnemyDef(id) {
  return ENEMIES[id] || null;
}

function getEnemyGroup(id) {
  return ENEMY_GROUPS[id] || null;
}

__exports.ENEMIES = ENEMIES;
__exports.ENEMY_GROUPS = ENEMY_GROUPS;
__exports.getEnemyDef = getEnemyDef;
__exports.getEnemyGroup = getEnemyGroup;

  });

  // --- src/combat/grid.mjs ---
  __define('src/combat/grid.mjs', function(__require, __exports) {
const { BATTLE_COLS, BATTLE_ROWS, DIR_VECTORS } = __require('src/core/constants.mjs');

const CARDINAL_DELTAS = Object.freeze([
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: -1 },
]);

function tileKey(col, row) {
  return `${col},${row}`;
}

function isInBounds(col, row, cols = BATTLE_COLS, rows = BATTLE_ROWS) {
  return Number.isInteger(col) && Number.isInteger(row) && col >= 0 && col < cols && row >= 0 && row < rows;
}

function getUnitTeam(unit) {
  if (!unit) return 'hero';
  if (unit.team) return unit.team;
  return unit.isEnemy ? 'enemy' : 'hero';
}

function isUnitAlive(unit) {
  return Boolean(unit) && (unit.hp === undefined || unit.hp > 0) && unit.alive !== false;
}

function isSameUnit(a, b) {
  if (a === b) return true;
  if (a && b && a.id != null && b.id != null) return a.id === b.id;
  return false;
}

function createBattleGrid(obstacles = []) {
  const obstacleSet = new Set();
  const obstacleList = [];

  if (Array.isArray(obstacles)) {
    for (const obs of obstacles) {
      if (!obs) continue;
      const col = Math.floor(obs.col);
      const row = Math.floor(obs.row);
      if (!isInBounds(col, row, BATTLE_COLS, BATTLE_ROWS)) continue;
      const key = tileKey(col, row);
      if (obstacleSet.has(key)) continue;
      obstacleSet.add(key);
      obstacleList.push({
        col,
        row,
        type: obs.type || 'rock',
      });
    }
  }

  return {
    cols: BATTLE_COLS,
    rows: BATTLE_ROWS,
    obstacles: obstacleSet,
    obstacleList,
  };
}

function manhattan(c1, r1, c2, r2) {
  const aCol = Number.isFinite(c1) ? c1 : 0;
  const aRow = Number.isFinite(r1) ? r1 : 0;
  const bCol = Number.isFinite(c2) ? c2 : 0;
  const bRow = Number.isFinite(r2) ? r2 : 0;
  return Math.abs(aCol - bCol) + Math.abs(aRow - bRow);
}

function getReachableTiles(grid, unit, units = []) {
  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();

  if (!unit || !isInBounds(unit.col, unit.row, cols, rows)) {
    return [];
  }

  const mov = Math.max(0, Math.floor(Number.isFinite(unit.mov) ? unit.mov : 3));
  const unitTeam = getUnitTeam(unit);
  const enemyTiles = new Set();
  const allyTiles = new Set();

  for (const other of units || []) {
    if (!isUnitAlive(other) || isSameUnit(other, unit)) continue;
    if (!isInBounds(other.col, other.row, cols, rows)) continue;
    const key = tileKey(other.col, other.row);
    if (getUnitTeam(other) === unitTeam) {
      allyTiles.add(key);
    } else {
      enemyTiles.add(key);
    }
  }

  const startKey = tileKey(unit.col, unit.row);
  const visited = new Map([[startKey, 0]]);
  const queue = [{ col: unit.col, row: unit.row, cost: 0 }];
  const reachable = [{ col: unit.col, row: unit.row, cost: 0 }];

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr.cost >= mov) continue;

    for (const { dx, dy } of CARDINAL_DELTAS) {
      const nc = curr.col + dx;
      const nr = curr.row + dy;
      if (!isInBounds(nc, nr, cols, rows)) continue;

      const key = tileKey(nc, nr);
      if (obstacles.has(key) || enemyTiles.has(key)) continue;
      if (visited.has(key)) continue;

      const nextCost = curr.cost + 1;
      visited.set(key, nextCost);
      queue.push({ col: nc, row: nr, cost: nextCost });

      if (!allyTiles.has(key)) {
        reachable.push({ col: nc, row: nr, cost: nextCost });
      }
    }
  }

  return reachable;
}

function findPath(grid, unit, targetCol, targetRow, units = []) {
  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();

  if (!unit || !isInBounds(unit.col, unit.row, cols, rows) || !isInBounds(targetCol, targetRow, cols, rows)) {
    return [];
  }

  if (unit.col === targetCol && unit.row === targetRow) {
    return [];
  }

  const targetKey = tileKey(targetCol, targetRow);
  if (obstacles.has(targetKey)) {
    return [];
  }

  const unitTeam = getUnitTeam(unit);
  const enemyTiles = new Set();
  const occupiedTiles = new Set();

  for (const other of units || []) {
    if (!isUnitAlive(other) || isSameUnit(other, unit)) continue;
    if (!isInBounds(other.col, other.row, cols, rows)) continue;
    const key = tileKey(other.col, other.row);
    occupiedTiles.add(key);
    if (getUnitTeam(other) !== unitTeam) {
      enemyTiles.add(key);
    }
  }

  if (occupiedTiles.has(targetKey)) {
    return [];
  }

  const startKey = tileKey(unit.col, unit.row);
  const visited = new Set([startKey]);
  const parent = new Map();
  const coords = new Map([[startKey, { col: unit.col, row: unit.row }]]);
  const queue = [{ col: unit.col, row: unit.row }];

  let head = 0;
  let found = false;
  while (head < queue.length) {
    const curr = queue[head++];
    const currKey = tileKey(curr.col, curr.row);
    if (currKey === targetKey) {
      found = true;
      break;
    }

    for (const { dx, dy } of CARDINAL_DELTAS) {
      const nc = curr.col + dx;
      const nr = curr.row + dy;
      if (!isInBounds(nc, nr, cols, rows)) continue;

      const key = tileKey(nc, nr);
      if (visited.has(key) || obstacles.has(key) || enemyTiles.has(key)) continue;

      visited.add(key);
      parent.set(key, currKey);
      coords.set(key, { col: nc, row: nr });
      queue.push({ col: nc, row: nr });
    }
  }

  if (!found) {
    return [];
  }

  const steps = [];
  let traceKey = targetKey;
  while (traceKey && traceKey !== startKey) {
    const pos = coords.get(traceKey);
    if (pos) steps.push(pos);
    traceKey = parent.get(traceKey);
  }
  steps.reverse();
  return steps;
}

function getAttackableTiles(
  unit,
  fromCol = unit?.col,
  fromRow = unit?.row,
  minRng = unit?.minRng,
  maxRng = unit?.rng,
) {
  const originCol = Number.isFinite(fromCol) ? Math.floor(fromCol) : 0;
  const originRow = Number.isFinite(fromRow) ? Math.floor(fromRow) : 0;
  const min = Math.max(0, Math.floor(Number.isFinite(minRng) ? minRng : 1));
  const max = Math.max(min, Math.floor(Number.isFinite(maxRng) ? maxRng : 1));

  const tiles = [];
  const rStart = Math.max(0, originRow - max);
  const rEnd = Math.min(BATTLE_ROWS - 1, originRow + max);
  const cStart = Math.max(0, originCol - max);
  const cEnd = Math.min(BATTLE_COLS - 1, originCol + max);

  for (let row = rStart; row <= rEnd; row++) {
    for (let col = cStart; col <= cEnd; col++) {
      const dist = manhattan(originCol, originRow, col, row);
      if (dist >= min && dist <= max) {
        tiles.push({ col, row });
      }
    }
  }

  return tiles;
}

function dirToward(fromCol, fromRow, toCol, toRow) {
  const dx = (Number.isFinite(toCol) ? toCol : 0) - (Number.isFinite(fromCol) ? fromCol : 0);
  const dy = (Number.isFinite(toRow) ? toRow : 0) - (Number.isFinite(fromRow) ? fromRow : 0);
  if (dx === 0 && dy === 0) return 'down';
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}

function getAoETiles(shape, originPos, targetPos, casterTeam, units = []) {
  const oCol = Math.floor(Number.isFinite(originPos?.col) ? originPos.col : 0);
  const oRow = Math.floor(Number.isFinite(originPos?.row) ? originPos.row : 0);
  const tCol = Math.floor(Number.isFinite(targetPos?.col) ? targetPos.col : oCol);
  const tRow = Math.floor(Number.isFinite(targetPos?.row) ? targetPos.row : oRow);

  const rawTiles = [];

  switch (shape) {
    case 'self': {
      rawTiles.push({ col: oCol, row: oRow });
      break;
    }
    case 'cross': {
      rawTiles.push(
        { col: tCol, row: tRow },
        { col: tCol, row: tRow - 1 },
        { col: tCol, row: tRow + 1 },
        { col: tCol - 1, row: tRow },
        { col: tCol + 1, row: tRow },
      );
      break;
    }
    case 'square3x3': {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          rawTiles.push({ col: tCol + dc, row: tRow + dr });
        }
      }
      break;
    }
    case 'line4': {
      const dir = (oCol === tCol && oRow === tRow)
        ? 'right'
        : dirToward(oCol, oRow, tCol, tRow);
      const vec = DIR_VECTORS[dir] || DIR_VECTORS.right;
      const distAlong = Math.abs(tCol - oCol) * Math.abs(vec.dx) + Math.abs(tRow - oRow) * Math.abs(vec.dy);
      const startStep = Math.max(1, distAlong - 3);
      for (let step = startStep; step < startStep + 4; step++) {
        rawTiles.push({ col: oCol + vec.dx * step, row: oRow + vec.dy * step });
      }
      break;
    }
    case 'all_enemies': {
      for (const u of units || []) {
        if (!isUnitAlive(u)) continue;
        if (getUnitTeam(u) !== casterTeam) {
          rawTiles.push({ col: u.col, row: u.row });
        }
      }
      break;
    }
    case 'all_allies': {
      for (const u of units || []) {
        if (!isUnitAlive(u)) continue;
        if (getUnitTeam(u) === casterTeam) {
          rawTiles.push({ col: u.col, row: u.row });
        }
      }
      break;
    }
    case 'single':
    default: {
      rawTiles.push({ col: tCol, row: tRow });
      break;
    }
  }

  const seen = new Set();
  const valid = [];
  for (const tile of rawTiles) {
    if (!isInBounds(tile.col, tile.row, BATTLE_COLS, BATTLE_ROWS)) continue;
    const key = tileKey(tile.col, tile.row);
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push({ col: tile.col, row: tile.row });
  }
  return valid;
}

function computeFlankBonus(attackerPos, defenderPos, defenderDir = 'left') {
  if (!attackerPos || !defenderPos) {
    return { flank: 'FRONT', multiplier: 1.0, critBonus: 0 };
  }

  const vx = (attackerPos.col ?? 0) - (defenderPos.col ?? 0);
  const vy = (attackerPos.row ?? 0) - (defenderPos.row ?? 0);

  if (vx === 0 && vy === 0) {
    return { flank: 'FRONT', multiplier: 1.0, critBonus: 0 };
  }

  const facing = DIR_VECTORS[defenderDir] || DIR_VECTORS.left;
  const forwardDot = vx * facing.dx + vy * facing.dy;
  const sideMag = Math.abs(vx * facing.dy - vy * facing.dx);

  if (sideMag > Math.abs(forwardDot)) {
    return { flank: 'SIDE', multiplier: 1.15, critBonus: 0.10 };
  }
  if (forwardDot < 0) {
    return { flank: 'BACK', multiplier: 1.30, critBonus: 0.25 };
  }
  return { flank: 'FRONT', multiplier: 1.0, critBonus: 0 };
}

function getKnockbackDestination(grid, attackerPos, targetPos, units = []) {
  if (!attackerPos || !targetPos) {
    return { blocked: true, reason: 'invalid', col: targetPos?.col ?? 0, row: targetPos?.row ?? 0 };
  }
  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();

  const dir = (attackerPos.col === targetPos.col && attackerPos.row === targetPos.row)
    ? (attackerPos.dir || 'right')
    : dirToward(attackerPos.col, attackerPos.row, targetPos.col, targetPos.row);
  const vec = DIR_VECTORS[dir] || DIR_VECTORS.right;
  const destCol = targetPos.col + vec.dx;
  const destRow = targetPos.row + vec.dy;

  if (!isInBounds(destCol, destRow, cols, rows)) {
    return { blocked: true, reason: 'wall', col: destCol, row: destRow };
  }
  const key = tileKey(destCol, destRow);
  if (obstacles.has(key)) {
    return { blocked: true, reason: 'obstacle', col: destCol, row: destRow };
  }
  const occupant = (units || []).find((u) => isUnitAlive(u) && u.col === destCol && u.row === destRow);
  if (occupant) {
    return { blocked: true, reason: 'unit', col: destCol, row: destRow, occupant };
  }
  return { blocked: false, col: destCol, row: destRow };
}

__exports.tileKey = tileKey;
__exports.isInBounds = isInBounds;
__exports.createBattleGrid = createBattleGrid;
__exports.manhattan = manhattan;
__exports.getReachableTiles = getReachableTiles;
__exports.findPath = findPath;
__exports.getAttackableTiles = getAttackableTiles;
__exports.dirToward = dirToward;
__exports.getAoETiles = getAoETiles;
__exports.computeFlankBonus = computeFlankBonus;
__exports.getKnockbackDestination = getKnockbackDestination;

  });

  // --- src/combat/ai.mjs ---
  __define('src/combat/ai.mjs', function(__require, __exports) {
const { BATTLE_COLS, BATTLE_ROWS } = __require('src/core/constants.mjs');
const { calcPhysicalDamage, calcMagicalDamage, getElementMultiplier } = __require('src/core/contracts.mjs');
const { SKILLS } = __require('src/data/skills.mjs');
const {
  getReachableTiles,
  getAttackableTiles,
  getAoETiles,
  computeFlankBonus,
  manhattan,
  isInBounds,
  tileKey,
} = __require('src/combat/grid.mjs');

const CARDINAL_DELTAS = Object.freeze([
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: -1 },
]);

function isAlive(unit) {
  return Boolean(unit) && unit.hp > 0 && unit.alive !== false;
}

function getTeam(unit) {
  if (!unit) return 'enemy';
  if (unit.team) return unit.team;
  return unit.isEnemy === false ? 'hero' : 'enemy';
}

function hasStatus(unit, statusId) {
  return Array.isArray(unit?.statuses) && unit.statuses.some((s) => s.id === statusId && (s.duration == null || s.duration > 0));
}

function normalizeRole(enemy) {
  const id = enemy.enemyId || enemy.id || '';
  const role = enemy.role || '';
  const aiRole = enemy.aiRole || '';

  if (role === 'boss_valen' || id === 'boss_valen' || id.startsWith('boss_valen')) {
    return 'boss_valen';
  }
  if (role === 'crystal' || aiRole === 'turret' || id === 'abyssal_crystal' || id.startsWith('abyssal_crystal')) {
    return 'crystal';
  }
  if (role === 'support' || aiRole === 'support') {
    return 'support';
  }
  if (role === 'mage' || aiRole === 'caster') {
    return 'mage';
  }
  if (role === 'ranged') {
    return 'ranged';
  }
  if (role === 'melee') {
    return 'melee';
  }
  if ((enemy.rng ?? 1) >= 3 && (enemy.mag ?? 0) > (enemy.atk ?? 0)) {
    return 'mage';
  }
  if ((enemy.rng ?? 1) >= 2 && (enemy.atk ?? 0) >= (enemy.mag ?? 0)) {
    return 'ranged';
  }
  return 'melee';
}

function estimateDamage(attacker, defender, skill = null, attackerPos = attacker, overchargeMult = 1.0) {
  const isMagic = Boolean(skill?.isMagic);
  const basePower = skill ? (skill.power || 1.0) : 1.0;
  const hasCombo = Boolean(
    skill &&
    Array.isArray(skill.bonusVsStatus) &&
    skill.bonusVsStatus.some((sid) => hasStatus(defender, sid))
  );
  const comboMult = hasCombo ? (skill.comboMult || 1.30) : 1.0;
  const power = basePower * overchargeMult * comboMult;
  const element = skill?.element || attacker.element || 'physical';
  const elemMult = getElementMultiplier(element, defender.weaknesses, defender.resistances);
  const armorPierce = Math.max(0, Math.min(0.5, skill?.armorPierce || 0));

  let dmg;
  if (isMagic) {
    let mag = attacker.mag || 10;
    if (hasStatus(attacker, 'mag_up')) mag = Math.round(mag * 1.25);
    let defMag = defender.defMag ?? Math.round(((defender.def || 10) + (defender.mag || 10)) * 0.5);
    if (hasStatus(defender, 'def_up')) defMag = Math.round(defMag * 1.25);
    if (defender.defending) defMag = Math.round(defMag * 1.35);
    defMag = Math.round(defMag * (1 - armorPierce));
    dmg = calcMagicalDamage({ mag, defMag, power, elemMult, variance: 1.0 });
  } else {
    let atk = attacker.atk || 10;
    if (hasStatus(attacker, 'atk_up')) atk = Math.round(atk * 1.25);
    let def = defender.def || 8;
    if (hasStatus(defender, 'def_up')) def = Math.round(def * 1.25);
    if (defender.defending) def = Math.round(def * 1.35);
    def = Math.round(def * (1 - armorPierce));
    const flank = computeFlankBonus(attackerPos, defender, defender.dir || 'right');
    dmg = calcPhysicalDamage({
      atk,
      def,
      power,
      flankMult: flank.multiplier,
      elemMult,
      variance: 1.0,
    });
    dmg = Math.round(dmg * (1 + flank.critBonus * 0.5));
  }

  if (defender.defending) {
    dmg = Math.max(1, Math.round(dmg * 0.60));
  }

  return Math.max(1, dmg);
}

function isSkillUsable(enemy, skillId) {
  const skill = SKILLS[skillId];
  if (!skill) return false;
  if ((enemy.mp ?? 0) < (skill.mpCost || 0)) return false;
  if ((enemy.cp ?? 0) < (skill.cpCost || 0)) return false;
  return true;
}

function moveOrNull(enemy, tile) {
  if (!tile || (tile.col === enemy.col && tile.row === enemy.row)) return null;
  return { col: tile.col, row: tile.row };
}

function findBestAdvanceTile(grid, enemy, reachable, heroes, units, preferRanged = false) {
  if (!reachable || reachable.length === 0 || !heroes || heroes.length === 0) {
    return null;
  }

  const cols = grid?.cols ?? BATTLE_COLS;
  const rows = grid?.rows ?? BATTLE_ROWS;
  const obstacles = grid?.obstacles instanceof Set ? grid.obstacles : new Set();
  const enemyTeam = getTeam(enemy);

  const heroTiles = new Set();
  const occupiedTiles = new Set();
  for (const u of units || []) {
    if (!isAlive(u) || u === enemy || (u.id != null && u.id === enemy.id)) continue;
    const k = tileKey(u.col, u.row);
    occupiedTiles.add(k);
    if (getTeam(u) !== enemyTeam) {
      heroTiles.add(k);
    }
  }

  const minRng = Math.max(1, enemy.minRng ?? 1);
  const maxRng = Math.max(minRng, enemy.rng ?? 1);
  const idealMin = preferRanged ? Math.min(2, maxRng) : minRng;

  const distMap = new Map();
  const queue = [];

  for (const hero of heroes) {
    const spots = getAttackableTiles(enemy, hero.col, hero.row, idealMin, maxRng);
    for (const s of spots) {
      if (!isInBounds(s.col, s.row, cols, rows)) continue;
      const k = tileKey(s.col, s.row);
      if (obstacles.has(k) || occupiedTiles.has(k) || distMap.has(k)) continue;
      distMap.set(k, 0);
      queue.push({ col: s.col, row: s.row, dist: 0 });
    }
  }

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    for (const { dx, dy } of CARDINAL_DELTAS) {
      const nc = curr.col + dx;
      const nr = curr.row + dy;
      if (!isInBounds(nc, nr, cols, rows)) continue;
      const k = tileKey(nc, nr);
      if (distMap.has(k) || obstacles.has(k) || heroTiles.has(k)) continue;
      const nd = curr.dist + 1;
      distMap.set(k, nd);
      queue.push({ col: nc, row: nr, dist: nd });
    }
  }

  let bestTile = reachable[0];
  let bestScore = -Infinity;

  for (const tile of reachable) {
    const k = tileKey(tile.col, tile.row);
    const pathDist = distMap.has(k) ? distMap.get(k) : 999;
    const minManh = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row)));
    let score = -pathDist * 10 - minManh * 0.5;
    if (preferRanged && minManh >= 2 && minManh <= maxRng) {
      score += 15;
    }
    if (tile.col === enemy.col && tile.row === enemy.row) {
      score -= 0.1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestTile = tile;
    }
  }

  return moveOrNull(enemy, bestTile);
}

function pickBestOffensiveAction(grid, enemy, reachable, heroes, units, opts = {}) {
  const {
    preferRanged = false,
    excludeSkillIds = [],
    rng = null,
  } = opts;

  const enemyTeam = getTeam(enemy);
  const usableSkills = (enemy.skills || [])
    .filter((sid) => !excludeSkillIds.includes(sid) && isSkillUsable(enemy, sid))
    .map((sid) => SKILLS[sid])
    .filter((sk) => sk && sk.targetType === 'enemy');

  let bestOption = null;
  let bestScore = -Infinity;

  for (const tile of reachable) {
    const minHeroDist = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row)));
    let posScore = 0;
    if (preferRanged) {
      const idealMax = Math.max(2, enemy.rng ?? 2);
      if (minHeroDist >= 2 && minHeroDist <= idealMax) {
        posScore += 35 + minHeroDist * 4;
      } else if (minHeroDist <= 1) {
        posScore -= 35;
      }
    } else {
      posScore -= tile.cost * 0.25;
    }

    // Evaluate basic attack
    const atkMin = Math.max(1, enemy.minRng ?? 1);
    const atkMax = Math.max(atkMin, enemy.rng ?? 1);
    for (const hero of heroes) {
      const d = manhattan(tile.col, tile.row, hero.col, hero.row);
      if (d < atkMin || d > atkMax) continue;
      const estDmg = estimateDamage(enemy, hero, null, tile);
      const killBonus = estDmg >= hero.hp ? 75 : 0;
      const jitter = rng ? rng.range(0, 0.5) : 0;
      const score = estDmg + killBonus + posScore + jitter;
      if (score > bestScore) {
        bestScore = score;
        bestOption = {
          moveTo: moveOrNull(enemy, tile),
          actionType: 'attack',
          targetCol: hero.col,
          targetRow: hero.row,
          targetUnitId: hero.id,
        };
      }
    }

    // Evaluate offensive skills
    for (const skill of usableSkills) {
      const skMin = skill.minRange ?? 1;
      const skMax = skill.range ?? enemy.rng ?? 1;
      const candidates = skill.shape === 'all_enemies'
        ? [{ col: heroes[0].col, row: heroes[0].row }]
        : getAttackableTiles(enemy, tile.col, tile.row, skMin, skMax);

      for (const targetTile of candidates) {
        const aoeCenter = skill.centerOnSelf ? tile : targetTile;
        const aoeTiles = getAoETiles(skill.shape || 'single', tile, aoeCenter, enemyTeam, units);
        const hitHeroes = heroes.filter((h) => aoeTiles.some((t) => t.col === h.col && t.row === h.row));
        if (hitHeroes.length === 0) continue;

        let totalDmg = 0;
        let killBonus = 0;
        for (const h of hitHeroes) {
          const estDmg = estimateDamage(enemy, h, skill, tile);
          totalDmg += estDmg;
          if (estDmg >= h.hp) killBonus += 75;
        }
        const multiHitBonus = (hitHeroes.length - 1) * 45;
        const statusBonus = skill.statusEffect ? hitHeroes.length * 10 : 0;
        const jitter = rng ? rng.range(0, 0.5) : 0;
        const score = totalDmg + killBonus + multiHitBonus + statusBonus + posScore + jitter;

        if (score > bestScore) {
          bestScore = score;
          bestOption = {
            moveTo: moveOrNull(enemy, tile),
            actionType: 'skill',
            skillId: skill.id,
            targetCol: targetTile.col,
            targetRow: targetTile.row,
            targetUnitId: hitHeroes[0].id,
          };
        }
      }
    }
  }

  return bestOption;
}

function decideCrystalAction(enemy, heroes) {
  const adjacentHero = heroes
    .filter((h) => manhattan(enemy.col, enemy.row, h.col, h.row) <= 1)
    .sort((a, b) => a.hp - b.hp)[0];

  if (adjacentHero && (enemy.atk || 0) > 0) {
    return {
      moveTo: null,
      actionType: 'attack',
      targetCol: adjacentHero.col,
      targetRow: adjacentHero.row,
      targetUnitId: adjacentHero.id,
    };
  }

  return { moveTo: null, actionType: 'wait' };
}

function decideSupportAction(grid, enemy, reachable, allies, heroes, units, rng) {
  const healSkills = (enemy.skills || [])
    .filter((sid) => isSkillUsable(enemy, sid))
    .map((sid) => SKILLS[sid])
    .filter((sk) => sk && sk.targetType === 'ally' && ((sk.healRatio || 0) > 0 || sk.cleanse));

  const injuredAllies = allies
    .filter((a) => a.hp < a.maxHp * 0.55)
    .sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)) || a.hp - b.hp);

  if (healSkills.length > 0 && injuredAllies.length > 0) {
    const healSkill = healSkills[0];
    const targetAlly = injuredAllies[0];
    const skMin = healSkill.minRange ?? 0;
    const skMax = healSkill.range ?? enemy.rng ?? 2;

    let bestTile = null;
    let bestSafety = -Infinity;

    for (const tile of reachable) {
      const distToAlly = manhattan(tile.col, tile.row, targetAlly.col, targetAlly.row);
      const inRange = healSkill.shape === 'all_allies' || (distToAlly >= skMin && distToAlly <= skMax);
      if (!inRange) continue;

      const minHeroDist = Math.min(...heroes.map((h) => manhattan(tile.col, tile.row, h.col, h.row)));
      const safety = minHeroDist * 10 - tile.cost * 0.5;
      if (safety > bestSafety) {
        bestSafety = safety;
        bestTile = tile;
      }
    }

    if (bestTile) {
      return {
        moveTo: moveOrNull(enemy, bestTile),
        actionType: 'skill',
        skillId: healSkill.id,
        targetCol: targetAlly.col,
        targetRow: targetAlly.row,
        targetUnitId: targetAlly.id,
      };
    }
  }

  const preferRanged = (enemy.rng ?? 1) >= 2;
  const offensive = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, { preferRanged, rng });
  if (offensive) return offensive;

  return {
    moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, preferRanged),
    actionType: 'wait',
  };
}

function chooseNovaTelegraphTiles(heroes) {
  if (!heroes || heroes.length === 0) return { center: null, tiles: [] };
  const highestHpHero = [...heroes].sort((a, b) => b.hp - a.hp)[0];

  let bestScore = -Infinity;
  let bestCenter = { col: highestHpHero.col, row: highestHpHero.row };
  let bestTiles = [];

  for (let row = 0; row < BATTLE_ROWS; row++) {
    for (let col = 0; col < BATTLE_COLS; col++) {
      const tiles = getAoETiles('square3x3', { col, row }, { col, row }, 'enemy', heroes);
      const hitHeroes = heroes.filter((h) => tiles.some((t) => t.col === h.col && t.row === h.row));
      if (hitHeroes.length === 0) continue;

      const hitsHighest = hitHeroes.some((h) => h.id === highestHpHero.id) ? 150 : 0;
      const totalHp = hitHeroes.reduce((sum, h) => sum + h.hp, 0);
      const distPenalty = manhattan(col, row, highestHpHero.col, highestHpHero.row);
      const score = hitHeroes.length * 1000 + totalHp * 0.1 + hitsHighest - distPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestCenter = { col, row };
        bestTiles = tiles;
      }
    }
  }

  return { center: bestCenter, tiles: bestTiles };
}

function decideValenAction(grid, enemy, reachable, heroes, units, battleState, rng) {
  const isPhase2 = Boolean(battleState?.valenPhase2);
  const telegraphed = Array.isArray(battleState?.telegraphedTiles) ? battleState.telegraphedTiles : [];

  if (isPhase2) {
    if (telegraphed.length > 0) {
      return {
        moveTo: null,
        actionType: 'detonate_nova',
        tiles: telegraphed.map((t) => ({ col: t.col, row: t.row })),
      };
    }

    if (battleState?.lastValenAction !== 'detonate_nova') {
      const { center, tiles } = chooseNovaTelegraphTiles(heroes);
      if (tiles.length > 0) {
        return {
          moveTo: null,
          actionType: 'telegraph_nova',
          targetCol: center.col,
          targetRow: center.row,
          tiles,
        };
      }
    }

    // Phase 2 non-nova turn: strong single/cross dark attacks
    const p2Attack = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, {
      preferRanged: false,
      excludeSkillIds: ['sk_abyssal_nova'],
      rng,
    });
    if (p2Attack) return p2Attack;

    return {
      moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, false),
      actionType: 'wait',
    };
  }

  // Phase 1: Aggressive dark paladin flanking & shadow lance skills
  const p1Attack = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, {
    preferRanged: false,
    excludeSkillIds: ['sk_abyssal_nova'],
    rng,
  });
  if (p1Attack) return p1Attack;

  return {
    moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, false),
    actionType: 'wait',
  };
}

function decideEnemyAction(grid, enemy, units = [], battleState = {}, rng = null) {
  if (!enemy || !isAlive(enemy)) {
    return { moveTo: null, actionType: 'wait' };
  }

  const enemyTeam = getTeam(enemy);
  const heroes = (units || []).filter((u) => isAlive(u) && getTeam(u) !== enemyTeam);
  const allies = (units || []).filter((u) => isAlive(u) && getTeam(u) === enemyTeam);

  if (heroes.length === 0) {
    return { moveTo: null, actionType: 'wait' };
  }

  const role = normalizeRole(enemy);

  if (role === 'crystal') {
    return decideCrystalAction(enemy, heroes);
  }

  const reachable = getReachableTiles(grid, enemy, units);
  if (reachable.length === 0) {
    return { moveTo: null, actionType: 'wait' };
  }

  if (role === 'boss_valen') {
    return decideValenAction(grid, enemy, reachable, heroes, units, battleState, rng);
  }

  if (role === 'support') {
    return decideSupportAction(grid, enemy, reachable, allies, heroes, units, rng);
  }

  const preferRanged = role === 'mage' || role === 'ranged';
  const offensive = pickBestOffensiveAction(grid, enemy, reachable, heroes, units, {
    preferRanged,
    rng,
  });
  if (offensive) {
    return offensive;
  }

  return {
    moveTo: findBestAdvanceTile(grid, enemy, reachable, heroes, units, preferRanged),
    actionType: 'wait',
  };
}

function chooseHeroAutoAction(engine) {
  const hero = engine?.activeUnit;
  if (!hero || !isAlive(hero) || getTeam(hero) !== 'hero') {
    return { moveTo: null, actionType: 'wait' };
  }

  const allHeroes = engine.getHeroes(false);
  const heroes = engine.getHeroes(true);
  const enemies = engine.getEnemies(true);
  if (enemies.length === 0) {
    return { moveTo: null, actionType: 'wait' };
  }

  const rawReachable = hero.hasMoved
    ? [{ col: hero.col, row: hero.row, cost: 0 }]
    : engine.getReachableForActive();
  const reachable = rawReachable.length > 0 ? rawReachable : [{ col: hero.col, row: hero.row, cost: 0 }];

  const dangerSet = new Set((engine.telegraphedTiles || []).map((t) => tileKey(t.col, t.row)));
  const safeReachable = reachable.filter((t) => !dangerSet.has(tileKey(t.col, t.row)));
  const moveCandidates = safeReachable.length > 0 ? safeReachable : reachable;

  const pickSafestTile = (candidates) => {
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const t of candidates) {
      const minEnemyDist = Math.min(...enemies.map((e) => manhattan(t.col, t.row, e.col, e.row)));
      const dangerPenalty = dangerSet.has(tileKey(t.col, t.row)) ? 200 : 0;
      const score = minEnemyDist * 6 - t.cost * 0.2 - dangerPenalty;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
    return best;
  };

  // 1. Revive fallen allies
  const fallen = allHeroes.filter((h) => h.hp <= 0);
  if (fallen.length > 0) {
    if (hero.sCraftId === 'sc_saint_miracle' && engine.canUseSkill(hero, 'sc_saint_miracle')) {
      const safeTile = pickSafestTile(moveCandidates);
      return {
        moveTo: moveOrNull(hero, safeTile),
        actionType: 'scraft',
        skillId: 'sc_saint_miracle',
        targetCol: safeTile.col,
        targetRow: safeTile.row,
      };
    }
    if (engine.canUseItem('it_revive_leaf')) {
      const targetFallen = fallen[0];
      const validTiles = moveCandidates.filter((t) => manhattan(t.col, t.row, targetFallen.col, targetFallen.row) <= 2);
      if (validTiles.length > 0) {
        const bestTile = pickSafestTile(validTiles);
        return {
          moveTo: moveOrNull(hero, bestTile),
          actionType: 'item',
          itemId: 'it_revive_leaf',
          targetCol: targetFallen.col,
          targetRow: targetFallen.row,
        };
      }
    }
  }

  // 2. Heal injured allies (< 60% HP)
  const injured = heroes
    .filter((h) => h.hp / Math.max(1, h.maxHp) < 0.60)
    .sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)));

  if (injured.length > 0) {
    const worstRatio = injured[0].hp / Math.max(1, injured[0].maxHp);
    if ((injured.length >= 2 || worstRatio < 0.35) && hero.sCraftId === 'sc_saint_miracle' && engine.canUseSkill(hero, 'sc_saint_miracle')) {
      const safeTile = pickSafestTile(moveCandidates);
      return {
        moveTo: moveOrNull(hero, safeTile),
        actionType: 'scraft',
        skillId: 'sc_saint_miracle',
        targetCol: safeTile.col,
        targetRow: safeTile.row,
      };
    }

    const healSkills = (hero.skills || [])
      .filter((sid) => engine.canUseSkill(hero, sid))
      .map((sid) => SKILLS[sid])
      .filter((sk) => sk && sk.targetType === 'ally' && (sk.healRatio || 0) > 0)
      .sort((a, b) => {
        const aMulti = a.shape === 'all_allies' || a.shape === 'cross' ? 1 : 0;
        const bMulti = b.shape === 'all_allies' || b.shape === 'cross' ? 1 : 0;
        if (injured.length >= 2 && bMulti !== aMulti) return bMulti - aMulti;
        return (b.healRatio || 0) - (a.healRatio || 0);
      });

    for (const sk of healSkills) {
      const targetAlly = injured[0];
      const skMin = sk.minRange ?? 0;
      const skMax = sk.range ?? 3;
      const validTiles = moveCandidates.filter((t) => {
        if (sk.shape === 'all_allies') return true;
        const d = manhattan(t.col, t.row, targetAlly.col, targetAlly.row);
        return d >= skMin && d <= skMax;
      });
      if (validTiles.length > 0) {
        const bestTile = pickSafestTile(validTiles);
        return {
          moveTo: moveOrNull(hero, bestTile),
          actionType: 'skill',
          skillId: sk.id,
          targetCol: targetAlly.col,
          targetRow: targetAlly.row,
        };
      }
    }

    const healItem = ['it_herb_high', 'it_herb_medium', 'it_herb_small'].find((id) => engine.canUseItem(id));
    if (healItem) {
      const targetAlly = injured[0];
      const validTiles = moveCandidates.filter((t) => manhattan(t.col, t.row, targetAlly.col, targetAlly.row) <= 2);
      if (validTiles.length > 0) {
        const bestTile = pickSafestTile(validTiles);
        return {
          moveTo: moveOrNull(hero, bestTile),
          actionType: 'item',
          itemId: healItem,
          targetCol: targetAlly.col,
          targetRow: targetAlly.row,
        };
      }
    }
  }

  // 3. Focus abyssal_crystal during Valen Phase 2
  const crystals = enemies.filter((e) => e.enemyId === 'abyssal_crystal' || e.role === 'crystal');
  const priorityTargets = (engine.valenPhase2 && crystals.length > 0) ? crystals : enemies;
  const prioritySet = new Set(priorityTargets);

  const offSkills = [];
  if (hero.sCraftId && engine.canUseSkill(hero, hero.sCraftId)) {
    const sc = SKILLS[hero.sCraftId];
    if (sc && sc.targetType === 'enemy') offSkills.push(sc);
  }
  for (const sid of hero.skills || []) {
    if (!engine.canUseSkill(hero, sid)) continue;
    const sk = SKILLS[sid];
    if (sk && sk.targetType === 'enemy') offSkills.push(sk);
  }

  const isRangedHero = (hero.rng ?? 1) >= 3;
  const overchargeMult = 1 + Math.max(0, (hero.cp || 100) - 100) / 200;

  let bestPlan = null;
  let bestScore = -Infinity;

  for (const tile of moveCandidates) {
    const minEnemyDist = Math.min(...enemies.map((e) => manhattan(tile.col, tile.row, e.col, e.row)));
    let posScore = -tile.cost * 0.2;
    if (dangerSet.has(tileKey(tile.col, tile.row))) posScore -= 250;
    if (isRangedHero) {
      if (minEnemyDist >= 2 && minEnemyDist <= (hero.rng ?? 4)) posScore += 18;
      else if (minEnemyDist <= 1) posScore -= 18;
    }

    // Evaluate offensive skills & S-Craft
    for (const sk of offSkills) {
      const isSCraft = sk.category === 'scraft';
      const ocMult = isSCraft ? overchargeMult : 1.0;
      const skMin = sk.minRange ?? 1;
      const skMax = sk.range ?? hero.rng ?? 1;

      let candidates;
      if (sk.shape === 'all_enemies') {
        candidates = [{ col: priorityTargets[0].col, row: priorityTargets[0].row }];
      } else if (sk.centerOnSelf) {
        candidates = [{ col: tile.col, row: tile.row }];
      } else {
        candidates = getAttackableTiles(hero, tile.col, tile.row, skMin, skMax);
      }

      for (const targetTile of candidates) {
        const aoeCenter = sk.centerOnSelf ? tile : targetTile;
        const aoeTiles = getAoETiles(sk.shape || 'single', tile, aoeCenter, 'hero', engine.units);
        const hitEnemies = enemies.filter((e) => aoeTiles.some((t) => t.col === e.col && t.row === e.row));
        if (hitEnemies.length === 0) continue;

        let totalDmg = 0;
        let bonus = 0;
        let hitsPriority = false;
        for (const e of hitEnemies) {
          let estDmg = estimateDamage(hero, e, sk, tile, ocMult);
          if (e.enemyId === 'boss_valen' && engine.valenPhase2 && crystals.length > 0) {
            estDmg = Math.max(1, Math.round(estDmg * 0.5));
          }
          totalDmg += estDmg;
          if (prioritySet.has(e)) {
            hitsPriority = true;
            bonus += 35;
          }
          if (estDmg >= e.hp) bonus += 85;
          if ((e.weaknesses || []).includes(sk.element)) bonus += 25;
          if (Array.isArray(sk.bonusVsStatus) && sk.bonusVsStatus.some((sid) => hasStatus(e, sid))) bonus += 30;
          if (!sk.isMagic) {
            const flank = computeFlankBonus(tile, e, e.dir || 'left');
            if (flank.flank === 'BACK') bonus += 28;
            else if (flank.flank === 'SIDE') bonus += 12;
          }
        }
        if (priorityTargets !== enemies && !hitsPriority) {
          bonus -= 40;
        }
        const multiBonus = (hitEnemies.length - 1) * 42;
        const delayBonus = (sk.delayAction || 0) > 0 ? 10 : 0;
        const score = totalDmg + bonus + multiBonus + delayBonus + posScore;

        if (score > bestScore) {
          bestScore = score;
          bestPlan = {
            moveTo: moveOrNull(hero, tile),
            actionType: isSCraft ? 'scraft' : 'skill',
            skillId: sk.id,
            targetCol: targetTile.col,
            targetRow: targetTile.row,
          };
        }
      }
    }

    // Evaluate basic attack
    const atkMin = Math.max(1, hero.minRng ?? 1);
    const atkMax = Math.max(atkMin, hero.rng ?? 1);
    for (const e of enemies) {
      const d = manhattan(tile.col, tile.row, e.col, e.row);
      if (d < atkMin || d > atkMax) continue;
      let estDmg = estimateDamage(hero, e, null, tile, 1.0);
      if (e.enemyId === 'boss_valen' && engine.valenPhase2 && crystals.length > 0) {
        estDmg = Math.max(1, Math.round(estDmg * 0.5));
      }
      const flank = computeFlankBonus(tile, e, e.dir || 'left');
      const flankScore = flank.flank === 'BACK' ? 28 : flank.flank === 'SIDE' ? 12 : 0;
      const prioScore = prioritySet.has(e) ? 35 : (priorityTargets !== enemies ? -40 : 0);
      const killScore = estDmg >= e.hp ? 85 : 0;
      const score = estDmg + flankScore + prioScore + killScore + posScore;
      if (score > bestScore) {
        bestScore = score;
        bestPlan = {
          moveTo: moveOrNull(hero, tile),
          actionType: 'attack',
          targetCol: e.col,
          targetRow: e.row,
        };
      }
    }
  }

  if (bestPlan) {
    return bestPlan;
  }

  // 4. Out of range: advance safely toward priority targets
  const advanceTile = findBestAdvanceTile(engine.grid, hero, moveCandidates, priorityTargets, engine.units, isRangedHero);
  const destPos = advanceTile || { col: hero.col, row: hero.row };
  const closestDist = Math.min(...enemies.map((e) => manhattan(destPos.col, destPos.row, e.col, e.row)));

  // Use self/ally buff if available while advancing
  const buffSkill = (hero.skills || [])
    .filter((sid) => engine.canUseSkill(hero, sid))
    .map((sid) => SKILLS[sid])
    .find((sk) => sk && (sk.targetType === 'self' || sk.targetType === 'ally') && sk.buffEffect && !hasStatus(hero, sk.buffEffect.id));

  if (buffSkill) {
    return {
      moveTo: advanceTile,
      actionType: 'skill',
      skillId: buffSkill.id,
      targetCol: destPos.col,
      targetRow: destPos.row,
    };
  }

  return {
    moveTo: advanceTile,
    actionType: closestDist <= 2 ? 'defend' : 'wait',
  };
}

__exports.decideEnemyAction = decideEnemyAction;
__exports.chooseHeroAutoAction = chooseHeroAutoAction;

  });

  // --- src/combat/battleEngine.mjs ---
  __define('src/combat/battleEngine.mjs', function(__require, __exports) {
const {
  BATTLE_COLS,
  BATTLE_ROWS,
  STATUS_IDS,
} = __require('src/core/constants.mjs');
const {
  computeHeroTotalStats,
  calcPhysicalDamage,
  calcMagicalDamage,
  getElementMultiplier,
  nextLevelXp,
} = __require('src/core/contracts.mjs');
const { createRNG } = __require('src/core/rng.mjs');
const { SKILLS } = __require('src/data/skills.mjs');
const { ITEMS } = __require('src/data/items.mjs');
const { ENEMIES, ENEMY_GROUPS } = __require('src/data/enemies.mjs');
const { HERO_DEFS } = __require('src/data/heroes.mjs');
const {
  createBattleGrid,
  getReachableTiles,
  findPath,
  getAttackableTiles,
  getAoETiles,
  computeFlankBonus,
  getKnockbackDestination,
  dirToward,
  manhattan,
  isInBounds,
  tileKey,
} = __require('src/combat/grid.mjs');
const { decideEnemyAction, chooseHeroAutoAction } = __require('src/combat/ai.mjs');

const NEGATIVE_STATUSES = new Set(['poison', 'burn', 'slow', 'stun']);
const TURN_END_BUFFS = new Set(['atk_up', 'def_up', 'mag_up', 'shield']);

const HERO_SLOTS = Object.freeze([
  { col: 2, row: 2 },
  { col: 1, row: 1 },
  { col: 1, row: 3 },
  { col: 2, row: 4 },
]);

const CRYSTAL_SLOTS = Object.freeze([
  { col: 8, row: 1 },
  { col: 8, row: 4 },
]);

function safeNum(val, fallback = 0) {
  return Number.isFinite(val) ? val : fallback;
}

function safeInt(val, fallback = 0) {
  return Number.isFinite(val) ? Math.round(val) : fallback;
}

function isValenUnit(unit) {
  if (!unit) return false;
  return unit.enemyId === 'boss_valen' || unit.id === 'boss_valen' || unit.role === 'boss_valen';
}

function isCrystalUnit(unit) {
  if (!unit) return false;
  return unit.enemyId === 'abyssal_crystal' || unit.role === 'crystal';
}

function inferBackdrop(groupId = '') {
  if (groupId.includes('woods')) return 'woods';
  if (groupId.includes('ruins')) return 'ruins';
  if (groupId.includes('sanctum')) return 'sanctum';
  return 'field';
}

function getActionCtbWeight(actionType, id = null) {
  if (actionType === 'defend') return 70;
  if (actionType === 'scraft') return SKILLS[id]?.ctbWeight ?? 70;
  if (actionType === 'wait') return 65;
  if (actionType === 'item') return 85;
  if (actionType === 'attack') return 100;
  if (actionType === 'skill' || actionType === 'craft' || actionType === 'magic') {
    const sk = SKILLS[id];
    return sk?.ctbWeight ?? (sk?.category === 'scraft' ? 70 : sk?.isMagic ? 120 : 108);
  }
  return 100;
}

class BattleEngine {
  constructor(gameState, groupId, options = {}) {
    if (!gameState || !Array.isArray(gameState.party)) {
      throw new Error('BattleEngine requires gameState with a valid party array');
    }
    const group = ENEMY_GROUPS[groupId];
    if (!group) {
      throw new Error(`Unknown enemy group: ${groupId}`);
    }

    this.gameState = gameState;
    this.groupId = groupId;
    this.group = group;
    this.options = options || {};
    this.mode = this.options.mode || 'normal';
    this.rng = this.options.rng || createRNG();
    this.audio = this.options.audio || null;
    this.particles = this.options.particles || null;
    this.onBattleEnd = this.options.onBattleEnd || null;
    this.onBossPhase2 = this.options.onBossPhase2 || null;
    this.onEnemyKilled = this.options.onEnemyKilled || null;
    this.autoBattle = Boolean(this.options.autoBattle);
    this.battleSpeed = this.options.battleSpeed === 2 ? 2 : 1;
    this.fastForwardHeld = false;
    this._autoTimer = 0;

    this.initialSnapshot = {
      party: structuredClone(gameState.party || []),
      inventory: structuredClone(gameState.inventory || {}),
      gold: safeInt(gameState.gold, 0),
      stats: structuredClone(gameState.stats || {}),
    };

    this._initBattle();
  }

  _initBattle() {
    this.grid = createBattleGrid(this.group.obstacles || []);
    this.backdrop = this.group.backdrop || inferBackdrop(this.groupId);
    this.bgm = this.group.bgm || (this.group.isBoss ? 'boss' : 'battle');
    this.isBossBattle = Boolean(this.group.isBoss);

    this.units = [];
    this.activeUnit = null;
    this.pendingAction = null;
    this.reachableTiles = [];
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.previewMovePath = [];

    this.valenPhase2 = false;
    this.telegraphedTiles = [];
    this.lastValenAction = null;
    this.sCraftCutIn = null;
    this.floatingTexts = [];
    this.vfxEvents = [];
    this.battleLog = [];
    this.turnsTaken = 0;
    this.maxDamageDealt = 0;
    this.enemiesKilled = [];
    this.victorySummary = null;
    this.crystalSpawnCount = 0;

    this.animTimer = 0;
    this.animClock = 0;
    this._scheduledEvents = [];
    this._deferVisuals = false;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
    this.enemyThinkTimer = 0;
    this._autoTimer = 0;
    this.fastForwardHeld = false;
    this._onAnimDone = null;
    this.phase = 'INTRO';
    this.introTimer = this.options.instant ? 0 : 0.75;

    if (this.mode === 'preemptive') {
      this.banner = { text: '선제공격! (PREEMPTIVE)', subtext: '아군 선제 행동 & CP +15', color: '#58d68d', timer: 1.4 };
    } else if (this.mode === 'ambush') {
      this.banner = { text: '기습당했다! (AMBUSH)', subtext: '적 선제 행동 & 후방 노출', color: '#e74c3c', timer: 1.4 };
    } else {
      this.banner = { text: this.group.name || '전투 개시!', subtext: '', color: '#f4d03f', timer: 1.1 };
    }

    const occupied = new Set();

    // Spawn heroes on left columns 1..2, rows 1..4
    for (let i = 0; i < this.gameState.party.length; i++) {
      const hero = this.gameState.party[i];
      const pos = this._findFreeHeroSlot(HERO_SLOTS[i], occupied);
      occupied.add(tileKey(pos.col, pos.row));

      const totals = computeHeroTotalStats(hero, ITEMS);
      const startHp = Math.max(0, Math.min(totals.maxHp, safeInt(hero.hp, totals.maxHp)));
      const startMp = Math.max(0, Math.min(totals.maxMp, safeInt(hero.mp, totals.maxMp)));
      let startCp = Math.max(0, Math.min(200, safeInt(hero.cp, 25)));
      let actionGauge = 0;

      if (this.mode === 'preemptive') {
        actionGauge = 85;
        startCp = Math.min(200, startCp + 15);
      }

      const heroUnit = {
        id: hero.id,
        sourceId: hero.id,
        name: hero.name,
        team: 'hero',
        isBoss: false,
        role: hero.role || 'hero',
        spriteId: hero.id,
        portraitId: hero.portraitId || hero.id,
        width: 32,
        height: 48,
        level: safeInt(hero.level, 1),
        hp: startHp,
        maxHp: totals.maxHp,
        mp: startMp,
        maxMp: totals.maxMp,
        cp: startCp,
        maxCp: 200,
        atk: totals.atk,
        def: totals.def,
        mag: totals.mag,
        defMag: Math.round((totals.def + totals.mag) * 0.5),
        spd: totals.spd,
        crit: totals.crit,
        eva: totals.eva,
        mov: totals.mov,
        rng: totals.rng,
        minRng: totals.minRng,
        element: hero.element || 'physical',
        weaknesses: [],
        resistances: [],
        skills: [...(hero.skills || [])],
        sCraftId: hero.sCraftId || null,
        col: pos.col,
        row: pos.row,
        dir: this.mode === 'ambush' ? 'left' : 'right',
        actionGauge,
        statuses: [],
        defending: false,
        abyssalArmor: false,
        hasMoved: false,
        hasActed: false,
        alive: startHp > 0,
        visualX: pos.col,
        visualY: pos.row,
        animOffsetY: 0,
        animPose: startHp > 0 ? 'idle' : 'down',
        walkFrame: 1,
        displayHp: startHp,
        afterimages: [],
        motionTrack: null,
        flashTimer: 0,
        shakeTimer: 0,
      };
      this.units.push(heroUnit);
    }

    // Spawn enemies from group definition
    const enemyEntries = this.group.members || this.group.enemies || [];
    const idCounts = new Map();
    for (const entry of enemyEntries) {
      idCounts.set(entry.enemyId, (idCounts.get(entry.enemyId) || 0) + 1);
    }
    const idSeen = new Map();

    for (const entry of enemyEntries) {
      const def = ENEMIES[entry.enemyId];
      if (!def) continue;

      const count = idCounts.get(entry.enemyId) || 1;
      const seen = (idSeen.get(entry.enemyId) || 0) + 1;
      idSeen.set(entry.enemyId, seen);
      const unitId = count > 1 ? `${entry.enemyId}_${seen}` : entry.enemyId;

      const pos = this._findNearestFreeTile(entry.col, entry.row, occupied);
      occupied.add(tileKey(pos.col, pos.row));

      const maxHp = Math.max(1, safeInt(def.maxHp ?? def.hp, 50));
      const maxMp = Math.max(0, safeInt(def.mp, 0));

      const enemyUnit = {
        id: unitId,
        enemyId: entry.enemyId,
        name: def.name,
        team: 'enemy',
        isBoss: Boolean(def.isBoss),
        role: def.role || def.aiRole || 'melee',
        aiRole: def.aiRole || def.role || 'melee',
        spriteId: def.spriteId || entry.enemyId,
        portraitId: def.spriteId || entry.enemyId,
        width: safeInt(def.width, 32),
        height: safeInt(def.height, 48),
        level: safeInt(def.level, 1),
        hp: maxHp,
        maxHp,
        mp: maxMp,
        maxMp,
        cp: 0,
        maxCp: 100,
        atk: Math.max(1, safeInt(def.atk, 10)),
        def: Math.max(0, safeInt(def.def, 8)),
        mag: Math.max(0, safeInt(def.mag, 10)),
        defMag: Math.max(0, safeInt(def.defMag ?? def.def, 8)),
        spd: Math.max(1, safeInt(def.spd, 10)),
        crit: safeNum(def.crit, 0.05),
        eva: safeNum(def.eva, 0.03),
        mov: Math.max(0, safeInt(def.mov, 3)),
        rng: Math.max(1, safeInt(def.rng, 1)),
        minRng: Math.max(1, safeInt(def.minRng, 1)),
        element: def.element || 'physical',
        weaknesses: [...(def.weaknesses || [])],
        resistances: [...(def.resistances || [])],
        skills: [...(def.skills || [])],
        xp: Math.max(0, safeInt(def.xp, 0)),
        gold: Math.max(0, safeInt(def.gold, 0)),
        drops: Array.isArray(def.drops) ? def.drops.map((d) => ({ ...d })) : [],
        col: pos.col,
        row: pos.row,
        dir: this.mode === 'preemptive' ? 'right' : (entry.dir || 'left'),
        actionGauge: this.mode === 'ambush' ? 85 : 0,
        statuses: [],
        defending: false,
        abyssalArmor: false,
        hasMoved: false,
        hasActed: false,
        alive: true,
        visualX: pos.col,
        visualY: pos.row,
        animOffsetY: 0,
        animPose: 'idle',
        walkFrame: 1,
        displayHp: maxHp,
        afterimages: [],
        motionTrack: null,
        flashTimer: 0,
        shakeTimer: 0,
      };
      this.units.push(enemyUnit);
    }

    const firstHero = this.units.find((u) => u.team === 'hero');
    this.cursorCol = firstHero ? firstHero.col : 1;
    this.cursorRow = firstHero ? firstHero.row : 2;

    if (this.options.instant) {
      this.skipIntro();
    }
  }

  _findFreeHeroSlot(preferred, occupied) {
    if (
      preferred &&
      isInBounds(preferred.col, preferred.row, BATTLE_COLS, BATTLE_ROWS) &&
      !this.grid.obstacles.has(tileKey(preferred.col, preferred.row)) &&
      !occupied.has(tileKey(preferred.col, preferred.row))
    ) {
      return preferred;
    }

    for (let col = 1; col <= 2; col++) {
      for (let row = 1; row <= 4; row++) {
        const key = tileKey(col, row);
        if (!this.grid.obstacles.has(key) && !occupied.has(key)) {
          return { col, row };
        }
      }
    }

    return this._findNearestFreeTile(1, 2, occupied);
  }

  _findNearestFreeTile(targetCol, targetRow, occupiedSet = null) {
    const occupied = occupiedSet || new Set(
      this.units.filter((u) => u.hp > 0).map((u) => tileKey(u.col, u.row)),
    );

    const startCol = Math.max(0, Math.min(BATTLE_COLS - 1, safeInt(targetCol, 0)));
    const startRow = Math.max(0, Math.min(BATTLE_ROWS - 1, safeInt(targetRow, 0)));
    const startKey = tileKey(startCol, startRow);

    if (!this.grid.obstacles.has(startKey) && !occupied.has(startKey)) {
      return { col: startCol, row: startRow };
    }

    let best = null;
    let bestDist = Infinity;
    for (let row = 0; row < BATTLE_ROWS; row++) {
      for (let col = 0; col < BATTLE_COLS; col++) {
        const key = tileKey(col, row);
        if (this.grid.obstacles.has(key) || occupied.has(key)) continue;
        const d = manhattan(startCol, startRow, col, row);
        if (d < bestDist) {
          bestDist = d;
          best = { col, row };
        }
      }
    }

    return best || { col: startCol, row: startRow };
  }

  retryBattle() {
    this.gameState.party = structuredClone(this.initialSnapshot.party);
    this.gameState.inventory = structuredClone(this.initialSnapshot.inventory);
    this.gameState.gold = this.initialSnapshot.gold;
    this.gameState.stats = structuredClone(this.initialSnapshot.stats);
    this._initBattle();
    this._playBgm(this.bgm);
  }

  _playSfx(sfxId) {
    if (!sfxId || !this.audio) return;
    if (typeof this.audio.playSfx === 'function') {
      this.audio.playSfx(sfxId);
    } else if (typeof this.audio.play === 'function') {
      this.audio.play(sfxId);
    }
  }

  _playBgm(bgmId) {
    if (!bgmId || !this.audio) return;
    if (typeof this.audio.playBgm === 'function') {
      this.audio.playBgm(bgmId);
    }
  }

  _emitVfx(vfxId, col, row, opts = {}) {
    if (this._deferVisuals) {
      this._deferredVfx.push({ vfxId: vfxId || 'hit', col, row, opts });
      return;
    }
    const event = { vfx: vfxId || 'hit', col, row, timer: 0.45 };
    this.vfxEvents.push(event);
    if (!this.particles) return;
    if (typeof this.particles.spawnBattleVfx === 'function') {
      this.particles.spawnBattleVfx(vfxId, col, row, opts);
    } else if (typeof this.particles.emit === 'function') {
      this.particles.emit(vfxId, col, row, opts);
    } else if (typeof this.particles.spawn === 'function') {
      this.particles.spawn(vfxId, col, row, opts);
    }
  }

  _addFloatingText(col, row, text, color = '#ffffff', isCrit = false, extra = {}) {
    const entry = {
      col,
      row,
      text: String(text),
      color,
      isCrit,
      yOffset: safeNum(extra?.yOffset, 0),
      subTag: Boolean(extra?.subTag),
      timer: isCrit ? 1.15 : 0.9,
      maxTimer: isCrit ? 1.15 : 0.9,
    };
    if (this._deferVisuals) {
      this._deferredTexts.push(entry);
      return;
    }
    this.floatingTexts.push(entry);
  }

  _playImpactSfx(sfxId) {
    if (!sfxId) return;
    if (this._deferVisuals) {
      if (!this._deferredSfx.includes(sfxId)) {
        this._deferredSfx.push(sfxId);
      }
      return;
    }
    this._playSfx(sfxId);
  }

  _beginVisualDeferral() {
    this._deferVisuals = true;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
  }

  _takeDeferredBatch(targetUnitSet = null) {
    this._deferVisuals = false;
    const impacts = this._deferredImpacts;
    const vfxList = this._deferredVfx;
    const texts = this._deferredTexts;
    const sfx = this._deferredSfx;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
    return {
      impacts,
      vfxList,
      texts,
      sfx,
      apply: () => {
        for (const s of sfx) this._playSfx(s);
        for (const v of vfxList) this._emitVfx(v.vfxId, v.col, v.row, v.opts);
        for (const ft of texts) this.floatingTexts.push(ft);
        for (const imp of impacts) this._triggerTargetImpact(imp);
        if (targetUnitSet) {
          for (const u of targetUnitSet) u.displayHp = u.hp;
        }
      },
    };
  }

  _triggerTargetImpact(imp) {
    const target = imp.target;
    if (!target) return;
    target.displayHp = imp.hpAfter ?? target.hp;
    if (imp.kind === 'miss') {
      const dx = imp.attacker ? target.col - imp.attacker.col : 1;
      const dy = imp.attacker ? target.row - imp.attacker.row : 0;
      const norm = Math.hypot(dx, dy) || 1;
      const sx = -dy / norm * 0.24;
      const sy = (dx / norm * 0.20) || -0.18;
      target.motionTrack = {
        kind: 'recoil',
        startAt: this.animClock,
        duration: 0.24,
        baseX: target.col,
        baseY: target.row,
        offsetX: sx,
        offsetY: sy,
      };
      return;
    }
    if (imp.kind === 'support') {
      target.motionTrack = {
        kind: 'hop',
        startAt: this.animClock,
        duration: 0.28,
        height: 4.5,
      };
      return;
    }
    target.flashTimer = 0.25;
    target.shakeTimer = 0.25;
    target.animPose = target.hp <= 0 ? 'hit' : 'hit';
    const ax = imp.attacker ? imp.attacker.col : target.col + (target.team === 'enemy' ? -1 : 1);
    const ay = imp.attacker ? imp.attacker.row : target.row;
    let kx = target.col - ax;
    let ky = target.row - ay;
    const len = Math.hypot(kx, ky) || 1;
    const recoilMag = imp.isCrit ? 0.34 : 0.22;
    if (Math.abs(kx) < 0.01 && Math.abs(ky) < 0.01) kx = target.team === 'enemy' ? 1 : -1;
    target.motionTrack = {
      kind: 'recoil',
      startAt: this.animClock,
      duration: 0.28,
      baseX: target.col,
      baseY: target.row,
      offsetX: (kx / len) * recoilMag,
      offsetY: (ky / len) * recoilMag,
    };
    if (imp.isCrit) {
      this.particles?.triggerShake?.(4, 0.22);
    }
  }

  _scheduleAt(delaySec, fn) {
    this._scheduledEvents.push({
      at: this.animClock + Math.max(0, delaySec),
      fn,
    });
  }

  _startUnitPathWalk(unit, waypoints, duration, { startDelay = 0, playSteps = true } = {}) {
    if (!unit || !Array.isArray(waypoints) || waypoints.length < 2) return;
    unit.visualX = waypoints[0].col;
    unit.visualY = waypoints[0].row;
    const initTrack = () => {
      unit.motionTrack = {
        kind: 'walk',
        startAt: this.animClock,
        duration: Math.max(0.16, duration),
        waypoints,
        playSteps,
        lastStepSeg: 0,
      };
      unit.animPose = 'walk';
      unit.walkFrame = 0;
      unit.walkTrail = [{ col: waypoints[0].col, row: waypoints[0].row }];
      if (waypoints[1].col !== waypoints[0].col || waypoints[1].row !== waypoints[0].row) {
        unit.dir = dirToward(waypoints[0].col, waypoints[0].row, waypoints[1].col, waypoints[1].row);
      }
      if (playSteps) this._playSfx('step');
      this.particles?.spawnBattleVfx?.('walk_dust', waypoints[0].col, waypoints[0].row);
    };
    if (startDelay <= 0) initTrack();
    else this._scheduleAt(startDelay, initTrack);
  }

  _startUnitLunge(unit, toCol, toRow, opts = {}) {
    if (!unit) return;
    const fromCol = opts.fromCol ?? unit.col;
    const fromRow = opts.fromRow ?? unit.row;
    const startDelay = opts.startDelay || 0;
    const dashDur = opts.dashDur ?? 0.14;
    const holdDur = opts.holdDur ?? 0.16;
    const returnDur = opts.returnDur ?? 0.14;
    const poseOnStrike = opts.poseOnStrike || 'attack';

    const dx = toCol - fromCol;
    const dy = toRow - fromRow;
    const dist = Math.hypot(dx, dy);
    let toX = toCol;
    let toY = toRow;
    if (dist <= 0.01) {
      const nudge = unit.dir === 'left' ? -0.35 : unit.dir === 'up' ? 0 : unit.dir === 'down' ? 0 : 0.35;
      const nudgeY = unit.dir === 'up' ? -0.35 : unit.dir === 'down' ? 0.35 : 0;
      toX = fromCol + nudge;
      toY = fromRow + nudgeY;
    } else if (dist <= 1.5) {
      toX = fromCol + dx * 0.50;
      toY = fromRow + dy * 0.50;
    } else {
      toX = toCol - (dx / dist) * 0.62;
      toY = toRow - (dy / dist) * 0.62;
    }

    const startFn = () => {
      if (toCol !== fromCol || toRow !== fromRow) {
        unit.dir = dirToward(fromCol, fromRow, toCol, toRow);
      }
      unit.motionTrack = {
        kind: 'lunge',
        startAt: this.animClock,
        dashDur,
        holdDur,
        returnDur,
        fromX: fromCol,
        fromY: fromRow,
        toX,
        toY,
        restX: unit.col,
        restY: unit.row,
        poseOnStrike,
        useDashRun: dist > 1.5,
        ghostAccum: 0,
      };
      unit.animPose = dist > 1.5 ? 'walk' : poseOnStrike;
      this.particles?.spawnBattleVfx?.('dash_dust', fromCol, fromRow);
    };
    if (startDelay <= 0) startFn();
    else this._scheduleAt(startDelay, startFn);
  }

  _startUnitPose(unit, poseKey, duration, { startDelay = 0, floatPx = 0, backStep = 0 } = {}) {
    if (!unit) return;
    const startFn = () => {
      let stepX = 0;
      let stepY = 0;
      if (backStep !== 0) {
        stepX = unit.dir === 'left' ? backStep : unit.dir === 'right' ? -backStep : 0;
        stepY = unit.dir === 'up' ? backStep : unit.dir === 'down' ? -backStep : 0;
      }
      unit.motionTrack = {
        kind: 'pose',
        startAt: this.animClock,
        duration: Math.max(0.12, duration),
        poseKey,
        floatPx,
        baseX: unit.col,
        baseY: unit.row,
        stepX,
        stepY,
      };
      unit.animPose = poseKey;
    };
    if (startDelay <= 0) startFn();
    else this._scheduleAt(startDelay, startFn);
  }

  _tickUnitChoreography(stepDt) {
    // 1. Fire any scheduled timeline events whose trigger time arrived
    if (this._scheduledEvents.length > 0) {
      this._scheduledEvents.sort((a, b) => a.at - b.at);
      while (this._scheduledEvents.length > 0 && this._scheduledEvents[0].at <= this.animClock + 1e-6) {
        const ev = this._scheduledEvents.shift();
        ev.fn?.();
      }
    }

    // 2. Advance each unit's active motion track & afterimages
    const lerpAlpha = Math.min(1, stepDt * 14);
    for (const u of this.units) {
      if (u.flashTimer > 0) u.flashTimer = Math.max(0, u.flashTimer - stepDt);
      if (u.shakeTimer > 0) u.shakeTimer = Math.max(0, u.shakeTimer - stepDt);

      // Decay afterimages
      if (Array.isArray(u.afterimages) && u.afterimages.length > 0) {
        for (let i = u.afterimages.length - 1; i >= 0; i -= 1) {
          u.afterimages[i].alpha -= stepDt * 3.8;
          if (u.afterimages[i].alpha <= 0) u.afterimages.splice(i, 1);
        }
      }

      const tr = u.motionTrack;
      if (!tr) {
        u.visualX += (u.col - u.visualX) * lerpAlpha;
        u.visualY += (u.row - u.visualY) * lerpAlpha;
        u.animOffsetY += (0 - (u.animOffsetY || 0)) * lerpAlpha;
        if (Math.abs(u.col - u.visualX) < 0.01) u.visualX = u.col;
        if (Math.abs(u.row - u.visualY) < 0.01) u.visualY = u.row;
        if ((u.displayHp ?? u.hp) <= 0) {
          u.animPose = 'down';
        } else if (u.animPose !== 'hit' || u.flashTimer <= 0) {
          u.animPose = 'idle';
        }
        continue;
      }

      const el = Math.max(0, this.animClock - tr.startAt);
      if (tr.kind === 'walk') {
        const p = Math.min(1, el / tr.duration);
        const segCount = tr.waypoints.length - 1;
        const segFloat = p * segCount;
        const segIdx = Math.min(segCount - 1, Math.floor(segFloat));
        const segT = segFloat - segIdx;
        const p0 = tr.waypoints[segIdx];
        const p1 = tr.waypoints[segIdx + 1];
        u.visualX = p0.col + (p1.col - p0.col) * segT;
        u.visualY = p0.row + (p1.row - p0.row) * segT;
        u.animOffsetY = -Math.abs(Math.sin(segT * Math.PI)) * 3.2;
        if (p1.col !== p0.col || p1.row !== p0.row) {
          u.dir = dirToward(p0.col, p0.row, p1.col, p1.row);
        }
        u.animPose = 'walk';
        u.walkFrame = Math.floor(el * 12) % 3;
        if (segIdx !== tr.lastStepSeg) {
          tr.lastStepSeg = segIdx;
          if (!Array.isArray(u.walkTrail)) u.walkTrail = [];
          u.walkTrail.push({ col: p0.col, row: p0.row });
          if (tr.playSteps) this._playSfx('step');
          this.particles?.spawnBattleVfx?.('walk_dust', p0.col, p0.row);
        }
        if (p >= 1) {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = 'idle';
          u.walkTrail = [];
          u.motionTrack = null;
        }
      } else if (tr.kind === 'lunge') {
        const total = tr.dashDur + tr.holdDur + tr.returnDur;
        if (el < tr.dashDur) {
          const t = el / Math.max(0.001, tr.dashDur);
          const ease = 1 - (1 - t) * (1 - t);
          u.visualX = tr.fromX + (tr.toX - tr.fromX) * ease;
          u.visualY = tr.fromY + (tr.toY - tr.fromY) * ease;
          u.animOffsetY = -Math.sin(t * Math.PI) * 3.5;
          u.animPose = tr.useDashRun && t < 0.72 ? 'walk' : tr.poseOnStrike;
          u.walkFrame = Math.floor(el * 14) % 3;
          tr.ghostAccum += stepDt;
          if (tr.ghostAccum >= 0.032) {
            tr.ghostAccum = 0;
            u.afterimages.push({
              gx: u.visualX,
              gy: u.visualY,
              offsetY: u.animOffsetY,
              facing: u.dir,
              poseKey: u.animPose,
              walkFrame: u.walkFrame,
              alpha: 0.45,
            });
          }
        } else if (el < tr.dashDur + tr.holdDur) {
          u.visualX = tr.toX;
          u.visualY = tr.toY;
          u.animOffsetY = 0;
          u.animPose = tr.poseOnStrike;
        } else if (el < total) {
          const t = (el - tr.dashDur - tr.holdDur) / Math.max(0.001, tr.returnDur);
          const ease = t * (2 - t);
          u.visualX = tr.toX + (tr.restX - tr.toX) * ease;
          u.visualY = tr.toY + (tr.restY - tr.toY) * ease;
          u.animOffsetY = -Math.sin(t * Math.PI) * 2.5;
          u.animPose = 'walk';
          u.walkFrame = Math.floor(el * 12) % 3;
        } else {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = (u.displayHp ?? u.hp) <= 0 ? 'down' : 'idle';
          u.motionTrack = null;
        }
      } else if (tr.kind === 'recoil') {
        const p = Math.min(1, el / tr.duration);
        const env = p < 0.3 ? (p / 0.3) : Math.max(0, 1 - (p - 0.3) / 0.7);
        u.visualX = tr.baseX + tr.offsetX * env;
        u.visualY = tr.baseY + tr.offsetY * env;
        u.animOffsetY = -env * 2.0;
        u.animPose = (u.displayHp ?? u.hp) <= 0 && p >= 0.78 ? 'down' : (u.flashTimer > 0 ? 'hit' : 'idle');
        if (p >= 1) {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = (u.displayHp ?? u.hp) <= 0 ? 'down' : 'idle';
          u.motionTrack = null;
        }
      } else if (tr.kind === 'hop') {
        const p = Math.min(1, el / tr.duration);
        u.animOffsetY = -Math.sin(p * Math.PI) * tr.height;
        if (p >= 1) {
          u.animOffsetY = 0;
          u.motionTrack = null;
        }
      } else if (tr.kind === 'pose') {
        const p = Math.min(1, el / tr.duration);
        const env = Math.sin(p * Math.PI);
        u.animPose = tr.poseKey;
        u.animOffsetY = -tr.floatPx * env;
        u.visualX = tr.baseX + (tr.stepX || 0) * Math.min(1, env * 1.4);
        u.visualY = tr.baseY + (tr.stepY || 0) * Math.min(1, env * 1.4);
        if (p >= 1) {
          u.visualX = u.col;
          u.visualY = u.row;
          u.animOffsetY = 0;
          u.animPose = (u.displayHp ?? u.hp) <= 0 ? 'down' : 'idle';
          u.motionTrack = null;
        }
      }
    }
  }

  _flushChoreography() {
    while (this._scheduledEvents.length > 0) {
      const ev = this._scheduledEvents.shift();
      ev.fn?.();
    }
    this._deferVisuals = false;
    this._deferredImpacts = [];
    this._deferredVfx = [];
    this._deferredTexts = [];
    this._deferredSfx = [];
    for (const u of this.units) {
      u.motionTrack = null;
      u.afterimages = [];
      u.walkTrail = [];
      u.visualX = u.col;
      u.visualY = u.row;
      u.animOffsetY = 0;
      u.displayHp = u.hp;
      u.animPose = u.hp <= 0 ? 'down' : 'idle';
    }
  }

  _log(message) {
    if (!message) return;
    this.battleLog.push(message);
    if (this.battleLog.length > 50) {
      this.battleLog.shift();
    }
  }

  hasStatus(unit, statusId) {
    return Array.isArray(unit?.statuses) && unit.statuses.some((s) => s.id === statusId && s.duration > 0);
  }

  _applyStatus(unit, statusId, duration = 2, extra = {}) {
    if (!unit || unit.hp <= 0 || !STATUS_IDS.includes(statusId)) return;
    if (!Array.isArray(unit.statuses)) unit.statuses = [];
    const existing = unit.statuses.find((s) => s.id === statusId);
    const dur = Math.max(1, safeInt(duration, 2));
    if (existing) {
      existing.duration = Math.max(existing.duration, dur);
      Object.assign(existing, extra);
    } else {
      unit.statuses.push({ id: statusId, duration: dur, ...extra });
    }
  }

  _cleanseNegativeStatuses(unit) {
    if (!unit || !Array.isArray(unit.statuses)) return 0;
    const before = unit.statuses.length;
    unit.statuses = unit.statuses.filter((s) => !NEGATIVE_STATUSES.has(s.id));
    return before - unit.statuses.length;
  }

  getEffectiveSpd(unit) {
    const base = Math.max(1, safeNum(unit?.spd, 10));
    const mult = this.hasStatus(unit, 'slow') ? 0.70 : 1.0;
    return Math.max(1, Math.round(base * mult));
  }

  getAliveUnits() {
    return this.units.filter((u) => u.hp > 0);
  }

  getHeroes(aliveOnly = true) {
    return this.units.filter((u) => u.team === 'hero' && (!aliveOnly || u.hp > 0));
  }

  getEnemies(aliveOnly = true) {
    return this.units.filter((u) => u.team === 'enemy' && (!aliveOnly || u.hp > 0));
  }

  getUnitAt(col, row) {
    return this.units.find((u) => u.hp > 0 && u.col === col && u.row === row) || null;
  }

  getUnitById(id) {
    return this.units.find((u) => u.id === id) || null;
  }

  hasAliveCrystal() {
    return this.units.some((u) => u.hp > 0 && u.team === 'enemy' && isCrystalUnit(u));
  }

  getBattleStateForAI() {
    return {
      valenPhase2: this.valenPhase2,
      telegraphedTiles: this.telegraphedTiles.map((t) => ({ col: t.col, row: t.row })),
      lastValenAction: this.lastValenAction,
      turnsTaken: this.turnsTaken,
    };
  }

  getTurnQueue(count = 8) {
    const alive = this.getAliveUnits();
    if (alive.length === 0 || count <= 0) return [];

    const queue = [];
    const activeTakingTurn = this.activeUnit &&
      this.activeUnit.hp > 0 &&
      ['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT', 'ENEMY_TURN'].includes(this.phase);

    if (activeTakingTurn) {
      queue.push(this.activeUnit);
    }

    const sim = alive.map((u, idx) => ({
      unit: u,
      gauge: safeNum(u.actionGauge, 0),
      spd: this.getEffectiveSpd(u),
      idx,
    }));

    let guard = 0;
    while (queue.length < count && guard < 1000) {
      guard++;
      let ready = sim.filter((s) => s.gauge >= 100);
      let tickGuard = 0;
      while (ready.length === 0 && tickGuard < 500) {
        tickGuard++;
        for (const entry of sim) {
          entry.gauge += entry.spd;
        }
        ready = sim.filter((s) => s.gauge >= 100);
      }

      if (ready.length === 0) break;

      ready.sort((a, b) => {
        if (b.gauge !== a.gauge) return b.gauge - a.gauge;
        if (b.spd !== a.spd) return b.spd - a.spd;
        if (a.unit.team !== b.unit.team) return a.unit.team === 'hero' ? -1 : 1;
        return a.idx - b.idx;
      });

      const winner = ready[0];
      winner.gauge -= 100;
      queue.push(winner.unit);
    }

    return queue;
  }

  getActionCtbWeight(actionType, id = null) {
    return getActionCtbWeight(actionType, id);
  }

  previewTurnQueue(count = 8, hypotheticalWeight = 100) {
    const alive = this.getAliveUnits();
    if (alive.length === 0 || count <= 0) {
      return { queue: [], nextSelfIndex: -1 };
    }

    const queue = [];
    const activeTakingTurn = Boolean(
      this.activeUnit &&
      this.activeUnit.hp > 0 &&
      ['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT', 'ENEMY_TURN'].includes(this.phase),
    );

    if (activeTakingTurn) {
      queue.push(this.activeUnit);
    }

    const deltaGauge = 100 - safeNum(hypotheticalWeight, 100);
    const sim = alive.map((u, idx) => ({
      unit: u,
      gauge: (activeTakingTurn && u === this.activeUnit)
        ? Math.max(-60, safeNum(u.actionGauge, 0) + deltaGauge)
        : safeNum(u.actionGauge, 0),
      spd: this.getEffectiveSpd(u),
      idx,
    }));

    let guard = 0;
    while (queue.length < count && guard < 1000) {
      guard++;
      let ready = sim.filter((s) => s.gauge >= 100);
      let tickGuard = 0;
      while (ready.length === 0 && tickGuard < 500) {
        tickGuard++;
        for (const entry of sim) {
          entry.gauge += entry.spd;
        }
        ready = sim.filter((s) => s.gauge >= 100);
      }

      if (ready.length === 0) break;

      ready.sort((a, b) => {
        if (b.gauge !== a.gauge) return b.gauge - a.gauge;
        if (b.spd !== a.spd) return b.spd - a.spd;
        if (a.unit.team !== b.unit.team) return a.unit.team === 'hero' ? -1 : 1;
        return a.idx - b.idx;
      });

      const winner = ready[0];
      winner.gauge -= 100;
      queue.push(winner.unit);
    }

    const activeId = this.activeUnit?.id;
    let nextSelfIndex = -1;
    if (activeId != null) {
      for (let i = 1; i < queue.length; i++) {
        if (queue[i].id === activeId) {
          nextSelfIndex = i;
          break;
        }
      }
    }

    return { queue, nextSelfIndex };
  }

  toggleAutoBattle() {
    this.autoBattle = !this.autoBattle;
    this._autoTimer = 0;
    return this.autoBattle;
  }

  setAutoBattle(on) {
    this.autoBattle = Boolean(on);
    this._autoTimer = 0;
    return this.autoBattle;
  }

  toggleBattleSpeed() {
    this.battleSpeed = this.battleSpeed === 2 ? 1 : 2;
    return this.battleSpeed;
  }

  setBattleSpeed(mult) {
    this.battleSpeed = mult === 2 ? 2 : 1;
    return this.battleSpeed;
  }

  setFastForward(held) {
    this.fastForwardHeld = Boolean(held);
    return this.fastForwardHeld;
  }

  executeAutoHeroTurn(opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    if (this.phase !== 'PLAYER_COMMAND') {
      this.pendingAction = null;
      this.attackableTiles = [];
      this.previewAoETiles = [];
      this.previewMovePath = [];
      this.phase = 'PLAYER_COMMAND';
    }

    const plan = chooseHeroAutoAction(this);
    if (!plan) return false;
    const animate = opts.animate ?? !this.options.instant;

    const runAction = () => {
      if (!this.activeUnit || this.activeUnit !== unit || unit.hp <= 0 || unit.hasActed) return false;
      let ok = false;
      if (plan.actionType === 'scraft' || plan.actionType === 'skill') {
        ok = this.executeSkill(plan.skillId, plan.targetCol, plan.targetRow, { animate });
      } else if (plan.actionType === 'item') {
        ok = this.executeItem(plan.itemId, plan.targetCol, plan.targetRow, { animate });
      } else if (plan.actionType === 'attack') {
        ok = this.executeAttack(plan.targetCol, plan.targetRow, { animate });
      } else if (plan.actionType === 'defend') {
        ok = this.executeDefend({ animate });
      } else {
        ok = this.waitTurn({ animate: false });
      }
      if (!ok && this.phase === 'PLAYER_COMMAND' && this.activeUnit === unit && !unit.hasActed) {
        ok = this.waitTurn({ animate: false });
      }
      return ok;
    };

    if (plan.moveTo && !unit.hasMoved && (plan.moveTo.col !== unit.col || plan.moveTo.row !== unit.row)) {
      const moved = this.moveActiveUnit(plan.moveTo.col, plan.moveTo.row, { animate });
      if (!moved) return false;
      if (animate && this.phase === 'ANIMATING') {
        const prevDone = this._onAnimDone;
        this._onAnimDone = () => {
          prevDone?.();
          runAction();
        };
        return true;
      }
    }

    return runAction();
  }

  skipIntro() {
    if (this.phase === 'INTRO') {
      this.introTimer = 0;
      if (this.banner && this.mode) {
        this.banner = null;
      }
      this.advanceTurn();
    }
  }

  _stepVisualTimers(delta) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].timer -= delta;
      if (this.floatingTexts[i].timer <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    for (let i = this.vfxEvents.length - 1; i >= 0; i--) {
      this.vfxEvents[i].timer -= delta;
      if (this.vfxEvents[i].timer <= 0) {
        this.vfxEvents.splice(i, 1);
      }
    }

    if (this.sCraftCutIn) {
      this.sCraftCutIn.timer -= delta;
      if (this.sCraftCutIn.timer <= 0) {
        this.sCraftCutIn = null;
      }
    }

    if (this.banner) {
      this.banner.timer -= delta;
      if (this.banner.timer <= 0) {
        this.banner = null;
      }
    }

    this.animClock += delta;
    this._tickUnitChoreography(delta);
  }

  update(dt) {
    const speedMult = (this.battleSpeed === 2 ? 2 : 1) * (this.fastForwardHeld ? 1.75 : 1);
    const delta = Math.max(0, safeNum(dt, 0)) * speedMult;
    if (delta <= 0) {
      this._stepVisualTimers(0);
      return;
    }

    let remaining = delta;
    const maxSubStep = 0.04;
    let safety = 0;
    while (remaining > 1e-6 && safety < 320) {
      safety += 1;
      const hasTimed =
        this.phase === 'ANIMATING' ||
        this._scheduledEvents.length > 0 ||
        this.units.some((u) => u.motionTrack) ||
        (this.autoBattle && this.phase === 'PLAYER_COMMAND');
      const step = hasTimed ? Math.min(maxSubStep, remaining) : remaining;
      remaining -= step;

      this._stepVisualTimers(step);

      if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') {
        continue;
      }
      if (this.phase === 'INTRO') {
        this.introTimer -= step;
        if (this.introTimer <= 0) {
          this.advanceTurn();
        }
        continue;
      }
      if (this.phase === 'ANIMATING') {
        this.animTimer -= step;
        if (this.animTimer <= 0) {
          this._completeAnimation();
        }
        continue;
      }
      if (this.phase === 'PLAYER_COMMAND') {
        if (this.autoBattle && this.activeUnit?.team === 'hero') {
          this._autoTimer += step;
          if (this._autoTimer >= 0.20) {
            this._autoTimer = 0;
            this.executeAutoHeroTurn({ animate: !this.options.instant });
          }
        } else {
          this._autoTimer = 0;
        }
        continue;
      }
      if (this.phase === 'ENEMY_TURN') {
        this.enemyThinkTimer -= step;
        if (this.enemyThinkTimer <= 0) {
          this._executeEnemyTurn({ withAnimationDelay: !this.options.instant });
        }
      }
    }
  }

  _completeAnimation() {
    this.animTimer = 0;
    this._flushChoreography();
    const cb = this._onAnimDone;
    this._onAnimDone = null;
    if (cb) {
      cb();
    } else if (!this._checkVictoryOrDefeat()) {
      this.advanceTurn();
    }
  }

  advanceTurn() {
    if (this._checkVictoryOrDefeat()) return null;

    this.pendingAction = null;
    this.reachableTiles = [];
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.previewMovePath = [];

    const maxAttempts = this.units.length * 4 + 24;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const alive = this.getAliveUnits();
      if (alive.length === 0 || this._checkVictoryOrDefeat()) return null;

      let ready = alive.filter((u) => u.actionGauge >= 100);
      let tickGuard = 0;
      while (ready.length === 0 && tickGuard < 500) {
        tickGuard++;
        for (const u of alive) {
          u.actionGauge = safeNum(u.actionGauge, 0) + this.getEffectiveSpd(u);
        }
        ready = alive.filter((u) => u.actionGauge >= 100);
      }

      if (ready.length === 0) {
        ready = [alive[0]];
      }

      ready.sort((a, b) => {
        if (b.actionGauge !== a.actionGauge) return b.actionGauge - a.actionGauge;
        const spdDiff = this.getEffectiveSpd(b) - this.getEffectiveSpd(a);
        if (spdDiff !== 0) return spdDiff;
        if (a.team !== b.team) return a.team === 'hero' ? -1 : 1;
        return 0;
      });

      const unit = ready[0];
      unit.actionGauge -= 100;
      unit.defending = false;
      this.turnsTaken += 1;

      this._processTurnStartStatuses(unit);
      if (this._checkVictoryOrDefeat()) return null;
      if (unit.hp <= 0) continue;

      const isStunned = this.hasStatus(unit, 'stun');
      this._tickTurnStartStatuses(unit);

      if (isStunned) {
        this._addFloatingText(unit.col, unit.row, 'STUN!', '#f1c40f');
        this._log(`${unit.name}은(는) 기절 상태라 행동할 수 없다!`);
        this._tickTurnEndBuffs(unit);
        continue;
      }

      this.activeUnit = unit;
      unit.hasMoved = false;
      unit.hasActed = false;
      this.cursorCol = unit.col;
      this.cursorRow = unit.row;

      if (unit.team === 'hero') {
        this.phase = 'PLAYER_COMMAND';
        this._autoTimer = 0;
        this.reachableTiles = getReachableTiles(this.grid, unit, this.units);
        return unit;
      }

      this.phase = 'ENEMY_TURN';
      this.enemyThinkTimer = this.options.instant ? 0 : 0.25;
      return unit;
    }

    return null;
  }

  _processTurnStartStatuses(unit) {
    if (!unit || unit.hp <= 0 || !Array.isArray(unit.statuses)) return;

    if (this.hasStatus(unit, 'poison')) {
      const dmg = Math.max(1, Math.round(unit.maxHp * 0.08));
      this._applyDamage(null, unit, dmg, {
        label: `중독 -${dmg}`,
        color: '#a569bd',
        bypassShield: true,
        isDot: true,
      });
      this._log(`${unit.name}은(는) 중독 피해 ${dmg}을(를) 입었다.`);
    }

    if (unit.hp > 0 && this.hasStatus(unit, 'burn')) {
      const dmg = Math.max(1, Math.round(unit.maxHp * 0.10));
      this._applyDamage(null, unit, dmg, {
        label: `화상 -${dmg}`,
        color: '#e67e22',
        bypassShield: true,
        isDot: true,
      });
      this._log(`${unit.name}은(는) 화상 피해 ${dmg}을(를) 입었다.`);
    }
  }

  _tickTurnStartStatuses(unit) {
    if (!unit || !Array.isArray(unit.statuses)) return;
    const kept = [];
    for (const st of unit.statuses) {
      if (TURN_END_BUFFS.has(st.id)) {
        kept.push(st);
        continue;
      }
      st.duration -= 1;
      if (st.duration > 0) {
        kept.push(st);
      }
    }
    unit.statuses = kept;
  }

  _tickTurnEndBuffs(unit) {
    if (!unit || !Array.isArray(unit.statuses)) return;
    const kept = [];
    for (const st of unit.statuses) {
      if (!TURN_END_BUFFS.has(st.id)) {
        kept.push(st);
        continue;
      }
      if (st.justApplied) {
        st.justApplied = false;
        kept.push(st);
        continue;
      }
      st.duration -= 1;
      if (st.duration > 0) {
        kept.push(st);
      }
    }
    unit.statuses = kept;
  }

  _finishUnitTurn(unit, { withAnimationDelay = false, animDuration = 0.35, actionWeight = 100 } = {}) {
    if (unit) {
      if (unit.hp > 0) {
        unit.actionGauge = Math.max(-60, safeNum(unit.actionGauge, 0) + (100 - safeNum(actionWeight, 100)));
      }
      this._tickTurnEndBuffs(unit);
    }
    this.pendingAction = null;
    this.reachableTiles = [];
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.previewMovePath = [];

    if (withAnimationDelay && !this.options.instant && animDuration > 0) {
      this.phase = 'ANIMATING';
      this.animTimer = animDuration;
      this._onAnimDone = () => {
        if (!this._checkVictoryOrDefeat()) {
          this.advanceTurn();
        }
      };
    } else {
      if (!this._checkVictoryOrDefeat()) {
        this.advanceTurn();
      }
    }
  }

  getReachableForActive() {
    if (!this.activeUnit || this.activeUnit.hasMoved) return [];
    return getReachableTiles(this.grid, this.activeUnit, this.units);
  }

  beginMoveSelect() {
    if (!this.activeUnit || this.activeUnit.team !== 'hero' || this.activeUnit.hasMoved) {
      return [];
    }
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) {
      return [];
    }
    this.pendingAction = null;
    this.attackableTiles = [];
    this.previewAoETiles = [];
    this.reachableTiles = getReachableTiles(this.grid, this.activeUnit, this.units);
    this.phase = 'MOVE_SELECT';
    return this.reachableTiles;
  }

  cancelSubPhase() {
    if (this.phase === 'MOVE_SELECT' || this.phase === 'TARGET_SELECT') {
      this.pendingAction = null;
      this.attackableTiles = [];
      this.previewAoETiles = [];
      this.previewMovePath = [];
      this.reachableTiles = this.activeUnit && !this.activeUnit.hasMoved
        ? getReachableTiles(this.grid, this.activeUnit, this.units)
        : [];
      this.phase = 'PLAYER_COMMAND';
      this._playSfx('cancel');
      return true;
    }
    return false;
  }

  selectMoveTile(col, row) {
    return this.moveActiveUnit(col, row);
  }

  confirmMove(col, row, opts = {}) {
    return this.moveActiveUnit(col, row, { animate: true, ...opts });
  }

  moveActiveUnit(col, row, opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hasMoved) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT'].includes(this.phase)) return false;

    const reachable = getReachableTiles(this.grid, unit, this.units);
    const dest = reachable.find((t) => t.col === col && t.row === row);
    if (!dest) return false;

    const prevCol = unit.col;
    const prevRow = unit.row;
    const path = findPath(this.grid, unit, col, row, this.units);
    const moved = col !== prevCol || row !== prevRow;
    const animate = Boolean(opts.animate) && !this.options.instant && moved;

    if (moved) {
      if (path.length > 0) {
        const prev = path.length >= 2 ? path[path.length - 2] : { col: prevCol, row: prevRow };
        unit.dir = dirToward(prev.col, prev.row, col, row);
      } else {
        unit.dir = dirToward(prevCol, prevRow, col, row);
      }
      unit.col = col;
      unit.row = row;
    }

    unit.hasMoved = true;
    this.reachableTiles = [];
    this.cursorCol = col;
    this.cursorRow = row;

    if (animate) {
      const waypoints = path.length > 0
        ? [{ col: prevCol, row: prevRow }, ...path]
        : [{ col: prevCol, row: prevRow }, { col, row }];
      const steps = Math.max(1, waypoints.length - 1);
      const walkDur = Math.max(0.24, Math.min(0.60, steps * 0.14));
      this._startUnitPathWalk(unit, waypoints, walkDur, { startDelay: 0, playSteps: true });
      this.phase = 'ANIMATING';
      this.animTimer = walkDur + 0.04;
      this._onAnimDone = () => {
        this.phase = 'PLAYER_COMMAND';
      };
      return true;
    }

    if (moved) {
      this._playSfx('step');
      if (this.options.instant) {
        unit.visualX = col;
        unit.visualY = row;
      }
    }
    this.phase = 'PLAYER_COMMAND';
    return true;
  }

  getTargetTilesForAction(actionType, id = null) {
    const unit = this.activeUnit;
    if (!unit) return [];

    if (actionType === 'attack') {
      return getAttackableTiles(unit, unit.col, unit.row, unit.minRng, unit.rng);
    }

    if (actionType === 'item') {
      const item = ITEMS[id];
      if (!item) return [];
      return getAttackableTiles(unit, unit.col, unit.row, 0, item.range ?? 2);
    }

    const skillId = actionType === 'scraft' ? (id || unit.sCraftId) : id;
    const skill = SKILLS[skillId];
    if (!skill) return [];

    if (skill.shape === 'self') {
      return [{ col: unit.col, row: unit.row }];
    }
    if (skill.shape === 'all_enemies') {
      const enemies = this.getEnemies(true);
      return enemies.map((e) => ({ col: e.col, row: e.row }));
    }
    if (skill.shape === 'all_allies') {
      const allies = this.getHeroes(!skill.revive);
      return allies.map((a) => ({ col: a.col, row: a.row }));
    }

    const defaultMin = skill.targetType === 'ally' ? 0 : 1;
    const minRng = skill.minRange ?? defaultMin;
    const maxRng = skill.range ?? unit.rng ?? 1;
    if (maxRng === 0 && minRng === 0) {
      return [{ col: unit.col, row: unit.row }];
    }
    return getAttackableTiles(unit, unit.col, unit.row, minRng, maxRng);
  }

  canUseSkill(unit, skillId) {
    if (!unit || unit.hp <= 0) return false;
    const skill = SKILLS[skillId];
    if (!skill) return false;
    if (skill.category === 'scraft' && (unit.cp || 0) < 100) return false;
    if ((unit.mp || 0) < (skill.mpCost || 0)) return false;
    if ((unit.cp || 0) < (skill.cpCost || 0)) return false;
    return true;
  }

  canUseItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.type !== 'consumable') return false;
    return (this.gameState.inventory?.[itemId] || 0) > 0;
  }

  beginTargetSelect(actionType, id = null) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    let resolvedId = id;
    if (actionType === 'scraft') {
      resolvedId = id || unit.sCraftId;
      if (!this.canUseSkill(unit, resolvedId)) return false;
    } else if (actionType === 'craft' || actionType === 'magic' || actionType === 'skill') {
      if (!this.canUseSkill(unit, resolvedId)) return false;
    } else if (actionType === 'item') {
      if (!this.canUseItem(resolvedId)) return false;
    } else if (actionType !== 'attack') {
      return false;
    }

    const tiles = this.getTargetTilesForAction(actionType, resolvedId);
    this.pendingAction = { actionType, id: resolvedId };
    this.attackableTiles = tiles;
    this.reachableTiles = [];
    this.phase = 'TARGET_SELECT';

    // Snap cursor to sensible default target if possible
    const defaultTarget = this._pickDefaultCursorTarget(actionType, resolvedId, tiles);
    if (defaultTarget) {
      this.cursorCol = defaultTarget.col;
      this.cursorRow = defaultTarget.row;
    }
    this.previewAoETiles = this.getAoEPreview(this.cursorCol, this.cursorRow);
    return true;
  }

  _pickDefaultCursorTarget(actionType, id, tiles) {
    if (!tiles || tiles.length === 0) return null;
    const tileSet = new Set(tiles.map((t) => tileKey(t.col, t.row)));

    if (actionType === 'attack') {
      return this.getEnemies(true).find((e) => tileSet.has(tileKey(e.col, e.row))) || tiles[0];
    }

    if (actionType === 'item') {
      const item = ITEMS[id];
      if (item?.targetType === 'enemy') {
        return this.getEnemies(true).find((e) => tileSet.has(tileKey(e.col, e.row))) || tiles[0];
      }
      const eff = item?.effect || item;
      if (eff?.revive) {
        const ko = this.getHeroes(false).find((h) => h.hp <= 0 && tileSet.has(tileKey(h.col, h.row)));
        if (ko) return ko;
      }
      return this.getHeroes(true).find((h) => tileSet.has(tileKey(h.col, h.row))) || tiles[0];
    }

    const skill = SKILLS[id];
    if (skill?.targetType === 'enemy') {
      return this.getEnemies(true).find((e) => tileSet.has(tileKey(e.col, e.row))) || tiles[0];
    }
    if (skill?.targetType === 'ally') {
      const injured = this.getHeroes(true)
        .filter((h) => tileSet.has(tileKey(h.col, h.row)))
        .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      return injured[0] || tiles[0];
    }
    return tiles[0];
  }

  getAoEPreview(targetCol, targetRow) {
    if (!this.activeUnit || !this.pendingAction) return [];
    const { actionType, id } = this.pendingAction;
    if (actionType === 'attack') {
      return isInBounds(targetCol, targetRow) ? [{ col: targetCol, row: targetRow }] : [];
    }
    if (actionType === 'item') {
      const item = ITEMS[id];
      return getAoETiles(
        item?.shape || 'single',
        this.activeUnit,
        { col: targetCol, row: targetRow },
        this.activeUnit.team,
        this.units,
      );
    }
    const skill = SKILLS[id];
    const aoeCenter = skill?.centerOnSelf ? this.activeUnit : { col: targetCol, row: targetRow };
    return getAoETiles(
      skill?.shape || 'single',
      this.activeUnit,
      aoeCenter,
      this.activeUnit.team,
      this.units,
    );
  }

  estimateActionPreview(targetCol, targetRow, overrideAction = null) {
    const unit = this.activeUnit;
    if (!unit || unit.hp <= 0) return [];
    const action = overrideAction || this.pendingAction || { actionType: 'attack', id: null };
    const { actionType, id } = action;
    const tCol = safeInt(targetCol, unit.col);
    const tRow = safeInt(targetRow, unit.row);
    const results = [];

    if (actionType === 'item') {
      const item = ITEMS[id];
      if (!item) return [];
      const eff = item.effect || item;
      const aoeTiles = getAoETiles(item.shape || 'single', unit, { col: tCol, row: tRow }, unit.team, this.units);
      const seen = new Set();
      for (const tile of aoeTiles) {
        if (item.targetType === 'enemy') {
          const target = this.getUnitAt(tile.col, tile.row);
          if (!target || target.team === unit.team || seen.has(target)) continue;
          seen.add(target);
          const elemMult = getElementMultiplier(eff.element || 'physical', target.weaknesses, target.resistances);
          let dmg = Math.max(1, Math.round((eff.damage || 50) * elemMult));
          if (isValenUnit(target) && this.valenPhase2 && this.hasAliveCrystal()) {
            dmg = Math.max(1, Math.round(dmg * 0.5));
          }
          results.push({
            unit: target,
            col: target.col,
            row: target.row,
            kind: 'damage',
            amount: dmg,
            flank: 'FRONT',
            flankMult: 1.0,
            elemRelation: elemMult > 1.1 ? 'weak' : elemMult < 0.9 ? 'resist' : 'neutral',
            guaranteedHit: true,
            hasCombo: false,
            knockback: false,
          });
        } else {
          const ally = this.units.find(
            (u) => u.team === unit.team && u.col === tile.col && u.row === tile.row && (u.hp > 0 || eff.revive),
          );
          if (!ally || seen.has(ally)) continue;
          seen.add(ally);
          const healAmt = eff.revive && ally.hp <= 0
            ? Math.max(1, Math.round(ally.maxHp * (eff.healRatio || 0.5)))
            : Math.max(0, safeInt(eff.healHp, 0));
          results.push({
            unit: ally,
            col: ally.col,
            row: ally.row,
            kind: healAmt > 0 ? 'heal' : 'buff',
            amount: healAmt,
            flank: 'FRONT',
            flankMult: 1.0,
            elemRelation: 'neutral',
            guaranteedHit: true,
            hasCombo: false,
            knockback: false,
          });
        }
      }
      return results;
    }

    const isAttack = actionType === 'attack';
    const skillId = actionType === 'scraft' ? (id || unit.sCraftId) : id;
    const skill = isAttack ? null : SKILLS[skillId];
    if (!isAttack && !skill) return [];

    let aoeTiles;
    if (skill?.shape === 'all_allies' && skill?.revive) {
      aoeTiles = this.units.filter((u) => u.team === unit.team).map((u) => ({ col: u.col, row: u.row }));
    } else if (isAttack) {
      aoeTiles = isInBounds(tCol, tRow) ? [{ col: tCol, row: tRow }] : [];
    } else {
      const aoeCenter = skill.centerOnSelf ? unit : { col: tCol, row: tRow };
      aoeTiles = getAoETiles(skill.shape || 'single', unit, aoeCenter, unit.team, this.units);
    }

    const isSCraft = skill?.category === 'scraft';
    const overchargeMult = isSCraft ? (1 + Math.max(0, Math.max(100, unit.cp || 100) - 100) / 200) : 1.0;
    const seen = new Set();

    if (isAttack || skill.targetType === 'enemy') {
      for (const tile of aoeTiles) {
        const target = this.getUnitAt(tile.col, tile.row);
        if (!target || target.team === unit.team || seen.has(target)) continue;
        seen.add(target);
        const calc = this._computeStrikePreview(unit, target, skill, { overchargeMult });
        results.push({
          unit: target,
          col: target.col,
          row: target.row,
          kind: 'damage',
          amount: calc.amount,
          flank: calc.flank.flank,
          flankMult: calc.flank.multiplier,
          elemRelation: calc.elemMult > 1.1 ? 'weak' : calc.elemMult < 0.9 ? 'resist' : 'neutral',
          guaranteedHit: calc.isMagic || isSCraft || calc.flank.flank === 'BACK',
          hasCombo: calc.hasCombo,
          knockback: Boolean(skill?.knockback),
        });
      }
      return results;
    }

    for (const tile of aoeTiles) {
      const ally = this.units.find(
        (u) => u.team === unit.team && u.col === tile.col && u.row === tile.row && (u.hp > 0 || skill.revive),
      );
      if (!ally || seen.has(ally)) continue;
      seen.add(ally);
      let healAmt = 0;
      if (skill.revive && ally.hp <= 0) {
        healAmt = Math.max(1, Math.round(ally.maxHp * (skill.healRatio || 0.5) * overchargeMult));
      } else if ((skill.healRatio || 0) > 0) {
        healAmt = this._computeSupportHeal(unit, ally, skill, overchargeMult);
      }
      results.push({
        unit: ally,
        col: ally.col,
        row: ally.row,
        kind: healAmt > 0 ? 'heal' : 'buff',
        amount: healAmt,
        flank: 'FRONT',
        flankMult: 1.0,
        elemRelation: 'neutral',
        guaranteedHit: true,
        hasCombo: false,
        knockback: false,
      });
    }
    return results;
  }

  updateCursor(col, row) {
    const c = Math.max(0, Math.min(BATTLE_COLS - 1, safeInt(col, 0)));
    const r = Math.max(0, Math.min(BATTLE_ROWS - 1, safeInt(row, 0)));
    this.cursorCol = c;
    this.cursorRow = r;
    if (this.phase === 'TARGET_SELECT') {
      this.previewAoETiles = this.getAoEPreview(c, r);
      this.previewMovePath = [];
    } else if (this.phase === 'MOVE_SELECT' && this.activeUnit) {
      const ok = this.reachableTiles.some((t) => t.col === c && t.row === r);
      this.previewMovePath = ok ? findPath(this.grid, this.activeUnit, c, r, this.units) : [];
    } else {
      this.previewMovePath = [];
    }
  }

  confirmTarget(col = this.cursorCol, row = this.cursorRow, opts = {}) {
    if (!this.pendingAction) return false;
    const { actionType, id } = this.pendingAction;
    if (actionType === 'attack') {
      return this.executeAttack(col, row, opts);
    }
    if (actionType === 'item') {
      return this.executeItem(id, col, row, opts);
    }
    return this.executeSkill(id, col, row, opts);
  }

  executeAttack(colOrUnit, rowOrOpts = null, maybeOpts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    let col;
    let row;
    let opts;
    if (colOrUnit && typeof colOrUnit === 'object') {
      col = colOrUnit.col;
      row = colOrUnit.row;
      opts = (rowOrOpts && typeof rowOrOpts === 'object') ? rowOrOpts : {};
    } else {
      col = colOrUnit;
      row = rowOrOpts;
      opts = maybeOpts || {};
    }

    if (!opts.ignoreRange) {
      const d = manhattan(unit.col, unit.row, col, row);
      if (d < (unit.minRng ?? 1) || d > (unit.rng ?? 1)) return false;
    }

    const target = this.getUnitAt(col, row);
    if (!target || target.team === unit.team) return false;

    if (col !== unit.col || row !== unit.row) {
      unit.dir = dirToward(unit.col, unit.row, col, row);
    }

    const isRanged = (unit.rng ?? 1) >= 3 || unit.id === 'raven';
    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);
    let animDur = 0.35;

    if (animate) {
      this._beginVisualDeferral();
      this._resolveOffensiveStrike(unit, target, null);
      if (unit.hp > 0) unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 15);
      unit.hasActed = true;
      this._playImpactSfx(isRanged ? 'bow' : 'slash');
      this._emitVfx(isRanged ? 'arrow_heavy' : 'slash', target.col, target.row);
      const batch = this._takeDeferredBatch([target]);

      if (isRanged) {
        this._startUnitPose(unit, 'attack', 0.42, { backStep: 0.08 });
        this._scheduleAt(0.10, () => {
          this._playSfx('bow');
          this.particles?.spawnBattleVfx?.('arrow_fly', target.col, target.row, {
            fromCol: unit.col,
            fromRow: unit.row,
            duration: 0.18,
          });
        });
        this._scheduleAt(0.28, () => batch.apply());
        animDur = 0.50;
      } else {
        this._playSfx('step');
        this._startUnitLunge(unit, target.col, target.row, {
          dashDur: 0.14,
          holdDur: 0.18,
          returnDur: 0.14,
          poseOnStrike: 'attack',
        });
        this._scheduleAt(0.14, () => batch.apply());
        animDur = 0.48;
      }
    } else {
      this._resolveOffensiveStrike(unit, target, null);
      if (unit.hp > 0) unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 15);
      unit.hasActed = true;
      this._playSfx(isRanged ? 'bow' : 'slash');
      this._emitVfx(isRanged ? 'arrow_heavy' : 'slash', target.col, target.row);
    }

    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: animDur, actionWeight: 100 });
    return true;
  }

  executeSkill(skillId, col, row, opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    const skill = SKILLS[skillId];
    if (!skill || !this.canUseSkill(unit, skillId)) return false;

    const tCol = col ?? unit.col;
    const tRow = row ?? unit.row;

    if (!opts.ignoreRange && skill.shape !== 'self' && skill.shape !== 'all_enemies' && skill.shape !== 'all_allies') {
      const d = manhattan(unit.col, unit.row, tCol, tRow);
      const minR = skill.minRange ?? (skill.targetType === 'ally' ? 0 : 1);
      const maxR = skill.range ?? unit.rng ?? 1;
      if (d < minR || d > maxR) return false;
    }

    if (tCol !== unit.col || tRow !== unit.row) {
      unit.dir = dirToward(unit.col, unit.row, tCol, tRow);
    }

    const isSCraft = skill.category === 'scraft';
    let overchargeMult = 1.0;
    let consumedCp = 0;

    unit.mp = Math.max(0, (unit.mp || 0) - (skill.mpCost || 0));
    if (isSCraft) {
      consumedCp = Math.max(100, unit.cp || 100);
      unit.cp = 0;
      overchargeMult = 1 + Math.max(0, consumedCp - 100) / 200;
    } else {
      unit.cp = Math.max(0, (unit.cp || 0) - (skill.cpCost || 0));
    }

    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);
    const isBow = String(skill.vfx || '').startsWith('arrow_');
    const isCaster = Boolean(skill.isMagic || skill.targetType === 'ally');

    if (isSCraft) {
      this.sCraftCutIn = {
        unit,
        skill,
        overchargeMult,
        consumedCp,
        timer: 1.1,
        duration: 1.1,
      };
      this._playSfx('scraft');
      this._log(`${unit.name}의 S-크래프트 【${skill.name}】 발동!`);
    } else if (!animate) {
      this._playSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
    }

    if (animate) {
      this._beginVisualDeferral();
    }

    if (isSCraft && consumedCp >= 115) {
      this._addFloatingText(
        unit.col,
        unit.row,
        `OVERCHARGE +${Math.round((overchargeMult - 1) * 100)}%!`,
        '#ffe066',
        false,
        { yOffset: -16 },
      );
    }

    let targets = [];
    const affectedTiles = [];
    if (skill.shape === 'all_allies' && skill.revive) {
      targets = this.units.filter((u) => u.team === unit.team);
      for (const u of targets) affectedTiles.push({ col: u.col, row: u.row });
    } else {
      const aoeCenter = skill.centerOnSelf ? unit : { col: tCol, row: tRow };
      const aoeTiles = getAoETiles(skill.shape || 'single', unit, aoeCenter, unit.team, this.units);
      for (const tile of aoeTiles) {
        affectedTiles.push(tile);
        this._emitVfx(skill.vfx || 'hit', tile.col, tile.row);
        const u = this.units.find((cand) => cand.col === tile.col && cand.row === tile.row && (cand.hp > 0 || skill.revive));
        if (u) targets.push(u);
      }
    }

    if (skill.targetType === 'enemy') {
      targets = targets.filter((u) => u.team !== unit.team && u.hp > 0);
      for (const target of targets) {
        this._resolveOffensiveStrike(unit, target, skill, { overchargeMult });
      }
    } else {
      targets = targets.filter((u) => u.team === unit.team && (u.hp > 0 || skill.revive));
      for (const ally of targets) {
        this._resolveSupportSkill(unit, ally, skill, { overchargeMult });
      }
    }

    if (unit.team === 'hero' && skill.category === 'magic' && unit.hp > 0) {
      unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 8);
    }

    unit.hasActed = true;
    let animDur = isSCraft ? 1.15 : 0.48;

    if (animate) {
      if (!isSCraft) {
        this._playImpactSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
      }
      const batch = this._takeDeferredBatch(targets);

      if (isSCraft) {
        this._startUnitPose(unit, 'cast', 0.56, { floatPx: 4 });
        this.particles?.spawnBattleVfx?.('cast_circle', unit.col, unit.row, { element: skill.element || 'fire' });
        if (skill.targetType === 'enemy' && !isCaster && !isBow) {
          this._startUnitLunge(unit, tCol, tRow, { startDelay: 0.54, dashDur: 0.14, holdDur: 0.24, returnDur: 0.16, poseOnStrike: 'attack' });
          this._scheduleAt(0.68, () => batch.apply());
        } else if (isBow) {
          this._startUnitPose(unit, 'attack', 0.42, { startDelay: 0.52, backStep: 0.1 });
          this._scheduleAt(0.58, () => {
            this._playSfx('bow');
            for (const tile of affectedTiles.slice(0, 6)) {
              this.particles?.spawnBattleVfx?.('arrow_fly', tile.col, tile.row, { fromCol: unit.col, fromRow: unit.row, duration: 0.18 });
            }
          });
          this._scheduleAt(0.74, () => batch.apply());
        } else {
          this._startUnitPose(unit, 'cast', 0.42, { startDelay: 0.54, floatPx: 6 });
          this._scheduleAt(0.66, () => batch.apply());
        }
        animDur = 1.15;
      } else if (isBow) {
        this._startUnitPose(unit, 'attack', 0.42, { backStep: 0.08 });
        this._scheduleAt(0.10, () => {
          this._playSfx('bow');
          const arrowTargets = affectedTiles.length > 0 ? affectedTiles.slice(0, 6) : [{ col: tCol, row: tRow }];
          for (const tile of arrowTargets) {
            this.particles?.spawnBattleVfx?.('arrow_fly', tile.col, tile.row, { fromCol: unit.col, fromRow: unit.row, duration: 0.18 });
          }
        });
        this._scheduleAt(0.28, () => batch.apply());
        animDur = 0.50;
      } else if (isCaster) {
        this._startUnitPose(unit, 'cast', 0.46, { floatPx: 3.5 });
        this.particles?.spawnBattleVfx?.('cast_circle', unit.col, unit.row, { element: skill.element || 'holy' });
        this._scheduleAt(0.22, () => batch.apply());
        animDur = 0.52;
      } else {
        this._playSfx('step');
        this._startUnitLunge(unit, tCol, tRow, { dashDur: 0.15, holdDur: 0.20, returnDur: 0.14, poseOnStrike: 'attack' });
        this._scheduleAt(0.15, () => batch.apply());
        animDur = 0.52;
      }
    }

    this._finishUnitTurn(unit, {
      withAnimationDelay: animate,
      animDuration: animDur,
      actionWeight: getActionCtbWeight(skill.category, skillId),
    });
    return true;
  }

  executeItem(itemId, col, row, opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;
    const item = ITEMS[itemId];
    if (!item || !this.canUseItem(itemId)) return false;

    const tCol = col ?? unit.col;
    const tRow = row ?? unit.row;
    if (!opts.ignoreRange) {
      const d = manhattan(unit.col, unit.row, tCol, tRow);
      if (d > (item.range ?? 2)) return false;
    }

    const eff = item.effect || item;
    const aoeTiles = getAoETiles(item.shape || 'single', unit, { col: tCol, row: tRow }, unit.team, this.units);
    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);

    if (tCol !== unit.col || tRow !== unit.row) {
      unit.dir = dirToward(unit.col, unit.row, tCol, tRow);
    }
    if (animate) {
      this._beginVisualDeferral();
    }

    let appliedAny = false;
    const touchedUnits = [];
    for (const tile of aoeTiles) {
      if (item.targetType === 'enemy') {
        const target = this.getUnitAt(tile.col, tile.row);
        if (!target || target.team === unit.team) continue;
        appliedAny = true;
        touchedUnits.push(target);
        const elemMult = getElementMultiplier(eff.element || 'physical', target.weaknesses, target.resistances);
        const dmg = Math.max(1, Math.round((eff.damage || 50) * elemMult));
        this._applyDamage(unit, target, dmg, { elemMult });
        if (target.hp > 0 && eff.statusEffect && this.rng.chance(eff.statusEffect.chance ?? 1)) {
          this._applyStatus(target, eff.statusEffect.id, eff.statusEffect.duration || 2);
        }
        this._emitVfx(eff.element || 'fire', tile.col, tile.row);
      } else {
        const ally = this.units.find(
          (u) => u.team === unit.team && u.col === tile.col && u.row === tile.row && (u.hp > 0 || eff.revive),
        );
        if (!ally) continue;
        appliedAny = true;
        touchedUnits.push(ally);
        if (eff.revive && ally.hp <= 0) {
          const revHp = Math.max(1, Math.round(ally.maxHp * (eff.healRatio || 0.5)));
          ally.hp = revHp;
          ally.alive = true;
          this._addFloatingText(ally.col, ally.row, `부활 +${revHp}`, '#58d68d');
          this._log(`${ally.name}이(가) 부활했다!`);
        }
        if ((eff.cleanse || eff.cureStatus) && ally.hp > 0) {
          this._cleanseNegativeStatuses(ally);
          this._addFloatingText(ally.col, ally.row, '정화!', '#85c1e9');
        }
        if ((eff.healHp || 0) > 0 && ally.hp > 0) {
          const healAmt = Math.max(1, safeInt(eff.healHp, 0));
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
          this._addFloatingText(ally.col, ally.row, `+${healAmt}`, '#58d68d');
        }
        if ((eff.healMp || 0) > 0 && ally.hp > 0) {
          const mpAmt = Math.max(1, safeInt(eff.healMp, 0));
          ally.mp = Math.min(ally.maxMp, ally.mp + mpAmt);
          this._addFloatingText(ally.col, ally.row, `+${mpAmt} MP`, '#5dade2');
        }
        this._queueDeferredImpact('support', unit, ally, false);
        this._emitVfx('heal', tile.col, tile.row);
      }
    }

    if (!appliedAny) {
      if (animate) this._takeDeferredBatch(null);
      return false;
    }

    const currentQty = this.gameState.inventory[itemId] || 0;
    if (currentQty <= 1) {
      delete this.gameState.inventory[itemId];
    } else {
      this.gameState.inventory[itemId] = currentQty - 1;
    }

    this._log(`${unit.name}은(는) ${item.name}을(를) 사용했다!`);
    unit.hasActed = true;

    if (animate) {
      this._playImpactSfx(item.sfx || 'heal');
      const batch = this._takeDeferredBatch(touchedUnits);
      this._startUnitPose(unit, item.targetType === 'enemy' ? 'attack' : 'cast', 0.36, { floatPx: 2 });
      this._scheduleAt(0.16, () => batch.apply());
    } else {
      this._playSfx(item.sfx || 'heal');
    }

    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: 0.42, actionWeight: 85 });
    return true;
  }

  executeDefend(opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;

    unit.defending = true;
    unit.hasActed = true;
    unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + 15);
    this._playSfx('buff');
    this._emitVfx('shield_holy', unit.col, unit.row);
    this._addFloatingText(unit.col, unit.row, '방어 태세', '#5dade2');
    this._log(`${unit.name}은(는) 방어 태세를 취했다. (피해 40% 경감 · CP +15)`);

    const animate = opts.animate ?? (unit.team === 'hero' && !this.options.instant);
    if (animate) {
      this._startUnitPose(unit, 'cast', 0.26, { floatPx: 2 });
    }
    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: 0.30, actionWeight: 70 });
    return true;
  }

  defend(opts = {}) {
    return this.executeDefend(opts);
  }

  waitTurn(opts = {}) {
    const unit = this.activeUnit;
    if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasActed) return false;
    if (!['PLAYER_COMMAND', 'MOVE_SELECT', 'TARGET_SELECT'].includes(this.phase)) return false;
    unit.hasActed = true;
    this._log(`${unit.name}은(는) 대기했다.`);
    const animate = opts.animate ?? false;
    this._finishUnitTurn(unit, { withAnimationDelay: animate, animDuration: 0.15, actionWeight: 65 });
    return true;
  }

  endTurn(opts = {}) {
    return this.waitTurn(opts);
  }

  flee() {
    if (this.isBossBattle || this.group.canFlee === false) return false;
    this._syncPartyToGameState({ reviveDead: false });
    this.phase = 'VICTORY';
    this.onBattleEnd?.({ result: 'fled' });
    return true;
  }

  _queueDeferredImpact(kind, attacker, target, isCrit = false) {
    if (!target) return;
    if (!this._deferVisuals) {
      target.displayHp = target.hp;
      return;
    }
    const existing = this._deferredImpacts.find((e) => e.target === target);
    if (existing) {
      existing.kind = kind;
      existing.attacker = attacker || existing.attacker;
      existing.hpAfter = target.hp;
      existing.isCrit = existing.isCrit || isCrit;
    } else {
      this._deferredImpacts.push({
        kind,
        attacker,
        target,
        hpAfter: target.hp,
        isCrit: Boolean(isCrit),
      });
    }
  }

  _calcHitDamage(attacker, target, skill, { power, elemMult, flank, variance = 1.0, armorPierce = 0 }) {
    const isMagic = Boolean(skill?.isMagic);
    let dmg;
    if (isMagic) {
      let mag = Math.max(1, safeNum(attacker.mag, 10));
      if (this.hasStatus(attacker, 'mag_up')) mag = Math.round(mag * 1.25);

      let defMag = Math.max(0, safeNum(target.defMag, target.def ?? 10));
      if (this.hasStatus(target, 'def_up')) defMag = Math.round(defMag * 1.25);
      if (target.defending) defMag = Math.round(defMag * 1.35);
      defMag = Math.round(defMag * (1 - armorPierce));

      dmg = calcMagicalDamage({
        mag,
        defMag,
        power,
        elemMult,
        variance,
      });
    } else {
      let atk = Math.max(1, safeNum(attacker.atk, 10));
      if (this.hasStatus(attacker, 'atk_up')) atk = Math.round(atk * 1.25);

      let def = Math.max(0, safeNum(target.def, 8));
      if (this.hasStatus(target, 'def_up')) def = Math.round(def * 1.25);
      if (target.defending) def = Math.round(def * 1.35);
      def = Math.round(def * (1 - armorPierce));

      dmg = calcPhysicalDamage({
        atk,
        def,
        power,
        flankMult: flank.multiplier,
        elemMult,
        variance,
      });
    }
    return dmg;
  }

  _computeStrikePreview(attacker, target, skill = null, { overchargeMult = 1.0 } = {}) {
    const isMagic = Boolean(skill?.isMagic);
    const totalPower = skill ? safeNum(skill.power, 1.0) : 1.0;
    const hasCombo = Boolean(
      skill &&
      Array.isArray(skill.bonusVsStatus) &&
      skill.bonusVsStatus.some((sid) => this.hasStatus(target, sid)),
    );
    const comboMult = hasCombo ? safeNum(skill.comboMult, 1.30) : 1.0;
    const effectivePower = totalPower * overchargeMult * comboMult;
    const element = skill?.element || attacker.element || 'physical';
    const elemMult = getElementMultiplier(element, target.weaknesses, target.resistances);
    const flank = isMagic
      ? { flank: 'FRONT', multiplier: 1.0, critBonus: 0 }
      : computeFlankBonus(attacker, target, target.dir);
    const armorPierce = Math.max(0, Math.min(0.5, safeNum(skill?.armorPierce, 0)));

    let dmg = this._calcHitDamage(attacker, target, skill, {
      power: effectivePower,
      elemMult,
      flank,
      variance: 1.0,
      armorPierce,
    });
    if (target.defending) {
      dmg = Math.max(1, Math.round(dmg * 0.60));
    }
    if (isValenUnit(target) && this.valenPhase2 && this.hasAliveCrystal()) {
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }
    return { amount: dmg, flank, elemMult, isMagic, hasCombo };
  }

  _computeSupportHeal(caster, ally, skill, overchargeMult = 1.0) {
    let mag = Math.max(1, safeNum(caster.mag, 10));
    if (this.hasStatus(caster, 'mag_up')) mag = Math.round(mag * 1.25);

    const ratioHeal = Math.round(ally.maxHp * skill.healRatio);
    const magicHeal = skill.isMagic && (skill.power || 0) > 0 ? Math.round(mag * skill.power * 1.25) : 0;
    const baseHeal = Math.max(1, Math.max(ratioHeal, Math.round(ratioHeal * 0.65 + magicHeal * 0.65)));
    return Math.max(1, Math.round(baseHeal * overchargeMult));
  }

  _resolveOffensiveStrike(attacker, target, skill = null, strikeOpts = {}) {
    if (!attacker || !target || target.hp <= 0) return;

    const isMagic = Boolean(skill?.isMagic);
    const isSCraft = skill?.category === 'scraft';
    const hits = Math.max(1, safeInt(skill?.hits, 1));
    const overchargeMult = safeNum(strikeOpts?.overchargeMult, 1.0);
    const hasCombo = Boolean(
      skill &&
      Array.isArray(skill.bonusVsStatus) &&
      skill.bonusVsStatus.some((sid) => this.hasStatus(target, sid)),
    );
    const comboMult = hasCombo ? safeNum(skill.comboMult, 1.30) : 1.0;
    const totalPower = (skill ? safeNum(skill.power, 1.0) : 1.0) * overchargeMult * comboMult;
    const perHitPower = totalPower / hits;
    const element = skill?.element || attacker.element || 'physical';
    const elemMult = getElementMultiplier(element, target.weaknesses, target.resistances);
    const flank = isMagic
      ? { flank: 'FRONT', multiplier: 1.0, critBonus: 0 }
      : computeFlankBonus(attacker, target, target.dir);
    const armorPierce = Math.max(0, Math.min(0.5, safeNum(skill?.armorPierce, 0)));

    // Evasion check for physical non-SCraft, non-BACK strikes
    if (!isMagic && !isSCraft && flank.flank !== 'BACK') {
      const evaChance = Math.max(0, Math.min(0.45, safeNum(target.eva, 0)));
      if (this.rng.chance(evaChance)) {
        this._addFloatingText(target.col, target.row, 'MISS!', '#bdc3c7');
        this._queueDeferredImpact('miss', attacker, target, false);
        this._log(`${attacker.name}의 공격을 ${target.name}이(가) 회피했다!`);
        return;
      }
    }

    let totalDamage = 0;
    let anyCrit = false;
    const hitCol = target.col;
    const hitRow = target.row;

    for (let h = 0; h < hits; h++) {
      if (target.hp <= 0) break;

      const variance = this.rng.range(0.95, 1.05);
      const critChance = Math.min(0.95, safeNum(attacker.crit, 0.08) + flank.critBonus);
      const isCrit = this.rng.chance(critChance);
      if (isCrit) anyCrit = true;

      let dmg = this._calcHitDamage(attacker, target, skill, {
        power: perHitPower,
        elemMult,
        flank,
        variance,
        armorPierce,
      });

      if (isCrit) {
        dmg = Math.max(1, Math.round(dmg * 1.5));
      }
      if (target.defending) {
        dmg = Math.max(1, Math.round(dmg * 0.60));
      }

      totalDamage += this._applyDamage(attacker, target, dmg, {
        isCrit,
        elemMult,
        flank: flank.flank,
        suppressFloatingText: hits > 1,
      });
    }

    if (hits > 1 && totalDamage > 0) {
      const weakPrefix = elemMult > 1.1 ? 'WEAK! ' : '';
      const tag = anyCrit ? `CRIT! ${weakPrefix}-${totalDamage}` : `${weakPrefix}${hits}HIT -${totalDamage}`;
      const color = anyCrit ? '#f4d03f' : (elemMult > 1.1 ? '#ff9f43' : '#ff6b6b');
      this._addFloatingText(hitCol, hitRow, tag, color, anyCrit);
    }

    if (!isMagic) {
      if (flank.flank === 'BACK') {
        this._addFloatingText(hitCol, hitRow, 'BACK ×1.30!', '#6dffb3', false, { yOffset: -15 });
      } else if (flank.flank === 'SIDE') {
        this._addFloatingText(hitCol, hitRow, 'SIDE ×1.15!', '#70e4ff', false, { yOffset: -15 });
      }
    }
    if (elemMult < 0.9) {
      this._addFloatingText(hitCol, hitRow, 'RESIST', '#95a5a6', false, { yOffset: 12 });
    }
    if (hasCombo) {
      this._addFloatingText(hitCol, hitRow, `연계 ×${comboMult.toFixed(2)}!`, '#ffd166', false, { yOffset: -26 });
    }

    if (anyCrit) {
      this._playImpactSfx('crit');
    }

    const actionName = skill ? skill.name : '공격';
    const flankLabel = !isMagic && flank.flank !== 'FRONT' ? ` [${flank.flank}]` : '';
    this._log(`${attacker.name}의 ${actionName}${flankLabel}! ${target.name}에게 ${totalDamage} 피해!`);

    // Status effect, AT delay, and knockback on surviving target
    if (target.hp > 0 && skill) {
      if (skill.statusEffect && this.rng.chance(skill.statusEffect.chance ?? 1)) {
        this._applyStatus(target, skill.statusEffect.id, skill.statusEffect.duration || 2);
        this._addFloatingText(target.col, target.row, skill.statusEffect.id.toUpperCase(), '#d7bde2');
      }
      if ((skill.delayAction || 0) > 0) {
        const delayAmt = skill.delayAction < 1 ? Math.round(skill.delayAction * 100) : skill.delayAction;
        target.actionGauge = Math.max(-50, safeNum(target.actionGauge, 0) - delayAmt);
        this._addFloatingText(target.col, target.row, `DELAY -${delayAmt}`, '#f5b041', false, { yOffset: 14 });
      }
      if ((skill.knockback || 0) > 0 && totalDamage > 0 && target.hp > 0) {
        const canMove = target.mov > 0 && !target.isBoss;
        const kb = canMove ? getKnockbackDestination(this.grid, attacker, target, this.units) : { blocked: true };
        if (canMove && !kb.blocked) {
          target.col = kb.col;
          target.row = kb.row;
          target.visualX = kb.col;
          target.visualY = kb.row;
          this._addFloatingText(kb.col, kb.row, '밀치기!', '#85c1e9', false, { yOffset: -8 });
          this._log(`${target.name}이(가) 뒤로 밀려났다!`);
        } else {
          const crashDmg = Math.max(1, Math.round(totalDamage * 0.25));
          this._applyDamage(attacker, target, crashDmg, {
            label: `충돌! -${crashDmg}`,
            color: '#ff9f43',
          });
          this._log(`${target.name}이(가) 충돌 충격으로 ${crashDmg} 추가 피해를 입었다!`);
        }
      }
    }
  }

  _resolveSupportSkill(caster, ally, skill, supportOpts = {}) {
    if (!ally) return;
    const overchargeMult = safeNum(supportOpts?.overchargeMult, 1.0);

    if (skill.revive && ally.hp <= 0) {
      const revHp = Math.max(1, Math.round(ally.maxHp * (skill.healRatio || 0.5) * overchargeMult));
      ally.hp = revHp;
      ally.alive = true;
      this._addFloatingText(ally.col, ally.row, `부활 +${revHp}`, '#58d68d');
      this._log(`${ally.name}이(가) 기적의 빛으로 부활했다!`);
    }

    if (ally.hp <= 0) return;

    if (skill.cleanse) {
      this._cleanseNegativeStatuses(ally);
      this._addFloatingText(ally.col, ally.row, '정화!', '#85c1e9');
    }

    if ((skill.healRatio || 0) > 0) {
      const healAmt = this._computeSupportHeal(caster, ally, skill, overchargeMult);

      ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
      this._addFloatingText(ally.col, ally.row, `+${healAmt}`, '#58d68d');
      this._log(`${caster.name}의 ${skill.name}! ${ally.name} HP +${healAmt}`);
    }

    if ((skill.grantCp || 0) > 0) {
      const maxCp = ally.maxCp || (ally.team === 'hero' ? 200 : 100);
      const beforeCp = ally.cp || 0;
      ally.cp = Math.min(maxCp, beforeCp + skill.grantCp);
      this._addFloatingText(ally.col, ally.row, `CP +${skill.grantCp}`, '#ffe066', false, { yOffset: -14 });
      if (ally.cp > beforeCp) {
        this._log(`${ally.name}의 CP가 ${ally.cp - beforeCp} 회복되었다!`);
      }
    }

    if (skill.buffEffect && STATUS_IDS.includes(skill.buffEffect.id)) {
      const extra = { justApplied: ally === caster };
      if (skill.buffEffect.id === 'shield') {
        extra.shieldHp = Math.max(1, Math.round(ally.maxHp * (skill.buffEffect.value || 0.35)));
      }
      this._applyStatus(ally, skill.buffEffect.id, skill.buffEffect.duration || 3, extra);
      this._addFloatingText(ally.col, ally.row, skill.buffEffect.id.toUpperCase(), '#5dade2');
      this._log(`${ally.name}에게 ${skill.buffEffect.id} 효과 부여!`);
    }
    this._queueDeferredImpact('support', caster, ally, false);
  }

  _applyDamage(attacker, target, rawDmg, opts = {}) {
    if (!target || target.hp <= 0) return 0;

    let dmg = Math.max(0, safeInt(rawDmg, 0));

    // Shield absorbs damage
    if (!opts.bypassShield && dmg > 0 && Array.isArray(target.statuses)) {
      const shieldIdx = target.statuses.findIndex((s) => s.id === 'shield' && (s.shieldHp || 0) > 0);
      if (shieldIdx !== -1) {
        const shield = target.statuses[shieldIdx];
        const absorbed = Math.min(dmg, shield.shieldHp);
        dmg -= absorbed;
        shield.shieldHp -= absorbed;
        if (shield.shieldHp <= 0) {
          target.statuses.splice(shieldIdx, 1);
        }
        if (absorbed > 0 && dmg === 0) {
          this._addFloatingText(target.col, target.row, `방어 (${absorbed})`, '#85c1e9');
        }
      }
    }

    // Valen Abyssal Armor: reduces damage by 50% while >= 1 crystal is alive in Phase 2
    const valenArmored = isValenUnit(target) && this.valenPhase2 && this.hasAliveCrystal();
    if (valenArmored && dmg > 0) {
      target.abyssalArmor = true;
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }

    target.hp = Math.max(0, target.hp - dmg);
    if (!this._deferVisuals) {
      target.displayHp = target.hp;
      target.flashTimer = 0.25;
      target.shakeTimer = 0.25;
    } else {
      this._queueDeferredImpact('hit', attacker, target, Boolean(opts.isCrit));
    }

    if (attacker?.team === 'hero' && dmg > 0) {
      this.maxDamageDealt = Math.max(this.maxDamageDealt, dmg);
    }

    if (!opts.suppressFloatingText && dmg > 0) {
      const prefix = opts.isCrit ? 'CRIT! ' : (opts.elemMult > 1.1 ? 'WEAK! ' : '');
      const text = opts.label || `${prefix}-${dmg}`;
      const color = opts.color || (opts.isCrit ? '#f4d03f' : (opts.elemMult > 1.1 ? '#ff9f43' : '#ff6b6b'));
      this._addFloatingText(target.col, target.row, text, color, Boolean(opts.isCrit));
    }

    // Check Boss Valen Phase 2 transition at hp <= maxHp * 0.45
    if (isValenUnit(target) && !this.valenPhase2 && target.hp <= target.maxHp * 0.45) {
      this._triggerValenPhase2(target);
      return dmg;
    }

    if (target.hp <= 0) {
      this._handleUnitDeath(target);
    } else if (!opts.isDot && dmg > 0) {
      const maxCp = target.maxCp || (target.team === 'hero' ? 200 : 100);
      target.cp = Math.min(maxCp, (target.cp || 0) + 12);
    }

    return dmg;
  }

  _triggerValenPhase2(valen) {
    this.valenPhase2 = true;
    const p2 = ENEMIES.boss_valen?.phase2 || {};

    // Ensure Valen survives Phase 1 hit before applying 20% Phase 2 heal
    const healAmt = Math.max(1, Math.round(valen.maxHp * 0.20));
    valen.hp = Math.min(valen.maxHp, Math.max(1, valen.hp) + healAmt);
    valen.alive = true;

    if (p2.name) valen.name = p2.name;
    valen.atk = Math.round(valen.atk * (p2.atkMult || 1.2));
    valen.mag = Math.round(valen.mag * (p2.magMult || 1.25));
    valen.spd = valen.spd + (p2.spdBonus || 4);

    if (Array.isArray(p2.unlockSkills)) {
      for (const sid of p2.unlockSkills) {
        if (!valen.skills.includes(sid)) valen.skills.push(sid);
      }
    }

    // Summon 2 abyssal_crystal units at (8,1) and (8,4) or nearest free
    const crystalDef = ENEMIES.abyssal_crystal || {
      id: 'abyssal_crystal',
      name: '심연의 수정',
      spriteId: 'abyssal_crystal',
      width: 32,
      height: 32,
      hp: 410,
      mp: 100,
      atk: 30,
      def: 22,
      mag: 44,
      defMag: 21,
      spd: 16,
      mov: 0,
      rng: 4,
      xp: 160,
      gold: 200,
      weaknesses: ['holy', 'physical'],
      resistances: ['dark', 'ice', 'lightning'],
      skills: ['sk_dark_lance', 'sk_enemy_heal'],
      drops: [{ itemId: 'it_ether_high', chance: 0.5 }],
      aiRole: 'turret',
    };

    const spawned = [];
    for (const slot of CRYSTAL_SLOTS) {
      const pos = this._findNearestFreeTile(slot.col, slot.row);
      this.crystalSpawnCount += 1;
      const crystalUnit = {
        id: `abyssal_crystal_p2_${this.crystalSpawnCount}`,
        enemyId: 'abyssal_crystal',
        name: crystalDef.name,
        team: 'enemy',
        isBoss: false,
        role: 'crystal',
        aiRole: 'turret',
        spriteId: crystalDef.spriteId || 'abyssal_crystal',
        portraitId: crystalDef.spriteId || 'abyssal_crystal',
        width: safeInt(crystalDef.width, 32),
        height: safeInt(crystalDef.height, 32),
        level: safeInt(crystalDef.level, 10),
        hp: safeInt(crystalDef.hp, 410),
        maxHp: safeInt(crystalDef.hp, 410),
        mp: safeInt(crystalDef.mp, 100),
        maxMp: safeInt(crystalDef.mp, 100),
        cp: 0,
        maxCp: 100,
        atk: safeInt(crystalDef.atk, 30),
        def: safeInt(crystalDef.def, 22),
        mag: safeInt(crystalDef.mag, 44),
        defMag: safeInt(crystalDef.defMag ?? crystalDef.def, 21),
        spd: safeInt(crystalDef.spd, 16),
        crit: 0.05,
        eva: 0,
        mov: 0,
        rng: safeInt(crystalDef.rng, 4),
        minRng: 1,
        element: 'dark',
        weaknesses: [...(crystalDef.weaknesses || [])],
        resistances: [...(crystalDef.resistances || [])],
        skills: [...(crystalDef.skills || [])],
        xp: safeInt(crystalDef.xp, 160),
        gold: safeInt(crystalDef.gold, 200),
        drops: Array.isArray(crystalDef.drops) ? crystalDef.drops.map((d) => ({ ...d })) : [],
        col: pos.col,
        row: pos.row,
        dir: 'left',
        actionGauge: 25,
        statuses: [],
        defending: false,
        abyssalArmor: false,
        hasMoved: false,
        hasActed: false,
        alive: true,
        visualX: pos.col,
        visualY: pos.row,
        flashTimer: 0.3,
        shakeTimer: 0,
      };
      this.units.push(crystalUnit);
      spawned.push(crystalUnit);
      this._emitVfx('dark_mist', pos.col, pos.row);
    }

    valen.abyssalArmor = this.hasAliveCrystal();
    this._addFloatingText(valen.col, valen.row, `+${healAmt}`, '#58d68d');
    this.banner = {
      text: '발렌 제2형태 각성!',
      subtext: '심연의 수정 소환 & 피해 50% 경감 갑주 발동!',
      color: '#e74c3c',
      timer: 2.2,
    };
    this._log(`${valen.name}이(가) 제2형태로 각성하며 심연의 수정 2기를 소환했다!`);
    this._playSfx('scraft');

    this.onBossPhase2?.({
      boss: valen,
      crystals: spawned,
      engine: this,
    });
  }

  _handleUnitDeath(unit) {
    unit.hp = 0;
    unit.alive = false;
    unit.statuses = [];
    unit.defending = false;

    if (unit.team === 'enemy') {
      this.enemiesKilled.push(unit);
      this._log(`${unit.name}을(를) 쓰러뜨렸다!`);
      this.onEnemyKilled?.(unit);

      if (isCrystalUnit(unit)) {
        const valen = this.units.find((u) => isValenUnit(u));
        if (valen) {
          valen.abyssalArmor = this.valenPhase2 && this.hasAliveCrystal();
          if (this.valenPhase2 && !valen.abyssalArmor) {
            this.banner = {
              text: '심연의 갑주 해제!',
              subtext: '모든 심연의 수정이 파괴되어 발렌에게 정상 피해가 들어간다!',
              color: '#f4d03f',
              timer: 1.8,
            };
            this._log('모든 심연의 수정이 파괴되어 발렌의 심연 갑주가 해제되었다!');
          }
        }
      }

      if (isValenUnit(unit)) {
        this.telegraphedTiles = [];
        for (const c of this.units) {
          if (c.team === 'enemy' && isCrystalUnit(c) && c.hp > 0) {
            c.hp = 0;
            c.alive = false;
            this._emitVfx('dark_mist', c.col, c.row);
          }
        }
      }
    } else {
      this._log(`${unit.name}이(가) 쓰러졌다...`);
    }
  }

  stepEnemyTurn() {
    if (this.phase === 'INTRO') {
      this.skipIntro();
    }
    if (this.phase === 'ANIMATING') {
      this._completeAnimation();
    }
    if (this.phase !== 'ENEMY_TURN') {
      return null;
    }
    return this._executeEnemyTurn({ withAnimationDelay: false });
  }

  _executeEnemyTurn({ withAnimationDelay = false } = {}) {
    const enemy = this.activeUnit;
    if (!enemy || enemy.hp <= 0 || enemy.team !== 'enemy') {
      this.advanceTurn();
      return null;
    }

    const animate = Boolean(withAnimationDelay) && !this.options.instant;
    const action = decideEnemyAction(this.grid, enemy, this.units, this.getBattleStateForAI(), this.rng);

    const origCol = enemy.col;
    const origRow = enemy.row;
    let moved = false;
    let moveDur = 0;

    // Stage 1: Movement (computes BFS path BEFORE updating logical tile)
    if (action.moveTo) {
      const reachable = getReachableTiles(this.grid, enemy, this.units);
      const validMove = reachable.find((t) => t.col === action.moveTo.col && t.row === action.moveTo.row);
      if (validMove && !this.getUnitAt(validMove.col, validMove.row)) {
        moved = validMove.col !== origCol || validMove.row !== origRow;
        const movePath = moved ? findPath(this.grid, enemy, validMove.col, validMove.row, this.units) : [];
        if (moved) {
          if (movePath.length >= 2) {
            const prev = movePath[movePath.length - 2];
            enemy.dir = dirToward(prev.col, prev.row, validMove.col, validMove.row);
          } else {
            enemy.dir = dirToward(origCol, origRow, validMove.col, validMove.row);
          }
        }
        enemy.col = validMove.col;
        enemy.row = validMove.row;
        enemy.hasMoved = true;

        if (animate && moved) {
          const waypoints = movePath.length > 0
            ? [{ col: origCol, row: origRow }, ...movePath]
            : [{ col: origCol, row: origRow }, { col: validMove.col, row: validMove.row }];
          moveDur = Math.max(0.24, Math.min(0.55, Math.max(1, waypoints.length - 1) * 0.13));
          this._startUnitPathWalk(enemy, waypoints, moveDur, { startDelay: 0, playSteps: true });
        } else if (this.options.instant) {
          enemy.visualX = validMove.col;
          enemy.visualY = validMove.row;
        }
      }
    }

    const actionDelay = animate && moved ? moveDur + 0.05 : 0;
    const actionType = action.actionType || action.type || 'wait';
    let strikeDur = 0.38;

    if (actionType === 'telegraph_nova' || actionType === 'telegraph_abyssal_nova') {
      const tiles = (action.tiles || []).filter((t) => isInBounds(t.col, t.row));
      this.telegraphedTiles = tiles.map((t) => ({ col: t.col, row: t.row }));
      this.lastValenAction = 'telegraph_nova';
      this.banner = {
        text: '심연의 파동 예고!',
        subtext: '붉은 위험 타일에서 벗어나라!',
        color: '#e74c3c',
        timer: 1.6,
      };
      this._log(`${enemy.name}이(가) 【심연의 파동】을 영창하기 시작했다!`);
      if (animate) {
        this._startUnitPose(enemy, 'cast', 0.45, { startDelay: actionDelay, floatPx: 4 });
        this._scheduleAt(actionDelay + 0.1, () => {
          this._playSfx('buff');
          for (const t of this.telegraphedTiles) {
            this._emitVfx('dark_mist', t.col, t.row);
          }
        });
      } else {
        this._playSfx('buff');
        for (const t of this.telegraphedTiles) {
          this._emitVfx('dark_mist', t.col, t.row);
        }
      }
      strikeDur = 0.55;
    } else if (actionType === 'detonate_nova' || actionType === 'detonate_abyssal_nova') {
      const tiles = (action.tiles && action.tiles.length > 0) ? action.tiles : this.telegraphedTiles;
      const novaSkill = SKILLS.sk_abyssal_nova || {
        id: 'sk_abyssal_nova',
        name: '심연의 파동',
        element: 'dark',
        power: 1.65,
        isMagic: true,
        hits: 1,
      };

      this.sCraftCutIn = {
        unit: enemy,
        skill: novaSkill,
        timer: 0.95,
        duration: 0.95,
      };
      this._playSfx('scraft');

      if (animate) this._beginVisualDeferral();
      const struck = [];
      for (const t of tiles) {
        this._emitVfx('scraft_abyss', t.col, t.row);
        const target = this.getUnitAt(t.col, t.row);
        if (target && target.team === 'hero') {
          struck.push(target);
          this._resolveOffensiveStrike(enemy, target, novaSkill);
        }
      }

      if (animate) {
        const batch = this._takeDeferredBatch(struck);
        this._startUnitPose(enemy, 'cast', 0.42, { startDelay: actionDelay, floatPx: 5 });
        this._startUnitPose(enemy, 'attack', 0.36, { startDelay: actionDelay + 0.42, floatPx: 2 });
        this._scheduleAt(actionDelay + 0.44, () => batch.apply());
      }

      this.telegraphedTiles = [];
      this.lastValenAction = 'detonate_nova';
      strikeDur = 0.85;
    } else if (actionType === 'skill' && action.skillId && SKILLS[action.skillId]) {
      const skill = SKILLS[action.skillId];
      const tCol = action.targetCol ?? enemy.col;
      const tRow = action.targetRow ?? enemy.row;
      const faceDir = (tCol !== enemy.col || tRow !== enemy.row) ? dirToward(enemy.col, enemy.row, tCol, tRow) : enemy.dir;
      if (!animate) enemy.dir = faceDir;
      enemy.mp = Math.max(0, (enemy.mp || 0) - (skill.mpCost || 0));
      enemy.cp = Math.max(0, (enemy.cp || 0) - (skill.cpCost || 0));

      if (animate) this._beginVisualDeferral();
      else this._playSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));

      const aoeCenter = skill.centerOnSelf ? enemy : { col: tCol, row: tRow };
      const aoeTiles = getAoETiles(skill.shape || 'single', enemy, aoeCenter, enemy.team, this.units);
      const touched = [];
      for (const t of aoeTiles) {
        this._emitVfx(skill.vfx || 'hit', t.col, t.row);
        const u = this.getUnitAt(t.col, t.row);
        if (!u) continue;
        if (skill.targetType === 'enemy' && u.team !== enemy.team) {
          touched.push(u);
          this._resolveOffensiveStrike(enemy, u, skill);
        } else if (skill.targetType === 'ally' && u.team === enemy.team) {
          touched.push(u);
          this._resolveSupportSkill(enemy, u, skill);
        }
      }

      if (animate) {
        this._playImpactSfx(skill.sfx || (skill.isMagic ? 'fire' : 'slash'));
        const batch = this._takeDeferredBatch(touched);
        const isCaster = Boolean(skill.isMagic || skill.targetType === 'ally');
        this._scheduleAt(actionDelay, () => {
          enemy.dir = faceDir;
        });
        if (isCaster) {
          this._startUnitPose(enemy, 'cast', 0.42, { startDelay: actionDelay, floatPx: 3 });
          this._scheduleAt(actionDelay + 0.04, () => {
            this.particles?.spawnBattleVfx?.('cast_circle', enemy.col, enemy.row, { element: skill.element || 'dark' });
          });
          this._scheduleAt(actionDelay + 0.22, () => batch.apply());
          strikeDur = 0.48;
        } else {
          this._startUnitLunge(enemy, tCol, tRow, {
            startDelay: actionDelay,
            fromCol: enemy.col,
            fromRow: enemy.row,
            dashDur: 0.14,
            holdDur: 0.18,
            returnDur: 0.14,
          });
          this._scheduleAt(actionDelay + 0.14, () => batch.apply());
          strikeDur = 0.48;
        }
      } else {
        strikeDur = 0.42;
      }
      if (isValenUnit(enemy)) this.lastValenAction = 'skill';
    } else if (actionType === 'attack') {
      const target = (action.targetUnitId && this.getUnitById(action.targetUnitId)) ||
        (action.targetCol != null ? this.getUnitAt(action.targetCol, action.targetRow) : null);
      if (target && target.hp > 0 && target.team !== enemy.team) {
        const faceDir = (target.col !== enemy.col || target.row !== enemy.row)
          ? dirToward(enemy.col, enemy.row, target.col, target.row)
          : enemy.dir;
        if (!animate) enemy.dir = faceDir;
        const isRanged = (enemy.rng ?? 1) >= 3;

        if (animate) {
          this._beginVisualDeferral();
          this._resolveOffensiveStrike(enemy, target, null);
          this._playImpactSfx(isRanged ? 'bow' : 'hit');
          this._emitVfx(isRanged ? 'arrow_heavy' : 'slash', target.col, target.row);
          const batch = this._takeDeferredBatch([target]);
          this._scheduleAt(actionDelay, () => {
            enemy.dir = faceDir;
          });
          if (isRanged) {
            this._startUnitPose(enemy, 'attack', 0.36, { startDelay: actionDelay, backStep: 0.08 });
            this._scheduleAt(actionDelay + 0.08, () => {
              this._playSfx('bow');
              this.particles?.spawnBattleVfx?.('arrow_fly', target.col, target.row, {
                fromCol: enemy.col,
                fromRow: enemy.row,
                duration: 0.16,
              });
            });
            this._scheduleAt(actionDelay + 0.24, () => batch.apply());
            strikeDur = 0.46;
          } else {
            this._startUnitLunge(enemy, target.col, target.row, {
              startDelay: actionDelay,
              fromCol: enemy.col,
              fromRow: enemy.row,
              dashDur: 0.14,
              holdDur: 0.16,
              returnDur: 0.14,
            });
            this._scheduleAt(actionDelay + 0.14, () => batch.apply());
            strikeDur = 0.46;
          }
        } else {
          this._resolveOffensiveStrike(enemy, target, null);
          this._playSfx(isRanged ? 'bow' : 'hit');
          this._emitVfx('slash', target.col, target.row);
        }
      }
      if (isValenUnit(enemy)) this.lastValenAction = 'attack';
    } else {
      this._log(`${enemy.name}은(는) 상황을 주시하고 있다.`);
      if (isValenUnit(enemy)) this.lastValenAction = 'wait';
      strikeDur = 0.20;
    }

    enemy.hasActed = true;
    const totalDur = actionDelay + strikeDur;
    this._finishUnitTurn(enemy, { withAnimationDelay, animDuration: totalDur, actionWeight: 100 });
    return action;
  }

  _checkVictoryOrDefeat() {
    if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') {
      return true;
    }

    const aliveHeroes = this.getHeroes(true);
    if (aliveHeroes.length === 0) {
      this.phase = 'DEFEAT';
      this.activeUnit = null;
      this._log('아군이 전멸했다...');
      this.onBattleEnd?.({ result: 'defeat' });
      return true;
    }

    const aliveEnemies = this.getEnemies(true);
    if (aliveEnemies.length === 0) {
      this._handleVictory();
      return true;
    }

    return false;
  }

  _syncPartyToGameState({ reviveDead = true } = {}) {
    for (const hero of this.gameState.party) {
      const unit = this.units.find((u) => u.team === 'hero' && (u.sourceId === hero.id || u.id === hero.id));
      if (!unit) continue;
      const totals = computeHeroTotalStats(hero, ITEMS);
      if (unit.hp <= 0) {
        hero.hp = reviveDead ? 1 : 0;
      } else {
        hero.hp = Math.max(1, Math.min(totals.maxHp, unit.hp));
      }
      hero.mp = Math.max(0, Math.min(totals.maxMp, unit.mp));
      hero.cp = Math.max(0, Math.min(hero.maxCp || 200, unit.cp));
    }
  }

  _handleVictory() {
    this.phase = 'VICTORY';
    this.activeUnit = null;

    this._syncPartyToGameState({ reviveDead: true });

    let xpGained = 0;
    let goldGained = 0;
    const dropCounts = new Map();

    for (const deadEnemy of this.enemiesKilled) {
      xpGained += safeInt(deadEnemy.xp, 0);
      goldGained += safeInt(deadEnemy.gold, 0);
      for (const drop of deadEnemy.drops || []) {
        if (!drop?.itemId || !ITEMS[drop.itemId]) continue;
        if (this.rng.chance(drop.chance ?? 0)) {
          dropCounts.set(drop.itemId, (dropCounts.get(drop.itemId) || 0) + 1);
          this.gameState.inventory[drop.itemId] = (this.gameState.inventory[drop.itemId] || 0) + 1;
        }
      }
    }

    this.gameState.gold = safeInt(this.gameState.gold, 0) + goldGained;

    const levelUps = [];
    for (const hero of this.gameState.party) {
      const battleUnit = this.units.find((u) => u.team === 'hero' && (u.sourceId === hero.id || u.id === hero.id));
      const wasDead = battleUnit ? battleUnit.hp <= 0 : hero.hp <= 0;
      const fromLevel = safeInt(hero.level, 1);
      hero.xp = safeInt(hero.xp, 0) + xpGained;

      const unlockedSkills = [];
      while (hero.xp >= nextLevelXp(hero.level) && hero.level < 99) {
        const req = nextLevelXp(hero.level);
        hero.xp -= req;
        const oldLv = hero.level;
        const newLv = oldLv + 1;
        hero.level = newLv;

        const def = HERO_DEFS[hero.id];
        const growth = def?.growth || { hp: 18, mp: 6, atk: 3.2, def: 2.4, mag: 2.5, spd: 1.8 };
        const baseHp = def?.baseHp ?? 100;
        const baseMp = def?.baseMp ?? 30;
        const baseAtk = def?.baseAtk ?? 18;
        const baseDef = def?.baseDef ?? 12;
        const baseMag = def?.baseMag ?? 12;
        const baseSpd = def?.baseSpd ?? 14;

        const dHp = Math.round(baseHp + (newLv - 1) * growth.hp) - Math.round(baseHp + (oldLv - 1) * growth.hp);
        const dMp = Math.round(baseMp + (newLv - 1) * growth.mp) - Math.round(baseMp + (oldLv - 1) * growth.mp);
        const dAtk = Math.round(baseAtk + (newLv - 1) * growth.atk) - Math.round(baseAtk + (oldLv - 1) * growth.atk);
        const dDef = Math.round(baseDef + (newLv - 1) * growth.def) - Math.round(baseDef + (oldLv - 1) * growth.def);
        const dMag = Math.round(baseMag + (newLv - 1) * growth.mag) - Math.round(baseMag + (oldLv - 1) * growth.mag);
        const dSpd = Math.round(baseSpd + (newLv - 1) * growth.spd) - Math.round(baseSpd + (oldLv - 1) * growth.spd);

        hero.maxHp = Math.max(1, hero.maxHp + dHp);
        if (wasDead) {
          hero.hp = 1;
        } else {
          const newTotals = computeHeroTotalStats(hero, ITEMS);
          hero.hp = Math.min(newTotals.maxHp, Math.max(1, hero.hp + Math.max(0, dHp)));
        }
        hero.maxMp = Math.max(0, hero.maxMp + dMp);
        hero.mp = Math.max(0, hero.mp + Math.max(0, dMp));
        hero.atk = Math.max(1, hero.atk + dAtk);
        hero.def = Math.max(0, hero.def + dDef);
        hero.mag = Math.max(1, hero.mag + dMag);
        hero.spd = Math.max(1, hero.spd + dSpd);

        if (!Array.isArray(hero.skills)) hero.skills = [];
        for (const entry of def?.skillProgression || []) {
          if (entry.unlockLevel <= newLv && !hero.skills.includes(entry.skillId)) {
            hero.skills.push(entry.skillId);
            unlockedSkills.push(entry.skillId);
          }
        }
      }

      if (hero.level > fromLevel) {
        levelUps.push({
          heroId: hero.id,
          name: hero.name,
          fromLevel,
          toLevel: hero.level,
          unlockedSkills,
        });
      }
    }

    if (levelUps.length > 0) {
      this._playSfx('levelup');
    }

    if (!this.gameState.stats) this.gameState.stats = {};
    this.gameState.stats.battlesWon = (this.gameState.stats.battlesWon || 0) + 1;
    this.gameState.stats.enemiesDefeated = (this.gameState.stats.enemiesDefeated || 0) + this.enemiesKilled.length;
    this.gameState.stats.turnsTaken = (this.gameState.stats.turnsTaken || 0) + this.turnsTaken;
    this.gameState.stats.maxDamageDealt = Math.max(this.gameState.stats.maxDamageDealt || 0, this.maxDamageDealt);

    const drops = Array.from(dropCounts.entries()).map(([itemId, qty]) => ({
      itemId,
      name: ITEMS[itemId]?.name || itemId,
      qty,
    }));

    this.victorySummary = {
      groupId: this.groupId,
      groupName: this.group.name,
      xpGained,
      goldGained,
      drops,
      levelUps,
      turnsTaken: this.turnsTaken,
      maxDamageDealt: this.maxDamageDealt,
      isBoss: this.isBossBattle,
    };

    this._playBgm('victory');
    this.onBattleEnd?.({ result: 'victory', summary: this.victorySummary });
  }
}

__exports.getActionCtbWeight = getActionCtbWeight;
__exports.BattleEngine = BattleEngine;

  });

  // --- src/data/dialogues.mjs ---
  __define('src/data/dialogues.mjs', function(__require, __exports) {
// Story, NPC, Boss, and Lore dialogues in Korean (inspired by LoH4 & Astonishia Story R)

const DIALOGUES = Object.freeze({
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

function getDialogue(id) {
  return DIALOGUES[id] || [];
}

__exports.DIALOGUES = DIALOGUES;
__exports.getDialogue = getDialogue;

  });

  // --- src/ui/uiTheme.mjs ---
  __define('src/ui/uiTheme.mjs', function(__require, __exports) {
// Classic 32-bit JRPG (Legend of Heroes IV / A Tear of Vermillion) UI Theme & Primitives

const FONT_FAMILY = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

const THEME_COLORS = Object.freeze({
  // Mahogany-obsidian interiors (preserve navyTop/navyBottom/navyDeep keys for callers)
  navyTop: '#241611',
  navyBottom: '#120b09',
  navyDeep: '#0d0705',
  mahoganyTop: '#241611',
  mahoganyBot: '#120b09',
  mahoganyDeep: '#160c07',
  // Antique bronze & gold metallic relief
  bronzeDark: '#442b16',
  bronzeMid: '#6e4e2a',
  bronzeLip: '#b38844',
  goldBright: '#ebd18d',
  goldHighlight: '#ffe394',
  goldDark: '#6e4e2a',
  // Ruby cabochon & burgundy plaque tones
  rubyDark: '#6d0c1c',
  rubyBright: '#e02444',
  rubySpec: '#ffa6b4',
  crimsonTop: '#5a2228',
  crimsonBot: '#381217',
  // Typography & semantic meters
  textPrimary: '#f7eedc',
  textMuted: '#c2ae92',
  textGold: '#ffe394',
  hpFill: '#3cd070',
  hpLow: '#e84a4a',
  mpFill: '#4d96ff',
  cpFill: '#f5a623',
  cpFull: '#ffe066',
  positive: '#74f0a2',
  negative: '#ff7878',
});

function measureTextWidth(ctx, str) {
  if (!str) return 0;
  if (ctx && typeof ctx.measureText === 'function') {
    const measured = ctx.measureText(str);
    if (measured && typeof measured.width === 'number' && !Number.isNaN(measured.width)) {
      return measured.width;
    }
  }
  return str.length * 12;
}

function makeVerticalGradient(ctx, x, y, h, topColor, botColor) {
  if (typeof ctx.createLinearGradient === 'function') {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, topColor);
      grad.addColorStop(1, botColor);
      return grad;
    }
  }
  return topColor;
}

function drawRubyCabochon(ctx, cx, cy, r = 3.2) {
  if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
    ctx.beginPath();
    ctx.arc(cx, cy, r + 1.4, 0, Math.PI * 2);
    ctx.fillStyle = '#160c07';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r + 0.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ebd18d';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = THEME_COLORS.rubyDark;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - 0.3, cy - 0.3, r * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = THEME_COLORS.rubyBright;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - r * 0.32, cy - r * 0.34, Math.max(1, r * 0.32), 0, Math.PI * 2);
    ctx.fillStyle = THEME_COLORS.rubySpec;
    ctx.fill();
  } else {
    ctx.fillStyle = THEME_COLORS.rubyDark;
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = THEME_COLORS.rubyBright;
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    ctx.fillStyle = THEME_COLORS.rubySpec;
    ctx.fillRect(cx - 2, cy - 2, 1, 1);
  }
}

class ButtonRegistry {
  constructor() {
    this.buttons = [];
  }

  clear() {
    this.buttons.length = 0;
  }

  register(entry) {
    if (!entry || typeof entry.x !== 'number' || typeof entry.y !== 'number') return null;
    const normalized = {
      id: entry.id || `btn_${this.buttons.length}`,
      x: entry.x,
      y: entry.y,
      w: Math.max(0, entry.w || 0),
      h: Math.max(0, entry.h || 0),
      onClick: typeof entry.onClick === 'function' ? entry.onClick : null,
      data: entry.data ?? null,
      disabled: Boolean(entry.disabled),
    };
    this.buttons.push(normalized);
    return normalized;
  }

  hitTest(mx, my, includeDisabled = false) {
    if (typeof mx !== 'number' || typeof my !== 'number') return null;
    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
      const b = this.buttons[i];
      if (!includeDisabled && b.disabled) continue;
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  clickAt(mx, my) {
    const hit = this.hitTest(mx, my, false);
    if (!hit) return null;
    if (hit.onClick) {
      hit.onClick(hit);
    }
    return hit;
  }

  isHovered(id, mx, my) {
    const hit = this.hitTest(mx, my, true);
    return Boolean(hit && hit.id === id);
  }
}

function drawTextShadow(
  ctx,
  text,
  x,
  y,
  color = THEME_COLORS.textPrimary,
  shadowColor = 'rgba(10, 4, 2, 0.92)',
) {
  if (!ctx || text === null || text === undefined) return;
  const str = String(text);
  ctx.fillStyle = shadowColor;
  ctx.fillText(str, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/**
 * Draws subtle translucent gothic pointed arches & rose-tracery linework inside
 * large LoH4 windows and dialogue consoles.
 */
function drawGothicFiligree(ctx, x, y, w, h) {
  if (!ctx || w < 64 || h < 48) return;
  if (typeof ctx.beginPath !== 'function' || typeof ctx.moveTo !== 'function' || typeof ctx.lineTo !== 'function') {
    return;
  }

  const ix = x + 8;
  const iy = y + 8;
  const iw = Math.max(0, w - 16);
  const ih = Math.max(0, h - 16);
  if (iw < 40 || ih < 32) return;

  ctx.save();
  if (typeof ctx.rect === 'function' && typeof ctx.clip === 'function') {
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
  }

  const bayCount = Math.max(2, Math.min(14, Math.round(iw / 96)));
  const bayW = iw / bayCount;
  const springY = iy + Math.min(ih * 0.44, 58);
  const apexY = iy + 6;
  const botY = iy + ih - 4;

  // Primary translucent gothic tracery
  ctx.strokeStyle = 'rgba(116, 74, 44, 0.22)';
  ctx.lineWidth = 1.4;

  for (let i = 0; i < bayCount; i += 1) {
    const bx = ix + i * bayW;
    const midX = bx + bayW * 0.5;
    const rightX = bx + bayW;

    // Pointed gothic lancet arch
    ctx.beginPath();
    ctx.moveTo(bx + 2, botY);
    ctx.lineTo(bx + 2, springY);
    if (typeof ctx.quadraticCurveTo === 'function') {
      ctx.quadraticCurveTo(bx + bayW * 0.14, apexY + 8, midX, apexY);
      ctx.quadraticCurveTo(rightX - bayW * 0.14, apexY + 8, rightX - 2, springY);
    } else {
      ctx.lineTo(midX, apexY);
      ctx.lineTo(rightX - 2, springY);
    }
    ctx.lineTo(rightX - 2, botY);
    ctx.stroke();

    // Inner sub-lancet mullion & rose-tracery circle
    if (bayW >= 54) {
      ctx.beginPath();
      ctx.moveTo(midX, springY + 12);
      ctx.lineTo(midX, botY);
      ctx.stroke();

      if (typeof ctx.arc === 'function') {
        const roseR = Math.min(11, bayW * 0.14);
        ctx.beginPath();
        ctx.arc(midX, apexY + (springY - apexY) * 0.46, roseR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // Subtle horizontal transom tracery bar
  ctx.strokeStyle = 'rgba(196, 146, 84, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ix, springY);
  ctx.lineTo(ix + iw, springY);
  ctx.moveTo(ix, botY - 8);
  ctx.lineTo(ix + iw, botY - 8);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a sculpted antique-bronze & crimson crest ribbon plaque centered at (cx, y).
 */
function drawCrestRibbon(ctx, cx, y, width = 320, text = '') {
  if (!ctx || width <= 40) return;
  const h = 28;
  const halfW = width * 0.5;
  const rx = cx - halfW;
  const ry = y - h * 0.5;

  ctx.save();

  // Swallowtail ribbon wings extending left & right
  if (typeof ctx.beginPath === 'function' && typeof ctx.moveTo === 'function' && typeof ctx.lineTo === 'function') {
    const tailW = 22;
    const drawWing = (dir) => {
      const baseX = dir < 0 ? rx + 4 : rx + width - 4;
      const tipX = baseX + dir * tailW;
      ctx.beginPath();
      ctx.moveTo(baseX, ry + 4);
      ctx.lineTo(tipX, ry + 4);
      ctx.lineTo(tipX - dir * 8, ry + h * 0.5);
      ctx.lineTo(tipX, ry + h - 4);
      ctx.lineTo(baseX, ry + h - 4);
      ctx.closePath();
      ctx.fillStyle = makeVerticalGradient(ctx, baseX, ry + 4, h - 8, '#5a1820', '#2b090e');
      ctx.fill();
      ctx.strokeStyle = THEME_COLORS.bronzeLip;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };
    drawWing(-1);
    drawWing(1);
  }

  // Main beveled ribbon plaque
  ctx.fillStyle = 'rgba(10, 4, 3, 0.65)';
  ctx.fillRect(rx + 2, ry + 3, width, h);

  ctx.fillStyle = makeVerticalGradient(ctx, rx, ry, h, '#6b1d26', '#2e0b11');
  ctx.fillRect(rx, ry, width, h);

  // Sculpted bronze/gold border layers
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 2;
  ctx.strokeRect(rx, ry, width, h);

  ctx.strokeStyle = THEME_COLORS.goldBright;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 2, ry + 2, Math.max(0, width - 4), h - 4);

  ctx.strokeStyle = THEME_COLORS.bronzeDark;
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 4, ry + 4, Math.max(0, width - 8), h - 8);

  // Flanking ruby cabochons
  if (width >= 120) {
    drawRubyCabochon(ctx, rx + 16, y, 2.8);
    drawRubyCabochon(ctx, rx + width - 16, y, 2.8);
  }

  if (text) {
    ctx.font = `bold 13px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, text, cx, y + 0.5, THEME_COLORS.goldHighlight, 'rgba(14, 3, 4, 0.95)');
  }

  ctx.restore();
}

function drawWindow(ctx, x, y, w, h, options = {}) {
  if (!ctx || w <= 0 || h <= 0) return;
  const {
    alpha = 0.95,
    bgTop = THEME_COLORS.mahoganyTop,
    bgBot = THEME_COLORS.mahoganyBot,
    borderOuter = THEME_COLORS.bronzeMid,
    borderInner = THEME_COLORS.goldBright,
    cornerOrnaments = true,
    filigree = false,
    shadow = true,
    title = null,
  } = options;

  ctx.save();

  if (shadow) {
    ctx.fillStyle = 'rgba(6, 2, 2, 0.62)';
    ctx.fillRect(x + 4, y + 5, w, h);
  }

  // Warm dark mahogany-obsidian interior
  ctx.globalAlpha = alpha;
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, h, bgTop, bgBot);
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;

  // Subtle darker border vignette inside frame
  if (w > 20 && h > 20) {
    ctx.strokeStyle = 'rgba(8, 4, 3, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 8, y + 8, Math.max(0, w - 16), Math.max(0, h - 16));
  }

  // Optional gothic tracery inside window
  if (filigree) {
    drawGothicFiligree(ctx, x, y, w, h);
  }

  // Inner top warm highlight sheen
  ctx.fillStyle = 'rgba(255, 227, 148, 0.08)';
  ctx.fillRect(x + 7, y + 7, Math.max(0, w - 14), 2);

  // 5-layer sculpted antique-bronze & gold metallic relief border:
  // 1. Dark edge (#160c07)
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));

  // 2. Antique bronze (#6e4e2a)
  ctx.strokeStyle = borderOuter;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));

  // 3. Bright gold ridge (#ebd18d)
  ctx.strokeStyle = borderInner;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 3.5, y + 3.5, Math.max(0, w - 7), Math.max(0, h - 7));

  // 4. Recessed groove (#442b16)
  ctx.strokeStyle = THEME_COLORS.bronzeDark;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 5, y + 5, Math.max(0, w - 10), Math.max(0, h - 10));

  // 5. Inner metallic lip (#b38844)
  ctx.strokeStyle = THEME_COLORS.bronzeLip;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 6, Math.max(0, w - 12), Math.max(0, h - 12));

  // Ornate corner filigree brackets with glowing ruby cabochon gems
  if (cornerOrnaments && w >= 28 && h >= 28) {
    const arm = Math.min(16, Math.floor(Math.min(w, h) * 0.25));
    const corners = [
      { cx: x + 7, cy: y + 7, sx: 1, sy: 1 },
      { cx: x + w - 7, cy: y + 7, sx: -1, sy: 1 },
      { cx: x + 7, cy: y + h - 7, sx: 1, sy: -1 },
      { cx: x + w - 7, cy: y + h - 7, sx: -1, sy: -1 },
    ];
    for (const c of corners) {
      // Filigree bracket L-arms
      ctx.fillStyle = THEME_COLORS.bronzeMid;
      ctx.fillRect(
        c.sx > 0 ? c.cx - 4 : c.cx - arm,
        c.sy > 0 ? c.cy - 4 : c.cy - 1,
        arm + 4,
        4,
      );
      ctx.fillRect(
        c.sx > 0 ? c.cx - 4 : c.cx - 1,
        c.sy > 0 ? c.cy - 4 : c.cy - arm,
        4,
        arm + 4,
      );

      // Gold filigree highlight trace
      ctx.fillStyle = THEME_COLORS.goldHighlight;
      ctx.fillRect(
        c.sx > 0 ? c.cx - 2 : c.cx - arm + 2,
        c.sy > 0 ? c.cy - 3 : c.cy,
        Math.max(2, arm - 1),
        1.5,
      );
      ctx.fillRect(
        c.sx > 0 ? c.cx - 3 : c.cx,
        c.sy > 0 ? c.cy - 2 : c.cy - arm + 2,
        1.5,
        Math.max(2, arm - 1),
      );

      drawRubyCabochon(ctx, c.cx, c.cy, 3.1);
    }
  }

  if (title) {
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const tw = Math.min(w - 28, Math.max(128, measureTextWidth(ctx, title) + 36));
    drawBadgePill(ctx, x + 16, y - 14, tw, 28, title, {
      bgTop: '#561b22',
      bgBot: '#290b10',
      textColor: THEME_COLORS.textGold,
      borderColor: borderInner,
    });
  }

  ctx.restore();
}

function drawBadgePill(ctx, x, y, w, h, text, options = {}) {
  if (!ctx || w <= 0 || h <= 0) return;
  const {
    bgTop = '#541b22',
    bgBot = '#280b10',
    borderColor = THEME_COLORS.goldBright,
    textColor = THEME_COLORS.textGold,
    fontSize = 16,
    align = 'center',
  } = options;

  ctx.save();
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, h, bgTop, bgBot);
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));

  if (text) {
    ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    const tx = align === 'left' ? x + 12 : align === 'right' ? x + w - 12 : x + w / 2;
    drawTextShadow(ctx, text, tx, y + h / 2, textColor);
  }
  ctx.restore();
}

function getItemAccentColor(item) {
  if (!item) return THEME_COLORS.bronzeLip;
  if (item.type === 'key') return '#ffe380';
  if (item.type === 'consumable') return '#74f0a2';
  if (item.slot === 'weapon') return '#ff9470';
  if (item.slot === 'armor') return '#78b8ff';
  if (item.slot === 'accessory') return '#e3a8ff';
  return THEME_COLORS.bronzeLip;
}

/**
 * Recessed antique-bronze socket holding a crisp pixel-art item icon.
 */
function drawItemIconBox(ctx, iconImg, x, y, size, options = {}) {
  if (!ctx || size <= 0) return;
  const { borderColor = null, dim = false } = options;
  ctx.save();
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, size, '#241713', '#0f0806');
  ctx.fillRect(x, y, size, size);

  const pad = Math.max(2, Math.round(size * 0.1));
  const inner = Math.max(4, size - pad * 2);
  let drew = false;
  if (iconImg && typeof ctx.drawImage === 'function') {
    const ready = iconImg.complete !== false;
    const hasDims =
      (iconImg.naturalWidth === undefined || iconImg.naturalWidth > 0) &&
      (iconImg.width === undefined || iconImg.width > 0);
    if (ready && hasDims) {
      try {
        if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
        if (dim) ctx.globalAlpha = 0.55;
        ctx.drawImage(iconImg, x + pad, y + pad, inner, inner);
        ctx.globalAlpha = 1;
        drew = true;
      } catch {
        drew = false;
      }
    }
  }
  if (!drew) {
    const c = x + size / 2;
    const cy = y + size / 2;
    const r = Math.max(3, size * 0.22);
    ctx.fillStyle = 'rgba(235, 209, 141, 0.35)';
    if (typeof ctx.beginPath === 'function' && typeof ctx.moveTo === 'function' && typeof ctx.lineTo === 'function') {
      ctx.beginPath();
      ctx.moveTo(c, cy - r);
      ctx.lineTo(c + r, cy);
      ctx.lineTo(c, cy + r);
      ctx.lineTo(c - r, cy);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(c - r / 2, cy - r / 2, r, r);
    }
  }

  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  ctx.strokeStyle = THEME_COLORS.bronzeMid;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 1.5, y + 1.5, Math.max(0, size - 3), Math.max(0, size - 3));
  ctx.strokeStyle = borderColor || THEME_COLORS.bronzeLip;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 2.5, y + 2.5, Math.max(0, size - 5), Math.max(0, size - 5));
  ctx.fillStyle = 'rgba(255, 227, 148, 0.14)';
  ctx.fillRect(x + 3, y + 3, Math.max(0, size - 6), 1);
  ctx.restore();
}

function drawBevelButton(ctx, x, y, w, h, label, options = {}) {
  if (!ctx || w <= 0 || h <= 0) return;
  const {
    selected = false,
    hovered = false,
    disabled = false,
    accent = null,
    fontSize = 18,
    align = 'center',
    subLabel = null,
    subColor = THEME_COLORS.textGold,
    iconImg = null,
    showIconSlot = false,
    iconBorderColor = null,
  } = options;

  ctx.save();

  let topCol = '#241814';
  let botCol = '#170f0c';
  let borderCol = '#8c6636';
  let innerCol = '#4a311a';
  let textCol = '#f2e4cc';

  if (disabled) {
    topCol = '#181210';
    botCol = '#100b09';
    borderCol = '#4a3a2d';
    innerCol = '#2a1f18';
    textCol = '#7a6858';
  } else if (selected || hovered) {
    topCol = accent || '#5a2228';
    botCol = '#381217';
    borderCol = '#ffe394';
    innerCol = '#b38844';
    textCol = '#fff6dc';
  } else if (accent) {
    topCol = accent;
    botCol = '#1b0f0c';
    borderCol = THEME_COLORS.bronzeLip;
    innerCol = '#5c3c1e';
  }

  ctx.fillStyle = makeVerticalGradient(ctx, x, y, h, topCol, botCol);
  ctx.fillRect(x, y, w, h);

  // Engraved metallic bevel highlight & shadow
  ctx.fillStyle = disabled ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 227, 148, 0.16)';
  ctx.fillRect(x + 2, y + 2, Math.max(0, w - 4), 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(x + 2, y + h - 3, Math.max(0, w - 4), 2);

  // Outer dark rim + bronze/gold ridge + recessed groove
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = selected || hovered ? 1.8 : 1.3;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));

  ctx.strokeStyle = innerCol;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x + 3.5, y + 3.5, Math.max(0, w - 7), Math.max(0, h - 7));

  if ((selected || hovered) && !disabled) {
    ctx.fillStyle = 'rgba(255, 212, 120, 0.11)';
    ctx.fillRect(x + 4, y + 4, Math.max(0, w - 8), Math.max(0, h - 8));
  }

  ctx.font = `${selected ? 'bold ' : ''}${fontSize}px ${FONT_FAMILY}`;
  ctx.textBaseline = 'middle';

  const centerY = y + h / 2;
  const hasIcon = align === 'left' && (iconImg || showIconSlot);
  const iconSize = Math.min(36, Math.max(24, h - 8));
  if (hasIcon) {
    drawItemIconBox(ctx, iconImg, x + 8, Math.round(y + (h - iconSize) / 2), iconSize, {
      borderColor: iconBorderColor,
      dim: disabled,
    });
  }
  if (align === 'left') {
    ctx.textAlign = 'left';
    const prefix = selected && !disabled ? '▶ ' : '';
    const offset = hasIcon ? iconSize + 18 : (selected && !disabled ? 12 : 14);
    drawTextShadow(ctx, `${prefix}${label ?? ''}`, x + offset, centerY, textCol);
  } else {
    ctx.textAlign = 'center';
    const prefix = selected && !disabled ? '▶ ' : '';
    drawTextShadow(ctx, `${prefix}${label ?? ''}`, x + w / 2, centerY, textCol);
  }

  if (subLabel !== null && subLabel !== undefined && subLabel !== '') {
    ctx.font = `bold ${Math.max(12, fontSize - 3)}px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    drawTextShadow(ctx, String(subLabel), x + w - 12, centerY, disabled ? '#7a6858' : subColor);
  }

  ctx.restore();
}

function drawBar(
  ctx,
  x,
  y,
  w,
  h,
  ratio,
  fillColor,
  bgColor = '#100908',
  labelText = '',
) {
  if (!ctx || w <= 0 || h <= 0) return;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));

  ctx.save();
  ctx.fillStyle = bgColor === '#080e20' ? '#120a08' : bgColor;
  ctx.fillRect(x, y, w, h);

  const fillW = Math.round((w - 2) * clamped);
  if (fillW > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(x + 1, y + 1, fillW, Math.max(1, h - 2));
    // Gloss highlight along top edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(x + 1, y + 1, fillW, Math.max(1, Math.floor((h - 2) * 0.35)));
  }

  ctx.strokeStyle = '#8f6b3a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  if (labelText) {
    const fontSize = Math.max(10, Math.min(14, h - 2));
    ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, labelText, x + w / 2, y + h / 2 + 0.5, '#fff8eb');
  }
  ctx.restore();
}

function wrapKoreanText(ctx, text, maxWidth) {
  const source = String(text ?? '');
  if (!source) return [''];
  const limit = Math.max(16, maxWidth || 200);
  const paragraphs = source.split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    let current = '';
    const tokens = para.split(/(\s+)/);
    for (const token of tokens) {
      if (!token) continue;
      const candidate = current + token;
      if (measureTextWidth(ctx, candidate) <= limit) {
        current = candidate;
        continue;
      }

      if (/^\s+$/.test(token)) {
        if (current) {
          lines.push(current.trimEnd());
          current = '';
        }
        continue;
      }

      if (current && measureTextWidth(ctx, token) <= limit) {
        lines.push(current.trimEnd());
        current = token;
        continue;
      }

      for (const ch of token) {
        const next = current + ch;
        if (current && measureTextWidth(ctx, next) > limit) {
          lines.push(current.trimEnd());
          current = ch === ' ' ? '' : ch;
        } else {
          current = next;
        }
      }
    }
    if (current) {
      lines.push(current.trimEnd());
    }
  }

  return lines.length > 0 ? lines : [''];
}

function drawPortraitBox(
  ctx,
  portraitImg,
  x,
  y,
  size,
  label = '',
  accentColor = THEME_COLORS.goldBright,
) {
  if (!ctx || size <= 0) return;
  ctx.save();

  // Warm mahogany-obsidian bust backing
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, size, '#2c1914', '#120a08');
  ctx.fillRect(x, y, size, size);

  const pad = 5;
  const innerSize = Math.max(4, size - pad * 2);

  let drewImage = false;
  if (portraitImg && typeof ctx.drawImage === 'function') {
    const ready = portraitImg.complete !== false;
    const hasDims =
      (portraitImg.naturalWidth === undefined || portraitImg.naturalWidth > 0) &&
      (portraitImg.width === undefined || portraitImg.width > 0);
    if (ready && hasDims) {
      try {
        ctx.drawImage(portraitImg, x + pad, y + pad, innerSize, innerSize);
        drewImage = true;
      } catch {
        drewImage = false;
      }
    }
  }

  if (!drewImage) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.fillStyle = 'rgba(235, 209, 141, 0.08)';
    if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
      ctx.beginPath();
      ctx.arc(cx, cy, innerSize * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillRect(x + pad + 4, y + pad + 4, innerSize - 8, innerSize - 8);
    }

    const monogram = (label && String(label).trim()[0]) || '?';
    const monoSize = Math.max(16, Math.round(size * 0.42));
    ctx.font = `bold ${monoSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, monogram, cx, cy, accentColor);
  }

  // Sculpted antique-bronze & gold bust frame
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);

  ctx.strokeStyle = THEME_COLORS.bronzeMid;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, size - 4), Math.max(0, size - 4));

  ctx.strokeStyle = accentColor || THEME_COLORS.goldBright;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 3.5, y + 3.5, Math.max(0, size - 7), Math.max(0, size - 7));

  if (size >= 72) {
    drawRubyCabochon(ctx, x + 4, y + 4, 2.4);
    drawRubyCabochon(ctx, x + size - 4, y + 4, 2.4);
    drawRubyCabochon(ctx, x + 4, y + size - 4, 2.4);
    drawRubyCabochon(ctx, x + size - 4, y + size - 4, 2.4);
  }

  ctx.restore();
}

__exports.FONT_FAMILY = FONT_FAMILY;
__exports.THEME_COLORS = THEME_COLORS;
__exports.ButtonRegistry = ButtonRegistry;
__exports.drawTextShadow = drawTextShadow;
__exports.drawGothicFiligree = drawGothicFiligree;
__exports.drawCrestRibbon = drawCrestRibbon;
__exports.drawWindow = drawWindow;
__exports.drawBadgePill = drawBadgePill;
__exports.getItemAccentColor = getItemAccentColor;
__exports.drawItemIconBox = drawItemIconBox;
__exports.drawBevelButton = drawBevelButton;
__exports.drawBar = drawBar;
__exports.wrapKoreanText = wrapKoreanText;
__exports.drawPortraitBox = drawPortraitBox;

  });

  // --- src/ui/dialogueUI.mjs ---
  __define('src/ui/dialogueUI.mjs', function(__require, __exports) {
const { DISPLAY_WIDTH, DISPLAY_HEIGHT } = __require('src/core/constants.mjs');
const { DIALOGUES } = __require('src/data/dialogues.mjs');
const {
  FONT_FAMILY,
  THEME_COLORS,
  ButtonRegistry,
  drawWindow,
  drawBevelButton,
  drawBadgePill,
  drawPortraitBox,
  drawGothicFiligree,
  drawCrestRibbon,
  drawTextShadow,
  wrapKoreanText,
} = __require('src/ui/uiTheme.mjs');

const BOX_X = 64;
const BOX_Y = 492;
const BOX_W = 1152;
const BOX_H = 204;
const PORTRAIT_SIZE = 152;
const PORTRAIT_X = 92;
const PORTRAIT_Y = 518;
const TEXT_X = PORTRAIT_X + PORTRAIT_SIZE + 28;
const TEXT_Y = BOX_Y + 50;
const TEXT_MAX_W = BOX_X + BOX_W - TEXT_X - 34;
const MINI_Y = BOX_Y + BOX_H - 32;

const SPEAKER_ACCENTS = Object.freeze({
  kaien: '#e86a5e',
  seria: '#f2d16b',
  raven: '#a58cff',
  aira: '#6ee09a',
  valen: '#e64566',
  greg: '#d4a359',
  npc_guild: '#d4a359',
  npc_smith: '#e0884a',
  npc_blacksmith: '#e0884a',
  npc_merchant: '#7fd48a',
  npc_priest: '#f4e6a0',
  npc_elder: '#8fcf9a',
  npc_girl: '#8cc4ff',
  npc_villager_f: '#8cc4ff',
  npc_guard: '#9ab6e0',
  npc_bard: '#9fdc7a',
  statue_goddess: '#e8f0ff',
  goddess_statue: '#e8f0ff',
  bandit_scout: '#e0604a',
  cult_captain: '#e64566',
  boss_valen: '#e64566',
  boss_corrupted_treant: '#d86adf',
});

function resolvePortrait(renderer, portraitId) {
  if (!portraitId || !renderer) return null;
  if (typeof renderer.getPortraitImage === 'function') {
    const img = renderer.getPortraitImage(portraitId);
    if (img) return img;
  }
  if (typeof renderer.getPortrait === 'function') {
    const img = renderer.getPortrait(portraitId);
    if (img) return img;
  }
  if (renderer.portraits && renderer.portraits[portraitId]) {
    return renderer.portraits[portraitId];
  }
  return null;
}

function normalizeSteps(rawDialogue) {
  if (!rawDialogue) return [];
  if (Array.isArray(rawDialogue)) return rawDialogue;
  if (Array.isArray(rawDialogue.steps)) return rawDialogue.steps;
  if (Array.isArray(rawDialogue.lines)) return rawDialogue.lines;
  return [];
}

class DialogueUI {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.active = false;
    this.dialogueId = null;
    this.steps = [];
    this.stepIndex = 0;
    this.callbacks = {};
    this.revealedChars = 0;
    this.charsPerSec = 52;
    this.selectedChoice = 0;
    this.elapsed = 0;
    this.autoMode = false;
    this.autoTimer = 0;
    this.buttons = new ButtonRegistry();
    this.lastResult = null;
    this._enteredStepIndex = -1;
  }

  setSoundEngine(soundEngine) {
    this.soundEngine = soundEngine;
  }

  _playSfx(id) {
    if (this.soundEngine && typeof this.soundEngine.playSfx === 'function') {
      this.soundEngine.playSfx(id);
    }
  }

  start(dialogueId, callbacks = {}) {
    const raw = typeof dialogueId === 'object' && dialogueId !== null
      ? dialogueId
      : DIALOGUES?.[dialogueId];
    const steps = normalizeSteps(raw);

    this.callbacks = callbacks || {};
    this.dialogueId = typeof dialogueId === 'string' ? dialogueId : (raw?.id || null);
    this.steps = steps;
    this.stepIndex = 0;
    this.revealedChars = 0;
    this.selectedChoice = 0;
    this.elapsed = 0;
    this.autoTimer = 0;
    this.lastResult = null;
    this._enteredStepIndex = -1;
    this.buttons.clear();

    if (steps.length === 0) {
      this.active = false;
      this.callbacks.onComplete?.(null);
      return false;
    }

    this.active = true;
    this._enterCurrentStep();
    return true;
  }

  isActive() {
    return this.active;
  }

  getCurrentStep() {
    if (!this.active || this.stepIndex < 0 || this.stepIndex >= this.steps.length) {
      return null;
    }
    return this.steps[this.stepIndex];
  }

  isTextComplete() {
    const step = this.getCurrentStep();
    if (!step) return true;
    const text = String(step.text ?? '');
    return Math.floor(this.revealedChars) >= text.length;
  }

  _enterCurrentStep() {
    const step = this.getCurrentStep();
    if (!step) return;
    const text = String(step.text ?? '');
    this.revealedChars = step.instant ? text.length : 0;
    this.selectedChoice = 0;
    this.autoTimer = 0;
    this._syncButtons();

    if (this._enteredStepIndex !== this.stepIndex) {
      this._enteredStepIndex = this.stepIndex;
      if (step.onEnter && this.callbacks.onAction) {
        this.callbacks.onAction(step.onEnter, step);
      }
    }
  }

  _getChoiceModalLayout(choices) {
    const count = choices.length;
    const btnW = 360;
    const btnH = 44;
    const gap = 8;
    const padX = 18;
    const padY = 18;
    const w = btnW + padX * 2;
    const h = padY * 2 + count * btnH + Math.max(0, count - 1) * gap;
    const x = BOX_X + BOX_W - w - 16;
    const y = BOX_Y - h - 22;
    return { x, y, w, h, btnW, btnH, gap, padX, padY };
  }

  _skipLinearSteps() {
    let guard = 0;
    while (this.active && guard < 120) {
      guard += 1;
      const step = this.getCurrentStep();
      if (!step) {
        this._finishDialogue();
        return;
      }
      const choices = Array.isArray(step.choices) ? step.choices : [];
      if (choices.length > 0) {
        this.revealedChars = String(step.text ?? '').length;
        return;
      }
      this.revealedChars = String(step.text ?? '').length;
      this._advanceOrComplete();
      const nextStep = this.getCurrentStep();
      if (nextStep && Array.isArray(nextStep.choices) && nextStep.choices.length > 0) {
        this.revealedChars = String(nextStep.text ?? '').length;
        return;
      }
    }
  }

  _syncButtons() {
    this.buttons.clear();
    const step = this.getCurrentStep();
    if (!step) return;

    const choices = Array.isArray(step.choices) ? step.choices : [];
    if (choices.length > 0) {
      const layout = this._getChoiceModalLayout(choices);
      choices.forEach((choice, idx) => {
        this.buttons.register({
          id: `dialogue_choice_${idx}`,
          x: layout.x + layout.padX,
          y: layout.y + layout.padY + idx * (layout.btnH + layout.gap),
          w: layout.btnW,
          h: layout.btnH,
          disabled: Boolean(choice.disabled),
          data: { index: idx, choice },
          onClick: () => {
            this.selectedChoice = idx;
            this._selectChoice(idx);
          },
        });
      });
    } else {
      this.buttons.register({
        id: 'dialogue_advance_box',
        x: BOX_X,
        y: BOX_Y,
        w: BOX_W,
        h: BOX_H,
        onClick: () => {
          this._advanceOrComplete();
        },
      });
      this.buttons.register({
        id: 'dialogue_auto',
        x: TEXT_X,
        y: MINI_Y,
        w: 68,
        h: 22,
        onClick: () => {
          this._playSfx('cursor');
          this.autoMode = !this.autoMode;
          this.autoTimer = 0;
        },
      });
      this.buttons.register({
        id: 'dialogue_skip',
        x: TEXT_X + 76,
        y: MINI_Y,
        w: 68,
        h: 22,
        onClick: () => {
          this._playSfx('confirm');
          this._skipLinearSteps();
        },
      });
      this.buttons.register({
        id: 'dialogue_next',
        x: TEXT_X + 152,
        y: MINI_Y,
        w: 84,
        h: 22,
        onClick: () => {
          this._advanceOrComplete();
        },
      });
    }
  }

  _finishDialogue() {
    const cb = this.callbacks;
    const result = this.lastResult;
    this.active = false;
    this.autoMode = false;
    this.autoTimer = 0;
    this.buttons.clear();
    cb.onComplete?.(result);
  }

  _advanceOrComplete() {
    const step = this.getCurrentStep();
    if (!step) {
      this._finishDialogue();
      return;
    }

    if (!this.isTextComplete()) {
      this.revealedChars = String(step.text ?? '').length;
      return;
    }

    this._playSfx('confirm');
    if (step.action && this.callbacks.onAction) {
      this.callbacks.onAction(step.action, step);
    }

    if (step.nextDialogueId) {
      this.start(step.nextDialogueId, this.callbacks);
      return;
    }

    if (typeof step.next === 'number' && step.next >= 0 && step.next < this.steps.length) {
      this.stepIndex = step.next;
      this._enterCurrentStep();
      return;
    }

    this.stepIndex += 1;
    if (this.stepIndex >= this.steps.length) {
      this._finishDialogue();
    } else {
      this._enterCurrentStep();
    }
  }

  _selectChoice(idx) {
    const step = this.getCurrentStep();
    if (!step || !Array.isArray(step.choices) || !step.choices[idx]) return;
    const choice = step.choices[idx];
    if (choice.disabled) return;

    if (!this.isTextComplete()) {
      this.revealedChars = String(step.text ?? '').length;
    }

    this._playSfx('confirm');
    this.lastResult = choice;

    if (choice.action && this.callbacks.onAction) {
      this.callbacks.onAction(choice.action, choice, step);
    }

    if (!this.active) return;

    const nextId = choice.nextDialogueId || choice.nextDialogue;
    if (nextId) {
      this.start(nextId, this.callbacks);
      return;
    }

    if (typeof choice.next === 'number' && choice.next >= 0 && choice.next < this.steps.length) {
      this.stepIndex = choice.next;
      this._enterCurrentStep();
      return;
    }

    if (typeof choice.next === 'string') {
      const targetIdx = this.steps.findIndex((s) => s.id === choice.next);
      if (targetIdx >= 0) {
        this.stepIndex = targetIdx;
        this._enterCurrentStep();
        return;
      }
    }

    if (choice.close) {
      this._finishDialogue();
      return;
    }

    this.stepIndex += 1;
    if (this.stepIndex >= this.steps.length) {
      this._finishDialogue();
    } else {
      this._enterCurrentStep();
    }
  }

  update(dt, input) {
    if (!this.active) return;
    const step = this.getCurrentStep();
    if (!step) {
      this._finishDialogue();
      return;
    }

    this.elapsed += dt || 0;
    const fullText = String(step.text ?? '');
    if (this.revealedChars < fullText.length) {
      this.revealedChars = Math.min(fullText.length, this.revealedChars + (dt || 0) * this.charsPerSec);
    }

    const choices = Array.isArray(step.choices) ? step.choices : [];
    if (this.autoMode && choices.length === 0 && this.isTextComplete()) {
      this.autoTimer += dt || 0;
      if (this.autoTimer >= 1.6) {
        this.autoTimer = 0;
        this._advanceOrComplete();
        return;
      }
    }

    this._syncButtons();

    if (!input) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;

    if (choices.length > 0 && input.mouse?.inside) {
      const hovered = this.buttons.hitTest(mx, my);
      if (hovered && hovered.data && typeof hovered.data.index === 'number') {
        if (this.selectedChoice !== hovered.data.index) {
          this.selectedChoice = hovered.data.index;
          this._playSfx('cursor');
        }
      }
    }

    if (input.mouse?.justClicked) {
      if (!this.isTextComplete() && choices.length === 0) {
        const hit = this.buttons.hitTest(mx, my);
        if (hit && (hit.id === 'dialogue_auto' || hit.id === 'dialogue_skip')) {
          this.buttons.clickAt(mx, my);
          return;
        }
        this.revealedChars = fullText.length;
        return;
      }
      const clicked = this.buttons.clickAt(mx, my);
      if (!clicked && choices.length === 0) {
        this._advanceOrComplete();
      }
      return;
    }

    if (choices.length > 0) {
      const dir = input.getDirPressed?.();
      if (dir === 'up') {
        this.selectedChoice = (this.selectedChoice - 1 + choices.length) % choices.length;
        this._playSfx('cursor');
        return;
      }
      if (dir === 'down') {
        this.selectedChoice = (this.selectedChoice + 1) % choices.length;
        this._playSfx('cursor');
        return;
      }
      if (input.isConfirmPressed?.()) {
        if (!this.isTextComplete()) {
          this.revealedChars = fullText.length;
        } else {
          this._selectChoice(this.selectedChoice);
        }
        return;
      }
      if (input.isCancelPressed?.()) {
        if (!this.isTextComplete()) {
          this.revealedChars = fullText.length;
        } else {
          const cancelIdx = choices.findIndex(
            (c) => c.isCancel || c.close || /닫기|취소|그만|떠난다|돌아간다/.test(String(c.label || c.text || '')),
          );
          if (cancelIdx >= 0) {
            this._playSfx('cancel');
            this._selectChoice(cancelIdx);
          }
        }
      }
      return;
    }

    if (input.isConfirmPressed?.() || input.isCancelPressed?.()) {
      this._advanceOrComplete();
    }
  }

  render(ctx, renderer = null) {
    if (!this.active || !ctx) return;
    const step = this.getCurrentStep();
    if (!step) return;

    this._syncButtons();
    ctx.save();

    // Warm dark obsidian vignette behind dialogue console
    ctx.fillStyle = 'rgba(10, 4, 3, 0.34)';
    ctx.fillRect(0, BOX_Y - 26, DISPLAY_WIDTH, DISPLAY_HEIGHT - (BOX_Y - 26));

    // Main ornate LoH4 antique-bronze & mahogany dialogue console + gothic filigree
    drawWindow(ctx, BOX_X, BOX_Y, BOX_W, BOX_H, { alpha: 0.96, filigree: true });
    drawGothicFiligree(ctx, BOX_X, BOX_Y, BOX_W, BOX_H);

    // Sculpted bronze-and-crimson crest ribbon resting along top border
    drawCrestRibbon(ctx, 640, 488, 360, '홍연의 성흔 · ESTELLIA IV');

    // Antique-bronze gold-trimmed bust frame on left (152x152)
    const portraitId = step.portraitId || step.portrait || step.speakerId || null;
    const speakerName = step.speaker || step.name || '';
    const accentColor = SPEAKER_ACCENTS[portraitId] || THEME_COLORS.goldBright;
    const portraitImg = resolvePortrait(renderer, portraitId);

    drawPortraitBox(
      ctx,
      portraitImg,
      PORTRAIT_X,
      PORTRAIT_Y,
      PORTRAIT_SIZE,
      speakerName || portraitId || '?',
      accentColor,
    );

    // Speaker nameplate pill in warm antique gold
    if (speakerName) {
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      const nameText = step.title ? `${speakerName} · ${step.title}` : speakerName;
      const measuredW = typeof ctx.measureText === 'function'
        ? (ctx.measureText(nameText)?.width ?? nameText.length * 16)
        : nameText.length * 16;
      const pillW = Math.min(440, Math.max(148, measuredW + 34));
      drawBadgePill(ctx, TEXT_X, BOX_Y + 14, pillW, 28, nameText, {
        bgTop: '#561b22',
        bgBot: '#290b10',
        borderColor: accentColor,
        textColor: '#ffe394',
        fontSize: 16,
        align: 'left',
      });
    }

    // Typewriter wrapped Korean text in crisp warm ivory (#f7eedc)
    const fullText = String(step.text ?? '');
    ctx.font = `21px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const wrappedLines = wrapKoreanText(ctx, fullText, TEXT_MAX_W);

    let remaining = Math.floor(this.revealedChars);
    const lineHeight = 29;
    const maxVisibleLines = 4;

    for (let i = 0; i < Math.min(wrappedLines.length, maxVisibleLines); i += 1) {
      if (remaining <= 0) break;
      const line = wrappedLines[i];
      const slice = line.slice(0, remaining);
      remaining -= line.length;
      if (slice) {
        drawTextShadow(ctx, slice, TEXT_X, TEXT_Y + i * lineHeight, THEME_COLORS.textPrimary);
      }
    }

    // Choices modal OR engraved bottom-left mini-plaques (AUTO, SKIP, NEXT ▼)
    const choices = Array.isArray(step.choices) ? step.choices : [];
    if (choices.length > 0) {
      const layout = this._getChoiceModalLayout(choices);
      drawWindow(ctx, layout.x, layout.y, layout.w, layout.h, {
        alpha: 0.96,
        title: step.choiceTitle || '선택',
      });

      choices.forEach((choice, idx) => {
        const bx = layout.x + layout.padX;
        const by = layout.y + layout.padY + idx * (layout.btnH + layout.gap);
        const label = choice.label || choice.text || `선택지 ${idx + 1}`;
        const isSel = idx === this.selectedChoice;
        drawBevelButton(ctx, bx, by, layout.btnW, layout.btnH, label, {
          selected: isSel,
          hovered: isSel,
          disabled: Boolean(choice.disabled),
          align: 'left',
          fontSize: 18,
        });
      });
    } else {
      drawBevelButton(ctx, TEXT_X, MINI_Y, 68, 22, 'AUTO', {
        selected: this.autoMode,
        fontSize: 11,
      });
      drawBevelButton(ctx, TEXT_X + 76, MINI_Y, 68, 22, 'SKIP', {
        fontSize: 11,
      });
      drawBevelButton(ctx, TEXT_X + 152, MINI_Y, 84, 22, 'NEXT ▼', {
        selected: this.isTextComplete(),
        fontSize: 11,
      });

      if (this.isTextComplete()) {
        const bounce = Math.sin(this.elapsed * 6) * 2.2;
        ctx.font = `bold 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        drawTextShadow(
          ctx,
          '계속 ▼ / 클릭',
          BOX_X + BOX_W - 26,
          BOX_Y + BOX_H - 12 + bounce,
          THEME_COLORS.goldHighlight,
        );
      }
    }

    ctx.restore();
  }
}

__exports.DialogueUI = DialogueUI;

  });

  // --- src/ui/battleUI.mjs ---
  __define('src/ui/battleUI.mjs', function(__require, __exports) {
const {
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  PIXEL_SCALE,
  BATTLE_COLS,
  BATTLE_ROWS,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
  DIR_VECTORS,
} = __require('src/core/constants.mjs');
const {
  calcPhysicalDamage,
  calcMagicalDamage,
  getElementMultiplier,
} = __require('src/core/contracts.mjs');
const { SKILLS } = __require('src/data/skills.mjs');
const { ITEMS } = __require('src/data/items.mjs');
const {
  FONT_FAMILY,
  THEME_COLORS,
  ButtonRegistry,
  drawWindow,
  drawBevelButton,
  drawBar,
  drawBadgePill,
  drawPortraitBox,
  drawTextShadow,
  wrapKoreanText,
  drawItemIconBox,
  getItemAccentColor,
} = __require('src/ui/uiTheme.mjs');

const COMMAND_DEFS = [
  { id: 'move', label: '이동', hint: '전술 이동' },
  { id: 'attack', label: '공격', hint: '기본 공격' },
  { id: 'skill', label: '기술', hint: 'CP 특기' },
  { id: 'magic', label: '마법', hint: 'MP 마법' },
  { id: 'scraft', label: '필살기', hint: 'CP 100 오의' },
  { id: 'item', label: '아이템', hint: '도구 사용' },
  { id: 'defend', label: '방어', hint: '방어·CP회복' },
];

const ELEMENT_LABELS = Object.freeze({
  physical: '물리',
  fire: '화염',
  ice: '빙결',
  lightning: '뇌전',
  holy: '성',
  dark: '암흑',
});

function resolvePortrait(renderer, portraitId) {
  if (!portraitId || !renderer) return null;
  if (typeof renderer.getPortraitImage === 'function') {
    const img = renderer.getPortraitImage(portraitId);
    if (img) return img;
  }
  if (typeof renderer.getPortrait === 'function') {
    const img = renderer.getPortrait(portraitId);
    if (img) return img;
  }
  if (renderer.portraits && renderer.portraits[portraitId]) {
    return renderer.portraits[portraitId];
  }
  return null;
}

function isHeroUnit(unit) {
  if (!unit) return false;
  if (typeof unit.isHero === 'boolean') return unit.isHero;
  return unit.team === 'hero' || unit.team === 'ally' || unit.side === 'hero';
}

function isUnitAlive(unit) {
  if (!unit) return false;
  if (typeof unit.alive === 'boolean') return unit.alive;
  return (unit.hp ?? 0) > 0;
}

function inGridBounds(col, row) {
  return col >= 0 && col < BATTLE_COLS && row >= 0 && row < BATTLE_ROWS;
}

function toTileList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((t) => {
      if (typeof t === 'string') {
        const [c, r] = t.split(',').map(Number);
        return { col: c, row: r };
      }
      return { col: t.col ?? t.x ?? 0, row: t.row ?? t.y ?? 0 };
    });
  }
  if (raw instanceof Set) {
    return Array.from(raw).map((k) => {
      if (typeof k === 'string') {
        const [c, r] = k.split(',').map(Number);
        return { col: c, row: r };
      }
      return { col: k.col ?? 0, row: k.row ?? 0 };
    });
  }
  return [];
}

function hasTile(tiles, col, row) {
  return tiles.some((t) => t.col === col && t.row === row);
}

function getActiveUnit(engine) {
  if (!engine) return null;
  if (typeof engine.getActiveUnit === 'function') return engine.getActiveUnit();
  return engine.activeUnit || engine.currentUnit || null;
}

function getReachableTiles(engine, unit) {
  if (!engine) return [];
  if (engine.reachableTiles) return toTileList(engine.reachableTiles);
  if (engine.moveTiles) return toTileList(engine.moveTiles);
  if (typeof engine.getReachableTiles === 'function' && unit) {
    return toTileList(engine.getReachableTiles(unit));
  }
  return [];
}

function getTargetableTiles(engine) {
  if (!engine) return [];
  if (engine.attackableTiles) return toTileList(engine.attackableTiles);
  if (engine.targetableTiles) return toTileList(engine.targetableTiles);
  if (engine.attackTiles) return toTileList(engine.attackTiles);
  if (typeof engine.getTargetableTiles === 'function') {
    return toTileList(engine.getTargetableTiles());
  }
  return [];
}

function getSkillDef(skillOrId) {
  if (!skillOrId) return null;
  if (typeof skillOrId === 'object') return skillOrId;
  return SKILLS?.[skillOrId] || null;
}

function getItemDef(itemOrId) {
  if (!itemOrId) return null;
  if (typeof itemOrId === 'object') return itemOrId;
  return ITEMS?.[itemOrId] || null;
}

function callEngine(engine, names, ...args) {
  if (!engine) return undefined;
  for (const name of names) {
    if (typeof engine[name] === 'function') {
      return engine[name](...args);
    }
  }
  return undefined;
}

function computeFallbackAoe(shape, targetCol, targetRow, activeUnit, units) {
  if (!inGridBounds(targetCol, targetRow)) return [];
  if (shape === 'all_enemies') {
    return units.filter((u) => isUnitAlive(u) && !isHeroUnit(u)).map((u) => ({ col: u.col, row: u.row }));
  }
  if (shape === 'all_allies') {
    return units.filter((u) => isUnitAlive(u) && isHeroUnit(u)).map((u) => ({ col: u.col, row: u.row }));
  }
  if (shape === 'self' && activeUnit) {
    return [{ col: activeUnit.col, row: activeUnit.row }];
  }
  if (shape === 'cross') {
    const offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    return offsets
      .map(([dx, dy]) => ({ col: targetCol + dx, row: targetRow + dy }))
      .filter((t) => inGridBounds(t.col, t.row));
  }
  if (shape === 'square3x3') {
    const list = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const c = targetCol + dc;
        const r = targetRow + dr;
        if (inGridBounds(c, r)) list.push({ col: c, row: r });
      }
    }
    return list;
  }
  if (shape === 'line4' && activeUnit) {
    const dx = targetCol - activeUnit.col;
    const dy = targetRow - activeUnit.row;
    const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) || 1 : 0;
    const stepY = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
    const list = [];
    for (let i = 1; i <= 4; i += 1) {
      const c = activeUnit.col + stepX * i;
      const r = activeUnit.row + stepY * i;
      if (inGridBounds(c, r)) list.push({ col: c, row: r });
    }
    return list;
  }
  return [{ col: targetCol, row: targetRow }];
}

function computeFlankPreview(attacker, target, engine) {
  if (!attacker || !target) return { label: '정면', mult: 1.0, critBonus: 0, code: 'FRONT' };
  if (engine && typeof engine.getFlankInfo === 'function') {
    const info = engine.getFlankInfo(attacker, target);
    if (info) {
      const mult = info.multiplier ?? info.mult ?? 1.0;
      const code = info.direction || info.type || (mult >= 1.25 ? 'BACK' : mult >= 1.1 ? 'SIDE' : 'FRONT');
      return {
        code,
        mult,
        critBonus: info.critBonus ?? (code === 'BACK' ? 0.25 : code === 'SIDE' ? 0.1 : 0),
        label: code === 'BACK' ? '배후 1.30x' : code === 'SIDE' ? '측면 1.15x' : '정면 1.00x',
      };
    }
  }
  const facing = target.facing || target.dir || 'left';
  const fVec = DIR_VECTORS[facing] || { dx: -1, dy: 0 };
  const vx = attacker.col - target.col;
  const vy = attacker.row - target.row;
  const dot = vx * fVec.dx + vy * fVec.dy;
  if (dot < 0 && Math.abs(vx * fVec.dx) >= Math.abs(vy * fVec.dx) && Math.abs(vy * fVec.dy) >= Math.abs(vx * fVec.dy)) {
    return { code: 'BACK', mult: 1.3, critBonus: 0.25, label: '배후 1.30x' };
  }
  // Standard directional dot test
  const len = Math.hypot(vx, vy) || 1;
  const cos = dot / len;
  if (cos <= -0.5) {
    return { code: 'BACK', mult: 1.3, critBonus: 0.25, label: '배후 1.30x' };
  }
  if (cos < 0.5) {
    return { code: 'SIDE', mult: 1.15, critBonus: 0.1, label: '측면 1.15x' };
  }
  return { code: 'FRONT', mult: 1.0, critBonus: 0, label: '정면 1.00x' };
}

class BattleUI {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.buttons = new ButtonRegistry();
    this.commandIndex = 0;
    this.subMenu = null; // null | 'skill' | 'magic' | 'item'
    this.subIndex = 0;
    this.defeatIndex = 0;
    this.cursorCol = 0;
    this.cursorRow = 0;
    this.hoverCol = null;
    this.hoverRow = null;
    this._touchPreviewCol = null;
    this._touchPreviewRow = null;
    this._lastMouseX = -1;
    this._lastMouseY = -1;
    this.previewTiles = [];
    this.lastPhase = null;
    this.lastActiveUnitId = null;
    this.elapsed = 0;
    this._lastInputIsTouch = false;
  }

  setSoundEngine(soundEngine) {
    this.soundEngine = soundEngine;
  }

  _playSfx(id) {
    if (this.soundEngine && typeof this.soundEngine.playSfx === 'function') {
      this.soundEngine.playSfx(id);
    }
  }

  getHoverState() {
    return {
      col: this.hoverCol !== null ? this.hoverCol : this.cursorCol,
      row: this.hoverRow !== null ? this.hoverRow : this.cursorRow,
      previewTiles: this.previewTiles,
    };
  }

  _screenToGrid(mx, my) {
    if (typeof mx !== 'number' || typeof my !== 'number') return null;
    const vx = mx / PIXEL_SCALE;
    const vy = my / PIXEL_SCALE;
    const col = Math.floor((vx - BATTLE_ORIGIN_X) / BATTLE_CELL_W);
    const row = Math.floor((vy - BATTLE_ORIGIN_Y) / BATTLE_CELL_H);
    if (!inGridBounds(col, row)) return null;
    return { col, row };
  }

  _getUnitSkills(unit, kind) {
    if (!unit) return [];
    const rawList = Array.isArray(unit.skills) ? unit.skills : [];
    const result = [];
    for (const entry of rawList) {
      const def = getSkillDef(entry);
      if (!def) continue;
      if (def.id === unit.sCraftId || def.isSCraft || def.category === 'scraft') continue;
      const isMagic = def.category === 'magic' || def.type === 'magic' || ((def.mpCost || 0) > 0 && !(def.cpCost > 0));
      if (kind === 'magic' && isMagic) result.push(def);
      if (kind === 'skill' && !isMagic) result.push(def);
    }
    return result;
  }

  _getBattleItems(engine) {
    const inv = engine?.gameState?.inventory || engine?.inventory || engine?.partyInventory || {};
    const list = [];
    for (const [itemId, qty] of Object.entries(inv)) {
      if (!qty || qty <= 0) continue;
      const def = getItemDef(itemId);
      if (!def) continue;
      const isConsumable =
        def.category === 'consumable' ||
        def.type === 'consumable' ||
        (def.usableInBattle !== false && (def.effect || def.healHp || def.healMp || def.revive));
      if (isConsumable) {
        list.push({ ...def, id: def.id || itemId, qty });
      }
    }
    return list;
  }

  _canUseCommand(engine, activeUnit, cmdId) {
    if (!activeUnit) return false;
    const moved = Boolean(activeUnit.hasMoved ?? activeUnit.moved);
    const acted = Boolean(activeUnit.hasActed ?? activeUnit.acted);
    if (cmdId === 'move') return !moved;
    if (cmdId === 'attack' || cmdId === 'defend') return !acted;
    if (cmdId === 'skill') return !acted && this._getUnitSkills(activeUnit, 'skill').length > 0;
    if (cmdId === 'magic') return !acted && this._getUnitSkills(activeUnit, 'magic').length > 0;
    if (cmdId === 'scraft') {
      const sCraft = getSkillDef(activeUnit.sCraftId);
      const needCp = sCraft?.cpCost ?? 100;
      return !acted && Boolean(sCraft) && (activeUnit.cp ?? 0) >= needCp;
    }
    if (cmdId === 'item') return !acted && this._getBattleItems(engine).length > 0;
    return false;
  }

  _canPaySkill(unit, skill) {
    if (!unit || !skill) return false;
    if ((skill.mpCost || 0) > (unit.mp ?? 0)) return false;
    if ((skill.cpCost || 0) > (unit.cp ?? 0)) return false;
    return true;
  }

  _syncCursorFromEngine(engine, fallbackToTarget = false) {
    if (!engine) return;
    if (typeof engine.cursorCol === 'number' && typeof engine.cursorRow === 'number') {
      this.cursorCol = engine.cursorCol;
      this.cursorRow = engine.cursorRow;
      this.hoverCol = this.cursorCol;
      this.hoverRow = this.cursorRow;
      return;
    }
    if (fallbackToTarget) {
      const targets = getTargetableTiles(engine);
      if (targets.length > 0) {
        const units = engine.units || [];
        const occupied = targets.find((t) =>
          units.some((u) => isUnitAlive(u) && u.col === t.col && u.row === t.row),
        );
        const pick = occupied || targets[0];
        this.cursorCol = pick.col;
        this.cursorRow = pick.row;
        this.hoverCol = this.cursorCol;
        this.hoverRow = this.cursorRow;
      }
    }
  }

  _triggerCommand(engine, activeUnit, cmdId) {
    if (!this._canUseCommand(engine, activeUnit, cmdId)) {
      this._playSfx('cancel');
      return;
    }
    this._playSfx('confirm');
    if (cmdId === 'move') {
      this.subMenu = null;
      callEngine(engine, ['beginMoveSelect', 'startMoveSelect', 'selectCommand'], 'move');
      return;
    }
    if (cmdId === 'attack') {
      this.subMenu = null;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect('attack');
      } else {
        callEngine(engine, ['beginAttackSelect', 'startAttackSelect', 'selectCommand'], 'attack');
      }
      this._syncCursorFromEngine(engine, true);
      return;
    }
    if (cmdId === 'skill' || cmdId === 'magic' || cmdId === 'item') {
      this.subMenu = this.subMenu === cmdId ? null : cmdId;
      this.subIndex = 0;
      return;
    }
    if (cmdId === 'scraft') {
      this.subMenu = null;
      const sCraftId = activeUnit.sCraftId;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect('scraft', sCraftId);
      } else {
        const called = callEngine(engine, ['beginSCraftSelect', 'beginSkillSelect', 'selectSCraft', 'selectCommand'], sCraftId, 'scraft');
        if (called === undefined && typeof engine.selectCommand === 'function') {
          engine.selectCommand('scraft', sCraftId);
        }
      }
      this._syncCursorFromEngine(engine, true);
      return;
    }
    if (cmdId === 'defend') {
      this.subMenu = null;
      callEngine(engine, ['executeDefend', 'defend', 'selectCommand'], 'defend');
    }
  }

  _triggerSubEntry(engine, activeUnit, entry) {
    if (!entry) return;
    if (this.subMenu === 'skill' || this.subMenu === 'magic') {
      if (!this._canPaySkill(activeUnit, entry)) {
        this._playSfx('cancel');
        return;
      }
      this._playSfx('confirm');
      const kind = this.subMenu === 'magic' ? 'magic' : 'craft';
      this.subMenu = null;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect(kind, entry.id);
      } else {
        callEngine(engine, ['beginSkillSelect', 'selectSkill', 'selectCommand'], entry.id);
      }
      this._syncCursorFromEngine(engine, true);
      return;
    }
    if (this.subMenu === 'item') {
      this._playSfx('confirm');
      this.subMenu = null;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect('item', entry.id);
      } else {
        callEngine(engine, ['beginItemSelect', 'selectItem', 'selectCommand'], entry.id);
      }
      this._syncCursorFromEngine(engine, true);
    }
  }

  _updatePreviewTiles(engine) {
    const phase = engine?.phase;
    const activeUnit = getActiveUnit(engine);
    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;

    if (phase === 'MOVE_SELECT') {
      const reachable = getReachableTiles(engine, activeUnit);
      this.previewTiles = hasTile(reachable, col, row) ? [{ col, row }] : [];
      return;
    }

    if (phase === 'TARGET_SELECT') {
      const targetables = getTargetableTiles(engine);
      if (targetables.length > 0 && !hasTile(targetables, col, row)) {
        this.previewTiles = [];
        return;
      }
      if (engine && typeof engine.getAoEPreview === 'function') {
        const res = engine.getAoEPreview(col, row);
        if (Array.isArray(res)) {
          this.previewTiles = toTileList(res);
          return;
        }
      }
      if (engine && typeof engine.getAoeTiles === 'function') {
        const res = engine.getAoeTiles(col, row);
        if (Array.isArray(res)) {
          this.previewTiles = toTileList(res);
          return;
        }
      }
      const pending = engine.pendingAction || engine.selectedAction || {};
      const skill = getSkillDef(pending.skillId || pending.skill || pending.id);
      const shape = skill?.shape || skill?.aoeShape || skill?.aoe || pending.aoeShape || 'single';
      this.previewTiles = computeFallbackAoe(shape, col, row, activeUnit, engine?.units || []);
      return;
    }

    this.previewTiles = [];
  }

  _syncButtons(engine, callbacks) {
    this.buttons.clear();
    if (!engine) return;
    const phase = engine.phase;
    const activeUnit = getActiveUnit(engine);

    // Top-right AUTO [Q] & Battle Speed [E] tactical controls (available in all live battle phases)
    if (phase !== 'VICTORY' && phase !== 'DEFEAT') {
      this.buttons.register({
        id: 'battle_toggle_auto',
        x: 734,
        y: 18,
        w: 66,
        h: 50,
        data: { type: 'toggle_auto' },
        onClick: () => {
          this._playSfx('confirm');
          if (typeof engine.toggleAutoBattle === 'function') {
            engine.toggleAutoBattle();
          } else {
            engine.autoBattle = !engine.autoBattle;
          }
        },
      });
      this.buttons.register({
        id: 'battle_toggle_speed',
        x: 804,
        y: 18,
        w: 64,
        h: 50,
        data: { type: 'toggle_speed' },
        onClick: () => {
          this._playSfx('cursor');
          if (typeof engine.toggleBattleSpeed === 'function') {
            engine.toggleBattleSpeed();
          } else {
            engine.battleSpeed = engine.battleSpeed === 2 ? 1 : 2;
          }
        },
      });
    }

    if (phase === 'PLAYER_COMMAND' && activeUnit && isHeroUnit(activeUnit)) {
      const menuX = 16;
      const menuY = 152;
      const btnW = 180;
      const btnH = 40;
      const gap = 6;
      COMMAND_DEFS.forEach((cmd, idx) => {
        const enabled = this._canUseCommand(engine, activeUnit, cmd.id);
        this.buttons.register({
          id: `battle_cmd_${cmd.id}`,
          x: menuX + 12,
          y: menuY + 46 + idx * (btnH + gap),
          w: btnW,
          h: btnH,
          disabled: !enabled,
          data: { type: 'cmd', idx, cmdId: cmd.id },
          onClick: () => {
            if (engine.autoBattle) engine.setAutoBattle?.(false);
            this.commandIndex = idx;
            this._triggerCommand(engine, activeUnit, cmd.id);
          },
        });
      });

      if (this.subMenu) {
        const entries =
          this.subMenu === 'item'
            ? this._getBattleItems(engine)
            : this._getUnitSkills(activeUnit, this.subMenu);
        const subX = 224;
        const subY = 152;
        const itemW = 336;
        const itemH = 42;
        const maxRows = 6;
        entries.slice(0, maxRows).forEach((entry, idx) => {
          const affordable = this.subMenu === 'item' ? entry.qty > 0 : this._canPaySkill(activeUnit, entry);
          this.buttons.register({
            id: `battle_sub_${idx}`,
            x: subX + 14,
            y: subY + 46 + idx * (itemH + 6),
            w: itemW,
            h: itemH,
            disabled: !affordable,
            data: { type: 'sub', idx, entry },
            onClick: () => {
              this.subIndex = idx;
              this._triggerSubEntry(engine, activeUnit, entry);
            },
          });
        });
      }
    }

    if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
      this.buttons.register({
        id: 'battle_submode_cancel',
        x: 750,
        y: 92,
        w: 116,
        h: 36,
        data: { type: 'cancel_submode' },
        onClick: () => {
          this._playSfx('cancel');
          callEngine(engine, ['cancelSubPhase', 'cancelSelection', 'cancelSubMode', 'cancelCommand']);
        },
      });
    }

    if (phase === 'VICTORY') {
      this.buttons.register({
        id: 'battle_victory_ok',
        x: 510,
        y: 536,
        w: 260,
        h: 46,
        data: { type: 'victory_ok' },
        onClick: () => {
          this._playSfx('confirm');
          if (callbacks?.onVictoryConfirm) {
            callbacks.onVictoryConfirm(engine.victorySummary || engine.rewards || engine.victoryData);
          } else {
            callEngine(engine, ['confirmVictory']);
          }
        },
      });
    }

    if (phase === 'DEFEAT') {
      this.buttons.register({
        id: 'battle_defeat_retry',
        x: 416,
        y: 422,
        w: 214,
        h: 48,
        data: { type: 'defeat', idx: 0 },
        onClick: () => {
          this._playSfx('confirm');
          if (callbacks?.onRetry) {
            callbacks.onRetry();
          } else {
            callEngine(engine, ['retryBattle', 'retry']);
          }
        },
      });
      this.buttons.register({
        id: 'battle_defeat_title',
        x: 650,
        y: 422,
        w: 214,
        h: 48,
        data: { type: 'defeat', idx: 1 },
        onClick: () => {
          this._playSfx('cancel');
          callbacks?.onTitle?.();
        },
      });
    }
  }

  update(dt, input, battleEngine, callbacks = {}) {
    this.elapsed += dt || 0;
    if (!battleEngine) return;

    const phase = battleEngine.phase;
    const activeUnit = getActiveUnit(battleEngine);

    if (phase !== this.lastPhase || (activeUnit && activeUnit.id !== this.lastActiveUnitId)) {
      this._touchPreviewCol = null;
      this._touchPreviewRow = null;
      if (phase === 'PLAYER_COMMAND') {
        this.subMenu = null;
        this.subIndex = 0;
        if (activeUnit) {
          this.cursorCol = activeUnit.col ?? 0;
          this.cursorRow = activeUnit.row ?? 0;
          if (!this._canUseCommand(battleEngine, activeUnit, COMMAND_DEFS[this.commandIndex]?.id)) {
            const firstOk = COMMAND_DEFS.findIndex((c) => this._canUseCommand(battleEngine, activeUnit, c.id));
            this.commandIndex = firstOk >= 0 ? firstOk : 1;
          }
        }
      } else if (phase === 'MOVE_SELECT') {
        this.subMenu = null;
        if (activeUnit) {
          this.cursorCol = activeUnit.col ?? 0;
          this.cursorRow = activeUnit.row ?? 0;
        }
      } else if (phase === 'TARGET_SELECT') {
        this.subMenu = null;
        const targets = getTargetableTiles(battleEngine);
        if (targets.length > 0) {
          // Prefer snapping to an enemy/unit tile if any targetable tile has a unit
          const units = battleEngine.units || [];
          const occupied = targets.find((t) =>
            units.some((u) => isUnitAlive(u) && u.col === t.col && u.row === t.row),
          );
          const pick = occupied || targets[0];
          this.cursorCol = pick.col;
          this.cursorRow = pick.row;
        }
      }
      this.lastPhase = phase;
      this.lastActiveUnitId = activeUnit?.id || null;
    }

    this._syncButtons(battleEngine, callbacks);

    if (input) {
      this._lastInputIsTouch = Boolean(input.mouse?.isTouch);
      battleEngine.setFastForward?.(Boolean(input.isSprintHeld?.()));

      if (phase !== 'VICTORY' && phase !== 'DEFEAT') {
        if (input.wasPressed?.('KeyQ')) {
          this._playSfx('confirm');
          battleEngine.toggleAutoBattle?.();
        }
        if (input.wasPressed?.('KeyE')) {
          this._playSfx('cursor');
          battleEngine.toggleBattleSpeed?.();
        }
      }

      const mx = input.mouse?.x ?? -1;
      const my = input.mouse?.y ?? -1;

      if (input.mouse?.inside) {
        const mouseMoved = mx !== this._lastMouseX || my !== this._lastMouseY || input.mouse?.justClicked;
        this._lastMouseX = mx;
        this._lastMouseY = my;
        if (mouseMoved) {
          const gridCell = this._screenToGrid(mx, my);
          if (gridCell) {
            this.hoverCol = gridCell.col;
            this.hoverRow = gridCell.row;
            this.cursorCol = gridCell.col;
            this.cursorRow = gridCell.row;
            if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
              battleEngine.updateCursor?.(gridCell.col, gridCell.row);
            }
          } else {
            this.hoverCol = null;
            this.hoverRow = null;
          }
        }

        const hit = this.buttons.hitTest(mx, my, false);
        if (hit?.data?.type === 'cmd') {
          this.commandIndex = hit.data.idx;
        } else if (hit?.data?.type === 'sub') {
          this.subIndex = hit.data.idx;
        } else if (hit?.data?.type === 'defeat') {
          this.defeatIndex = hit.data.idx;
        }
      }

      // Mouse right click cancels subMenu or sub-mode
      if (input.mouse?.justRightClicked) {
        if (this.subMenu) {
          this._playSfx('cancel');
          this.subMenu = null;
          this._updatePreviewTiles(battleEngine);
          return;
        }
        if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
          this._playSfx('cancel');
          callEngine(battleEngine, ['cancelSubPhase', 'cancelSelection', 'cancelSubMode', 'cancelCommand']);
          this._updatePreviewTiles(battleEngine);
          return;
        }
      }

      // Mouse left click
      if (input.mouse?.justClicked) {
        const clickedBtn = this.buttons.clickAt(mx, my);
        if (clickedBtn) {
          this._updatePreviewTiles(battleEngine);
          return;
        }

        const gridCell = this._screenToGrid(mx, my);
        if (gridCell) {
          const isTouch = Boolean(input.mouse?.isTouch);
          const alreadyPreviewed =
            isTouch &&
            this._touchPreviewCol === gridCell.col &&
            this._touchPreviewRow === gridCell.row;

          this.cursorCol = gridCell.col;
          this.cursorRow = gridCell.row;
          if (phase === 'MOVE_SELECT') {
            const reachable = getReachableTiles(battleEngine, activeUnit);
            if (hasTile(reachable, gridCell.col, gridCell.row)) {
              if (isTouch && !alreadyPreviewed) {
                this._touchPreviewCol = gridCell.col;
                this._touchPreviewRow = gridCell.row;
                this._playSfx('cursor');
              } else {
                this._touchPreviewCol = null;
                this._touchPreviewRow = null;
                this._playSfx('step');
                callEngine(battleEngine, ['confirmMove', 'moveActiveUnit', 'executeMove'], gridCell.col, gridCell.row);
              }
            } else {
              this._playSfx('cancel');
            }
          } else if (phase === 'TARGET_SELECT') {
            const targets = getTargetableTiles(battleEngine);
            if (targets.length === 0 || hasTile(targets, gridCell.col, gridCell.row)) {
              if (isTouch && !alreadyPreviewed) {
                this._touchPreviewCol = gridCell.col;
                this._touchPreviewRow = gridCell.row;
                this._playSfx('cursor');
              } else {
                this._touchPreviewCol = null;
                this._touchPreviewRow = null;
                callEngine(battleEngine, ['confirmTarget', 'executeAction', 'confirmAction'], gridCell.col, gridCell.row);
              }
            } else {
              this._playSfx('cancel');
            }
          } else if (phase === 'PLAYER_COMMAND' && !this.subMenu && activeUnit && isHeroUnit(activeUnit)) {
            if (battleEngine.autoBattle) battleEngine.setAutoBattle?.(false);
            const units = battleEngine.units || [];
            const clickedEnemy = units.find(
              (u) => isUnitAlive(u) && !isHeroUnit(u) && u.col === gridCell.col && u.row === gridCell.row
            );
            const reachable = !activeUnit.hasMoved ? getReachableTiles(battleEngine, activeUnit) : [];
            if (
              !activeUnit.hasMoved &&
              hasTile(reachable, gridCell.col, gridCell.row) &&
              (gridCell.col !== activeUnit.col || gridCell.row !== activeUnit.row)
            ) {
              if (isTouch && !alreadyPreviewed) {
                this._touchPreviewCol = gridCell.col;
                this._touchPreviewRow = gridCell.row;
                battleEngine.beginMoveSelect?.();
                battleEngine.updateCursor?.(gridCell.col, gridCell.row);
                this._playSfx('cursor');
              } else {
                this._touchPreviewCol = null;
                this._touchPreviewRow = null;
                this._playSfx('step');
                callEngine(battleEngine, ['confirmMove', 'moveActiveUnit', 'executeMove'], gridCell.col, gridCell.row);
              }
            } else if (clickedEnemy && !activeUnit.hasActed) {
              if (typeof battleEngine.beginTargetSelect === 'function' && battleEngine.beginTargetSelect('attack')) {
                battleEngine.updateCursor?.(gridCell.col, gridCell.row);
                this.cursorCol = gridCell.col;
                this.cursorRow = gridCell.row;
                this._playSfx('cursor');
              }
            }
          }
        }
        this._updatePreviewTiles(battleEngine);
        return;
      }

      // Keyboard handling per phase
      if (phase === 'VICTORY') {
        if (input.isConfirmPressed?.() || input.isCancelPressed?.()) {
          this._playSfx('confirm');
          if (callbacks?.onVictoryConfirm) {
            callbacks.onVictoryConfirm(battleEngine.victorySummary || battleEngine.rewards || battleEngine.victoryData);
          } else {
            callEngine(battleEngine, ['confirmVictory']);
          }
        }
      } else if (phase === 'DEFEAT') {
        const dir = input.getDirPressed?.();
        if (dir === 'left' || dir === 'right' || dir === 'up' || dir === 'down') {
          this.defeatIndex = this.defeatIndex === 0 ? 1 : 0;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          this._playSfx('confirm');
          if (this.defeatIndex === 0) {
            if (callbacks?.onRetry) callbacks.onRetry();
            else callEngine(battleEngine, ['retryBattle', 'retry']);
          } else {
            callbacks?.onTitle?.();
          }
        }
      } else if (phase === 'PLAYER_COMMAND' && activeUnit && isHeroUnit(activeUnit)) {
        const dir = input.getDirPressed?.();
        if (this.subMenu) {
          const entries =
            this.subMenu === 'item'
              ? this._getBattleItems(battleEngine)
              : this._getUnitSkills(activeUnit, this.subMenu);
          if (entries.length > 0) {
            if (dir === 'up') {
              this.subIndex = (this.subIndex - 1 + entries.length) % entries.length;
              this._playSfx('cursor');
            } else if (dir === 'down') {
              this.subIndex = (this.subIndex + 1) % entries.length;
              this._playSfx('cursor');
            }
          }
          if (input.isConfirmPressed?.() && entries[this.subIndex]) {
            this._triggerSubEntry(battleEngine, activeUnit, entries[this.subIndex]);
          } else if (input.isCancelPressed?.() || dir === 'left') {
            this._playSfx('cancel');
            this.subMenu = null;
          }
        } else {
          if (dir === 'up') {
            this.commandIndex = (this.commandIndex - 1 + COMMAND_DEFS.length) % COMMAND_DEFS.length;
            this._playSfx('cursor');
          } else if (dir === 'down') {
            this.commandIndex = (this.commandIndex + 1) % COMMAND_DEFS.length;
            this._playSfx('cursor');
          } else if (input.isConfirmPressed?.()) {
            this._triggerCommand(battleEngine, activeUnit, COMMAND_DEFS[this.commandIndex].id);
          }
        }
      } else if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
        const dir = input.getDirPressed?.();
        if (dir) {
          const vec = DIR_VECTORS[dir];
          const nc = Math.max(0, Math.min(BATTLE_COLS - 1, this.cursorCol + vec.dx));
          const nr = Math.max(0, Math.min(BATTLE_ROWS - 1, this.cursorRow + vec.dy));
          if (nc !== this.cursorCol || nr !== this.cursorRow) {
            this.cursorCol = nc;
            this.cursorRow = nr;
            this.hoverCol = nc;
            this.hoverRow = nr;
            battleEngine.updateCursor?.(nc, nr);
            this._playSfx('cursor');
          }
        } else if (input.isConfirmPressed?.()) {
          if (phase === 'MOVE_SELECT') {
            const reachable = getReachableTiles(battleEngine, activeUnit);
            if (hasTile(reachable, this.cursorCol, this.cursorRow)) {
              this._playSfx('step');
              callEngine(battleEngine, ['confirmMove', 'moveActiveUnit', 'executeMove'], this.cursorCol, this.cursorRow);
            } else {
              this._playSfx('cancel');
            }
          } else {
            const targets = getTargetableTiles(battleEngine);
            if (targets.length === 0 || hasTile(targets, this.cursorCol, this.cursorRow)) {
              callEngine(battleEngine, ['confirmTarget', 'executeAction', 'confirmAction'], this.cursorCol, this.cursorRow);
            } else {
              this._playSfx('cancel');
            }
          }
        } else if (input.isCancelPressed?.()) {
          this._playSfx('cancel');
          callEngine(battleEngine, ['cancelSubPhase', 'cancelSelection', 'cancelSubMode', 'cancelCommand']);
        }
      }
    }

    this._updatePreviewTiles(battleEngine);
  }

  _getPreviewCtbWeight(battleEngine) {
    const activeUnit = getActiveUnit(battleEngine);
    if (!activeUnit || !isHeroUnit(activeUnit)) return null;
    const phase = battleEngine.phase;
    const getW = (type, id = null) =>
      typeof battleEngine.getActionCtbWeight === 'function'
        ? battleEngine.getActionCtbWeight(type, id)
        : (type === 'defend' || type === 'scraft' ? 70 : type === 'item' ? 85 : type === 'magic' ? 120 : 100);

    if (phase === 'TARGET_SELECT' && battleEngine.pendingAction) {
      return getW(battleEngine.pendingAction.actionType, battleEngine.pendingAction.id);
    }
    if (phase === 'PLAYER_COMMAND') {
      if (this.subMenu === 'item') return getW('item');
      if (this.subMenu === 'skill' || this.subMenu === 'magic') {
        const list = this._getUnitSkills(activeUnit, this.subMenu);
        const entry = list[this.subIndex];
        return entry ? getW(this.subMenu, entry.id) : null;
      }
      const cmd = COMMAND_DEFS[this.commandIndex]?.id;
      if (!cmd || cmd === 'move') return null;
      if (cmd === 'scraft') return getW('scraft', activeUnit.sCraftId);
      if (cmd === 'skill') {
        const first = this._getUnitSkills(activeUnit, 'skill')[0];
        return first ? getW('skill', first.id) : 108;
      }
      if (cmd === 'magic') {
        const first = this._getUnitSkills(activeUnit, 'magic')[0];
        return first ? getW('magic', first.id) : 120;
      }
      return getW(cmd);
    }
    return null;
  }

  _renderTurnOrderBar(ctx, battleEngine, renderer) {
    drawWindow(ctx, 16, 10, 862, 66, { alpha: 0.94, cornerOrnaments: false });

    ctx.font = `bold 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const previewWeight = this._getPreviewCtbWeight(battleEngine);
    drawTextShadow(ctx, 'CTB 순번', 28, 34, THEME_COLORS.textGold);
    if (previewWeight !== null) {
      const wLabel = previewWeight <= 75 ? '고속' : previewWeight >= 115 ? '영창' : '표준';
      ctx.font = `11px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `지연 ${previewWeight}(${wLabel})`, 28, 53, previewWeight <= 75 ? THEME_COLORS.positive : THEME_COLORS.textMuted);
    }

    let queue = [];
    let nextSelfIndex = -1;
    if (previewWeight !== null && typeof battleEngine.previewTurnQueue === 'function') {
      const sim = battleEngine.previewTurnQueue(7, previewWeight);
      queue = Array.isArray(sim?.queue) ? sim.queue.slice(0, 7) : [];
      nextSelfIndex = typeof sim?.nextSelfIndex === 'number' ? sim.nextSelfIndex : -1;
    } else {
      const rawQueue = typeof battleEngine.getTurnQueue === 'function'
        ? battleEngine.getTurnQueue(7)
        : typeof battleEngine.getTurnOrder === 'function'
          ? battleEngine.getTurnOrder(7)
          : (battleEngine.turnOrder || []);
      queue = Array.isArray(rawQueue) ? rawQueue.slice(0, 7) : [];
    }

    const startX = 104;
    const slotW = 86;
    const gap = 4;

    queue.forEach((entry, idx) => {
      const unit = entry?.unit || entry;
      if (!unit) return;
      const sx = startX + idx * (slotW + gap);
      const sy = 18;
      const sh = 50;
      const hero = isHeroUnit(unit);
      const isNow = idx === 0;
      const isPredictedNext = idx > 0 && idx === nextSelfIndex;

      ctx.fillStyle = isPredictedNext
        ? '#3f3414'
        : hero
          ? (isNow ? '#5a2c18' : '#2a1912')
          : (isNow ? '#731826' : '#3d1018');
      ctx.fillRect(sx, sy, slotW, sh);
      ctx.strokeStyle = isPredictedNext
        ? '#74f0a2'
        : isNow
          ? '#ffe394'
          : (hero ? '#b38844' : '#a83c4e');
      ctx.lineWidth = isNow || isPredictedNext ? 2 : 1;
      ctx.strokeRect(sx, sy, slotW, sh);

      const portrait = resolvePortrait(renderer, unit.portraitId || unit.id);
      drawPortraitBox(
        ctx,
        portrait,
        sx + 3,
        sy + 7,
        34,
        unit.name || '?',
        hero ? THEME_COLORS.goldBright : '#ff7b93',
      );

      ctx.font = `bold 12px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const shortName = String(unit.name || '').slice(0, 4);
      drawTextShadow(ctx, shortName, sx + 41, sy + 18, isNow ? '#fff6dc' : THEME_COLORS.textPrimary);

      ctx.font = `bold 10px ${FONT_FAMILY}`;
      const badge = isNow ? 'NOW' : isPredictedNext ? '▼다음턴' : (hero ? '아군' : '적');
      const badgeCol = isNow
        ? THEME_COLORS.goldHighlight
        : isPredictedNext
          ? THEME_COLORS.positive
          : THEME_COLORS.textMuted;
      drawTextShadow(ctx, badge, sx + 41, sy + 36, badgeCol);
    });

    // AUTO [Q] & Speed [E] Header Toggle Buttons
    const autoOn = Boolean(battleEngine.autoBattle);
    const spd = battleEngine.battleSpeed === 2 ? 2 : 1;
    drawBevelButton(ctx, 734, 18, 66, 50, autoOn ? 'AUTO' : '수동', {
      selected: autoOn,
      accent: autoOn ? '#1e5e3a' : null,
      fontSize: 13,
      subLabel: '[Q]',
      subColor: autoOn ? '#a6ffcb' : THEME_COLORS.textMuted,
    });
    drawBevelButton(ctx, 804, 18, 64, 50, spd === 2 ? '▶▶×2' : '▶×1', {
      selected: spd === 2,
      accent: spd === 2 ? '#784212' : null,
      fontSize: 13,
      subLabel: '[E]',
      subColor: spd === 2 ? '#ffe394' : THEME_COLORS.textMuted,
    });
  }

  _renderHoveredInfoCard(ctx, battleEngine) {
    const units = battleEngine.units || [];
    const activeUnit = getActiveUnit(battleEngine);
    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;
    const hoveredUnit = units.find((u) => isUnitAlive(u) && u.col === col && u.row === row);
    const target = hoveredUnit || activeUnit;

    drawWindow(ctx, 892, 10, 372, 132, { alpha: 0.93 });
    if (!target) return;

    const hero = isHeroUnit(target);
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawTextShadow(
      ctx,
      `${target.name || '유닛'}  Lv.${target.level || 1}`,
      908,
      20,
      hero ? THEME_COLORS.textGold : '#ff94a8',
    );

    ctx.font = `12px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    drawTextShadow(
      ctx,
      `ATK ${target.atk ?? 0} · DEF ${target.def ?? 0} · MAG ${target.mag ?? 0}`,
      1250,
      22,
      THEME_COLORS.textMuted,
    );

    // HP & MP bars
    const hpRatio = (target.hp ?? 0) / Math.max(1, target.maxHp ?? 1);
    drawBar(
      ctx,
      908,
      46,
      172,
      16,
      hpRatio,
      hpRatio < 0.3 ? THEME_COLORS.hpLow : THEME_COLORS.hpFill,
      '#120a08',
      `HP ${target.hp ?? 0}/${target.maxHp ?? 0}`,
    );

    const mpRatio = (target.mp ?? 0) / Math.max(1, target.maxMp ?? 1);
    drawBar(
      ctx,
      1088,
      46,
      160,
      16,
      mpRatio,
      THEME_COLORS.mpFill,
      '#120a08',
      `MP ${target.mp ?? 0}/${target.maxMp ?? 0}`,
    );

    // Flank & damage preview when hovering an enemy from active hero
    if (activeUnit && hoveredUnit && isHeroUnit(activeUnit) && !isHeroUnit(hoveredUnit)) {
      const flank = computeFlankPreview(activeUnit, hoveredUnit, battleEngine);
      const pending = battleEngine.pendingAction || battleEngine.selectedAction || {};
      const skill = getSkillDef(pending.skillId || pending.skill || (pending.actionType !== 'item' ? pending.id : null));
      const isMagic = skill && (skill.isMagic || skill.category === 'magic' || skill.type === 'magic');
      const elem = skill?.element || activeUnit.element || 'physical';
      const elemMult = getElementMultiplier(elem, hoveredUnit.weaknesses || [], hoveredUnit.resistances || []);
      const power = skill?.power ?? 1.0;

      const estDmg = isMagic
        ? calcMagicalDamage({
            mag: activeUnit.mag ?? 15,
            defMag: hoveredUnit.magDef ?? hoveredUnit.def ?? 10,
            power,
            elemMult,
          })
        : calcPhysicalDamage({
            atk: activeUnit.atk ?? 18,
            def: hoveredUnit.def ?? 10,
            power,
            flankMult: flank.mult,
            elemMult,
          });

      const flankColor = flank.code === 'BACK' ? THEME_COLORS.positive : flank.code === 'SIDE' ? '#70e0ff' : THEME_COLORS.textPrimary;
      ctx.font = `bold 14px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, `방향: ${flank.label}`, 908, 72, flankColor);

      const elemTag = elemMult > 1.0 ? '약점 1.5x!' : elemMult < 1.0 ? '내성 0.65x' : ELEMENT_LABELS[elem] || '물리';
      ctx.textAlign = 'right';
      drawTextShadow(
        ctx,
        `예상 피해 ~${estDmg} (${elemTag})`,
        1250,
        72,
        elemMult > 1 ? '#ffe875' : THEME_COLORS.textPrimary,
      );
    } else {
      ctx.font = `13px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      const statuses = Array.isArray(target.statuses) && target.statuses.length > 0
        ? `상태: ${target.statuses.map((s) => s.id || s).join(', ')}`
        : `이동 ${target.mov ?? 3} · 사거리 ${target.minRng ?? 1}~${target.rng ?? 1} · 위치 (${target.col ?? 0},${target.row ?? 0})`;
      drawTextShadow(ctx, statuses, 908, 73, THEME_COLORS.textMuted);
    }

    // Weaknesses / resistances line
    const weakList = Array.isArray(target.weaknesses) ? target.weaknesses : [];
    const lastLog = Array.isArray(battleEngine.battleLog) && battleEngine.battleLog.length > 0
      ? battleEngine.battleLog[battleEngine.battleLog.length - 1]
      : battleEngine.lastMessage;
    const weakText = weakList.length > 0
      ? `약점: ${weakList.map((w) => ELEMENT_LABELS[w] || w).join(', ')}`
      : (lastLog || '전술 포지셔닝으로 배후/측면을 노리세요');
    ctx.font = `12px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, weakText, 908, 102, THEME_COLORS.textGold);
  }

  _renderCommandMenu(ctx, battleEngine, renderer = null) {
    const activeUnit = getActiveUnit(battleEngine);
    if (!activeUnit || !isHeroUnit(activeUnit)) return;

    const menuX = 16;
    const menuY = 152;
    const menuW = 204;
    const menuH = 382;

    drawWindow(ctx, menuX, menuY, menuW, menuH, {
      alpha: 0.94,
      title: activeUnit.name || '행동 선택',
    });

    const btnW = 180;
    const btnH = 40;
    const gap = 6;

    COMMAND_DEFS.forEach((cmd, idx) => {
      const bx = menuX + 12;
      const by = menuY + 46 + idx * (btnH + gap);
      const enabled = this._canUseCommand(battleEngine, activeUnit, cmd.id);
      const isSCraftReady = cmd.id === 'scraft' && enabled;

      drawBevelButton(ctx, bx, by, btnW, btnH, cmd.label, {
        selected: !this.subMenu && idx === this.commandIndex,
        disabled: !enabled,
        accent: isSCraftReady ? '#944318' : null,
        align: 'left',
        fontSize: 17,
        subLabel: isSCraftReady ? 'READY!' : null,
        subColor: '#ffe97d',
      });
    });

    if (this.subMenu) {
      this._renderSubPanel(ctx, battleEngine, activeUnit, renderer);
    }
  }

  _renderSubPanel(ctx, battleEngine, activeUnit, renderer = null) {
    const subX = 224;
    const subY = 152;
    const subW = 364;
    const subH = 382;
    const title = this.subMenu === 'skill' ? '기술 (CP)' : this.subMenu === 'magic' ? '마법 (MP)' : '아이템';

    drawWindow(ctx, subX, subY, subW, subH, { alpha: 0.96, filigree: true, title });

    const entries =
      this.subMenu === 'item'
        ? this._getBattleItems(battleEngine)
        : this._getUnitSkills(activeUnit, this.subMenu);

    const itemW = 336;
    const itemH = 42;

    if (entries.length === 0) {
      ctx.font = `16px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '사용 가능한 항목이 없습니다.', subX + subW / 2, subY + 140, THEME_COLORS.textMuted);
      return;
    }

    entries.slice(0, 6).forEach((entry, idx) => {
      const bx = subX + 14;
      const by = subY + 46 + idx * (itemH + 6);
      const affordable = this.subMenu === 'item' ? entry.qty > 0 : this._canPaySkill(activeUnit, entry);
      const costText = this.subMenu === 'item'
        ? `×${entry.qty}`
        : (entry.mpCost ? `MP ${entry.mpCost}` : entry.cpCost ? `CP ${entry.cpCost}` : '');

      drawBevelButton(ctx, bx, by, itemW, itemH, entry.name || entry.id, {
        selected: idx === this.subIndex,
        disabled: !affordable,
        align: 'left',
        fontSize: 16,
        subLabel: costText,
        subColor: affordable ? THEME_COLORS.textGold : '#7a6858',
        ...(this.subMenu === 'item'
          ? {
              iconImg: typeof renderer?.getItemIconImage === 'function' ? renderer.getItemIconImage(entry.id) : null,
              showIconSlot: true,
              iconBorderColor: getItemAccentColor(entry),
            }
          : {}),
      });
    });

    // Description footer
    const focused = entries[this.subIndex];
    const desc = focused?.desc || focused?.description;
    if (desc) {
      ctx.font = `13px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lines = wrapKoreanText(ctx, desc, subW - 32);
      lines.slice(0, 2).forEach((line, i) => {
        drawTextShadow(ctx, line, subX + 16, subY + subH - 46 + i * 18, THEME_COLORS.textPrimary);
      });
    }
  }

  _renderSubModeBar(ctx, battleEngine) {
    const phase = battleEngine.phase;
    if (phase !== 'MOVE_SELECT' && phase !== 'TARGET_SELECT') return;

    drawWindow(ctx, 232, 82, 644, 56, { alpha: 0.94, cornerOrnaments: false });
    const pending = battleEngine.pendingAction || battleEngine.selectedAction || {};
    const skill = getSkillDef(pending.skillId || pending.skill || (pending.actionType !== 'item' ? pending.id : null));
    const item = getItemDef(pending.itemId || pending.item || (pending.actionType === 'item' ? pending.id : null));
    const confirmHint = this._lastInputIsTouch
      ? (this._touchPreviewCol !== null ? '같은 타일 다시 터치 / A 확정' : '터치로 미리보기 · A 확정')
      : '클릭 / Enter';
    const label = phase === 'MOVE_SELECT'
      ? `이동할 파란색 타일 선택 (${confirmHint})`
      : `대상 선택: ${skill?.name || item?.name || '기본 공격'} (${confirmHint})`;

    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, label, 250, 110, THEME_COLORS.textGold);

    drawBevelButton(ctx, 750, 92, 116, 36, '취소 (Esc)', {
      fontSize: 14,
      accent: '#631d25',
    });
  }

  _renderPartyStrip(ctx, battleEngine, renderer, time) {
    const units = battleEngine.units || [];
    const heroes = units.filter((u) => isHeroUnit(u));
    const activeUnit = getActiveUnit(battleEngine);

    const cardW = 302;
    const cardH = 92;
    const gap = 12;
    const startX = 18;
    const startY = 616;

    heroes.slice(0, 4).forEach((hero, idx) => {
      const cx = startX + idx * (cardW + gap);
      const isTurn = activeUnit && activeUnit.id === hero.id;
      const alive = isUnitAlive(hero);
      const cp = hero.cp ?? 0;
      const maxCp = hero.maxCp ?? 200;
      const sCraftReady = alive && cp >= 100;

      drawWindow(ctx, cx, startY, cardW, cardH, {
        alpha: alive ? 0.95 : 0.72,
        borderInner: isTurn ? '#fff0a6' : (sCraftReady ? '#ffcf4d' : THEME_COLORS.goldBright),
        cornerOrnaments: false,
      });

      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, cx + 10, startY + 11, 70, hero.name || '?', THEME_COLORS.goldBright);

      ctx.font = `bold 15px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(
        ctx,
        `${hero.name || '영웅'} Lv.${hero.level || 1}`,
        cx + 88,
        startY + 10,
        alive ? (isTurn ? '#fff6bd' : THEME_COLORS.textPrimary) : '#8f7d67',
      );

      // Glowing S-CRAFT & Overcharge badge
      if (sCraftReady) {
        const overBonus = Math.round(Math.max(0, cp - 100) / 2);
        const pillLabel = cp >= 200 ? 'MAX +50%!' : overBonus >= 5 ? `S-CRAFT +${overBonus}%` : 'S-CRAFT!';
        const pulse = 0.72 + 0.28 * Math.sin((time || 0) * 7);
        ctx.save();
        ctx.globalAlpha = pulse;
        drawBadgePill(ctx, cx + cardW - 104, startY + 7, 96, 20, pillLabel, {
          bgTop: cp >= 150 ? '#d45500' : '#c43b2b',
          bgBot: '#6b1410',
          borderColor: '#ffe778',
          textColor: '#fff5b8',
          fontSize: 11,
        });
        ctx.restore();
      }

      const barX = cx + 88;
      const barW = cardW - 100;
      const hpRatio = (hero.hp ?? 0) / Math.max(1, hero.maxHp ?? 1);
      drawBar(
        ctx,
        barX,
        startY + 32,
        barW,
        15,
        hpRatio,
        hpRatio < 0.3 ? THEME_COLORS.hpLow : THEME_COLORS.hpFill,
        '#120a08',
        `HP ${hero.hp ?? 0}/${hero.maxHp ?? 0}`,
      );

      const mpRatio = (hero.mp ?? 0) / Math.max(1, hero.maxMp ?? 1);
      drawBar(
        ctx,
        barX,
        startY + 51,
        barW,
        14,
        mpRatio,
        THEME_COLORS.mpFill,
        '#120a08',
        `MP ${hero.mp ?? 0}/${hero.maxMp ?? 0}`,
      );

      const cpRatio = Math.min(1, cp / Math.max(1, maxCp));
      drawBar(
        ctx,
        barX,
        startY + 69,
        barW,
        14,
        cpRatio,
        cp >= 150 ? '#ff7b3b' : sCraftReady ? THEME_COLORS.cpFull : THEME_COLORS.cpFill,
        '#120a08',
        `CP ${cp}/${maxCp}`,
      );
      if (maxCp > 100) {
        const tickX = barX + Math.round(barW * (100 / maxCp));
        ctx.fillStyle = sCraftReady ? '#ffffff' : 'rgba(255, 227, 148, 0.75)';
        ctx.fillRect(tickX, startY + 69, 2, 14);
      }
    });
  }

  _renderOnTileTacticalBadges(ctx, battleEngine) {
    if (!battleEngine || typeof battleEngine.estimateActionPreview !== 'function') return;
    const phase = battleEngine.phase;
    const activeUnit = getActiveUnit(battleEngine);
    if (!activeUnit || !isHeroUnit(activeUnit)) return;

    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;
    if (!inGridBounds(col, row)) return;

    let overrideAction = null;
    if (phase === 'TARGET_SELECT') {
      const targets = getTargetableTiles(battleEngine);
      if (targets.length > 0 && !hasTile(targets, col, row)) return;
    } else if (phase === 'PLAYER_COMMAND' && !this.subMenu) {
      const hoveredEnemy = (battleEngine.units || []).find(
        (u) => isUnitAlive(u) && !isHeroUnit(u) && u.col === col && u.row === row
      );
      if (!hoveredEnemy) return;
      overrideAction = { actionType: 'attack', id: null };
    } else {
      return;
    }

    const previews = battleEngine.estimateActionPreview(col, row, overrideAction) || [];
    if (previews.length === 0) return;

    ctx.save();
    for (const p of previews) {
      const tags = [];
      if (p.kind === 'heal') {
        tags.push(`+${p.amount}`);
      } else if (p.kind === 'damage') {
        tags.push(`≈${p.amount}`);
      } else {
        tags.push('지원');
      }
      if (p.flank === 'BACK') tags.push('배후×1.3');
      else if (p.flank === 'SIDE') tags.push('측면×1.15');
      if (p.elemRelation === 'weak') tags.push('약점!');
      else if (p.elemRelation === 'resist') tags.push('내성');
      if (p.hasCombo) tags.push('연계!');
      if (p.knockback) tags.push('밀치기');

      const badgeText = tags.join(' · ');
      ctx.font = `bold 12px ${FONT_FAMILY}`;
      const tw = Math.max(76, Math.min(220, (ctx.measureText?.(badgeText)?.width || badgeText.length * 8) + 20));
      const bh = 24;
      const cx = Math.round((BATTLE_ORIGIN_X + (p.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE);
      const by = Math.max(82, Math.round((BATTLE_ORIGIN_Y + p.row * BATTLE_CELL_H) * PIXEL_SCALE - 30));
      const bx = Math.max(12, Math.min(DISPLAY_WIDTH - tw - 12, Math.round(cx - tw * 0.5)));

      const borderCol = p.kind === 'heal'
        ? THEME_COLORS.positive
        : p.flank === 'BACK'
          ? '#6dffb3'
          : p.elemRelation === 'weak'
            ? '#ffe066'
            : p.flank === 'SIDE'
              ? '#70e4ff'
              : THEME_COLORS.goldBright;

      drawBadgePill(ctx, bx, by, tw, bh, badgeText, {
        bgTop: p.kind === 'heal' ? 'rgba(18, 68, 42, 0.94)' : 'rgba(38, 16, 20, 0.94)',
        bgBot: 'rgba(12, 7, 9, 0.96)',
        borderColor: borderCol,
        textColor: borderCol,
        fontSize: 12,
      });
    }
    ctx.restore();
  }

  _renderSCraftCutIn(ctx, cutIn, renderer, time) {
    if (!cutIn) return;
    const bannerY = 215;
    const bannerH = 250;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 16, 0.72)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Dramatic crimson-gold band
    if (typeof ctx.createLinearGradient === 'function') {
      const grad = ctx.createLinearGradient(0, bannerY, DISPLAY_WIDTH, bannerY + bannerH);
      if (grad && typeof grad.addColorStop === 'function') {
        grad.addColorStop(0, '#4f0c1e');
        grad.addColorStop(0.5, '#9e1c30');
        grad.addColorStop(1, '#260a1e');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = '#7a1628';
      }
    } else {
      ctx.fillStyle = '#7a1628';
    }
    ctx.fillRect(0, bannerY, DISPLAY_WIDTH, bannerH);

    // Animated speed lines
    const t = time || this.elapsed;
    ctx.fillStyle = 'rgba(255, 224, 128, 0.25)';
    for (let i = 0; i < 12; i += 1) {
      const ly = bannerY + 14 + i * 20;
      const offset = ((t * 950 + i * 190) % (DISPLAY_WIDTH + 300)) - 300;
      ctx.fillRect(offset, ly, 240, 2);
    }

    // Gold top & bottom trim
    ctx.fillStyle = THEME_COLORS.goldBright;
    ctx.fillRect(0, bannerY, DISPLAY_WIDTH, 4);
    ctx.fillRect(0, bannerY + bannerH - 4, DISPLAY_WIDTH, 4);

    const unit = cutIn.unit || {};
    const skill = getSkillDef(cutIn.skill || cutIn.skillId) || {};
    const portrait = resolvePortrait(renderer, cutIn.portraitId || unit.portraitId || unit.id);
    const heroName = cutIn.heroName || unit.name || '영웅';
    const title = cutIn.title || unit.title || 'S-CRAFT ACTIVATION';
    const skillName = cutIn.skillName || skill.name || '초필살기 발동!';

    drawPortraitBox(ctx, portrait, 130, bannerY + 25, 200, heroName, '#ffe885');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `★ S-CRAFT · ${heroName} (${title})`, 368, bannerY + 76, '#ffd875');

    ctx.font = `bold 52px ${FONT_FAMILY}`;
    drawTextShadow(ctx, skillName, 368, bannerY + 146, '#ffffff', 'rgba(30, 0, 10, 0.95)');

    ctx.font = `bold 18px ${FONT_FAMILY}`;
    drawTextShadow(ctx, skill.desc || skill.description || '잠재된 성흔의 힘이 폭발한다!', 372, bannerY + 206, '#ffe7c4');

    ctx.restore();
  }

  _renderVictoryModal(ctx, battleEngine, renderer) {
    const rewards = battleEngine.victorySummary || battleEngine.rewards || battleEngine.victoryData || {};
    const mx = 290;
    const my = 110;
    const mw = 700;
    const mh = 492;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.72)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, mx, my, mw, mh, { alpha: 0.97, filigree: true, title: '전투 승리 · VICTORY' });

    ctx.font = `bold 28px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, '전투에서 승리했습니다!', mx + mw / 2, my + 40, THEME_COLORS.goldHighlight);

    // XP and Gold summary box
    drawWindow(ctx, mx + 36, my + 88, mw - 72, 68, { alpha: 0.85, cornerOrnaments: false });
    ctx.font = `bold 21px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `획득 경험치: +${rewards.xpGained ?? rewards.xp ?? 0} XP`, mx + 64, my + 110, '#78e8ff');
    ctx.textAlign = 'right';
    drawTextShadow(ctx, `획득 골드: +${rewards.goldGained ?? rewards.gold ?? 0} G`, mx + mw - 64, my + 110, THEME_COLORS.goldHighlight);

    // Drops
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, '전리품', mx + 40, my + 172, THEME_COLORS.textGold);
    const drops = Array.isArray(rewards.drops) ? rewards.drops : [];
    if (drops.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '없음', mx + 48, my + 202, THEME_COLORS.textMuted);
    } else {
      ctx.font = `16px ${FONT_FAMILY}`;
      drops.slice(0, 4).forEach((d, idx) => {
        const itemId = typeof d === 'string' ? d : (d.itemId || d.id);
        const qty = typeof d === 'object' ? (d.qty ?? d.count ?? 1) : 1;
        const name = ITEMS?.[itemId]?.name || d.name || itemId;
        const iy = my + 198 + idx * 30;
        drawItemIconBox(
          ctx,
          typeof renderer?.getItemIconImage === 'function' ? renderer.getItemIconImage(itemId) : null,
          mx + 44,
          iy,
          26,
          { borderColor: getItemAccentColor(ITEMS?.[itemId]) },
        );
        ctx.font = `16px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawTextShadow(ctx, `${name} ×${qty}`, mx + 78, iy + 4, THEME_COLORS.textPrimary);
      });
    }

    // Level-ups
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '성장 & 레벨업', mx + 360, my + 172, THEME_COLORS.textGold);
    const levelUps = Array.isArray(rewards.levelUps) ? rewards.levelUps : [];
    if (levelUps.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '파티 전원 경험치 획득', mx + 368, my + 202, THEME_COLORS.textMuted);
    } else {
      levelUps.slice(0, 4).forEach((lu, idx) => {
        const ly = my + 202 + idx * 46;
        const portrait = resolvePortrait(renderer, lu.heroId || lu.portraitId);
        drawPortraitBox(ctx, portrait, mx + 364, ly, 38, lu.name || lu.heroId || '?', THEME_COLORS.positive);
        ctx.font = `bold 15px ${FONT_FAMILY}`;
        drawTextShadow(
          ctx,
          `${lu.name || lu.heroId}  Lv.${lu.fromLevel ?? '?'} → Lv.${lu.toLevel ?? lu.level ?? '?'}`,
          mx + 412,
          ly + 4,
          THEME_COLORS.positive,
        );
        const newSkills = lu.unlockedSkills || lu.learnedSkills;
        if (newSkills?.length) {
          const sNames = newSkills.map((sid) => SKILLS?.[sid]?.name || sid).join(', ');
          ctx.font = `13px ${FONT_FAMILY}`;
          drawTextShadow(ctx, `습득: ${sNames}`, mx + 412, ly + 23, '#ffe794');
        }
      });
    }

    drawBevelButton(ctx, 510, 536, 260, 46, '확인 (Enter / 클릭)', {
      selected: true,
      hovered: true,
      fontSize: 18,
    });
    ctx.restore();
  }

  _renderDefeatModal(ctx) {
    const mx = 370;
    const my = 200;
    const mw = 540;
    const mh = 296;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 4, 8, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, mx, my, mw, mh, {
      alpha: 0.97,
      filigree: true,
      bgTop: '#2c1218',
      bgBot: '#13080b',
      borderInner: '#e0667a',
      title: '전멸 · DEFEAT',
    });

    ctx.font = `bold 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, '파티가 전멸했습니다...', mx + mw / 2, my + 48, '#ff9aa8');

    ctx.font = `16px ${FONT_FAMILY}`;
    const lines = wrapKoreanText(
      ctx,
      '전투 시작 시점의 상태로 즉시 재도전하거나 타이틀 화면으로 돌아갈 수 있습니다.',
      mw - 68,
    );
    lines.forEach((line, i) => {
      drawTextShadow(ctx, line, mx + mw / 2, my + 104 + i * 26, '#e7d9e4');
    });

    drawBevelButton(ctx, 416, 422, 214, 48, '전투 재도전 (Retry)', {
      selected: this.defeatIndex === 0,
      hovered: this.defeatIndex === 0,
      accent: '#28528f',
      fontSize: 17,
    });
    drawBevelButton(ctx, 650, 422, 214, 48, '타이틀로', {
      selected: this.defeatIndex === 1,
      hovered: this.defeatIndex === 1,
      accent: '#632334',
      fontSize: 17,
    });

    ctx.restore();
  }

  _renderFloatingTexts(ctx, battleEngine) {
    const list = Array.isArray(battleEngine?.floatingTexts) ? battleEngine.floatingTexts : [];
    if (list.length === 0) return;

    ctx.save();
    for (const ft of list) {
      const maxT = Math.max(0.1, ft.maxTimer || 0.9);
      const prog = Math.max(0, Math.min(1, 1 - (ft.timer || 0) / maxT));
      const alpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 1;
      const rise = prog * 44;
      const pop = ft.isCrit && prog < 0.16 ? 1 + (0.16 - prog) * 2.2 : 1;
      const tx = Math.round((BATTLE_ORIGIN_X + (ft.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE);
      const ty = Math.round((BATTLE_ORIGIN_Y + (ft.row + 0.25) * BATTLE_CELL_H) * PIXEL_SCALE + (ft.yOffset || 0) * 1.35 - rise);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (pop !== 1 && typeof ctx.translate === 'function' && typeof ctx.scale === 'function') {
        ctx.translate(tx, ty);
        ctx.scale(pop, pop);
        ctx.font = `bold ${ft.isCrit ? 24 : 20}px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, ft.text, 0, 0, ft.color || '#ffffff', '#090304');
      } else {
        ctx.font = `bold ${ft.isCrit ? 24 : 20}px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, ft.text, tx, ty, ft.color || '#ffffff', '#090304');
      }
      ctx.restore();
    }
    ctx.restore();
  }

  _renderBattleBanner(ctx, battleEngine) {
    const b = battleEngine?.banner;
    if (!b || !b.text) return;
    ctx.save();
    const bw = 540;
    const bh = b.subtext ? 58 : 40;
    const bx = Math.round((DISPLAY_WIDTH - bw) / 2);
    const by = 88;
    drawWindow(ctx, bx, by, bw, bh, {
      alpha: 0.92,
      borderInner: b.color || THEME_COLORS.goldBright,
      cornerOrnaments: false,
    });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    drawTextShadow(ctx, b.text, DISPLAY_WIDTH / 2, b.subtext ? by + 20 : by + bh / 2, b.color || THEME_COLORS.goldHighlight);
    if (b.subtext) {
      ctx.font = `13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, b.subtext, DISPLAY_WIDTH / 2, by + 42, THEME_COLORS.textPrimary);
    }
    ctx.restore();
  }

  render(ctx, battleEngine, renderer = null, time = 0) {
    if (!ctx || !battleEngine) return;
    this._syncButtons(battleEngine, {});

    this._renderTurnOrderBar(ctx, battleEngine, renderer);
    this._renderHoveredInfoCard(ctx, battleEngine);
    this._renderPartyStrip(ctx, battleEngine, renderer, time);
    this._renderOnTileTacticalBadges(ctx, battleEngine);

    const phase = battleEngine.phase;
    if (phase === 'PLAYER_COMMAND') {
      this._renderCommandMenu(ctx, battleEngine, renderer);
    } else if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
      this._renderSubModeBar(ctx, battleEngine);
    }

    this._renderFloatingTexts(ctx, battleEngine);
    if (phase !== 'VICTORY' && phase !== 'DEFEAT' && !battleEngine.sCraftCutIn) {
      this._renderBattleBanner(ctx, battleEngine);
    }

    if (battleEngine.sCraftCutIn) {
      this._renderSCraftCutIn(ctx, battleEngine.sCraftCutIn, renderer, time);
    }

    if (phase === 'VICTORY') {
      this._renderVictoryModal(ctx, battleEngine, renderer);
    } else if (phase === 'DEFEAT') {
      this._renderDefeatModal(ctx);
    }
  }
}

__exports.BattleUI = BattleUI;

  });

  // --- src/ui/menuUI.mjs ---
  __define('src/ui/menuUI.mjs', function(__require, __exports) {
const {
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  TILE_SIZE,
  GAME_TITLE,
  GAME_SUBTITLE,
  QUEST_IDS,
  EQUIPMENT_SLOTS,
  SAVE_SLOTS,
} = __require('src/core/constants.mjs');
const { computeHeroTotalStats, nextLevelXp } = __require('src/core/contracts.mjs');
const { SKILLS } = __require('src/data/skills.mjs');
const { ITEMS, SHOP_STOCK } = __require('src/data/items.mjs');
const { QUESTS } = __require('src/data/quests.mjs');
const { MAPS } = __require('src/data/maps.mjs');
const {
  FONT_FAMILY,
  THEME_COLORS,
  ButtonRegistry,
  drawWindow,
  drawBevelButton,
  drawBar,
  drawBadgePill,
  drawPortraitBox,
  drawGothicFiligree,
  drawCrestRibbon,
  drawTextShadow,
  wrapKoreanText,
  drawItemIconBox,
  getItemAccentColor,
} = __require('src/ui/uiTheme.mjs');

const PAUSE_TABS = [
  { id: 'status', label: '상태·장비' },
  { id: 'items', label: '아이템' },
  { id: 'skills', label: '기술·마법' },
  { id: 'quests', label: '의뢰·퀘스트' },
  { id: 'save', label: '저장·불러오기' },
];

const EQUIP_SLOT_LABELS = Object.freeze({
  weapon: '무기',
  armor: '방어구',
  accessory: '장신구',
});

const STAT_DELTA_KEYS = [
  { key: 'atk', label: 'ATK' },
  { key: 'def', label: 'DEF' },
  { key: 'mag', label: 'MAG' },
  { key: 'spd', label: 'SPD' },
  { key: 'maxHp', label: 'HP' },
  { key: 'maxMp', label: 'MP' },
  { key: 'mov', label: 'MOV' },
  { key: 'rng', label: 'RNG' },
];

const SLOT_LABELS = Object.freeze({
  [SAVE_SLOTS.AUTO]: '자동 저장',
  [SAVE_SLOTS.SLOT_1]: '슬롯 1',
  [SAVE_SLOTS.SLOT_2]: '슬롯 2',
  [SAVE_SLOTS.SLOT_3]: '슬롯 3',
});

function resolvePortrait(renderer, portraitId) {
  if (!portraitId || !renderer) return null;
  if (typeof renderer.getPortraitImage === 'function') {
    const img = renderer.getPortraitImage(portraitId);
    if (img) return img;
  }
  if (typeof renderer.getPortrait === 'function') {
    const img = renderer.getPortrait(portraitId);
    if (img) return img;
  }
  if (renderer.portraits && renderer.portraits[portraitId]) {
    return renderer.portraits[portraitId];
  }
  return null;
}

function resolveItemIcon(renderer, itemId) {
  if (!itemId || !renderer) return null;
  if (typeof renderer.getItemIconImage === 'function') {
    return renderer.getItemIconImage(itemId) || null;
  }
  return null;
}

function itemIconOptions(renderer, def) {
  if (!def) return {};
  return {
    iconImg: resolveItemIcon(renderer, def.id),
    showIconSlot: true,
    iconBorderColor: getItemAccentColor(def),
  };
}

const ITEM_TYPE_LABELS = Object.freeze({
  weapon: '무기',
  armor: '방어구',
  accessory: '장신구',
  consumable: '소모품',
  key: '중요 아이템',
});

function itemTypeLabel(def) {
  if (!def) return '';
  return ITEM_TYPE_LABELS[def.slot] || ITEM_TYPE_LABELS[def.type] || '';
}

const ITEM_STAT_LABELS = Object.freeze({
  atk: '공격',
  def: '방어',
  mag: '마력',
  spd: '속도',
  maxHp: '최대HP',
  maxMp: '최대MP',
  mov: '이동',
  rng: '사거리',
  crit: '치명',
  eva: '회피',
});

function formatItemStatsSummary(def) {
  if (!def || !def.stats) return '';
  const parts = [];
  for (const [key, val] of Object.entries(def.stats)) {
    if (!val) continue;
    const label = ITEM_STAT_LABELS[key] || key;
    const isPct = key === 'crit' || key === 'eva';
    const num = isPct ? Math.round(val * 100) : val;
    parts.push(`${label} ${num > 0 ? '+' : ''}${num}${isPct ? '%' : ''}`);
  }
  return parts.join(' · ');
}

function getQuestRewardEntries(q) {
  return (q?.rewardItems || q?.rewards?.items || []).map((ri) => {
    const iid = typeof ri === 'string' ? ri : (ri.itemId || ri.id);
    const qty = typeof ri === 'object' ? (ri.qty ?? ri.count ?? 1) : 1;
    return { id: iid, qty, def: ITEMS?.[iid] || null };
  });
}

function drawRewardRow(ctx, renderer, quest, x, y, size, fontSize = 15) {
  const gold = quest.rewardGold ?? quest.rewards?.gold ?? 0;
  ctx.save();
  ctx.font = `${fontSize}px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const goldText = `보상: ${gold} G`;
  drawTextShadow(ctx, goldText, x, y + size / 2, '#9ff2c4');
  let cx = x + (ctx.measureText?.(goldText)?.width ?? goldText.length * 12) + 16;
  for (const entry of getQuestRewardEntries(quest)) {
    drawItemIconBox(ctx, resolveItemIcon(renderer, entry.id), cx, y, size, {
      borderColor: getItemAccentColor(entry.def),
    });
    const label = `${entry.def?.name || entry.id}${entry.qty > 1 ? ` ×${entry.qty}` : ''}`;
    drawTextShadow(ctx, label, cx + size + 8, y + size / 2, '#ffe9a8');
    cx += size + 8 + (ctx.measureText?.(label)?.width ?? label.length * 12) + 18;
  }
  ctx.restore();
}

function resolveTitleBg(renderer) {
  if (!renderer) return null;
  if (typeof renderer.getTitleBgImage === 'function') {
    const bg = renderer.getTitleBgImage();
    if (bg) return bg;
  }
  if (typeof renderer.getTitleBg === 'function') {
    const bg = renderer.getTitleBg();
    if (bg) return bg;
  }
  if (renderer.titleBg) return renderer.titleBg;
  return null;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mm).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getQuestDef(questId) {
  if (!QUESTS) return null;
  if (Array.isArray(QUESTS)) return QUESTS.find((q) => q.id === questId) || null;
  return QUESTS[questId] || null;
}

function getAllQuests() {
  if (!QUESTS) return [];
  if (Array.isArray(QUESTS)) return QUESTS;
  return QUEST_IDS.map((id) => QUESTS[id]).filter(Boolean);
}

function getQuestStatus(quest, gameState, worldEngine) {
  const qid = quest.id;
  const qState = gameState?.quests || {};
  if (qState.completed?.[qid]) return '보상 수령';
  const prog = qState.progress?.[qid] || 0;
  const target = quest.targetCount ?? quest.requiredCount ?? quest.count ?? 1;
  const canComplete = worldEngine && typeof worldEngine.canTurnInQuest === 'function'
    ? worldEngine.canTurnInQuest(gameState, qid)
    : worldEngine && typeof worldEngine.canCompleteQuest === 'function'
      ? worldEngine.canCompleteQuest(qid)
      : (Boolean(qState.active?.[qid]) && prog >= target);
  if (canComplete) return '완료 가능';
  if (qState.active?.[qid]) return '진행중';
  return '미수락';
}

function getItemSlot(item) {
  if (!item) return null;
  if (EQUIPMENT_SLOTS.includes(item.slot)) return item.slot;
  if (EQUIPMENT_SLOTS.includes(item.category)) return item.category;
  if (EQUIPMENT_SLOTS.includes(item.type)) return item.type;
  return null;
}

function canHeroEquip(hero, item) {
  if (!hero || !item) return false;
  if (!getItemSlot(item)) return false;
  if (Array.isArray(item.allowedHeroes) && !item.allowedHeroes.includes(hero.id)) return false;
  if (Array.isArray(item.usableBy) && !item.usableBy.includes(hero.id)) return false;
  return true;
}

function computeEquipStatDeltas(hero, slot, candidateItem) {
  if (!hero || !slot) return [];
  const before = computeHeroTotalStats(hero, ITEMS || {});
  const afterHero = {
    ...hero,
    equipment: {
      ...(hero.equipment || {}),
      [slot]: candidateItem ? candidateItem.id : null,
    },
  };
  const after = computeHeroTotalStats(afterHero, ITEMS || {});
  const deltas = [];
  for (const { key, label } of STAT_DELTA_KEYS) {
    const diff = (after[key] ?? 0) - (before[key] ?? 0);
    if (diff !== 0) {
      deltas.push({ key, label, diff });
    }
  }
  return deltas;
}

function isConsumableItem(item) {
  if (!item) return false;
  return Boolean(
    item.category === 'consumable' ||
    item.type === 'consumable' ||
    item.healHp ||
    item.healMp ||
    item.revive ||
    item.effect?.healHp ||
    item.effect?.healMp ||
    item.effect?.revive,
  );
}

function getShopItems(shopType) {
  if (!ITEMS) return [];
  const isEquipShop = shopType === 'weapon' || shopType === 'blacksmith' || shopType === 'armor' || shopType === 'equip';
  const stockKey = isEquipShop ? 'weapon' : 'item';
  if (SHOP_STOCK && Array.isArray(SHOP_STOCK[stockKey])) {
    return SHOP_STOCK[stockKey].map((id) => ITEMS[id]).filter(Boolean);
  }
  return Object.values(ITEMS).filter((item) => {
    if (!item || !item.price || item.price <= 0 || item.shop === false || item.unbuyable) return false;
    const slot = getItemSlot(item);
    if (isEquipShop) return Boolean(slot);
    return isConsumableItem(item);
  });
}

function getObjectiveText(gameState) {
  const flags = gameState?.flags || {};
  if (!flags.introDone) return '엘름하트 마을을 둘러보고 모험 채비를 갖추자';
  if (!flags.ravenJoined) return '바람결 가도를 지나 실피드 고대림으로 향하자';
  if (!flags.treantDefeated) return '실피드 고대림 심부의 타락한 수호수를 정화하자';
  if (!flags.sanctumGateOpen) return '잿빛 지하유적의 홍연·창월 봉인석을 해제하자';
  if (!flags.valenDefeated) return '잿빛 제단 심층부에서 집행관 발렌과 결전하자';
  return '에스텔리아의 여명을 맞이했다';
}

function computeClearRank(gameState) {
  if (gameState?.clearRank) return gameState.clearRank;
  const playSec = gameState?.playTimeSec || 0;
  const completedQuests = Object.keys(gameState?.quests?.completed || {}).length;
  if (completedQuests >= 3 && playSec < 3600) return 'S';
  if (completedQuests >= 2) return 'A';
  return 'B';
}

class MenuUI {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.buttons = new ButtonRegistry();
    this.elapsed = 0;

    // Title state
    this.titleIndex = 0;
    this.titleModal = null; // null | 'continue' | 'controls'
    this.continueIndex = 0;

    // Field HUD state
    this.showMinimap = false;

    // Pause menu state
    this.tabIndex = 0;
    this.heroIndex = 0;
    this.slotIndex = 0;
    this.equipPickerOpen = false;
    this.equipPickIndex = 0;
    this.itemIndex = 0;
    this.itemTargetMode = false;
    this.itemTargetIndex = 0;
    this.skillIndex = 0;
    this.questIndex = 0;
    this.saveIndex = 0;
    this.saveActionMode = 0; // 0: save, 1: load (for manual slots)
    this.toastText = '';
    this.toastTimer = 0;

    // Shop state
    this.shopMode = 'buy'; // 'buy' | 'sell'
    this.shopIndex = 0;
    this.shopHeroIndex = 0;
    this.shopQty = 1;

    // Guild state
    this.guildIndex = 0;

    // Ending state
    this.endingIndex = 0;
  }

  setSoundEngine(soundEngine) {
    this.soundEngine = soundEngine;
  }

  _playSfx(id) {
    if (this.soundEngine && typeof this.soundEngine.playSfx === 'function') {
      this.soundEngine.playSfx(id);
    }
  }

  _showToast(msg) {
    this.toastText = msg;
    this.toastTimer = 2.2;
  }

  _tickToast(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - (dt || 0));
      if (this.toastTimer === 0) this.toastText = '';
    }
  }

  // ==================== TITLE SCREEN ====================

  _syncTitleButtons(saveManager, callbacks) {
    this.buttons.clear();
    const hasSave = Boolean(saveManager && saveManager.hasAnySave());

    if (this.titleModal === 'controls') {
      this.buttons.register({
        id: 'title_controls_close',
        x: 520,
        y: 540,
        w: 240,
        h: 46,
        onClick: () => {
          this._playSfx('cancel');
          this.titleModal = null;
        },
      });
      return;
    }

    if (this.titleModal === 'continue') {
      const slots = saveManager ? saveManager.listSlots() : [];
      slots.forEach((slot, idx) => {
        const sy = 214 + idx * 74;
        this.buttons.register({
          id: `title_slot_${slot.slotId}`,
          x: 340,
          y: sy,
          w: 600,
          h: 62,
          disabled: !slot.meta,
          data: { type: 'continue_slot', idx, slotId: slot.slotId },
          onClick: () => {
            if (!slot.meta) return;
            this._playSfx('confirm');
            this.titleModal = null;
            callbacks?.onLoadGame?.(slot.slotId);
          },
        });
      });
      this.buttons.register({
        id: 'title_continue_back',
        x: 520,
        y: 526,
        w: 240,
        h: 44,
        onClick: () => {
          this._playSfx('cancel');
          this.titleModal = null;
        },
      });
      return;
    }

    const entries = [
      { id: 'new_game', label: '새 게임', disabled: false },
      { id: 'continue', label: '이어하기', disabled: !hasSave },
      { id: 'controls', label: '조작 안내', disabled: false },
    ];
    entries.forEach((entry, idx) => {
      this.buttons.register({
        id: `title_${entry.id}`,
        x: 490,
        y: 432 + idx * 62,
        w: 300,
        h: 48,
        disabled: entry.disabled,
        data: { type: 'title_cmd', idx, id: entry.id },
        onClick: () => {
          this.titleIndex = idx;
          this._triggerTitleAction(entry.id, saveManager, callbacks);
        },
      });
    });
  }

  _triggerTitleAction(actionId, saveManager, callbacks) {
    if (actionId === 'new_game') {
      this._playSfx('confirm');
      callbacks?.onNewGame?.();
    } else if (actionId === 'continue') {
      if (!saveManager || !saveManager.hasAnySave()) {
        this._playSfx('cancel');
        return;
      }
      this._playSfx('confirm');
      const slots = saveManager.listSlots();
      const firstPopulated = slots.findIndex((s) => s.meta !== null);
      this.continueIndex = firstPopulated >= 0 ? firstPopulated : 0;
      this.titleModal = 'continue';
    } else if (actionId === 'controls') {
      this._playSfx('confirm');
      this.titleModal = 'controls';
    }
  }

  updateTitle(dt, input, gameState, saveManager, callbacks = {}) {
    this.elapsed += dt || 0;
    this._syncTitleButtons(saveManager, callbacks);
    if (!input) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'title_cmd') this.titleIndex = hit.data.idx;
      if (hit?.data?.type === 'continue_slot') this.continueIndex = hit.data.idx;
    }

    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }

    if (this.titleModal === 'controls') {
      if (input.isConfirmPressed?.() || input.isCancelPressed?.()) {
        this._playSfx('cancel');
        this.titleModal = null;
      }
      return;
    }

    if (this.titleModal === 'continue') {
      const slots = saveManager ? saveManager.listSlots() : [];
      const dir = input.getDirPressed?.();
      if (dir === 'up' && slots.length > 0) {
        this.continueIndex = (this.continueIndex - 1 + slots.length) % slots.length;
        this._playSfx('cursor');
      } else if (dir === 'down' && slots.length > 0) {
        this.continueIndex = (this.continueIndex + 1) % slots.length;
        this._playSfx('cursor');
      } else if (input.isConfirmPressed?.()) {
        const chosen = slots[this.continueIndex];
        if (chosen && chosen.meta) {
          this._playSfx('confirm');
          this.titleModal = null;
          callbacks?.onLoadGame?.(chosen.slotId);
        } else {
          this._playSfx('cancel');
        }
      } else if (input.isCancelPressed?.()) {
        this._playSfx('cancel');
        this.titleModal = null;
      }
      return;
    }

    const dir = input.getDirPressed?.();
    if (dir === 'up') {
      this.titleIndex = (this.titleIndex + 2) % 3;
      this._playSfx('cursor');
    } else if (dir === 'down') {
      this.titleIndex = (this.titleIndex + 1) % 3;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      const ids = ['new_game', 'continue', 'controls'];
      this._triggerTitleAction(ids[this.titleIndex], saveManager, callbacks);
    }
  }

  renderTitle(ctx, gameState, renderer, saveManager, time = 0) {
    if (!ctx) return;
    this._syncTitleButtons(saveManager, {});
    const t = time || this.elapsed;

    ctx.save();
    const titleBg = resolveTitleBg(renderer);
    if (titleBg && typeof ctx.drawImage === 'function') {
      try {
        ctx.drawImage(titleBg, 0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
      } catch {
        // Fallback below
      }
    }
    if (!titleBg) {
      if (typeof ctx.createLinearGradient === 'function') {
        const g = ctx.createLinearGradient(0, 0, 0, DISPLAY_HEIGHT);
        if (g && typeof g.addColorStop === 'function') {
          g.addColorStop(0, '#1a0c0e');
          g.addColorStop(0.56, '#5c1824');
          g.addColorStop(1, '#120a09');
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = '#241015';
        }
      } else {
        ctx.fillStyle = '#241015';
      }
      ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
    }

    // Subtle atmospheric vignette
    ctx.fillStyle = 'rgba(12, 5, 4, 0.36)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Animated crimson & golden embers
    for (let i = 0; i < 34; i += 1) {
      const seedX = (i * 173 + 47) % DISPLAY_WIDTH;
      const speed = 26 + (i % 5) * 11;
      const ey = DISPLAY_HEIGHT - (((t * speed + i * 53) % (DISPLAY_HEIGHT + 40)) - 20);
      const ex = seedX + Math.sin(t * 1.4 + i) * 22;
      const r = 1.5 + (i % 3) * 1.1;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 130, 0.72)' : 'rgba(255, 96, 86, 0.68)';
      ctx.fillRect(ex, ey, r * 2, r * 2);
    }

    // Ornate game logo plaque
    drawWindow(ctx, 210, 88, 860, 210, { alpha: 0.88, filigree: true });
    drawCrestRibbon(ctx, DISPLAY_WIDTH / 2, 88, 340, 'LEGEND OF ESTELLIA IV');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, GAME_SUBTITLE.toUpperCase(), DISPLAY_WIDTH / 2, 136, THEME_COLORS.goldBright);

    ctx.font = `bold 44px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `《${GAME_TITLE}》`, DISPLAY_WIDTH / 2, 192, '#fff5d4', 'rgba(28, 6, 8, 0.96)');

    ctx.font = `16px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '32-Bit Tactical Story JRPG · 1996 Classic Homage', DISPLAY_WIDTH / 2, 248, '#e6d4b8');

    // Menu buttons
    const hasSave = Boolean(saveManager && saveManager.hasAnySave());
    const entries = [
      { label: '새 게임', disabled: false },
      { label: '이어하기', disabled: !hasSave },
      { label: '조작 안내', disabled: false },
    ];
    entries.forEach((entry, idx) => {
      drawBevelButton(ctx, 490, 432 + idx * 62, 300, 48, entry.label, {
        selected: !this.titleModal && idx === this.titleIndex,
        disabled: entry.disabled,
        fontSize: 20,
      });
    });

    ctx.font = `13px ${FONT_FAMILY}`;
    drawTextShadow(
      ctx,
      '방향키/WASD 선택 · Z/Enter/클릭 결정 · X/Esc 취소',
      DISPLAY_WIDTH / 2,
      676,
      '#dfd0b8',
    );

    // Modals
    if (this.titleModal === 'continue') {
      drawWindow(ctx, 300, 146, 680, 444, { alpha: 0.96, title: '저장 데이터 불러오기' });
      const slots = saveManager ? saveManager.listSlots() : [];
      slots.forEach((slot, idx) => {
        const sy = 214 + idx * 74;
        const meta = slot.meta;
        const selected = idx === this.continueIndex;
        const label = SLOT_LABELS[slot.slotId] || slot.slotId;
        if (!meta) {
          drawBevelButton(ctx, 340, sy, 600, 62, `${label}  —  빈 슬롯`, {
            selected,
            disabled: true,
            align: 'left',
            fontSize: 17,
          });
        } else {
          const clearedTag = meta.cleared ? ' ★CLEAR' : '';
          const titleLine = `${label} · ${meta.mapTitle || '에스텔리아'}${clearedTag}`;
          const sub = `${meta.leaderName || '카이엔'} Lv.${meta.leaderLevel || 1} · ${formatDuration(meta.playTimeSec)}`;
          drawBevelButton(ctx, 340, sy, 600, 62, titleLine, {
            selected,
            align: 'left',
            fontSize: 17,
            subLabel: sub,
          });
        }
      });
      drawBevelButton(ctx, 520, 526, 240, 44, '뒤로 (Esc)', { fontSize: 16 });
    } else if (this.titleModal === 'controls') {
      drawWindow(ctx, 290, 130, 700, 476, { alpha: 0.97, title: '조작 안내' });
      const rows = [
        ['필드 이동', '방향키 / WASD (Shift: 달리기)'],
        ['대화 · 조사 · 결정', 'Z / Enter / Space / 마우스 좌클릭'],
        ['메뉴 · 취소', 'X / Esc / 마우스 우클릭'],
        ['미니맵 토글', 'M 키 또는 우측 상단 [지도(M)] 버튼'],
        ['전술 전투', '그리드 타일 클릭 또는 방향키 커서, 배후(1.3x)/측면(1.15x) 공략'],
        ['S-Craft 필살기', 'CP 100 도달 시 [필살기] 커맨드로 전용 컷인 초필살기 발동'],
      ];
      rows.forEach(([k, v], i) => {
        const ry = 196 + i * 52;
        ctx.font = `bold 17px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        drawTextShadow(ctx, k, 334, ry, THEME_COLORS.textGold);
        ctx.font = `16px ${FONT_FAMILY}`;
        drawTextShadow(ctx, v, 504, ry, '#eef3ff');
      });
      drawBevelButton(ctx, 520, 540, 240, 46, '닫기 (Esc / 클릭)', { selected: true, fontSize: 17 });
    }

    ctx.restore();
  }

  // ==================== FIELD HUD & MINIMAP ====================

  _syncFieldHudButtons(callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'hud_menu',
      x: 974,
      y: 74,
      w: 92,
      h: 28,
      onClick: () => {
        this._playSfx('confirm');
        callbacks?.onOpenMenu?.();
      },
    });
    this.buttons.register({
      id: 'hud_map',
      x: 1072,
      y: 74,
      w: 90,
      h: 28,
      onClick: () => {
        this._playSfx('cursor');
        this.showMinimap = !this.showMinimap;
      },
    });
    this.buttons.register({
      id: 'hud_mute',
      x: 1168,
      y: 74,
      w: 84,
      h: 28,
      onClick: () => {
        callbacks?.onToggleMute?.();
      },
    });
  }

  _drawSunCompassMedallion(ctx, cx, cy, r = 24, angle = 0) {
    if (!ctx) return;
    ctx.save();
    if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
      // Dark bronze rim & golden bezel
      ctx.beginPath();
      ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.mahoganyDeep;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#331d12';
      ctx.fill();
      ctx.strokeStyle = THEME_COLORS.goldBright;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
      ctx.strokeStyle = THEME_COLORS.bronzeMid;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 8-point golden sun-compass needles
      if (typeof ctx.moveTo === 'function' && typeof ctx.lineTo === 'function') {
        for (let i = 0; i < 8; i += 1) {
          const theta = angle * 0.15 + (i * Math.PI) / 4;
          const major = i % 2 === 0;
          const tipR = major ? r - 3 : r - 8;
          const sideR = major ? 4.2 : 2.6;
          const tx = cx + Math.cos(theta) * tipR;
          const ty = cy + Math.sin(theta) * tipR;
          const px1 = cx + Math.cos(theta + Math.PI / 2) * sideR;
          const py1 = cy + Math.sin(theta + Math.PI / 2) * sideR;
          const px2 = cx + Math.cos(theta - Math.PI / 2) * sideR;
          const py2 = cy + Math.sin(theta - Math.PI / 2) * sideR;

          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px1, py1);
          ctx.lineTo(px2, py2);
          ctx.closePath();
          ctx.fillStyle = major
            ? (i === 6 ? THEME_COLORS.rubyBright : THEME_COLORS.goldHighlight)
            : THEME_COLORS.bronzeLip;
          ctx.fill();
        }
      }

      // Ruby core jewel
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.rubyDark;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 0.5, cy - 0.5, 3, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.rubyBright;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 1.3, cy - 1.3, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.rubySpec;
      ctx.fill();
    } else {
      ctx.fillStyle = THEME_COLORS.goldBright;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = THEME_COLORS.rubyBright;
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
    }

    ctx.font = `bold 9px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, 'N', cx, cy - r + 5, THEME_COLORS.goldHighlight);
    ctx.restore();
  }

  updateFieldHud(arg0, arg1, arg2, arg3) {
    let input = arg0;
    let worldEngine = arg1;
    let gameState = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      this.elapsed += arg0;
      input = arg1;
      worldEngine = arg2;
      gameState = arg3;
      callbacks = arguments[4] || {};
    }
    this._syncFieldHudButtons(callbacks || {});
    if (!input) return false;

    if (input.wasPressed?.('KeyM')) {
      this._playSfx('cursor');
      this.showMinimap = !this.showMinimap;
      return true;
    }

    if (input.mouse?.justClicked) {
      const hit = this.buttons.clickAt(input.mouse.x, input.mouse.y);
      if (hit) return true;
    }
    return false;
  }

  renderFieldHud(ctx, worldEngine, gameState, time = 0) {
    if (!ctx || !gameState) return;
    this._syncFieldHudButtons({});

    ctx.save();

    // Top-left: Ornate antique-bronze location & current story objective plaque
    const mapId = gameState.world?.mapId;
    const mapDef = worldEngine?.getMapForState?.(gameState) || worldEngine?.currentMap || MAPS?.[mapId];
    const mapName = mapDef?.name || mapId || '에스텔리아';

    drawWindow(ctx, 16, 14, 424, 86, { alpha: 0.92, cornerOrnaments: true });
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, `✦ ${mapName}`, 32, 24, THEME_COLORS.textGold);

    ctx.font = `13px ${FONT_FAMILY}`;
    const objLines = wrapKoreanText(ctx, `목표: ${getObjectiveText(gameState)}`, 390);
    objLines.slice(0, 2).forEach((line, i) => {
      drawTextShadow(ctx, line, 32, 50 + i * 18, THEME_COLORS.textPrimary);
    });

    // Top-right: Golden Sun-Compass Medallion + Crimson-Framed Gold (G) & Party Mini-Strip
    drawWindow(ctx, 820, 14, 444, 98, { alpha: 0.92, cornerOrnaments: true });
    this._drawSunCompassMedallion(ctx, 856, 46, 22, time || this.elapsed);

    const party = Array.isArray(gameState.party) ? gameState.party : [];
    party.slice(0, 4).forEach((hero, idx) => {
      const totals = computeHeroTotalStats(hero, ITEMS || {});
      const hx = 890 + idx * 91;
      const hy = 22;
      ctx.font = `bold 11px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, `${hero.name} L${hero.level}`, hx, hy, THEME_COLORS.textPrimary);
      drawBar(ctx, hx, hy + 15, 86, 9, (hero.hp ?? 0) / Math.max(1, totals.maxHp), THEME_COLORS.hpFill);
      drawBar(ctx, hx, hy + 27, 86, 7, (hero.mp ?? 0) / Math.max(1, totals.maxMp), THEME_COLORS.mpFill);
    });

    drawBadgePill(ctx, 830, 74, 136, 28, `${gameState.gold ?? 0} G`, {
      bgTop: '#6b1d26',
      bgBot: '#2e0b11',
      borderColor: THEME_COLORS.goldBright,
      textColor: THEME_COLORS.goldHighlight,
      fontSize: 14,
      align: 'center',
    });

    const muted = Boolean(this.soundEngine?.isMuted?.());
    drawBevelButton(ctx, 974, 74, 92, 28, '메뉴(Esc)', { fontSize: 12 });
    drawBevelButton(ctx, 1072, 74, 90, 28, '지도(M)', { selected: this.showMinimap, fontSize: 12 });
    drawBevelButton(ctx, 1168, 74, 84, 28, muted ? '음소거됨' : '음소거', {
      accent: muted ? '#6b1d26' : null,
      fontSize: 12,
    });

    if (this.showMinimap) {
      this._renderMinimap(ctx, worldEngine, gameState, mapDef, time);
    }

    ctx.restore();
  }

  _renderMinimap(ctx, worldEngine, gameState, mapDef, time) {
    const mx = 894;
    const my = 122;
    const mw = 370;
    const mh = 290;

    drawWindow(ctx, mx, my, mw, mh, { alpha: 0.88, title: '지역 미니맵 (M)' });

    const grid = mapDef?.tiles || mapDef?.grid || mapDef?.layout;
    const cols = mapDef?.width || mapDef?.cols || (Array.isArray(grid?.[0]) ? grid[0].length : (typeof grid?.[0] === 'string' ? grid[0].length : 30));
    const rows = mapDef?.height || mapDef?.rows || (Array.isArray(grid) ? grid.length : 22);

    const areaX = mx + 18;
    const areaY = my + 38;
    const areaW = mw - 36;
    const areaH = mh - 76;
    const cellW = areaW / Math.max(1, cols);
    const cellH = areaH / Math.max(1, rows);

    ctx.fillStyle = '#140b09';
    ctx.fillRect(areaX, areaY, areaW, areaH);

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        let walkable = true;
        let isWater = false;
        if (worldEngine && typeof worldEngine.isTileSolid === 'function') {
          walkable = !worldEngine.isTileSolid(gameState, mapDef, c, r);
          if (mapDef?.ground?.[r]?.[c] === 'water') {
            isWater = true;
          }
        } else if (worldEngine && typeof worldEngine.isTileWalkable === 'function') {
          walkable = worldEngine.isTileWalkable(c, r);
        } else if (mapDef?.collision?.[r]) {
          walkable = !mapDef.collision[r][c];
          if (mapDef?.ground?.[r]?.[c] === 'water') {
            isWater = true;
          }
        } else if (grid && grid[r]) {
          const cell = grid[r][c];
          if (cell === 1 || cell === '#' || cell === 'W' || cell === 'wall' || cell === 'tree' || cell === 'rock') {
            walkable = false;
          } else if (cell === '~' || cell === 'water' || cell === 2) {
            walkable = false;
            isWater = true;
          }
        }
        ctx.fillStyle = isWater ? '#24587a' : walkable ? '#6e563d' : '#2a1a13';
        ctx.fillRect(areaX + c * cellW, areaY + r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    const toMiniPos = (tx, ty) => ({
      x: areaX + (tx + 0.5) * cellW,
      y: areaY + (ty + 0.5) * cellH,
    });

    // Portals
    const portals = mapDef?.portals || [];
    portals.forEach((p) => {
      const pos = toMiniPos(p.x ?? p.tx ?? 0, p.y ?? p.ty ?? 0);
      ctx.fillStyle = '#5ee8ff';
      ctx.fillRect(pos.x - 3, pos.y - 3, 6, 6);
    });

    // Chests
    const chests = mapDef?.chests || [];
    const opened = gameState.world?.openedChests || {};
    chests.forEach((ch) => {
      const isOpened = Boolean(opened[ch.id]);
      const pos = toMiniPos(ch.x ?? ch.tx ?? 0, ch.y ?? ch.ty ?? 0);
      ctx.fillStyle = isOpened ? '#6e6844' : '#ffe066';
      ctx.fillRect(pos.x - 3, pos.y - 3, 6, 6);
    });

    // NPCs
    const npcs = worldEngine?.npcs || mapDef?.npcs || [];
    npcs.forEach((npc) => {
      const tx = npc.tx ?? Math.floor((npc.x ?? 0) / TILE_SIZE);
      const ty = npc.ty ?? Math.floor((npc.y ?? 0) / TILE_SIZE);
      const pos = toMiniPos(tx, ty);
      ctx.fillStyle = '#62f295';
      ctx.fillRect(pos.x - 2.5, pos.y - 2.5, 5, 5);
    });

    // Enemies
    const enemies = worldEngine?.getActiveSymbols?.(gameState) || worldEngine?.enemies || worldEngine?.enemySymbols || mapDef?.symbols || mapDef?.enemies || [];
    const defeated = gameState.world?.defeatedSymbols || {};
    enemies.forEach((en) => {
      if (en.defeated || defeated[en.id]) return;
      const tx = en.tx ?? (en.x >= cols ? Math.floor(en.x / TILE_SIZE) : (en.x ?? 0));
      const ty = en.ty ?? (en.y >= rows ? Math.floor(en.y / TILE_SIZE) : (en.y ?? 0));
      const pos = toMiniPos(tx, ty);
      ctx.fillStyle = '#ff546b';
      ctx.fillRect(pos.x - 3, pos.y - 3, 6, 6);
    });

    // Player pulsing marker
    const ptx = (gameState.world?.x ?? 0) / TILE_SIZE;
    const pty = (gameState.world?.y ?? 0) / TILE_SIZE;
    const pPos = toMiniPos(ptx, pty);
    const pulse = 3.5 + Math.sin((time || this.elapsed) * 7) * 1.2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pPos.x - pulse, pPos.y - pulse, pulse * 2, pulse * 2);
    ctx.strokeStyle = '#ffd447';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pPos.x - pulse, pPos.y - pulse, pulse * 2, pulse * 2);

    ctx.font = `11px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const legendItems = [
      ['#ffffff', '플레이어'],
      ['#62f295', 'NPC'],
      ['#ff546b', '적'],
      ['#ffe066', '상자'],
      ['#5ee8ff', '포탈'],
    ];
    let lx = mx + 20;
    const ly = my + mh - 20;
    legendItems.forEach(([swatch, lbl]) => {
      ctx.fillStyle = swatch;
      ctx.fillRect(lx, ly - 4, 8, 8);
      drawTextShadow(ctx, lbl, lx + 11, ly, THEME_COLORS.textPrimary);
      lx += lbl.length * 11 + 22;
    });
  }

  // ==================== PAUSE MENU ====================

  _getInventoryEntries(gameState) {
    const inv = gameState?.inventory || {};
    return Object.entries(inv)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ id, qty, def: ITEMS?.[id] || { id, name: id, description: '' } }));
  }

  _getEquippableCandidates(gameState, hero, slot) {
    const inv = gameState?.inventory || {};
    const list = [];
    if (hero?.equipment?.[slot]) {
      list.push({ id: null, name: '[장비 해제]', qty: 1, isUnequip: true });
    }
    for (const [id, qty] of Object.entries(inv)) {
      if (!qty || qty <= 0) continue;
      const def = ITEMS?.[id];
      if (!def || getItemSlot(def) !== slot) continue;
      if (!canHeroEquip(hero, def)) continue;
      list.push({ ...def, id, qty });
    }
    return list;
  }

  _equipCandidate(gameState, hero, slot, candidate) {
    if (!gameState || !hero) return;
    if (!hero.equipment) hero.equipment = { weapon: null, armor: null, accessory: null };
    if (!gameState.inventory) gameState.inventory = {};

    const prevId = hero.equipment[slot];
    if (prevId) {
      gameState.inventory[prevId] = (gameState.inventory[prevId] || 0) + 1;
    }

    if (!candidate || candidate.isUnequip) {
      hero.equipment[slot] = null;
    } else {
      hero.equipment[slot] = candidate.id;
      gameState.inventory[candidate.id] = Math.max(0, (gameState.inventory[candidate.id] || 0) - 1);
      if (gameState.inventory[candidate.id] === 0) delete gameState.inventory[candidate.id];
    }

    const totals = computeHeroTotalStats(hero, ITEMS || {});
    hero.hp = Math.min(hero.hp, totals.maxHp);
    hero.mp = Math.min(hero.mp, totals.maxMp);
    this._playSfx('switch');
  }

  _useFieldItem(gameState, entry, targetHero) {
    if (!gameState || !entry || !targetHero) return false;
    const def = entry.def;
    if (!isConsumableItem(def)) return false;

    const totals = computeHeroTotalStats(targetHero, ITEMS || {});
    const isRevive = Boolean(def.revive || def.effect?.revive);
    if (targetHero.hp <= 0 && !isRevive) {
      this._playSfx('cancel');
      return false;
    }

    const healHp = def.healHp ?? def.effect?.healHp ?? 0;
    const healMp = def.healMp ?? def.effect?.healMp ?? 0;
    if (isRevive && targetHero.hp <= 0) {
      const ratio = def.reviveRatio ?? def.effect?.healRatio ?? 0.5;
      targetHero.hp = Math.max(1, Math.round(totals.maxHp * ratio));
    } else if (healHp > 0) {
      targetHero.hp = Math.min(totals.maxHp, targetHero.hp + healHp);
    }
    if (healMp > 0) {
      targetHero.mp = Math.min(totals.maxMp, targetHero.mp + healMp);
    }

    gameState.inventory[entry.id] = Math.max(0, (gameState.inventory[entry.id] || 0) - 1);
    if (gameState.inventory[entry.id] === 0) delete gameState.inventory[entry.id];
    this._playSfx('heal');
    this._showToast(`${targetHero.name}에게 ${def.name} 사용!`);
    return true;
  }

  _syncPauseButtons(gameState, saveManager, callbacks) {
    this.buttons.clear();
    const party = gameState?.party || [];

    PAUSE_TABS.forEach((tab, idx) => {
      this.buttons.register({
        id: `pause_tab_${tab.id}`,
        x: 34 + idx * 212,
        y: 28,
        w: 202,
        h: 42,
        data: { type: 'tab', idx },
        onClick: () => {
          this._playSfx('cursor');
          this.tabIndex = idx;
          this.equipPickerOpen = false;
          this.itemTargetMode = false;
        },
      });
    });

    this.buttons.register({
      id: 'pause_close',
      x: 1112,
      y: 28,
      w: 134,
      h: 42,
      onClick: () => {
        this._playSfx('cancel');
        callbacks?.onClose?.();
      },
    });

    const activeTab = PAUSE_TABS[this.tabIndex]?.id;

    if (activeTab === 'status' || activeTab === 'skills') {
      party.forEach((hero, idx) => {
        this.buttons.register({
          id: `pause_hero_${idx}`,
          x: 42,
          y: 102 + idx * 116,
          w: 266,
          h: 104,
          data: { type: 'hero', idx },
          onClick: () => {
            this._playSfx('cursor');
            this.heroIndex = idx;
            this.equipPickerOpen = false;
            this.skillIndex = 0;
          },
        });
      });
    }

    if (activeTab === 'status') {
      EQUIPMENT_SLOTS.forEach((slot, idx) => {
        this.buttons.register({
          id: `pause_slot_${slot}`,
          x: 696,
          y: 134 + idx * 54,
          w: 536,
          h: 44,
          data: { type: 'slot', idx },
          onClick: () => {
            this._playSfx('confirm');
            this.slotIndex = idx;
            this.equipPickerOpen = true;
            this.equipPickIndex = 0;
          },
        });
      });

      if (this.equipPickerOpen) {
        const hero = party[this.heroIndex];
        const slot = EQUIPMENT_SLOTS[this.slotIndex];
        const candidates = this._getEquippableCandidates(gameState, hero, slot);
        candidates.slice(0, 6).forEach((cand, idx) => {
          this.buttons.register({
            id: `pause_equip_cand_${idx}`,
            x: 696,
            y: 344 + idx * 48,
            w: 536,
            h: 42,
            data: { type: 'equip_cand', idx, cand },
            onClick: () => {
              this.equipPickIndex = idx;
              this._equipCandidate(gameState, hero, slot, cand);
              this.equipPickerOpen = false;
            },
          });
        });
      }
    } else if (activeTab === 'items') {
      const items = this._getInventoryEntries(gameState);
      items.slice(0, 10).forEach((entry, idx) => {
        this.buttons.register({
          id: `pause_item_${idx}`,
          x: 44,
          y: 106 + idx * 50,
          w: 636,
          h: 44,
          data: { type: 'item', idx, entry },
          onClick: () => {
            this.itemIndex = idx;
            if (isConsumableItem(entry.def)) {
              this._playSfx('confirm');
              this.itemTargetMode = true;
              this.itemTargetIndex = 0;
            }
          },
        });
      });

      if (this.itemTargetMode) {
        const entry = items[this.itemIndex];
        party.forEach((hero, idx) => {
          this.buttons.register({
            id: `pause_item_target_${idx}`,
            x: 710,
            y: 320 + idx * 62,
            w: 516,
            h: 54,
            data: { type: 'item_target', idx },
            onClick: () => {
              this.itemTargetIndex = idx;
              this._useFieldItem(gameState, entry, hero);
              if (!gameState.inventory?.[entry?.id]) {
                this.itemTargetMode = false;
              }
            },
          });
        });
      }
    } else if (activeTab === 'save') {
      const slots = saveManager ? saveManager.listSlots() : [];
      slots.forEach((slot, idx) => {
        const sy = 122 + idx * 124;
        const isManual = slot.slotId !== SAVE_SLOTS.AUTO;
        if (isManual) {
          this.buttons.register({
            id: `pause_save_btn_${idx}`,
            x: 880,
            y: sy + 24,
            w: 158,
            h: 46,
            data: { type: 'save_btn', idx },
            onClick: () => {
              this.saveIndex = idx;
              const mapName = MAPS?.[gameState?.world?.mapId]?.name || '';
              if (callbacks?.onSave) callbacks.onSave(slot.slotId);
              else saveManager?.save(slot.slotId, gameState, mapName);
              this._playSfx('confirm');
              this._showToast(`${SLOT_LABELS[slot.slotId]}에 저장되었습니다!`);
            },
          });
        }
        this.buttons.register({
          id: `pause_load_btn_${idx}`,
          x: 1054,
          y: sy + 24,
          w: 158,
          h: 46,
          disabled: !slot.meta,
          data: { type: 'load_btn', idx },
          onClick: () => {
            if (!slot.meta) return;
            this.saveIndex = idx;
            this._playSfx('confirm');
            callbacks?.onLoadGame?.(slot.slotId);
          },
        });
      });
    }
  }

  updatePauseMenu(dt, input, gameState, saveManager, callbacks = {}) {
    this.elapsed += dt || 0;
    this._tickToast(dt);
    this._syncPauseButtons(gameState, saveManager, callbacks);
    if (!input || !gameState) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'equip_cand') this.equipPickIndex = hit.data.idx;
      if (hit?.data?.type === 'item') this.itemIndex = hit.data.idx;
      if (hit?.data?.type === 'item_target') this.itemTargetIndex = hit.data.idx;
    }

    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }

    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      if (this.equipPickerOpen) {
        this._playSfx('cancel');
        this.equipPickerOpen = false;
        return;
      }
      if (this.itemTargetMode) {
        this._playSfx('cancel');
        this.itemTargetMode = false;
        return;
      }
      this._playSfx('cancel');
      callbacks?.onClose?.();
      return;
    }

    if (input.wasPressed?.('KeyQ')) {
      this.tabIndex = (this.tabIndex - 1 + PAUSE_TABS.length) % PAUSE_TABS.length;
      this.equipPickerOpen = false;
      this.itemTargetMode = false;
      this._playSfx('cursor');
      return;
    }
    if (input.wasPressed?.('KeyE')) {
      this.tabIndex = (this.tabIndex + 1) % PAUSE_TABS.length;
      this.equipPickerOpen = false;
      this.itemTargetMode = false;
      this._playSfx('cursor');
      return;
    }

    const dir = input.getDirPressed?.();
    const activeTab = PAUSE_TABS[this.tabIndex]?.id;
    const party = gameState.party || [];

    // Left/Right switches top tab unless inside an inner modal
    if ((dir === 'left' || dir === 'right') && !this.equipPickerOpen && !this.itemTargetMode) {
      if (activeTab === 'save') {
        this.saveActionMode = this.saveActionMode === 0 ? 1 : 0;
        this._playSfx('cursor');
        return;
      }
      this.tabIndex = dir === 'left'
        ? (this.tabIndex - 1 + PAUSE_TABS.length) % PAUSE_TABS.length
        : (this.tabIndex + 1) % PAUSE_TABS.length;
      this._playSfx('cursor');
      return;
    }

    if (activeTab === 'status') {
      const hero = party[this.heroIndex];
      const slot = EQUIPMENT_SLOTS[this.slotIndex];
      if (this.equipPickerOpen) {
        const candidates = this._getEquippableCandidates(gameState, hero, slot);
        if (candidates.length > 0) {
          if (dir === 'up') {
            this.equipPickIndex = (this.equipPickIndex - 1 + candidates.length) % candidates.length;
            this._playSfx('cursor');
          } else if (dir === 'down') {
            this.equipPickIndex = (this.equipPickIndex + 1) % candidates.length;
            this._playSfx('cursor');
          } else if (input.isConfirmPressed?.()) {
            this._equipCandidate(gameState, hero, slot, candidates[this.equipPickIndex]);
            this.equipPickerOpen = false;
          }
        }
      } else {
        if (dir === 'up') {
          this.slotIndex = (this.slotIndex - 1 + EQUIPMENT_SLOTS.length) % EQUIPMENT_SLOTS.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.slotIndex = (this.slotIndex + 1) % EQUIPMENT_SLOTS.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          this.equipPickerOpen = true;
          this.equipPickIndex = 0;
          this._playSfx('confirm');
        }
      }
    } else if (activeTab === 'items') {
      const items = this._getInventoryEntries(gameState);
      if (this.itemTargetMode) {
        if (dir === 'up' && party.length > 0) {
          this.itemTargetIndex = (this.itemTargetIndex - 1 + party.length) % party.length;
          this._playSfx('cursor');
        } else if (dir === 'down' && party.length > 0) {
          this.itemTargetIndex = (this.itemTargetIndex + 1) % party.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          const entry = items[this.itemIndex];
          this._useFieldItem(gameState, entry, party[this.itemTargetIndex]);
          if (!gameState.inventory?.[entry?.id]) this.itemTargetMode = false;
        }
      } else if (items.length > 0) {
        if (dir === 'up') {
          this.itemIndex = (this.itemIndex - 1 + items.length) % items.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.itemIndex = (this.itemIndex + 1) % items.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          const entry = items[this.itemIndex];
          if (entry && isConsumableItem(entry.def)) {
            this.itemTargetMode = true;
            this.itemTargetIndex = 0;
            this._playSfx('confirm');
          }
        }
      }
    } else if (activeTab === 'skills') {
      if (dir === 'up' && party.length > 0) {
        this.heroIndex = (this.heroIndex - 1 + party.length) % party.length;
        this._playSfx('cursor');
      } else if (dir === 'down' && party.length > 0) {
        this.heroIndex = (this.heroIndex + 1) % party.length;
        this._playSfx('cursor');
      }
    } else if (activeTab === 'quests') {
      const quests = getAllQuests();
      if (quests.length > 0) {
        if (dir === 'up') {
          this.questIndex = (this.questIndex - 1 + quests.length) % quests.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.questIndex = (this.questIndex + 1) % quests.length;
          this._playSfx('cursor');
        }
      }
    } else if (activeTab === 'save') {
      const slots = saveManager ? saveManager.listSlots() : [];
      if (slots.length > 0) {
        if (dir === 'up') {
          this.saveIndex = (this.saveIndex - 1 + slots.length) % slots.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.saveIndex = (this.saveIndex + 1) % slots.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          const slot = slots[this.saveIndex];
          if (!slot) return;
          const isManual = slot.slotId !== SAVE_SLOTS.AUTO;
          if (this.saveActionMode === 0 && isManual) {
            const mapName = MAPS?.[gameState?.world?.mapId]?.name || '';
            if (callbacks?.onSave) callbacks.onSave(slot.slotId);
            else saveManager?.save(slot.slotId, gameState, mapName);
            this._playSfx('confirm');
            this._showToast(`${SLOT_LABELS[slot.slotId]}에 저장되었습니다!`);
          } else if (slot.meta) {
            this._playSfx('confirm');
            callbacks?.onLoadGame?.(slot.slotId);
          } else {
            this._playSfx('cancel');
          }
        }
      }
    }
  }

  renderPauseMenu(ctx, gameState, saveManager, renderer = null) {
    if (!ctx || !gameState) return;
    this._syncPauseButtons(gameState, saveManager, {});

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Top tab bar
    drawWindow(ctx, 18, 16, 1244, 66, { alpha: 0.96, cornerOrnaments: false });
    PAUSE_TABS.forEach((tab, idx) => {
      drawBevelButton(ctx, 34 + idx * 212, 28, 202, 42, tab.label, {
        selected: idx === this.tabIndex,
        fontSize: 17,
      });
    });
    drawBevelButton(ctx, 1112, 28, 134, 42, '닫기 (Esc)', {
      accent: '#631d25',
      fontSize: 15,
    });

    const activeTab = PAUSE_TABS[this.tabIndex]?.id;
    const party = gameState.party || [];

    if (activeTab === 'status') {
      this._renderStatusEquipTab(ctx, gameState, party, renderer);
    } else if (activeTab === 'items') {
      this._renderItemsTab(ctx, gameState, party, renderer);
    } else if (activeTab === 'skills') {
      this._renderSkillsTab(ctx, party, renderer);
    } else if (activeTab === 'quests') {
      this._renderQuestsTab(ctx, gameState, renderer);
    } else if (activeTab === 'save') {
      this._renderSaveTab(ctx, gameState, saveManager);
    }

    if (this.toastText) {
      drawBadgePill(ctx, 430, 654, 420, 40, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 16,
      });
    }

    ctx.restore();
  }

  _renderStatusEquipTab(ctx, gameState, party, renderer) {
    // Left: party list
    drawWindow(ctx, 18, 92, 314, 558, { alpha: 0.95 });
    party.slice(0, 4).forEach((hero, idx) => {
      const hy = 102 + idx * 116;
      const sel = idx === this.heroIndex;
      drawWindow(ctx, 36, hy, 278, 104, {
        alpha: 0.95,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });
      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, 48, hy + 14, 76, hero.name, THEME_COLORS.goldBright);

      const totals = computeHeroTotalStats(hero, ITEMS || {});
      const cp = hero.cp ?? 0;
      const maxCp = hero.maxCp ?? 200;
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, `${hero.name} Lv.${hero.level}`, 136, hy + 12, sel ? THEME_COLORS.goldHighlight : THEME_COLORS.textPrimary);
      drawBar(ctx, 136, hy + 38, 162, 16, (hero.hp ?? 0) / Math.max(1, totals.maxHp), THEME_COLORS.hpFill, '#120a08', `HP ${hero.hp}/${totals.maxHp}`);
      drawBar(ctx, 136, hy + 58, 162, 14, (hero.mp ?? 0) / Math.max(1, totals.maxMp), THEME_COLORS.mpFill, '#120a08', `MP ${hero.mp}/${totals.maxMp}`);
      drawBar(ctx, 136, hy + 76, 162, 13, cp / Math.max(1, maxCp), cp >= 100 ? THEME_COLORS.cpFull : THEME_COLORS.cpFill, '#120a08', `CP ${cp}/${maxCp}`);
    });

    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `소지금: ${gameState.gold ?? 0} G`, 42, 588, THEME_COLORS.goldHighlight);
    ctx.font = `14px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `플레이 시간: ${formatDuration(gameState.playTimeSec)}`, 42, 616, THEME_COLORS.textMuted);

    const hero = party[this.heroIndex];
    if (!hero) return;
    const totals = computeHeroTotalStats(hero, ITEMS || {});

    // Center: detailed stats
    drawWindow(ctx, 344, 92, 326, 558, { alpha: 0.95, filigree: true, title: `${hero.name} 능력치` });
    ctx.font = `15px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `${hero.title || ''} · ${hero.role || ''}`, 366, 136, THEME_COLORS.textGold);

    const needXp = nextLevelXp(hero.level);
    drawBar(ctx, 366, 166, 282, 18, (hero.xp || 0) / Math.max(1, needXp), '#a072e8', '#120a08', `EXP ${hero.xp || 0} / ${needXp}`);

    const statRows = [
      ['최대 HP', totals.maxHp],
      ['최대 MP', totals.maxMp],
      ['공격력 ATK', totals.atk],
      ['방어력 DEF', totals.def],
      ['마력 MAG', totals.mag],
      ['속도 SPD', totals.spd],
      ['치명타 CRIT', `${Math.round(totals.crit * 100)}%`],
      ['회피 EVA', `${Math.round(totals.eva * 100)}%`],
      ['이동력 MOV', totals.mov],
      ['사거리 RNG', `${totals.minRng}~${totals.rng}`],
    ];
    statRows.forEach(([k, v], i) => {
      const sy = 204 + i * 38;
      ctx.font = `16px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, k, 368, sy, THEME_COLORS.textMuted);
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      drawTextShadow(ctx, String(v), 644, sy, THEME_COLORS.textPrimary);
    });

    // Right: equipment slots & live stat delta preview
    drawWindow(ctx, 682, 92, 580, 558, { alpha: 0.95, filigree: true, title: '장비 장착 & 능력 변화' });
    EQUIPMENT_SLOTS.forEach((slot, idx) => {
      const itemId = hero.equipment?.[slot];
      const itemDef = itemId ? ITEMS?.[itemId] : null;
      const isSel = idx === this.slotIndex;
      drawBevelButton(
        ctx,
        696,
        134 + idx * 54,
        536,
        44,
        `${EQUIP_SLOT_LABELS[slot]}: ${itemDef?.name || '없음'}`,
        {
          selected: !this.equipPickerOpen && isSel,
          align: 'left',
          fontSize: 16,
          subLabel: isSel ? '변경 ▶' : '',
          ...(itemDef ? itemIconOptions(renderer, itemDef) : { showIconSlot: true }),
        },
      );
    });

    const selectedSlot = EQUIPMENT_SLOTS[this.slotIndex];
    const candidates = this._getEquippableCandidates(gameState, hero, selectedSlot);

    ctx.font = `bold 15px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(
      ctx,
      this.equipPickerOpen
        ? `${EQUIP_SLOT_LABELS[selectedSlot]} 교체 선택 (Enter/클릭)`
        : `${EQUIP_SLOT_LABELS[selectedSlot]} 교체 가능 장비 (${Math.max(0, candidates.length - (hero.equipment?.[selectedSlot] ? 1 : 0))}종)`,
      700,
      314,
      THEME_COLORS.textGold,
    );

    if (candidates.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '장착 가능한 장비가 소지품에 없습니다.', 704, 360, THEME_COLORS.textMuted);
    } else {
      candidates.slice(0, 6).forEach((cand, idx) => {
        const isSel = this.equipPickerOpen && idx === this.equipPickIndex;
        const deltas = computeEquipStatDeltas(hero, selectedSlot, cand.isUnequip ? null : cand);
        const deltaStr = deltas.map((d) => `${d.diff > 0 ? '+' : ''}${d.diff} ${d.label}`).join(' ');
        const deltaColor = deltas.some((d) => d.diff > 0)
          ? THEME_COLORS.positive
          : deltas.some((d) => d.diff < 0)
            ? THEME_COLORS.negative
            : THEME_COLORS.textMuted;

        drawBevelButton(
          ctx,
          696,
          344 + idx * 48,
          536,
          42,
          cand.isUnequip ? cand.name : `${cand.name} (×${cand.qty})`,
          {
            selected: isSel,
            align: 'left',
            fontSize: 15,
            subLabel: deltaStr || '변화 없음',
            subColor: deltaColor,
            ...(cand.isUnequip ? {} : itemIconOptions(renderer, ITEMS?.[cand.id] || cand)),
          },
        );
      });
    }
  }

  _renderItemsTab(ctx, gameState, party, renderer = null) {
    drawWindow(ctx, 18, 92, 676, 558, { alpha: 0.95, title: '소지품 목록' });
    const items = this._getInventoryEntries(gameState);
    if (items.length === 0) {
      ctx.font = `17px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '소지한 아이템이 없습니다.', 356, 300, THEME_COLORS.textMuted);
    } else {
      items.slice(0, 10).forEach((entry, idx) => {
        const usable = isConsumableItem(entry.def);
        drawBevelButton(ctx, 44, 106 + idx * 50, 636, 44, entry.def.name || entry.id, {
          selected: !this.itemTargetMode && idx === this.itemIndex,
          align: 'left',
          fontSize: 16,
          subLabel: `${usable ? '[사용가능] ' : ''}×${entry.qty}`,
          subColor: usable ? THEME_COLORS.positive : THEME_COLORS.textGold,
          ...itemIconOptions(renderer, entry.def),
        });
      });
    }

    const selected = items[this.itemIndex];
    drawWindow(ctx, 706, 92, 556, 558, { alpha: 0.95, filigree: true, title: '아이템 상세 & 사용' });
    if (selected) {
      drawItemIconBox(ctx, resolveItemIcon(renderer, selected.id), 728, 122, 76, {
        borderColor: getItemAccentColor(selected.def),
      });
      ctx.font = `bold 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, selected.def.name || selected.id, 820, 126, THEME_COLORS.goldHighlight);
      ctx.font = `14px ${FONT_FAMILY}`;
      const priceTag = selected.def.sellPrice ? ` · 판매가 ${selected.def.sellPrice} G` : '';
      drawTextShadow(ctx, `${itemTypeLabel(selected.def)} · 보유 ×${selected.qty}${priceTag}`, 820, 156, THEME_COLORS.textMuted);
      ctx.font = `16px ${FONT_FAMILY}`;
      const lines = wrapKoreanText(ctx, selected.def.desc || selected.def.description || '모험에 도움이 되는 물품입니다.', 420);
      lines.slice(0, 3).forEach((line, i) => {
        drawTextShadow(ctx, line, 820, 180 + i * 24, THEME_COLORS.textPrimary);
      });
      const statLine = formatItemStatsSummary(selected.def);
      if (statLine) {
        ctx.font = `bold 15px ${FONT_FAMILY}`;
        drawTextShadow(ctx, statLine, 728, 256, THEME_COLORS.positive);
      }

      if (this.itemTargetMode) {
        ctx.font = `bold 16px ${FONT_FAMILY}`;
        drawTextShadow(ctx, '사용할 대상을 선택하세요:', 728, 286, THEME_COLORS.positive);
        party.forEach((hero, idx) => {
          const totals = computeHeroTotalStats(hero, ITEMS || {});
          drawBevelButton(
            ctx,
            710,
            320 + idx * 62,
            516,
            54,
            `${hero.name} (Lv.${hero.level})`,
            {
              selected: idx === this.itemTargetIndex,
              align: 'left',
              fontSize: 16,
              subLabel: `HP ${hero.hp}/${totals.maxHp} · MP ${hero.mp}/${totals.maxMp}`,
            },
          );
        });
      }
    }
  }

  _renderSkillsTab(ctx, party, renderer) {
    drawWindow(ctx, 18, 92, 314, 558, { alpha: 0.95 });
    party.slice(0, 4).forEach((hero, idx) => {
      const hy = 102 + idx * 116;
      const sel = idx === this.heroIndex;
      drawWindow(ctx, 36, hy, 278, 104, {
        alpha: 0.95,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });
      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, 48, hy + 14, 76, hero.name, THEME_COLORS.goldBright);
      const cp = hero.cp ?? 0;
      const maxCp = hero.maxCp ?? 200;
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, `${hero.name} Lv.${hero.level}`, 136, hy + 18, sel ? THEME_COLORS.goldHighlight : THEME_COLORS.textPrimary);
      ctx.font = `14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, hero.role || '', 136, hy + 46, THEME_COLORS.textMuted);
      drawBar(ctx, 136, hy + 72, 162, 14, cp / Math.max(1, maxCp), cp >= 100 ? THEME_COLORS.cpFull : THEME_COLORS.cpFill, '#120a08', `CP ${cp}/${maxCp}`);
    });

    const hero = party[this.heroIndex];
    drawWindow(ctx, 344, 92, 918, 558, { alpha: 0.95, filigree: true, title: `${hero?.name || ''} 기술 · 마법 · S-Craft` });
    if (!hero) return;

    const allSkills = [...(hero.skills || [])];
    if (hero.sCraftId && !allSkills.includes(hero.sCraftId)) allSkills.push(hero.sCraftId);

    allSkills.slice(0, 7).forEach((sid, idx) => {
      const sk = SKILLS?.[sid];
      if (!sk) return;
      const sy = 136 + idx * 68;
      const isSCraft = sid === hero.sCraftId || sk.isSCraft || sk.category === 'scraft';
      const costStr = sk.mpCost ? `MP ${sk.mpCost}` : `CP ${sk.cpCost ?? 100}`;
      const baseDesc = sk.desc || sk.description || '';
      const descStr = isSCraft && !baseDesc.includes('오버차지')
        ? `${baseDesc} (CP 100~200 오버차지 시 최대 +50% 위력)`
        : baseDesc;

      drawWindow(ctx, 364, sy, 878, 58, {
        alpha: 0.88,
        borderInner: isSCraft ? '#ffcf56' : '#8c6636',
        cornerOrnaments: false,
      });
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, `${isSCraft ? '★ [S-Craft] ' : ''}${sk.name}`, 382, sy + 12, isSCraft ? '#ffe680' : THEME_COLORS.textPrimary);
      ctx.textAlign = 'right';
      drawTextShadow(ctx, `${costStr} · 범위 ${sk.shape || sk.aoeShape || 'single'}`, 1224, sy + 12, THEME_COLORS.textGold);
      ctx.font = `14px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, descStr, 382, sy + 36, THEME_COLORS.textMuted);
    });

    const heroCp = hero.cp ?? 0;
    const heroMaxCp = hero.maxCp ?? 200;
    ctx.font = `bold 14px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(
      ctx,
      `현재 CP: ${heroCp}/${heroMaxCp} · S-Craft는 CP 100~200 오버차지 시 최대 +50% 위력`,
      366,
      618,
      heroCp >= 100 ? THEME_COLORS.cpFull : THEME_COLORS.textGold,
    );
  }

  _renderQuestsTab(ctx, gameState, renderer = null) {
    drawWindow(ctx, 18, 92, 1244, 558, { alpha: 0.95, filigree: true, title: '모험가 길드 의뢰 현황' });
    const quests = getAllQuests();
    quests.forEach((q, idx) => {
      const qy = 134 + idx * 120;
      const status = getQuestStatus(q, gameState, null);
      const prog = gameState?.quests?.progress?.[q.id] || 0;
      const target = q.targetCount ?? q.requiredCount ?? q.count ?? 1;
      const badgeColor = status === '보상 수령'
        ? '#8f7d67'
        : status === '완료 가능'
          ? THEME_COLORS.positive
          : status === '진행중'
            ? THEME_COLORS.goldHighlight
            : THEME_COLORS.textMuted;

      drawWindow(ctx, 42, qy, 1196, 106, {
        alpha: 0.9,
        borderInner: idx === this.questIndex ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });
      ctx.font = `bold 19px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, q.title || q.name || q.id, 64, qy + 16, THEME_COLORS.textGold);
      ctx.textAlign = 'right';
      drawTextShadow(ctx, `[${status}] (${Math.min(prog, target)}/${target})`, 1216, qy + 16, badgeColor);

      ctx.font = `15px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, q.desc || q.description || '', 64, qy + 46, THEME_COLORS.textPrimary);
      drawRewardRow(ctx, renderer, q, 64, qy + 70, 28, 15);
    });
  }

  _renderSaveTab(ctx, gameState, saveManager) {
    drawWindow(ctx, 18, 92, 1244, 558, { alpha: 0.95, filigree: true, title: '저장 · 불러오기' });
    const slots = saveManager ? saveManager.listSlots() : [];
    slots.forEach((slot, idx) => {
      const sy = 122 + idx * 124;
      const meta = slot.meta;
      const isManual = slot.slotId !== SAVE_SLOTS.AUTO;
      const sel = idx === this.saveIndex;

      drawWindow(ctx, 44, sy, 1192, 106, {
        alpha: 0.92,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });

      ctx.font = `bold 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, SLOT_LABELS[slot.slotId] || slot.slotId, 68, sy + 20, THEME_COLORS.textGold);

      ctx.font = `16px ${FONT_FAMILY}`;
      if (meta) {
        drawTextShadow(
          ctx,
          `${meta.mapTitle || '에스텔리아'} · ${meta.leaderName || '카이엔'} Lv.${meta.leaderLevel || 1} · 파티 ${meta.partyCount || 1}명 · ${formatDuration(meta.playTimeSec)}${meta.cleared ? ' ★CLEAR' : ''}`,
          68,
          sy + 54,
          THEME_COLORS.textPrimary,
        );
      } else {
        drawTextShadow(ctx, '저장된 데이터가 없습니다.', 68, sy + 54, THEME_COLORS.textMuted);
      }

      if (isManual) {
        drawBevelButton(ctx, 880, sy + 24, 158, 46, '저장하기', {
          selected: sel && this.saveActionMode === 0,
          accent: '#235940',
          fontSize: 17,
        });
      }
      drawBevelButton(ctx, 1054, sy + 24, 158, 46, '불러오기', {
        selected: sel && (this.saveActionMode === 1 || !isManual),
        disabled: !meta,
        fontSize: 17,
      });
    });
  }

  // ==================== SHOP SCREEN ====================

  _getShopContext(gameState, shopType) {
    const list = this.shopMode === 'buy'
      ? getShopItems(shopType)
      : this._getInventoryEntries(gameState).filter((e) => (e.def.price || 0) > 0);

    if (list.length === 0) {
      this.shopIndex = 0;
    } else if (this.shopIndex >= list.length) {
      this.shopIndex = list.length - 1;
    } else if (this.shopIndex < 0) {
      this.shopIndex = 0;
    }

    const focusedRaw = list[this.shopIndex] || null;
    const focused = focusedRaw ? (this.shopMode === 'buy' ? focusedRaw : focusedRaw.def) : null;
    const slot = getItemSlot(focused);
    const unitPrice = focused
      ? (this.shopMode === 'buy'
        ? (focused.price ?? 0)
        : (focused.sellPrice ?? Math.max(1, Math.floor((focused.price || 10) * 0.5))))
      : 0;

    let maxQty = 1;
    if (focused && !slot) {
      if (this.shopMode === 'buy') {
        const affordable = unitPrice > 0 ? Math.floor((gameState?.gold || 0) / unitPrice) : 10;
        maxQty = Math.max(1, Math.min(10, affordable));
      } else {
        maxQty = Math.max(1, focusedRaw?.qty ?? gameState?.inventory?.[focused.id] ?? 1);
      }
    }

    const qty = slot ? 1 : Math.max(1, Math.min(maxQty, Math.floor(this.shopQty || 1)));
    return { list, focusedRaw, focused, slot, unitPrice, maxQty, qty };
  }

  _buyShopItem(gameState, item, qty = this.shopQty || 1) {
    if (!gameState || !item) return;
    const count = Math.max(1, Math.floor(qty || 1));
    const totalCost = (item.price || 0) * count;
    if ((gameState.gold || 0) < totalCost) {
      this._playSfx('cancel');
      this._showToast('골드가 부족합니다!');
      return;
    }
    gameState.gold -= totalCost;
    if (!gameState.inventory) gameState.inventory = {};
    gameState.inventory[item.id] = (gameState.inventory[item.id] || 0) + count;
    this.shopQty = 1;
    this._playSfx('confirm');
    this._showToast(count > 1 ? `${item.name} ×${count} 구매 완료!` : `${item.name} 구매 완료!`);
  }

  _sellInventoryItem(gameState, entry, qty = this.shopQty || 1) {
    if (!gameState || !entry) return;
    const owned = Math.max(0, gameState.inventory?.[entry.id] || 0);
    if (owned <= 0) return;
    const count = Math.max(1, Math.min(owned, Math.floor(qty || 1)));
    const sellPrice = entry.def.sellPrice ?? Math.max(1, Math.floor((entry.def.price || 10) * 0.5));
    const totalGain = sellPrice * count;
    gameState.gold = (gameState.gold || 0) + totalGain;
    gameState.inventory[entry.id] = Math.max(0, owned - count);
    if (gameState.inventory[entry.id] === 0) delete gameState.inventory[entry.id];
    this.shopQty = 1;
    this._playSfx('confirm');
    this._showToast(count > 1 ? `${entry.def.name} ×${count} 판매 (+${totalGain} G)` : `${entry.def.name} 판매 (+${totalGain} G)`);
  }

  _syncShopButtons(gameState, shopType, callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'shop_tab_buy',
      x: 42,
      y: 34,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cursor');
        this.shopMode = 'buy';
        this.shopIndex = 0;
        this.shopQty = 1;
      },
    });
    this.buttons.register({
      id: 'shop_tab_sell',
      x: 204,
      y: 34,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cursor');
        this.shopMode = 'sell';
        this.shopIndex = 0;
        this.shopQty = 1;
      },
    });
    this.buttons.register({
      id: 'shop_close',
      x: 1094,
      y: 34,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cancel');
        this.shopQty = 1;
        callbacks?.onClose?.();
      },
    });

    const { list, focusedRaw, focused, slot, unitPrice, maxQty, qty } = this._getShopContext(gameState, shopType);

    list.slice(0, 9).forEach((entry, idx) => {
      this.buttons.register({
        id: `shop_row_${idx}`,
        x: 40,
        y: 112 + idx * 52,
        w: 640,
        h: 46,
        data: { type: 'shop_row', idx, entry },
        onClick: () => {
          if (this.shopIndex !== idx) {
            this.shopIndex = idx;
            this.shopQty = 1;
          }
          const entryDef = this.shopMode === 'buy' ? entry : entry.def;
          const actionQty = getItemSlot(entryDef) ? 1 : (this.shopQty || 1);
          if (this.shopMode === 'buy') this._buyShopItem(gameState, entry, actionQty);
          else this._sellInventoryItem(gameState, entry, actionQty);
        },
      });
    });

    if (focused && slot) {
      (gameState?.party || []).slice(0, 4).forEach((hero, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        this.buttons.register({
          id: `shop_hero_${idx}`,
          x: 726 + col * 266,
          y: 332 + row * 138,
          w: 254,
          h: 126,
          onClick: () => {
            this._playSfx('cursor');
            this.shopHeroIndex = idx;
          },
        });
      });
    } else if (focused && !slot) {
      this.buttons.register({
        id: 'shop_qty_dec',
        x: 752,
        y: 362,
        w: 46,
        h: 38,
        disabled: qty <= 1,
        onClick: () => {
          this._playSfx('cursor');
          this.shopQty = Math.max(1, Math.floor(this.shopQty || 1) - 1);
        },
      });
      this.buttons.register({
        id: 'shop_qty_inc',
        x: 930,
        y: 362,
        w: 46,
        h: 38,
        disabled: qty >= maxQty,
        onClick: () => {
          this._playSfx('cursor');
          this.shopQty = Math.min(maxQty, Math.floor(this.shopQty || 1) + 1);
        },
      });
      this.buttons.register({
        id: 'shop_qty_max',
        x: 992,
        y: 362,
        w: 88,
        h: 38,
        disabled: maxQty <= 1,
        onClick: () => {
          this._playSfx('cursor');
          this.shopQty = maxQty;
        },
      });
    }

    if (focused) {
      const totalPrice = unitPrice * qty;
      const canConfirm = this.shopMode === 'buy'
        ? (gameState?.gold || 0) >= totalPrice
        : Boolean(focusedRaw && (focusedRaw.qty ?? 0) > 0);
      this.buttons.register({
        id: 'shop_confirm_action',
        x: 734,
        y: 626,
        w: 506,
        h: 48,
        disabled: !canConfirm,
        onClick: () => {
          const actionQty = slot ? 1 : Math.max(1, Math.min(maxQty, Math.floor(this.shopQty || 1)));
          if (this.shopMode === 'buy') this._buyShopItem(gameState, focused, actionQty);
          else this._sellInventoryItem(gameState, focusedRaw, actionQty);
        },
      });
    }
  }

  updateShop(arg0, arg1, arg2, arg3, arg4) {
    let dt = 0;
    let input = arg0;
    let gameState = arg1;
    let shopType = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      dt = arg0;
      input = arg1;
      gameState = arg2;
      shopType = arg3;
      callbacks = arg4;
    }
    this.elapsed += dt;
    this._tickToast(dt);
    this._syncShopButtons(gameState, shopType, callbacks || {});
    if (!input || !gameState) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'shop_row' && hit.data.idx !== this.shopIndex) {
        this.shopIndex = hit.data.idx;
        this.shopQty = 1;
      }
    }
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }
    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      this._playSfx('cancel');
      this.shopQty = 1;
      callbacks?.onClose?.();
      return;
    }

    const { list, focusedRaw, focused, qty } = this._getShopContext(gameState, shopType);

    const dir = input.getDirPressed?.();
    if (dir === 'left' || dir === 'right') {
      this.shopMode = this.shopMode === 'buy' ? 'sell' : 'buy';
      this.shopIndex = 0;
      this.shopQty = 1;
      this._playSfx('cursor');
    } else if (dir === 'up' && list.length > 0) {
      this.shopIndex = (this.shopIndex - 1 + list.length) % list.length;
      this.shopQty = 1;
      this._playSfx('cursor');
    } else if (dir === 'down' && list.length > 0) {
      this.shopIndex = (this.shopIndex + 1) % list.length;
      this.shopQty = 1;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.() && focused) {
      if (this.shopMode === 'buy') this._buyShopItem(gameState, focused, qty);
      else this._sellInventoryItem(gameState, focusedRaw, qty);
    }
  }

  _renderShopEquipComparisonGrid(ctx, gameState, focused, slot, renderer) {
    const party = (gameState?.party || []).slice(0, 4);
    if (party.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '파티원이 없습니다.', 986, 450, THEME_COLORS.textMuted);
      return;
    }

    party.forEach((hero, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cardX = 726 + col * 266;
      const cardY = 332 + row * 138;
      const cardW = 254;
      const cardH = 126;

      const equippable = canHeroEquip(hero, focused);
      const currentId = hero.equipment?.[slot];
      const isCurrentlyEquipped = currentId === focused.id;
      const currentDef = currentId ? ITEMS?.[currentId] : null;
      const equippedText = currentDef ? `장착중: ${currentDef.name}` : '비어 있음';

      drawWindow(ctx, cardX, cardY, cardW, cardH, {
        alpha: equippable ? 0.94 : 0.55,
        cornerOrnaments: false,
        shadow: false,
        borderOuter: equippable ? THEME_COLORS.bronzeMid : '#3b2b20',
        borderInner: isCurrentlyEquipped
          ? '#ffe394'
          : equippable
            ? '#b38844'
            : '#5a4332',
      });

      ctx.save();
      if (!equippable) {
        ctx.globalAlpha = 0.55;
      }

      drawPortraitBox(
        ctx,
        resolvePortrait(renderer, hero.portraitId || hero.id),
        cardX + 10,
        cardY + 10,
        48,
        hero.name || '',
        equippable ? THEME_COLORS.goldBright : '#7a6858',
      );

      ctx.font = `bold 15px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(
        ctx,
        hero.name || '',
        cardX + 66,
        cardY + 12,
        equippable ? THEME_COLORS.goldHighlight : THEME_COLORS.textMuted,
      );

      ctx.font = `12px ${FONT_FAMILY}`;
      drawTextShadow(
        ctx,
        equippedText,
        cardX + 66,
        cardY + 34,
        currentDef ? THEME_COLORS.textPrimary : THEME_COLORS.textMuted,
      );

      ctx.fillStyle = 'rgba(179, 136, 68, 0.25)';
      ctx.fillRect(cardX + 10, cardY + 64, cardW - 20, 1);

      if (!equippable) {
        ctx.font = `bold 13px ${FONT_FAMILY}`;
        drawTextShadow(ctx, '장착 불가', cardX + 12, cardY + 82, THEME_COLORS.negative);
      } else if (isCurrentlyEquipped) {
        drawBadgePill(ctx, cardX + 12, cardY + 75, 114, 28, '현재 장착중', {
          bgTop: '#4e3914',
          bgBot: '#291c08',
          borderColor: '#ffe394',
          textColor: '#ffe394',
          fontSize: 13,
        });
      } else {
        const deltas = computeEquipStatDeltas(hero, slot, focused);
        if (deltas.length === 0) {
          ctx.font = `13px ${FONT_FAMILY}`;
          drawTextShadow(ctx, '변화 없음', cardX + 12, cardY + 82, THEME_COLORS.textMuted);
        } else {
          deltas.slice(0, 4).forEach((d, di) => {
            const bx = cardX + 10 + (di % 2) * 118;
            const by = cardY + 71 + Math.floor(di / 2) * 25;
            const isPos = d.diff > 0;
            const badgeColor = isPos ? THEME_COLORS.positive : THEME_COLORS.negative;
            const sign = isPos ? '▲+' : '▼';
            drawBadgePill(ctx, bx, by, 112, 21, `${d.label} ${sign}${d.diff}`, {
              bgTop: isPos ? '#183d28' : '#4a181c',
              bgBot: isPos ? '#0d2216' : '#290b0e',
              borderColor: badgeColor,
              textColor: badgeColor,
              fontSize: 12,
            });
          });
        }
      }

      ctx.restore();
    });
  }

  _renderShopQuantityBox(ctx, gameState, unitPrice, qty, maxQty) {
    drawWindow(ctx, 734, 344, 506, 114, {
      alpha: 0.9,
      cornerOrnaments: false,
      shadow: false,
      borderInner: '#8c6636',
    });

    drawBevelButton(ctx, 752, 362, 46, 38, '-', {
      disabled: qty <= 1,
      fontSize: 18,
    });
    drawBevelButton(ctx, 930, 362, 46, 38, '+', {
      disabled: qty >= maxQty,
      fontSize: 18,
    });
    drawBevelButton(ctx, 992, 362, 88, 38, '최대', {
      selected: maxQty > 1 && qty === maxQty,
      disabled: maxQty <= 1,
      fontSize: 15,
    });

    const totalCost = unitPrice * qty;
    const canAfford = this.shopMode === 'sell' || (gameState?.gold || 0) >= totalCost;

    ctx.save();
    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, `수량: ${qty}개`, 864, 381, THEME_COLORS.textPrimary);

    ctx.font = `14px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(
      ctx,
      `${this.shopMode === 'buy' ? '단가' : '판매 단가'}: ${unitPrice} G`,
      754,
      428,
      THEME_COLORS.textMuted,
    );

    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    drawTextShadow(
      ctx,
      `합계: ${totalCost} G`,
      1220,
      428,
      canAfford ? THEME_COLORS.goldHighlight : THEME_COLORS.negative,
    );
    ctx.restore();
  }

  renderShop(ctx, gameState, shopType = 'weapon', renderer = null) {
    if (!ctx || !gameState) return;
    this._syncShopButtons(gameState, shopType, {});
    const isEquip = shopType === 'weapon' || shopType === 'blacksmith' || shopType === 'armor' || shopType === 'equip';

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, 18, 18, 1244, 72, { alpha: 0.96, cornerOrnaments: false });
    drawBevelButton(ctx, 42, 34, 150, 40, '구매', { selected: this.shopMode === 'buy', fontSize: 17 });
    drawBevelButton(ctx, 204, 34, 150, 40, '판매', { selected: this.shopMode === 'sell', fontSize: 17 });
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, isEquip ? '엘름하트 대장간 (무기·방어구)' : '약초·잡화 상점', 640, 54, THEME_COLORS.textGold);
    ctx.textAlign = 'right';
    drawTextShadow(ctx, `보유 골드: ${gameState.gold ?? 0} G`, 1072, 54, THEME_COLORS.goldHighlight);
    drawBevelButton(ctx, 1094, 34, 150, 40, '나가기 (Esc)', { accent: '#631d25', fontSize: 15 });

    drawWindow(ctx, 18, 98, 684, 598, { alpha: 0.95, filigree: true });
    const { list, focusedRaw, focused, slot, unitPrice, maxQty, qty } = this._getShopContext(gameState, shopType);

    if (list.length === 0) {
      ctx.font = `17px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '품목이 없습니다.', 360, 320, THEME_COLORS.textMuted);
    } else {
      list.slice(0, 9).forEach((entry, idx) => {
        const def = this.shopMode === 'buy' ? entry : entry.def;
        const price = this.shopMode === 'buy'
          ? def.price
          : (def.sellPrice ?? Math.max(1, Math.floor((def.price || 10) * 0.5)));
        const owned = gameState.inventory?.[def.id] || 0;
        const canAfford = this.shopMode === 'sell' || (gameState.gold || 0) >= price;
        drawBevelButton(
          ctx,
          40,
          112 + idx * 52,
          640,
          46,
          `${def.name} (보유 ${owned})`,
          {
            selected: idx === this.shopIndex,
            disabled: !canAfford,
            align: 'left',
            fontSize: 16,
            subLabel: `${price} G`,
            subColor: canAfford ? THEME_COLORS.goldHighlight : THEME_COLORS.negative,
            ...itemIconOptions(renderer, def),
          },
        );
      });
    }

    // Right: comparison & description panel
    drawWindow(ctx, 712, 98, 550, 598, { alpha: 0.95, filigree: true, title: '장비 비교 & 상세 정보' });
    if (focused) {
      drawItemIconBox(ctx, resolveItemIcon(renderer, focused.id), 734, 124, 76, {
        borderColor: getItemAccentColor(focused),
      });
      ctx.font = `bold 21px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, focused.name, 826, 128, THEME_COLORS.goldHighlight);
      ctx.font = `14px ${FONT_FAMILY}`;
      const priceLabel = this.shopMode === 'buy' ? `구매가 ${unitPrice} G` : `판매가 ${unitPrice} G`;
      drawTextShadow(
        ctx,
        `${itemTypeLabel(focused)} · ${priceLabel} · 보유 ${gameState.inventory?.[focused.id] || 0}`,
        826,
        160,
        THEME_COLORS.textMuted,
      );

      ctx.font = `15px ${FONT_FAMILY}`;
      const descLines = wrapKoreanText(ctx, focused.desc || focused.description || '', 414);
      descLines.slice(0, 3).forEach((line, i) => {
        drawTextShadow(ctx, line, 826, 186 + i * 24, THEME_COLORS.textPrimary);
      });
      const statLine = formatItemStatsSummary(focused);
      if (statLine) {
        ctx.font = `bold 15px ${FONT_FAMILY}`;
        drawTextShadow(ctx, statLine, 734, 296, THEME_COLORS.positive);
      }

      if (slot) {
        this._renderShopEquipComparisonGrid(ctx, gameState, focused, slot, renderer);
      } else {
        this._renderShopQuantityBox(ctx, gameState, unitPrice, qty, maxQty);
      }

      const totalPrice = unitPrice * qty;
      const canConfirm = this.shopMode === 'buy'
        ? (gameState.gold || 0) >= totalPrice
        : Boolean(focusedRaw && (focusedRaw.qty ?? 0) > 0);
      drawBevelButton(
        ctx,
        734,
        626,
        506,
        48,
        this.shopMode === 'buy' ? '구매하기 (Enter)' : '판매하기 (Enter)',
        {
          selected: canConfirm,
          disabled: !canConfirm,
          accent: canConfirm ? '#5a2228' : null,
          fontSize: 18,
          subLabel: `${totalPrice} G`,
          subColor: canConfirm ? THEME_COLORS.goldHighlight : THEME_COLORS.negative,
        },
      );
    }

    if (this.toastText) {
      drawBadgePill(ctx, 120, 634, 480, 38, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 15,
      });
    }
    ctx.restore();
  }

  // ==================== ADVENTURER'S GUILD BOARD ====================

  _acceptOrClaimQuest(quest, gameState, worldEngine) {
    if (!quest || !gameState) return;
    const status = getQuestStatus(quest, gameState, worldEngine);
    if (status === '미수락') {
      if (worldEngine && typeof worldEngine.acceptQuest === 'function') {
        worldEngine.acceptQuest(gameState, quest.id);
      } else {
        if (!gameState.quests) gameState.quests = { active: {}, progress: {}, completed: {} };
        gameState.quests.active[quest.id] = true;
        gameState.quests.progress[quest.id] = gameState.quests.progress[quest.id] || 0;
      }
      this._playSfx('confirm');
      this._showToast(`의뢰 [${quest.title || quest.name}] 수락!`);
    } else if (status === '완료 가능') {
      if (worldEngine && typeof worldEngine.claimQuestReward === 'function') {
        worldEngine.claimQuestReward(gameState, quest.id);
      } else if (worldEngine && typeof worldEngine.completeQuest === 'function') {
        worldEngine.completeQuest(quest.id);
      } else {
        gameState.quests.completed[quest.id] = true;
        delete gameState.quests.active[quest.id];
        const gold = quest.rewardGold ?? quest.rewards?.gold ?? 0;
        gameState.gold = (gameState.gold || 0) + gold;
        const rewardItems = quest.rewardItems || quest.rewards?.items || [];
        rewardItems.forEach((ri) => {
          const itemId = typeof ri === 'string' ? ri : (ri.itemId || ri.id);
          const qty = typeof ri === 'object' ? (ri.qty ?? ri.count ?? 1) : 1;
          gameState.inventory[itemId] = (gameState.inventory[itemId] || 0) + qty;
        });
      }
      this._playSfx('levelup');
      this._showToast(`의뢰 [${quest.title || quest.name}] 보상 수령 완료!`);
    } else {
      this._playSfx('cancel');
    }
  }

  _syncGuildButtons(gameState, worldEngine, callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'guild_close',
      x: 1084,
      y: 36,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cancel');
        callbacks?.onClose?.();
      },
    });

    const quests = getAllQuests();
    quests.forEach((q, idx) => {
      const qy = 120 + idx * 136;
      const status = getQuestStatus(q, gameState, worldEngine);
      const actionable = status === '미수락' || status === '완료 가능';
      this.buttons.register({
        id: `guild_action_${q.id}`,
        x: 1018,
        y: qy + 38,
        w: 196,
        h: 46,
        disabled: !actionable,
        data: { type: 'guild_quest', idx, quest: q },
        onClick: () => {
          this.guildIndex = idx;
          this._acceptOrClaimQuest(q, gameState, worldEngine);
        },
      });
    });
  }

  updateGuild(arg0, arg1, arg2, arg3, arg4) {
    let dt = 0;
    let input = arg0;
    let gameState = arg1;
    let worldEngine = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      dt = arg0;
      input = arg1;
      gameState = arg2;
      worldEngine = arg3;
      callbacks = arg4;
    }
    this.elapsed += dt;
    this._tickToast(dt);
    this._syncGuildButtons(gameState, worldEngine, callbacks || {});
    if (!input || !gameState) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, true);
      if (hit?.data?.type === 'guild_quest') this.guildIndex = hit.data.idx;
    }
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }
    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      this._playSfx('cancel');
      callbacks?.onClose?.();
      return;
    }

    const quests = getAllQuests();
    const dir = input.getDirPressed?.();
    if (dir === 'up' && quests.length > 0) {
      this.guildIndex = (this.guildIndex - 1 + quests.length) % quests.length;
      this._playSfx('cursor');
    } else if (dir === 'down' && quests.length > 0) {
      this.guildIndex = (this.guildIndex + 1) % quests.length;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.() && quests[this.guildIndex]) {
      this._acceptOrClaimQuest(quests[this.guildIndex], gameState, worldEngine);
    }
  }

  renderGuild(ctx, gameState, worldEngine, renderer = null) {
    if (!ctx || !gameState) return;
    this._syncGuildButtons(gameState, worldEngine, {});

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, 24, 22, 1232, 674, { alpha: 0.96, filigree: true, title: '모험가 길드 의뢰 게시판' });
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawPortraitBox(ctx, resolvePortrait(renderer, 'npc_guild'), 46, 36, 56, '그렉', THEME_COLORS.goldBright);
    drawTextShadow(ctx, `길드장 그렉: "실력 있는 모험가라면 의뢰를 완수하고 보상을 받아가게!"   |   보유 골드: ${gameState.gold ?? 0} G`, 116, 56, THEME_COLORS.textPrimary);
    drawBevelButton(ctx, 1084, 36, 150, 40, '나가기 (Esc)', { accent: '#631d25', fontSize: 15 });

    const quests = getAllQuests();
    quests.forEach((q, idx) => {
      const qy = 120 + idx * 136;
      const status = getQuestStatus(q, gameState, worldEngine);
      const prog = gameState?.quests?.progress?.[q.id] || 0;
      const target = q.targetCount ?? q.requiredCount ?? q.count ?? 1;
      const sel = idx === this.guildIndex;

      drawWindow(ctx, 44, qy, 1190, 122, {
        alpha: 0.92,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });

      const statusColor = status === '완료 가능'
        ? THEME_COLORS.positive
        : status === '진행중'
          ? THEME_COLORS.goldHighlight
          : status === '보상 수령'
            ? '#8f7d67'
            : THEME_COLORS.textMuted;

      ctx.font = `bold 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, q.title || q.name || q.id, 66, qy + 18, THEME_COLORS.textGold);
      drawTextShadow(ctx, `[${status}] (${Math.min(prog, target)}/${target})`, 430, qy + 20, statusColor);

      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, q.desc || q.description || '', 66, qy + 52, THEME_COLORS.textPrimary);

      drawRewardRow(ctx, renderer, q, 66, qy + 80, 30, 15);

      const btnLabel = status === '미수락'
        ? '의뢰 수락'
        : status === '완료 가능'
          ? '보상 수령!'
          : status === '진행중'
            ? '진행중'
            : '완료됨';
      drawBevelButton(ctx, 1018, qy + 38, 196, 46, btnLabel, {
        selected: sel && (status === '미수락' || status === '완료 가능'),
        disabled: status === '진행중' || status === '보상 수령',
        accent: status === '완료 가능' ? '#256b43' : null,
        fontSize: 17,
      });
    });

    if (this.toastText) {
      drawBadgePill(ctx, 420, 650, 440, 38, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 15,
      });
    }
    ctx.restore();
  }

  // ==================== ENDING SCREEN ====================

  _syncEndingButtons(gameState, saveManager, callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'ending_save_clear',
      x: 376,
      y: 620,
      w: 244,
      h: 50,
      data: { idx: 0 },
      onClick: () => {
        this.endingIndex = 0;
        if (callbacks?.onSaveClear) callbacks.onSaveClear();
        else saveManager?.save(SAVE_SLOTS.SLOT_1, gameState, '클리어 데이터');
        this._playSfx('confirm');
        this._showToast('클리어 데이터가 슬롯 1에 저장되었습니다!');
      },
    });
    this.buttons.register({
      id: 'ending_title',
      x: 660,
      y: 620,
      w: 244,
      h: 50,
      data: { idx: 1 },
      onClick: () => {
        this.endingIndex = 1;
        this._playSfx('confirm');
        callbacks?.onTitle?.();
      },
    });
  }

  updateEnding(arg0, arg1, arg2, arg3, arg4) {
    let dt = 0;
    let input = arg0;
    let gameState = arg1;
    let saveManager = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      dt = arg0;
      input = arg1;
      gameState = arg2;
      saveManager = arg3;
      callbacks = arg4;
    }
    this.elapsed += dt;
    this._tickToast(dt);
    this._syncEndingButtons(gameState, saveManager, callbacks || {});
    if (!input) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data && typeof hit.data.idx === 'number') this.endingIndex = hit.data.idx;
    }
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }

    const dir = input.getDirPressed?.();
    if (dir === 'left' || dir === 'right') {
      this.endingIndex = this.endingIndex === 0 ? 1 : 0;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      if (this.endingIndex === 0) {
        if (callbacks?.onSaveClear) callbacks.onSaveClear();
        else saveManager?.save(SAVE_SLOTS.SLOT_1, gameState, '클리어 데이터');
        this._playSfx('confirm');
        this._showToast('클리어 데이터가 슬롯 1에 저장되었습니다!');
      } else {
        this._playSfx('confirm');
        callbacks?.onTitle?.();
      }
    }
  }

  renderEnding(ctx, gameState, renderer = null, time = 0) {
    if (!ctx || !gameState) return;
    this._syncEndingButtons(gameState, null, {});
    const t = time || this.elapsed;

    ctx.save();
    // Dawn sky gradient
    if (typeof ctx.createLinearGradient === 'function') {
      const g = ctx.createLinearGradient(0, 0, 0, DISPLAY_HEIGHT);
      if (g && typeof g.addColorStop === 'function') {
        g.addColorStop(0, '#182b63');
        g.addColorStop(0.5, '#994e66');
        g.addColorStop(1, '#f2b872');
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = '#283668';
      }
    } else {
      ctx.fillStyle = '#283668';
    }
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Floating dawn motes
    for (let i = 0; i < 28; i += 1) {
      const x = (i * 197 + 60) % DISPLAY_WIDTH;
      const y = DISPLAY_HEIGHT - (((t * (18 + (i % 4) * 8) + i * 71) % DISPLAY_HEIGHT));
      ctx.fillStyle = 'rgba(255, 245, 196, 0.55)';
      ctx.fillRect(x, y, 4, 4);
    }

    drawWindow(ctx, 110, 44, 1060, 548, { alpha: 0.92, filigree: true });
    drawCrestRibbon(ctx, DISPLAY_WIDTH / 2, 44, 360, 'EPILOGUE · A TEAR OF VERMILLION');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `bold 34px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '에필로그 · 홍연의 여명', DISPLAY_WIDTH / 2, 74, THEME_COLORS.goldHighlight);

    ctx.font = `17px ${FONT_FAMILY}`;
    const epilogue = '심연의 집행관 발렌이 쓰러지고, 홍연의 물방울은 다시금 평온한 빛을 되찾았다. 카이엔과 세리아, 레이븐, 아이라는 엘름하트 성당 위로 떠오르는 따스한 여명을 바라보며 에스텔리아의 새로운 내일을 약속한다.';
    const lines = wrapKoreanText(ctx, epilogue, 920);
    lines.forEach((line, i) => {
      drawTextShadow(ctx, line, DISPLAY_WIDTH / 2, 134 + i * 28, THEME_COLORS.textPrimary);
    });

    // Party portraits row
    const party = gameState.party || [];
    const startX = DISPLAY_WIDTH / 2 - (party.length * 144 - 24) / 2;
    party.slice(0, 4).forEach((hero, idx) => {
      const px = startX + idx * 144;
      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, px, 232, 120, hero.name, THEME_COLORS.goldBright);
      ctx.font = `bold 16px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, `${hero.name} Lv.${hero.level}`, px + 60, 360, '#fff7de');
    });

    // Stats & Rank card
    const rank = computeClearRank(gameState);
    const stats = gameState.stats || {};
    drawWindow(ctx, 210, 404, 860, 160, { alpha: 0.85, cornerOrnaments: false });
    ctx.font = `bold 28px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `최종 평가 RANK ${rank}`, 248, 430, '#ffe678');

    ctx.font = `17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `플레이 시간: ${formatDuration(gameState.playTimeSec)}`, 248, 484, '#e6eeff');
    drawTextShadow(ctx, `전투 승리: ${stats.battlesWon ?? 0}회`, 248, 516, '#e6eeff');
    drawTextShadow(ctx, `격파한 적: ${stats.enemiesDefeated ?? 0}체`, 610, 484, '#e6eeff');
    drawTextShadow(ctx, `최대 피해량: ${stats.maxDamageDealt ?? 0}`, 610, 516, '#e6eeff');

    drawBevelButton(ctx, 376, 620, 244, 50, '클리어 저장', {
      selected: this.endingIndex === 0,
      accent: '#235940',
      fontSize: 18,
    });
    drawBevelButton(ctx, 660, 620, 244, 50, '타이틀로', {
      selected: this.endingIndex === 1,
      fontSize: 18,
    });

    if (this.toastText) {
      drawBadgePill(ctx, 420, 574, 440, 36, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 15,
      });
    }
    ctx.restore();
  }
}

__exports.MenuUI = MenuUI;

  });

  // --- src/ui/mobileOverlay.mjs ---
  __define('src/ui/mobileOverlay.mjs', function(__require, __exports) {
const { SCENES } = __require('src/core/constants.mjs');

const SCENE_HINTS = Object.freeze({
  [SCENES.TITLE]: ['시작', '뒤로'],
  [SCENES.FIELD]: ['대화·조사', '메뉴'],
  [SCENES.DIALOGUE]: ['다음', '계속'],
  [SCENES.MENU]: ['선택', '닫기'],
  [SCENES.SHOP]: ['구매·판매', '나가기'],
  [SCENES.GUILD]: ['수락·완료', '나가기'],
  [SCENES.BATTLE]: ['결정', '취소'],
  [SCENES.ENDING]: ['결정', '확인'],
});

const SCREEN_MODE_ORDER = ['wide', 'zoom', 'fit'];
const SCREEN_MODE_LABELS = Object.freeze({
  wide: '화면: 채움',
  zoom: '화면: 확대',
  fit: '화면: 16:9',
});
const STORAGE_KEY_SCREEN_MODE = 'estellia_screen_mode';
const STORAGE_KEY_BANNER_DISMISSED = 'estellia_pwa_banner_dismissed';

class MobileOverlayController {
  constructor(input, options = {}) {
    this.input = input;
    this.onSyncViewport = typeof options.onSyncViewport === 'function' ? options.onSyncViewport : null;
    this.attached = false;
    this.stickTouchId = null;
    this.stickMouseDown = false;
    this.sprintOn = false;
    this.screenMode = 'fit';
    this._lastTouchMs = 0;
    this._deferredPrompt = null;
    this._autoFsAttempted = false;
    this._bannerDismissed = false;
    this._cleanups = [];
    this._resizeTimers = [];
    this.els = {};
  }

  _isMobileViewport() {
    if (typeof window === 'undefined') return false;
    const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    const isCompact = (window.innerWidth || 1280) <= 960 || (window.innerHeight || 720) <= 560;
    return isCoarse || isCompact;
  }

  _detectInitialScreenMode() {
    if (typeof window === 'undefined') return 'fit';
    try {
      const saved = window.localStorage?.getItem(STORAGE_KEY_SCREEN_MODE);
      if (saved === 'wide' || saved === 'zoom' || saved === 'fit') {
        return saved;
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
    return this._isMobileViewport() ? 'wide' : 'fit';
  }

  _isStandaloneApp() {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.navigator?.standalone ||
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: fullscreen)')?.matches
    );
  }

  _isIosDevice() {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator?.userAgent || '';
    const platform = window.navigator?.platform || '';
    const maxTouch = window.navigator?.maxTouchPoints || 0;
    return /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
  }

  _canNativeFullscreen() {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement;
    if (!root) return false;
    return Boolean(
      (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      (typeof root.requestFullscreen === 'function' || typeof root.webkitRequestFullscreen === 'function')
    );
  }

  async _tryEnterFullscreen() {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement;
    if (!root || !this._canNativeFullscreen()) return false;
    try {
      if (root.requestFullscreen) await root.requestFullscreen();
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      window.screen?.orientation?.lock?.('landscape')?.catch?.(() => {});
      this._scheduleViewportSync();
      return true;
    } catch {
      return false;
    }
  }

  _readBannerDismissed() {
    if (this._bannerDismissed) return true;
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage?.getItem(STORAGE_KEY_BANNER_DISMISSED) === '1';
    } catch {
      return false;
    }
  }

  _dismissBanner() {
    this._bannerDismissed = true;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage?.setItem(STORAGE_KEY_BANNER_DISMISSED, '1');
      } catch {
        // Ignore storage restrictions
      }
    }
    this._syncInstallUi();
  }

  async triggerInstall() {
    if (this._deferredPrompt && typeof this._deferredPrompt.prompt === 'function') {
      const promptEvent = this._deferredPrompt;
      this._deferredPrompt = null;
      if (typeof window !== 'undefined') {
        window.__DEFERRED_INSTALL_PROMPT__ = null;
      }
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          this._dismissBanner();
        }
      } catch {
        // Ignore user prompt cancellations
      }
      this._syncInstallUi();
      return 'prompted';
    }

    if (this._isIosDevice() && this.els.iosModal) {
      this.els.iosModal.hidden = false;
      return 'ios_guide';
    }
    return 'unavailable';
  }

  attach() {
    if (this.attached || typeof document === 'undefined') return;
    const stick = document.getElementById('vpad-stick');
    const knob = document.getElementById('vpad-knob');
    const btnA = document.getElementById('btn-confirm');
    const btnB = document.getElementById('btn-cancel');
    if (!stick || !knob || !btnA || !btnB) return;

    this.attached = true;
    this.els = {
      shell: document.getElementById('app-shell') || document.body,
      canvas: document.getElementById('game-canvas'),
      stick,
      knob,
      arrows: Array.from(stick.querySelectorAll('[data-dir]')),
      btnA,
      btnB,
      subA: document.getElementById('btn-confirm-sub'),
      subB: document.getElementById('btn-cancel-sub'),
      btnSprint: document.getElementById('btn-sprint'),
      btnMap: document.getElementById('btn-map'),
      btnPadToggle: document.getElementById('btn-pad-toggle'),
      btnLegendPad: document.getElementById('btn-legend-pad'),
      btnScreenMode: document.getElementById('btn-screen-mode'),
      btnLegendScreen: document.getElementById('btn-legend-screen'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      btnInstallApp: document.getElementById('btn-install-app'),
      pwaBanner: document.getElementById('pwa-install-banner'),
      pwaBannerText: document.getElementById('pwa-banner-text'),
      pwaBannerAction: document.getElementById('btn-pwa-banner-action'),
      pwaBannerClose: document.getElementById('btn-pwa-banner-close'),
      iosModal: document.getElementById('ios-fs-modal'),
      iosModalClose: document.getElementById('btn-ios-fs-close'),
    };

    this.screenMode = this._detectInitialScreenMode();
    if (typeof window !== 'undefined' && window.__DEFERRED_INSTALL_PROMPT__) {
      this._deferredPrompt = window.__DEFERRED_INSTALL_PROMPT__;
    }

    const on = (el, evt, fn, opts) => {
      if (!el) return;
      el.addEventListener(evt, fn, opts);
      this._cleanups.push(() => el.removeEventListener(evt, fn, opts));
    };

    const updateStickFromClient = (clientX, clientY) => {
      const rect = stick.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(20, rect.width * 0.34);
      let dx = (clientX - cx) / maxR;
      let dy = (clientY - cy) / maxR;
      const mag = Math.hypot(dx, dy);
      if (mag > 1) {
        dx /= mag;
        dy /= mag;
      }
      knob.style.transform = `translate3d(${(dx * maxR).toFixed(1)}px, ${(dy * maxR).toFixed(1)}px, 0)`;

      const activeDir = Math.hypot(dx, dy) >= 0.36
        ? (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'))
        : null;
      for (const arr of this.els.arrows) {
        arr.classList.toggle('is-lit', arr.dataset.dir === activeDir);
      }
      this.input?.setVirtualStick?.(dx, dy);
    };

    const resetStick = () => {
      this.stickTouchId = null;
      this.stickMouseDown = false;
      knob.style.transform = 'translate3d(0px, 0px, 0px)';
      for (const arr of this.els.arrows) arr.classList.remove('is-lit');
      this.input?.setVirtualStick?.(0, 0);
    };

    on(stick, 'touchstart', (e) => {
      e.preventDefault();
      this._lastTouchMs = Date.now();
      const t = e.changedTouches?.[0];
      if (!t) return;
      this.stickTouchId = t.identifier;
      updateStickFromClient(t.clientX, t.clientY);
    }, { passive: false });

    on(stick, 'touchmove', (e) => {
      e.preventDefault();
      const list = e.touches;
      let match = null;
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].identifier === this.stickTouchId) {
          match = list[i];
          break;
        }
      }
      if (match) updateStickFromClient(match.clientX, match.clientY);
    }, { passive: false });

    const onStickTouchEnd = (e) => {
      e.preventDefault();
      const list = e.touches;
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].identifier === this.stickTouchId) return;
      }
      resetStick();
    };
    on(stick, 'touchend', onStickTouchEnd, { passive: false });
    on(stick, 'touchcancel', onStickTouchEnd, { passive: false });

    on(stick, 'mousedown', (e) => {
      if (Date.now() - this._lastTouchMs < 450) return;
      this.stickMouseDown = true;
      updateStickFromClient(e.clientX, e.clientY);
    });
    if (typeof window !== 'undefined') {
      on(window, 'mousemove', (e) => {
        if (this.stickMouseDown) updateStickFromClient(e.clientX, e.clientY);
      });
      on(window, 'mouseup', () => {
        if (this.stickMouseDown) resetStick();
      });
    }

    const bindActionBtn = (el, onPress) => {
      if (!el) return;
      on(el, 'touchstart', (e) => {
        e.preventDefault();
        this._lastTouchMs = Date.now();
        el.classList.add('is-active');
        onPress();
      }, { passive: false });
      on(el, 'touchend', (e) => {
        e.preventDefault();
        el.classList.remove('is-active');
      }, { passive: false });
      on(el, 'touchcancel', () => el.classList.remove('is-active'));
      on(el, 'mousedown', (e) => {
        if (Date.now() - this._lastTouchMs < 450) return;
        e.preventDefault();
        el.classList.add('is-active');
        onPress();
      });
      on(el, 'mouseup', () => el.classList.remove('is-active'));
      on(el, 'mouseleave', () => el.classList.remove('is-active'));
    };

    bindActionBtn(btnA, () => this.input?.tapConfirm?.());
    bindActionBtn(btnB, () => this.input?.tapCancel?.());
    bindActionBtn(this.els.btnMap, () => this.input?.tapMap?.());
    bindActionBtn(this.els.btnSprint, () => {
      this.sprintOn = !this.sprintOn;
      this.els.btnSprint.classList.toggle('is-toggled', this.sprintOn);
      this.input?.setVirtualSprint?.(this.sprintOn);
    });

    // Android Chrome / Samsung Internet: enter true fullscreen automatically on first gameplay tap
    const maybeAutoFullscreen = () => {
      if (this._autoFsAttempted) return;
      this._autoFsAttempted = true;
      if (!this._isMobileViewport() || this._isStandaloneApp()) return;
      if (document.fullscreenElement || document.webkitFullscreenElement) return;
      if (!this._canNativeFullscreen()) return;
      this._tryEnterFullscreen();
    };
    on(this.els.canvas, 'touchend', maybeAutoFullscreen);
    on(this.els.canvas, 'click', maybeAutoFullscreen);
    on(btnA, 'touchend', maybeAutoFullscreen);
    on(btnA, 'click', maybeAutoFullscreen);

    const togglePad = (e) => {
      e?.preventDefault?.();
      const body = document.body;
      const deck = document.getElementById('mobile-deck');
      const currentlyVisible = deck
        ? window.getComputedStyle(deck).display !== 'none'
        : body.classList.contains('pad-visible');
      if (currentlyVisible) {
        body.classList.remove('pad-visible');
        body.classList.add('pad-hidden');
      } else {
        body.classList.remove('pad-hidden');
        body.classList.add('pad-visible');
      }
      this._syncPadToggleLabel();
      this._scheduleViewportSync();
    };

    on(this.els.btnPadToggle, 'click', togglePad);
    on(this.els.btnLegendPad, 'click', togglePad);

    const cycleScreenMode = (e) => {
      e?.preventDefault?.();
      const idx = SCREEN_MODE_ORDER.indexOf(this.screenMode);
      const nextMode = SCREEN_MODE_ORDER[(idx + 1) % SCREEN_MODE_ORDER.length];
      this.setScreenMode(nextMode);
    };

    on(this.els.btnScreenMode, 'click', cycleScreenMode);
    on(this.els.btnLegendScreen, 'click', cycleScreenMode);

    on(this.els.btnInstallApp, 'click', (e) => {
      e?.preventDefault?.();
      this.triggerInstall();
    });
    on(this.els.pwaBannerAction, 'click', (e) => {
      e?.preventDefault?.();
      this.triggerInstall();
    });
    on(this.els.pwaBannerClose, 'click', (e) => {
      e?.preventDefault?.();
      this._dismissBanner();
    });

    const closeIosModal = (e) => {
      e?.preventDefault?.();
      if (this.els.iosModal) {
        this.els.iosModal.hidden = true;
      }
    };
    on(this.els.iosModalClose, 'click', closeIosModal);
    on(this.els.iosModal, 'click', (e) => {
      if (e.target === this.els.iosModal) closeIosModal(e);
    });

    on(this.els.btnFullscreen, 'click', async (e) => {
      e?.preventDefault?.();
      const doc = document;
      const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (activeFs) {
        try {
          if (doc.exitFullscreen) await doc.exitFullscreen();
          else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
        } catch {
          // Ignore exit errors
        }
        this._scheduleViewportSync();
        return;
      }

      if (await this._tryEnterFullscreen()) {
        return;
      }

      // iPhone Safari disables Fullscreen API in browser tabs -> show 2-second guide
      if (this.els.iosModal) {
        this.els.iosModal.hidden = false;
      }
    });

    if (typeof window !== 'undefined') {
      const handleResize = () => this._scheduleViewportSync();
      on(window, 'resize', handleResize);
      on(window, 'orientationchange', handleResize);
      on(document, 'fullscreenchange', handleResize);
      on(document, 'webkitfullscreenchange', handleResize);
      if (window.visualViewport) {
        on(window.visualViewport, 'resize', handleResize);
      }

      on(window, 'beforeinstallprompt', (e) => {
        e.preventDefault?.();
        this._deferredPrompt = e;
        window.__DEFERRED_INSTALL_PROMPT__ = e;
        this._syncInstallUi();
      });
      on(window, 'estellia:installable', () => {
        if (window.__DEFERRED_INSTALL_PROMPT__) {
          this._deferredPrompt = window.__DEFERRED_INSTALL_PROMPT__;
        }
        this._syncInstallUi();
      });
      on(window, 'appinstalled', () => {
        this._deferredPrompt = null;
        window.__DEFERRED_INSTALL_PROMPT__ = null;
        this._dismissBanner();
      });
    }

    this._applyViewportLayout();
    this._syncPadToggleLabel();
    this._syncInstallUi();
  }

  _syncInstallUi() {
    if (typeof document === 'undefined') return;
    const standalone = this._isStandaloneApp();
    const isIos = this._isIosDevice();
    const hasPrompt = Boolean(this._deferredPrompt);
    const mobile = this._isMobileViewport();
    const showInstallPill = !standalone && (hasPrompt || (isIos && mobile));
    const showBanner = showInstallPill && mobile && !this._readBannerDismissed();

    if (this.els.btnInstallApp) {
      this.els.btnInstallApp.hidden = !showInstallPill;
      this.els.btnInstallApp.textContent = hasPrompt ? '앱 설치' : '전체화면 앱';
    }

    if (this.els.pwaBanner) {
      this.els.pwaBanner.hidden = !showBanner;
    }
    if (showBanner && this.els.pwaBannerText && this.els.pwaBannerAction) {
      if (hasPrompt) {
        this.els.pwaBannerText.textContent = '앱으로 설치하면 주소창 없이 전체화면 · 오프라인으로 실행됩니다.';
        this.els.pwaBannerAction.textContent = '앱 설치';
      } else {
        this.els.pwaBannerText.textContent = '브라우저 바 없이 100% 전체화면으로 실행하려면 홈 화면에 추가하세요.';
        this.els.pwaBannerAction.textContent = '설치 방법';
      }
    }
  }

  setScreenMode(mode) {
    const valid = mode === 'wide' || mode === 'zoom' || mode === 'fit' ? mode : 'wide';
    this.screenMode = valid;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage?.setItem(STORAGE_KEY_SCREEN_MODE, valid);
      } catch {
        // Ignore storage restrictions
      }
    }
    this._applyViewportLayout();
    this._scheduleViewportSync();
  }

  _scheduleViewportSync() {
    this._applyViewportLayout();
    if (typeof setTimeout !== 'function') return;
    while (this._resizeTimers.length > 0) {
      clearTimeout(this._resizeTimers.pop());
    }
    for (const delay of [80, 260]) {
      this._resizeTimers.push(
        setTimeout(() => {
          if (this.attached) this._applyViewportLayout();
        }, delay)
      );
    }
  }

  _applyViewportLayout() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const vw = Math.max(240, Math.round(window.visualViewport?.width || window.innerWidth || 1280));
    const vh = Math.max(180, Math.round(window.visualViewport?.height || window.innerHeight || 720));
    const rootStyle = document.documentElement?.style;
    if (rootStyle) {
      rootStyle.setProperty('--app-w', `${vw}px`);
      rootStyle.setProperty('--app-h', `${vh}px`);
    }

    const body = document.body;
    if (body) {
      body.classList.toggle('screen-wide', this.screenMode === 'wide');
      body.classList.toggle('screen-zoom', this.screenMode === 'zoom');
      body.classList.toggle('screen-fit', this.screenMode === 'fit');
      body.classList.toggle('is-standalone', this._isStandaloneApp());
    }

    const label = SCREEN_MODE_LABELS[this.screenMode] || SCREEN_MODE_LABELS.wide;
    if (this.els.btnScreenMode) this.els.btnScreenMode.textContent = label;
    if (this.els.btnLegendScreen) this.els.btnLegendScreen.textContent = label;

    if (this.els.btnFullscreen) {
      const inFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      this.els.btnFullscreen.textContent = inFs ? '창모드' : '전체화면';
      this.els.btnFullscreen.style.display = this._isStandaloneApp() ? 'none' : '';
    }

    this._syncInstallUi();

    const canvas = this.els.canvas || document.getElementById('game-canvas');
    const rect = canvas?.getBoundingClientRect?.();
    const cssW = rect && rect.width > 0 ? rect.width : vw;
    const cssH = rect && rect.height > 0 ? rect.height : vh;
    this.onSyncViewport?.(this.screenMode, cssW, cssH);
  }

  _syncPadToggleLabel() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const deck = document.getElementById('mobile-deck');
    const visible = deck ? window.getComputedStyle(deck).display !== 'none' : false;
    if (this.els.btnPadToggle) {
      this.els.btnPadToggle.textContent = visible ? '패드 OFF' : '패드 ON';
    }
    if (this.els.btnLegendPad) {
      this.els.btnLegendPad.textContent = visible ? '가상패드 숨김' : '가상패드 켜기';
    }
  }

  syncState(scene, battlePhase = null, menuUI = null) {
    if (!this.attached) return;
    let [hintA, hintB] = SCENE_HINTS[scene] || ['확인', '취소'];
    if (scene === SCENES.BATTLE) {
      if (battlePhase === 'MOVE_SELECT' || battlePhase === 'TARGET_SELECT') {
        hintA = '확정';
        hintB = '취소';
      } else if (battlePhase === 'VICTORY') {
        hintA = '완료';
        hintB = '확인';
      }
    }
    if (this.els.subA && this.els.subA.textContent !== hintA) {
      this.els.subA.textContent = hintA;
    }
    if (this.els.subB && this.els.subB.textContent !== hintB) {
      this.els.subB.textContent = hintB;
    }
    if (this.els.btnMap && menuUI) {
      this.els.btnMap.classList.toggle('is-toggled', Boolean(menuUI.showMinimap));
    }
  }

  detach() {
    while (this._resizeTimers.length > 0) {
      clearTimeout(this._resizeTimers.pop());
    }
    while (this._cleanups.length > 0) {
      const fn = this._cleanups.pop();
      fn();
    }
    this.attached = false;
  }
}

__exports.MobileOverlayController = MobileOverlayController;

  });

  // --- src/main.mjs ---
  __define('src/main.mjs', function(__require, __exports) {
const {
  SCENES,
  SAVE_SLOTS,
  TILE_SIZE,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  PIXEL_SCALE,
} = __require('src/core/constants.mjs');
const { createInitialGameState } = __require('src/core/contracts.mjs');
const { createRNG } = __require('src/core/rng.mjs');
const { InputManager } = __require('src/core/input.mjs');
const { SaveManager } = __require('src/core/save.mjs');
const { getStarterParty, createRecruitHero } = __require('src/data/heroes.mjs');
const { getItem } = __require('src/data/items.mjs');
const { getMap } = __require('src/data/maps.mjs');
const { Renderer } = __require('src/gfx/renderer.mjs');
const { SoundEngine } = __require('src/audio/soundEngine.mjs');
const { WorldEngine } = __require('src/world/worldEngine.mjs');
const { BattleEngine } = __require('src/combat/battleEngine.mjs');
const { DialogueUI } = __require('src/ui/dialogueUI.mjs');
const { BattleUI } = __require('src/ui/battleUI.mjs');
const { MenuUI } = __require('src/ui/menuUI.mjs');
const { MobileOverlayController } = __require('src/ui/mobileOverlay.mjs');
const { drawBadgePill, FONT_FAMILY, THEME_COLORS } = __require('src/ui/uiTheme.mjs');

class GameApp {
  constructor(displayCanvas, options = {}) {
    this.canvas = displayCanvas;
    this.assets = options.assets || (typeof globalThis !== 'undefined' ? globalThis.__GAME_ASSETS__ : null);
    this.rng = options.rng || createRNG(options.seed ?? 20261216);
    this.saveManager = options.saveManager || new SaveManager(options.storage || null);
    this.input = options.input || new InputManager(displayCanvas);
    this.soundEngine = options.soundEngine || new SoundEngine();
    this.renderer = options.renderer || new Renderer(displayCanvas, this.assets);
    this.worldEngine = options.worldEngine || new WorldEngine();
    this.dialogueUI = options.dialogueUI || new DialogueUI(this.soundEngine);
    this.battleUI = options.battleUI || new BattleUI(this.soundEngine);
    this.menuUI = options.menuUI || new MenuUI(this.soundEngine);
    this.screenMode = 'fit';
    this.mobileOverlay = options.mobileOverlay || new MobileOverlayController(this.input, {
      onSyncViewport: (mode, cssW, cssH) => this.syncViewportLayout(mode, cssW, cssH),
    });

    this.gameState = createInitialGameState(getStarterParty());
    this.battleEngine = null;
    this.battleContext = null;
    this.dialogueContext = null;
    this.activeShopType = 'weapon';
    this.returnSceneAfterDialogue = SCENES.FIELD;

    this.elapsedTime = 0;
    this.noticeText = '';
    this.noticeTimer = 0;
    this._ambientAccum = 0;
    this._rafId = null;
    this._lastTimestamp = 0;
    this._running = false;

    this.input.setGestureCallback(() => {
      this.soundEngine.unlock();
    });

    this.soundEngine.playBgm('title');
  }

  attachBrowser() {
    this.input.attach();
    this.mobileOverlay?.attach?.();
    if (typeof globalThis !== 'undefined') {
      globalThis.__GAME__ = this.getDebugApi();
    }
    if (this._running) return;
    this._running = true;
    const raf = typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame
      : (cb) => setTimeout(() => cb(Date.now()), 16);
    const tick = (ts) => {
      if (!this._running) return;
      const now = typeof ts === 'number' ? ts : Date.now();
      const rawDt = this._lastTimestamp ? (now - this._lastTimestamp) / 1000 : 1 / 60;
      this._lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.step(dt);
      this.render();
      this._rafId = raf(tick);
    };
    this._rafId = raf(tick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
    }
    this.input.detach();
    this.mobileOverlay?.detach?.();
    this.soundEngine.dispose();
  }

  showNotice(text, duration = 2.6) {
    this.noticeText = text;
    this.noticeTimer = duration;
  }

  syncViewportLayout(mode = 'fit', cssWidth = DISPLAY_WIDTH, cssHeight = DISPLAY_HEIGHT) {
    const normalizedMode = mode === 'wide' || mode === 'zoom' ? mode : 'fit';
    this.screenMode = normalizedMode;
    const w = Number.isFinite(cssWidth) && cssWidth > 0 ? cssWidth : DISPLAY_WIDTH;
    const h = Number.isFinite(cssHeight) && cssHeight > 0 ? cssHeight : DISPLAY_HEIGHT;
    const aspect = Math.max(0.5, Math.min(4.0, w / h));

    if (normalizedMode === 'fit') {
      const layout = this.renderer.setViewportLayout({
        displayWidth: DISPLAY_WIDTH,
        displayHeight: DISPLAY_HEIGHT,
        fieldViewWidth: DISPLAY_WIDTH / PIXEL_SCALE,
        fieldViewHeight: DISPLAY_HEIGHT / PIXEL_SCALE,
      });
      this.input.setViewportMetrics(layout.displayWidth, layout.displayHeight, layout.uiOffsetX);
      return layout;
    }

    let rawDW = Math.max(DISPLAY_WIDTH, Math.min(2560, Math.round(DISPLAY_HEIGHT * aspect)));
    if (rawDW % 2 !== 0) rawDW += 1;

    let fvw = DISPLAY_WIDTH / PIXEL_SCALE;
    let fvh = DISPLAY_HEIGHT / PIXEL_SCALE;

    if (normalizedMode === 'wide') {
      if (aspect >= 1.78) {
        fvh = aspect > 2.45 ? 264 : aspect > 1.95 ? 308 : 340;
        fvw = Math.round(fvh * aspect);
        if (fvw > 864) {
          fvw = 864;
          fvh = Math.max(216, Math.round(fvw / aspect));
        }
      } else {
        fvw = 544;
        fvh = 306;
      }
    } else {
      // 'zoom': Extra comfort zoom so characters & tiles fill the mobile screen boldly
      if (aspect >= 1.78) {
        fvh = aspect > 2.45 ? 220 : 252;
        fvw = Math.round(fvh * aspect);
        if (fvw > 864) {
          fvw = 864;
          fvh = Math.max(200, Math.round(fvw / aspect));
        }
      } else {
        fvw = 448;
        fvh = 252;
      }
    }

    const layout = this.renderer.setViewportLayout({
      displayWidth: rawDW,
      displayHeight: DISPLAY_HEIGHT,
      fieldViewWidth: fvw,
      fieldViewHeight: fvh,
    });
    this.input.setViewportMetrics(layout.displayWidth, layout.displayHeight, layout.uiOffsetX);
    return layout;
  }

  _playMapBgm() {
    const map = getMap(this.gameState.world?.mapId);
    this.soundEngine.playBgm(map?.bgm || 'town');
  }

  startNewGame({ skipIntro = false } = {}) {
    this.gameState = createInitialGameState(getStarterParty());
    this.gameState.scene = SCENES.FIELD;
    this.battleEngine = null;
    this.battleContext = null;
    this.worldEngine.initMap(this.gameState, 'elmheart_town', 'default');
    this._playMapBgm();
    this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, getMap('elmheart_town')?.name || '');
    if (!skipIntro) {
      this.startDialogue('dlg_intro');
    }
  }

  loadFromSlot(slotId) {
    const loaded = this.saveManager.load(slotId);
    if (!loaded || !loaded.state) {
      this.showNotice('저장 데이터를 불러올 수 없습니다.');
      return false;
    }
    this.gameState = loaded.state;
    this.gameState.scene = SCENES.FIELD;
    this.battleEngine = null;
    this.battleContext = null;
    this.worldEngine.ensureSymbolsInitialized(this.gameState);
    this._playMapBgm();
    this.showNotice('저장 데이터를 불러왔습니다!');
    return true;
  }

  startDialogue(dialogueId, context = null, returnScene = SCENES.FIELD) {
    this.dialogueContext = context;
    this.returnSceneAfterDialogue = returnScene;
    this.gameState.scene = SCENES.DIALOGUE;
    this.dialogueUI.start(dialogueId, {
      onAction: (action) => this._handleDialogueAction(action),
      onComplete: () => {
        if (this.gameState.scene === SCENES.DIALOGUE) {
          this.gameState.scene = this.returnSceneAfterDialogue;
          if (this.returnSceneAfterDialogue === SCENES.FIELD) {
            this._playMapBgm();
          }
        }
      },
    });
  }

  _handleDialogueAction(action) {
    if (!action || !action.type) return;
    switch (action.type) {
      case 'set_flag': {
        if (action.flag) {
          this.gameState.flags[action.flag] = action.value !== undefined ? action.value : true;
        }
        break;
      }
      case 'recruit': {
        const heroId = action.heroId;
        if (heroId && !this.gameState.party.some((h) => h.id === heroId)) {
          const hero = createRecruitHero(heroId, action.level || 3);
          this.gameState.party.push(hero);
          if (heroId === 'raven') this.gameState.flags.ravenJoined = true;
          if (heroId === 'aira') this.gameState.flags.airaJoined = true;
          this.soundEngine.playSfx('levelup');
          this.showNotice(`${hero.name}이(가) 파티에 합류했습니다!`, 3.2);
        }
        break;
      }
      case 'start_battle': {
        const ctx = this.dialogueContext || {};
        this.startBattle(action.groupId, action.mode || 'normal', ctx);
        break;
      }
      case 'heal_party': {
        this.worldEngine.healParty(this.gameState);
        this.soundEngine.playSfx('heal');
        this.showNotice('파티의 HP와 MP가 모두 회복되었습니다!', 2.6);
        break;
      }
      case 'open_shop': {
        this.activeShopType = action.shopType || 'weapon';
        this.gameState.scene = SCENES.SHOP;
        break;
      }
      case 'open_guild': {
        this.gameState.scene = SCENES.GUILD;
        break;
      }
      case 'trigger_ending': {
        this.gameState.flags.gameCleared = true;
        this.gameState.clearRank = this._computeClearRank();
        this.gameState.scene = SCENES.ENDING;
        this.soundEngine.playBgm('victory');
        break;
      }
      default:
        break;
    }
  }

  _computeClearRank() {
    const completedQuests = Object.keys(this.gameState.quests?.completed || {}).length;
    const turns = this.gameState.stats?.turnsTaken || 0;
    if (completedQuests >= 3 && turns <= 140) return 'S';
    if (completedQuests >= 2) return 'A';
    return 'B';
  }

  startBattle(groupId, mode = 'normal', context = {}) {
    this.battleContext = {
      groupId,
      mode,
      symbolId: context.symbolId || null,
      trigger: context.trigger || null,
    };
    this.gameState.scene = SCENES.BATTLE;

    const particles = this.renderer.getParticleSystem();
    this.battleEngine = new BattleEngine(this.gameState, groupId, {
      mode,
      rng: this.rng,
      audio: this.soundEngine,
      particles,
      onEnemyKilled: (unitOrId) => {
        const enemyId = typeof unitOrId === 'string' ? unitOrId : (unitOrId?.enemyId || unitOrId?.id);
        if (enemyId) {
          this.worldEngine.recordQuestKill(this.gameState, enemyId, 1);
        }
      },
      onBossPhase2: () => {
        this.startDialogue('dlg_valen_phase2', { bossPhase2: true }, SCENES.BATTLE);
      },
    });
    this.soundEngine.playBgm(this.battleEngine.bgm || 'battle');
  }

  _finalizeBattleVictory() {
    const ctx = this.battleContext || {};
    if (ctx.symbolId) {
      this.gameState.world.defeatedSymbols[ctx.symbolId] = true;
    }

    if (ctx.groupId === 'grp_road_ambush') {
      this.gameState.flags.ravenJoined = true;
    } else if (ctx.groupId === 'grp_woods_treant') {
      this.gameState.flags.treantDefeated = true;
      this.gameState.inventory.key_sylph_crest = 1;
    } else if (ctx.groupId === 'grp_sanctum_captain') {
      this.gameState.flags.cultCaptainDefeated = true;
    } else if (ctx.groupId === 'grp_sanctum_valen') {
      this.gameState.flags.valenDefeated = true;
    }

    if (ctx.groupId === 'grp_woods_treant' || ctx.groupId === 'grp_sanctum_captain') {
      const mapName = getMap(this.gameState.world.mapId)?.name || '';
      this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, mapName);
    }

    const afterDlg = ctx.trigger?.afterDialogueId || (
      ctx.groupId === 'grp_road_ambush'
        ? 'dlg_raven_after'
        : ctx.groupId === 'grp_woods_treant'
          ? 'dlg_treant_after'
          : ctx.groupId === 'grp_sanctum_valen'
            ? 'dlg_epilogue'
            : null
    );

    this.battleEngine = null;
    this.battleContext = null;
    this.worldEngine.grantPostBattleGrace?.(2.2);

    if (afterDlg) {
      this.startDialogue(afterDlg, { afterBattle: true }, SCENES.FIELD);
    } else {
      this.gameState.scene = SCENES.FIELD;
      this._playMapBgm();
    }
  }

  _buildWorldCallbacks() {
    return {
      onStep: () => this.soundEngine.playSfx('step'),
      onMapChanged: (nextMap) => {
        this._playMapBgm();
        this.renderer.getParticleSystem().clear();
        this.showNotice(`${nextMap.name}`, 2.4);
        this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, nextMap.name);
      },
      onDialogue: (dialogueId, ctx) => {
        this.startDialogue(dialogueId, ctx, SCENES.FIELD);
      },
      onTrigger: (trg) => {
        if (trg.dialogueId) {
          this.startDialogue(trg.dialogueId, { trigger: trg }, SCENES.FIELD);
        } else if (trg.battleGroupId) {
          this.startBattle(trg.battleGroupId, 'normal', { trigger: trg });
        }
      },
      onEncounter: (enc) => {
        this.soundEngine.playSfx('confirm');
        this.startBattle(enc.groupId, enc.advantage || 'normal', { symbolId: enc.symbolId });
      },
      onSymbolAlert: () => {
        this.soundEngine.playSfx('cursor');
      },
      onOpenShop: (shopType) => {
        this.activeShopType = shopType || 'weapon';
        this.gameState.scene = SCENES.SHOP;
        this.soundEngine.playSfx('confirm');
      },
      onOpenGuild: () => {
        this.gameState.scene = SCENES.GUILD;
        this.soundEngine.playSfx('confirm');
      },
      onHeal: () => {
        this.soundEngine.playSfx('heal');
        this.startDialogue('dlg_heal_statue', null, SCENES.FIELD);
      },
      onChestOpened: (chest) => {
        this.soundEngine.playSfx('chest');
        const parts = [];
        if (chest.itemId) {
          const item = getItem(chest.itemId);
          parts.push(`${item?.name || chest.itemId}${chest.qty > 1 ? ` ×${chest.qty}` : ''}`);
        }
        if (chest.gold) {
          parts.push(`${chest.gold} G`);
        }
        this.showNotice(`보물상자에서 ${parts.join(', ')} 획득!`, 3.0);
      },
      onSwitchFlipped: (sw) => {
        this.soundEngine.playSfx('switch');
        this.showNotice(`${sw.name || '장치'} 작동!`, 2.6);
      },
      onNodeCollected: (node) => {
        this.soundEngine.playSfx('confirm');
        if (node.itemId) {
          const item = getItem(node.itemId);
          this.showNotice(`${item?.name || node.itemId} 획득!`, 2.6);
        }
      },
      onNotice: (msg) => {
        this.showNotice(msg, 2.2);
      },
    };
  }

  step(dt = 1 / 60) {
    this.elapsedTime += dt;
    if (this.noticeTimer > 0) {
      this.noticeTimer = Math.max(0, this.noticeTimer - dt);
    }

    const particles = this.renderer.getParticleSystem();
    particles.update(dt);
    this.input.updateVirtualControls?.(dt);
    this.mobileOverlay?.syncState?.(this.gameState.scene, this.battleEngine?.phase, this.menuUI);

    const scene = this.gameState.scene;
    if (scene !== SCENES.TITLE && scene !== SCENES.ENDING) {
      this.gameState.playTimeSec = (this.gameState.playTimeSec || 0) + dt;
    }

    if (scene === SCENES.TITLE) {
      this.menuUI.updateTitle(dt, this.input, this.gameState, this.saveManager, {
        onNewGame: () => this.startNewGame(),
        onLoadGame: (slotId) => this.loadFromSlot(slotId),
      });
    } else if (scene === SCENES.FIELD) {
      const map = this.worldEngine.getMapForState(this.gameState);
      if (map?.ambient && map.ambient !== 'none') {
        this._ambientAccum += dt;
        if (this._ambientAccum >= 0.35) {
          this._ambientAccum = 0;
          const cam = this.renderer._resolveFieldCamera(this.worldEngine, this.gameState, map.width, map.height);
          particles.spawnAmbient(map.ambient, cam.camX, cam.camY, this.renderer.fieldViewWidth, this.renderer.fieldViewHeight);
        }
      }

      const hudConsumed = this.menuUI.updateFieldHud(dt, this.input, this.worldEngine, this.gameState, {
        onOpenMenu: () => {
          this.gameState.scene = SCENES.MENU;
        },
        onToggleMute: () => {
          this.soundEngine.toggleMute();
          this.showNotice(this.soundEngine.isMuted() ? '사운드 음소거됨' : '사운드 켜짐', 1.6);
        },
      });

      if (!hudConsumed) {
        if (this.input.isCancelPressed()) {
          this.soundEngine.playSfx('confirm');
          this.gameState.scene = SCENES.MENU;
        } else if (this.input.isConfirmPressed()) {
          this.worldEngine.interact(this.gameState, this._buildWorldCallbacks());
        } else {
          this.worldEngine.update(dt, this.input, this.gameState, this._buildWorldCallbacks());
        }
      }
    } else if (scene === SCENES.DIALOGUE) {
      this.dialogueUI.update(dt, this.input);
    } else if (scene === SCENES.MENU) {
      this.menuUI.updatePauseMenu(dt, this.input, this.gameState, this.saveManager, {
        onClose: () => {
          this.gameState.scene = SCENES.FIELD;
        },
        onSave: (slotId) => {
          const mapName = getMap(this.gameState.world.mapId)?.name || '';
          this.saveManager.save(slotId, this.gameState, mapName);
        },
        onLoad: (slotId) => this.loadFromSlot(slotId),
        onTitle: () => {
          this.gameState.scene = SCENES.TITLE;
          this.soundEngine.playBgm('title');
        },
      });
    } else if (scene === SCENES.SHOP) {
      this.menuUI.updateShop(dt, this.input, this.gameState, this.activeShopType, {
        onClose: () => {
          this.gameState.scene = SCENES.FIELD;
        },
      });
    } else if (scene === SCENES.GUILD) {
      this.menuUI.updateGuild(dt, this.input, this.gameState, this.worldEngine, {
        onClose: () => {
          this.gameState.scene = SCENES.FIELD;
        },
      });
    } else if (scene === SCENES.BATTLE) {
      if (this.battleEngine) {
        this.battleEngine.update(dt);
        this.battleUI.update(dt, this.input, this.battleEngine, {
          onVictoryConfirm: () => this._finalizeBattleVictory(),
          onRetry: () => {
            this.battleEngine.retryBattle();
          },
          onTitle: () => {
            this.battleEngine = null;
            this.battleContext = null;
            this.gameState.scene = SCENES.TITLE;
            this.soundEngine.playBgm('title');
          },
        });
      }
    } else if (scene === SCENES.ENDING) {
      this.menuUI.updateEnding(dt, this.input, this.gameState, this.saveManager, {
        onSaveClear: () => {
          this.saveManager.save(SAVE_SLOTS.SLOT_1, this.gameState, '클리어 데이터');
        },
        onTitle: () => {
          this.gameState.scene = SCENES.TITLE;
          this.soundEngine.playBgm('title');
        },
      });
    }

    this.input.endFrame();
  }

  render() {
    const displayCtx = this.renderer.getDisplayContext();
    if (!displayCtx) return;

    this.renderer.beginFrame();
    const scene = this.gameState.scene;
    const uiOffsetX = this.renderer.uiOffsetX || 0;
    const withUiOffset = (fn) => {
      if (uiOffsetX !== 0 && typeof displayCtx.save === 'function' && typeof displayCtx.translate === 'function') {
        displayCtx.save();
        displayCtx.translate(uiOffsetX, 0);
        try {
          fn();
        } finally {
          displayCtx.restore();
        }
      } else {
        fn();
      }
    };

    if (scene === SCENES.TITLE) {
      if (uiOffsetX > 0) {
        const titleUri = this.renderer._getAssetStore()?.portraits?.title_bg;
        const titleImg = titleUri ? this.renderer._loadCachedImage('portrait:title_bg', titleUri) : null;
        this.renderer.drawWidescreenBackdrop(titleImg && titleImg.complete ? titleImg : null);
      }
      withUiOffset(() => {
        this.menuUI.renderTitle(displayCtx, this.gameState, this.renderer, this.saveManager, this.elapsedTime);
      });
    } else if (scene === SCENES.ENDING) {
      if (uiOffsetX > 0) {
        this.renderer.drawWidescreenBackdrop(null);
      }
      withUiOffset(() => {
        this.menuUI.renderEnding(displayCtx, this.gameState, this.renderer, this.elapsedTime);
      });
    } else if (scene === SCENES.BATTLE || (scene === SCENES.DIALOGUE && this.battleEngine && this.returnSceneAfterDialogue === SCENES.BATTLE)) {
      const hoverState = this.battleUI.getHoverState();
      this.renderer.renderBattle(this.battleEngine, hoverState, this.elapsedTime);
      this.renderer.blitToDisplay();
      withUiOffset(() => {
        this.battleUI.render(displayCtx, this.battleEngine, this.renderer, this.elapsedTime);
        if (scene === SCENES.DIALOGUE) {
          this.dialogueUI.render(displayCtx, this.renderer);
        }
      });
    } else {
      this.renderer.renderField(this.worldEngine, this.gameState, this.elapsedTime);
      this.renderer.blitToDisplay();

      withUiOffset(() => {
        if (scene === SCENES.FIELD) {
          this.menuUI.renderFieldHud(displayCtx, this.worldEngine, this.gameState, this.elapsedTime);
          const facingPrompt = this.worldEngine.getFacingInteraction?.(this.gameState);
          if (facingPrompt) {
            const label = `[A / Enter] ${facingPrompt.targetName} — ${facingPrompt.actionLabel}`;
            displayCtx.save();
            displayCtx.font = `bold 15px ${FONT_FAMILY}`;
            const textW = displayCtx.measureText?.(label)?.width || label.length * 10;
            const pw = Math.max(240, Math.min(540, Math.round(textW + 44)));
            const px = Math.round((DISPLAY_WIDTH - pw) * 0.5);
            drawBadgePill(displayCtx, px, 646, pw, 36, label, {
              bgTop: 'rgba(48, 26, 18, 0.94)',
              bgBot: 'rgba(18, 9, 6, 0.96)',
              borderColor: THEME_COLORS.goldHighlight,
              textColor: '#fff6dc',
              fontSize: 15,
            });
            displayCtx.restore();
          }
        } else if (scene === SCENES.DIALOGUE) {
          this.menuUI.renderFieldHud(displayCtx, this.worldEngine, this.gameState, this.elapsedTime);
          this.dialogueUI.render(displayCtx, this.renderer);
        } else if (scene === SCENES.MENU) {
          this.menuUI.renderPauseMenu(displayCtx, this.gameState, this.saveManager, this.renderer);
        } else if (scene === SCENES.SHOP) {
          this.menuUI.renderShop(displayCtx, this.gameState, this.activeShopType, this.renderer);
        } else if (scene === SCENES.GUILD) {
          this.menuUI.renderGuild(displayCtx, this.gameState, this.worldEngine, this.renderer);
        }
      });
    }

    if (this.noticeTimer > 0 && this.noticeText && scene === SCENES.FIELD) {
      withUiOffset(() => {
        displayCtx.save();
        displayCtx.font = `bold 16px ${FONT_FAMILY}`;
        drawBadgePill(displayCtx, 390, 114, 500, 38, this.noticeText, {
          bgTop: '#1c3c6e',
          bgBot: '#0e1d3d',
          borderColor: THEME_COLORS.goldBright,
          textColor: '#fff7d6',
          fontSize: 16,
        });
        displayCtx.restore();
      });
    }
  }

  getDebugApi() {
    return {
      app: this,
      getState: () => this.gameState,
      getBattle: () => this.battleEngine,
      step: (dt = 1 / 60) => {
        this.step(dt);
        this.render();
      },
      dispatchKey: (code) => {
        this.input.tapKey(code);
        this.step(1 / 60);
        this.render();
      },
      click: (x, y) => {
        this.input.simulateClick(x, y);
        this.step(1 / 60);
        this.render();
      },
      teleport: (mapId, tileX, tileY) => {
        this.worldEngine.initMap(this.gameState, mapId, 'default');
        this.gameState.world.x = tileX * TILE_SIZE;
        this.gameState.world.y = tileY * TILE_SIZE;
        this.gameState.scene = SCENES.FIELD;
        this._playMapBgm();
        this.render();
      },
      startTestBattle: (groupId, mode = 'normal') => {
        this.startBattle(groupId, mode, {});
        this.render();
      },
    };
  }
}

function applyPreviewMode(app, previewMode) {
  if (!previewMode || previewMode === 'title') return;

  app.startNewGame({ skipIntro: true });

  if (previewMode === 'dialogue' || previewMode === 'town') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'elmheart_town', 'default');
    app.gameState.world.x = 11 * TILE_SIZE;
    app.gameState.world.y = (previewMode === 'town' ? 7.5 : 10) * TILE_SIZE;
    app.gameState.world.dir = 'down';
    app.gameState.world.trail = [];
    const baseY = previewMode === 'town' ? 7.5 : 10;
    for (let i = 0; i < 60; i += 1) {
      app.gameState.world.trail.push({
        x: (11 - i * 0.08) * TILE_SIZE,
        y: (baseY - i * 0.03) * TILE_SIZE,
        dir: 'right',
      });
    }
    if (previewMode === 'dialogue') {
      app.startDialogue('dlg_intro');
      const stepObj = app.dialogueUI.getCurrentStep();
      if (stepObj) {
        app.dialogueUI.revealedChars = String(stepObj.text ?? '').length;
      }
    } else {
      app.menuUI.showMinimap = true;
    }
  } else if (previewMode === 'npc_dialogue' || previewMode === 'npc_dialogue_priest') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'elmheart_town', 'default');
    app.startDialogue(previewMode === 'npc_dialogue' ? 'dlg_npc_blacksmith' : 'dlg_npc_priest');
    const stepObj = app.dialogueUI.getCurrentStep();
    if (stepObj) {
      app.dialogueUI.revealedChars = String(stepObj.text ?? '').length;
    }
  } else if (previewMode === 'shop' || previewMode === 'equip' || previewMode === 'items' || previewMode === 'guild') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'elmheart_town', 'default');
    app.gameState.gold = 1280;
    const inv = app.gameState.inventory;
    for (const id of ['it_herb_small', 'it_herb_medium', 'it_herb_high', 'it_ether_small', 'it_ether_high', 'it_revive_leaf', 'it_panacea', 'it_fire_bomb']) {
      inv[id] = (inv[id] || 0) + 2;
    }
    for (const id of ['eq_steel_sword', 'eq_crimson_sword', 'eq_knight_plate', 'eq_crimson_pendant', 'eq_gale_boots', 'eq_power_crest']) {
      inv[id] = (inv[id] || 0) + 1;
    }
    inv.key_sylph_crest = 1;
    if (previewMode === 'guild') {
      app.gameState.scene = SCENES.GUILD;
    } else if (previewMode === 'shop') {
      app.activeShopType = 'weapon';
      app.menuUI.shopIndex = 2;
      app.menuUI.shopHeroIndex = 0;
      app.gameState.scene = SCENES.SHOP;
    } else if (previewMode === 'equip') {
      app.menuUI.tabIndex = 0;
      app.menuUI.heroIndex = 0;
      app.menuUI.slotIndex = 0;
      app.menuUI.equipPickerOpen = true;
      app.menuUI.equipPickIndex = 1;
      app.gameState.scene = SCENES.MENU;
    } else {
      app.menuUI.tabIndex = 1;
      app.menuUI.itemIndex = 3;
      app.gameState.scene = SCENES.MENU;
    }
  } else if (previewMode === 'road') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.worldEngine.initMap(app.gameState, 'windwhisper_road', 'from_town');
    app.gameState.world.x = 15 * TILE_SIZE;
    app.gameState.world.y = 10 * TILE_SIZE;
    app.gameState.world.dir = 'right';
    app.gameState.world.trail = [];
    for (let i = 0; i < 40; i += 1) {
      app.gameState.world.trail.push({
        x: (15 - i * 0.1) * TILE_SIZE,
        y: 10 * TILE_SIZE,
        dir: 'right',
      });
    }
  } else if (previewMode === 'ruins_puzzle') {
    app.gameState.party.push(createRecruitHero('raven', 5));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'ashen_ruins', 'from_woods');
    app.gameState.world.x = 16 * TILE_SIZE;
    app.gameState.world.y = 14 * TILE_SIZE;
    app.gameState.world.dir = 'up';
    app.gameState.world.trail = [
      { x: 16 * TILE_SIZE, y: 14.5 * TILE_SIZE, dir: 'up' },
      { x: 16 * TILE_SIZE, y: 15.0 * TILE_SIZE, dir: 'up' },
      { x: 16 * TILE_SIZE, y: 15.5 * TILE_SIZE, dir: 'up' },
    ];
  } else if (previewMode === 'sanctum_battle') {
    app.gameState.party.push(createRecruitHero('raven', 9));
    app.gameState.party.push(createRecruitHero('aira', 9));
    app.startBattle('grp_sanctum_valen', 'preemptive', {});
    app.battleEngine.skipIntro();
    const kaien = app.battleEngine.getUnitById('kaien');
    const target = app.battleEngine.getEnemies(true)[0];
    if (kaien && target) {
      app.battleEngine.activeUnit = kaien;
      app.battleEngine.phase = 'PLAYER_COMMAND';
      kaien.cp = 160;
      kaien.col = Math.max(1, target.col - 1);
      kaien.row = target.row;
      kaien.visualX = kaien.col;
      kaien.visualY = kaien.row;
      app.battleEngine.beginTargetSelect('skill', 'sk_flame_edge');
      app.battleUI.cursorCol = target.col;
      app.battleUI.cursorRow = target.row;
      app.battleUI.hoverCol = target.col;
      app.battleUI.hoverRow = target.row;
      app.battleUI.previewTiles = app.battleEngine.getAoEPreview(target.col, target.row);
    }
  } else if (previewMode === 'battle' || previewMode === 'battle_move' || previewMode === 'battle_attack' || previewMode === 'battle_bow' || previewMode === 'battle_cast') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.startBattle('grp_woods_treant', 'preemptive', {});
    app.battleEngine.skipIntro();
    const kaien = app.battleEngine.getUnitById('kaien');
    const raven = app.battleEngine.getUnitById('raven');
    const aira = app.battleEngine.getUnitById('aira');
    const active = app.battleEngine.activeUnit;
    if (previewMode === 'battle_move' && kaien) {
      app.battleEngine.activeUnit = kaien;
      app.battleEngine.phase = 'PLAYER_COMMAND';
      app.battleEngine.beginMoveSelect();
      const dest = { col: Math.min(9, kaien.col + 3), row: Math.min(5, kaien.row + 1) };
      app.battleEngine.confirmMove(dest.col, dest.row);
      for (let i = 0; i < 16; i += 1) app.step(1 / 60);
    } else if (previewMode === 'battle_attack' && kaien) {
      const target = app.battleEngine.getEnemies(true)[0];
      if (target) {
        app.battleEngine.activeUnit = kaien;
        app.battleEngine.phase = 'PLAYER_COMMAND';
        kaien.col = Math.max(1, target.col - 1);
        kaien.row = target.row;
        kaien.visualX = kaien.col;
        kaien.visualY = kaien.row;
        app.battleEngine.executeAttack(target.col, target.row, { animate: true, ignoreRange: true });
        for (let i = 0; i < 11; i += 1) app.step(1 / 60);
      }
    } else if (previewMode === 'battle_bow' && raven) {
      const target = app.battleEngine.getEnemies(true)[0];
      if (target) {
        app.battleEngine.activeUnit = raven;
        app.battleEngine.phase = 'PLAYER_COMMAND';
        app.battleEngine.executeSkill('sk_piercing_arrow', target.col, target.row, { animate: true, ignoreRange: true });
        for (let i = 0; i < 12; i += 1) app.step(1 / 60);
      }
    } else if (previewMode === 'battle_cast' && aira) {
      const target = app.battleEngine.getEnemies(true)[0];
      if (target) {
        app.battleEngine.activeUnit = aira;
        app.battleEngine.phase = 'PLAYER_COMMAND';
        app.battleEngine.executeSkill('sk_thunder_arc', target.col, target.row, { animate: true, ignoreRange: true });
        for (let i = 0; i < 16; i += 1) app.step(1 / 60);
      }
    } else if (active) {
      const target = app.battleEngine.getEnemies(true)[0];
      active.cp = 156;
      if (target) {
        active.col = Math.max(1, target.col - 1);
        active.row = target.row;
        active.visualX = active.col;
        active.visualY = active.row;
        app.battleEngine.beginTargetSelect('skill', active.skills?.[0] || 'sk_gale_slash');
        app.battleUI.cursorCol = target.col;
        app.battleUI.cursorRow = target.row;
        app.battleUI.hoverCol = target.col;
        app.battleUI.hoverRow = target.row;
        app.battleUI.previewTiles = app.battleEngine.getAoEPreview(target.col, target.row);
      }
    }
  }
  app.render();
}

function bootInBrowser() {
  if (typeof document === 'undefined') return;
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const app = new GameApp(canvas);
  app.attachBrowser();
  if (typeof window !== 'undefined' && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const previewMode = params.get('preview');
    if (previewMode) {
      applyPreviewMode(app, previewMode);
    }
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootInBrowser);
  } else {
    bootInBrowser();
  }
}

__exports.GameApp = GameApp;

  });

  __require('src/main.mjs');
})(typeof globalThis !== 'undefined' ? globalThis : window);
