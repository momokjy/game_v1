import { fixJosa, josa } from '../core/korean.mjs';
import {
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
} from '../core/constants.mjs';
import { TERRAIN_TYPES } from '../combat/terrain.mjs';
import { STATUS_LABELS, DRIVE_CP_COST } from '../combat/battleEngine.mjs';
import { SKILLS } from '../data/skills.mjs';
import { getUltimateCamera } from '../gfx/ultimateFx.mjs';
import { getUltimate } from '../data/ultimates.mjs';
import { ITEMS } from '../data/items.mjs';
import { getSkillMpCost } from '../combat/gearCombat.mjs';
import { getEasierDifficulty } from '../data/difficulty.mjs';
import { RARITIES, describeFx, describeStats } from '../data/equipment.mjs';
import { drawGearIcon } from './gearView.mjs';
import { drawFloatingText, floatingRise } from './damageText.mjs';
import { getOpaqueRightProfile } from '../gfx/imageExtent.mjs';
import {
  FONT_FAMILY,
  DISPLAY_FONT_FAMILY,
  THEME_COLORS,
  ButtonRegistry,
  drawWindow,
  drawBevelButton,
  drawBar,
  drawBadgePill,
  drawPortraitBox,
  drawTextShadow,
  wrapKoreanText,
  getItemAccentColor,
  byInput,
  withKey,
} from './uiTheme.mjs';

/** 전리품을 귀한 순서로 늘어놓는 기준: 장비가 먼저, 그 안에서는 등급이 높은 것부터. */
const dropRank = (def) => (def.type === 'equipment' ? 10 : 0) + (RARITIES[def.rarity]?.rank || 0);

/** 이번 전투에서 아이템을 더 쓸 수 있는 횟수. 한도가 없거나 알 수 없으면 Infinity. */
function itemUsesLeft(engine) {
  const left = engine?.getItemUsesLeft?.();
  return Number.isFinite(left) ? left : Infinity;
}

/** '남은 횟수/한도' 글. 한도가 없으면 null. */
export function itemUsesLabel(engine) {
  const limit = engine?.getItemLimit?.();
  if (limit == null) return null;
  return `${itemUsesLeft(engine)}/${limit}`;
}

/**
 * 오의 컷인 이름판에 글자를 놓을 수 있는 폭. 이름판은 그림 쪽 끝이 비스듬하므로(위는 덜, 아래는 더 나온다)
 * 이름판 높이의 줄마다 그림이 칠해진 끝과 견줘, 손이나 무기 끝을 덮지 않는 만큼만 준다.
 */
export function cutInPlateRoom(figure, isFoe, nameY) {
  const profile = getOpaqueRightProfile(figure);
  if (!profile || !(figure?.naturalWidth > 0) || !(figure?.naturalHeight > 0)) return 660;
  const ratio = figure.naturalWidth / figure.naturalHeight;
  const hEnd = Math.min(690, 960 / ratio) + 30;
  const wEnd = hEnd * ratio;
  const xEnd = isFoe ? DISPLAY_WIDTH - wEnd + 30 - 22 : -30 + 22;
  const imgTop = DISPLAY_HEIGHT - hEnd;
  const top = nameY - 90;
  const bottom = nameY + 136;
  const bands = profile.length;
  let need = isFoe ? Infinity : 560;
  for (let b = 0; b < bands; b += 1) {
    const y0 = imgTop + (b / bands) * hEnd;
    const y1 = imgTop + ((b + 1) / bands) * hEnd;
    if (y1 < top || y0 > bottom || profile[b] <= 0) continue;
    const k = (Math.max(top, Math.min(bottom, (y0 + y1) / 2)) - top) / (bottom - top);
    if (isFoe) {
      const lean = 110 - 92 * k;
      need = Math.min(need, xEnd + wEnd * (1 - profile[b]) - lean - 14);
    } else {
      const lean = 18 + 92 * k;
      need = Math.max(need, xEnd + wEnd * profile[b] + lean + 14);
    }
  }
  const room = isFoe ? (Number.isFinite(need) ? need - 56 : 660) : DISPLAY_WIDTH - 56 - need;
  return Math.max(300, Math.min(660, room));
}

const COMMAND_DEFS = [
  { id: 'move', label: '이동', hint: '전술 이동' },
  { id: 'attack', label: '공격', hint: '기본 공격' },
  { id: 'skill', label: '기술', hint: '투지 특기' },
  { id: 'magic', label: '마법', hint: 'MP 마법' },
  { id: 'ultimate', label: '필살기', hint: '투지 100 오의' },
  { id: 'item', label: '아이템', hint: '도구 사용' },
  { id: 'defend', label: '방어', hint: '방향을 정해 방어 · 투지 회복' },
  { id: 'wait', label: '대기', hint: '가장 빨리 다음 차례를 얻는다', half: 0 },
  { id: 'flee', label: '도주', hint: '전투에서 벗어난다 (보상 없음)', half: 1 },
];
const MENU_X = 16;
const MENU_Y = 152;
const MENU_W = 204;
const MENU_H = 428;
const CMD_BTN_W = 180;
const CMD_BTN_H = 40;
const CMD_GAP = 6;
const SUB_ROWS = 6;

/** 명령 버튼 자리. 대기·도주는 마지막 줄을 반씩 나눠 쓴다. */
function getCommandRect(idx) {
  const cmd = COMMAND_DEFS[idx];
  const half = cmd.half;
  const row = half === undefined ? idx : 7;
  const halfW = (CMD_BTN_W - CMD_GAP) / 2;
  return {
    x: MENU_X + 12 + (half === 1 ? halfW + CMD_GAP : 0),
    y: MENU_Y + 46 + row * (CMD_BTN_H + CMD_GAP),
    w: half === undefined ? CMD_BTN_W : halfW,
    h: CMD_BTN_H,
  };
}

const ELEMENT_LABELS = Object.freeze({
  physical: '물리',
  fire: '화염',
  ice: '빙결',
  lightning: '뇌전',
  holy: '성',
  dark: '암흑',
});

const TERRAIN_BRIEF = Object.freeze({
  high: '주는 피해 +15%',
  thicket: '원거리 피해 -25%',
  cover: '원거리 피해 -25%',
  ember: '화염 피해를 입음',
  thorn: '가시 피해를 입음',
  sigil: '차례마다 투지 +15',
  water: '번개 +25%',
});

const BOSS_BAR = Object.freeze({ x: 246, y: 96, w: 612, h: 24 });

/** 상단 체력바를 띄울 보스. 쓰러지는 순간까지 남겨 둔다. */
function findBoss(engine) {
  const bosses = (engine?.units || []).filter((u) => u.isBoss && u.team === 'enemy');
  return bosses.find((u) => isUnitAlive(u)) || bosses.find((u) => (u.displayHp ?? 0) > 0) || null;
}

const PARTY_CARD = Object.freeze({ max: 4, x: 14, y: 615, w: 306, h: 94, gap: 9 });

/** 상태창 한 칸의 자리. 차례인 사람의 칸은 위로 살짝 솟는다. */
function getPartyCardRect(idx, isTurn = false) {
  return {
    x: PARTY_CARD.x + idx * (PARTY_CARD.w + PARTY_CARD.gap),
    y: PARTY_CARD.y - (isTurn ? 6 : 0),
    w: PARTY_CARD.w,
    h: PARTY_CARD.h,
  };
}

const STATUS_CHIPS = Object.freeze({
  poison: { mark: '독', color: '#7d2fb8' },
  burn: { mark: '화', color: '#d4441c' },
  slow: { mark: '둔', color: '#2f68b8' },
  stun: { mark: '절', color: '#a88a10' },
  atk_up: { mark: '공', color: '#b8443a' },
  def_up: { mark: '방', color: '#2c7fae' },
  mag_up: { mark: '마', color: '#8448c0' },
  shield: { mark: '막', color: '#2b9464' },
  regen: { mark: '재', color: '#2e9a4a' },
  taunt: { mark: '도', color: '#c07a1c' },
  blind: { mark: '맹', color: '#4c4658' },
  armor_break: { mark: '파', color: '#8a5a34' },
  mark: { mark: '표', color: '#a01848' },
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

export class BattleUI {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.buttons = new ButtonRegistry();
    this.commandIndex = 0;
    this.subMenu = null; // null | 'skill' | 'magic' | 'item'
    this.subIndex = 0;
    this.subScroll = 0;
    this.showThreat = false;
    this._fleeArmed = false;
    this._cutInSeen = null;
    this._cutInStart = 0;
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
  }

  setSoundEngine(soundEngine) {
    this.soundEngine = soundEngine;
  }

  /** 멈춘 전투를 이어 갈 때. 앞 싸움의 고르던 자리를 버리고, 첫 프레임에 새 차례로 맞춘다. */
  resetForBattle() {
    this.commandIndex = 0;
    this.subMenu = null;
    this.subIndex = 0;
    this.subScroll = 0;
    this._fleeArmed = false;
    this._cutInSeen = null;
    this.defeatIndex = 0;
    this.hoverCol = null;
    this.hoverRow = null;
    this._touchPreviewCol = null;
    this._touchPreviewRow = null;
    this.previewTiles = [];
    this.lastPhase = null;
    this.lastActiveUnitId = null;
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
      showThreat: this.showThreat,
    };
  }

  /** 항목이 화면 줄 수를 넘으면 선택한 항목이 보이도록 목록을 민다. */
  _clampSubScroll(total) {
    const maxScroll = Math.max(0, total - SUB_ROWS);
    if (this.subIndex < this.subScroll) this.subScroll = this.subIndex;
    if (this.subIndex >= this.subScroll + SUB_ROWS) this.subScroll = this.subIndex - SUB_ROWS + 1;
    this.subScroll = Math.max(0, Math.min(maxScroll, this.subScroll));
    return this.subScroll;
  }

  _getSubEntries(engine, activeUnit) {
    if (!this.subMenu) return [];
    return this.subMenu === 'item' ? this._getBattleItems(engine) : this._getUnitSkills(activeUnit, this.subMenu);
  }

  _toggleThreat() {
    this.showThreat = !this.showThreat;
    this._playSfx('cursor');
  }

  _useDrive(engine, hero) {
    const ok = engine.canUseDrive?.(hero) && engine.useDrive(hero);
    if (!ok) this._playSfx('cancel');
    return Boolean(ok);
  }

  _confirmTarget(engine, col, row) {
    const ok = callEngine(engine, ['confirmTarget', 'executeAction', 'confirmAction'], col, row);
    if (ok === false) this._playSfx('cancel');
    return ok;
  }

  /** 이동 되돌리기(행동 전). 성공하면 명령 커서를 이동으로 돌려놓는다. */
  _tryUndoMove(engine) {
    if (!engine.canUndoMove?.()) return false;
    if (!engine.undoMove()) return false;
    this.commandIndex = 0;
    return true;
  }

  /** 새 차례의 첫 커서: 제자리에서 칠 적이 있으면 공격, 없으면 이동. */
  _pickOpeningCommand(engine, unit) {
    const rng = unit.rng ?? 1;
    const minRng = unit.minRng ?? 1;
    const inReach = (engine.units || []).some((e) => {
      if (!isUnitAlive(e) || isHeroUnit(e)) return false;
      const d = Math.abs(e.col - unit.col) + Math.abs(e.row - unit.row);
      return d <= rng && d >= minRng;
    });
    return inReach ? 1 : 0;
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
      if (def.id === unit.ultId || def.isUlt || def.category === 'ultimate') continue;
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
      if (!def || def.fieldOnly) continue;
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
    if (cmdId === 'move') return !moved || Boolean(engine?.canUndoMove?.());
    if (cmdId === 'wait') return !acted && typeof engine?.waitTurn === 'function';
    if (cmdId === 'flee') return !acted && Boolean(engine?.canFlee?.());
    if (cmdId === 'attack' || cmdId === 'defend') return !acted;
    if (cmdId === 'skill') return !acted && this._getUnitSkills(activeUnit, 'skill').length > 0;
    if (cmdId === 'magic') return !acted && this._getUnitSkills(activeUnit, 'magic').length > 0;
    if (cmdId === 'ultimate') {
      const ultSkill = getSkillDef(activeUnit.ultId);
      const needCp = ultSkill?.cpCost ?? 100;
      return !acted && Boolean(ultSkill) && (activeUnit.cp ?? 0) >= needCp;
    }
    if (cmdId === 'item') return !acted && itemUsesLeft(engine) > 0 && this._getBattleItems(engine).length > 0;
    return false;
  }

  _canPaySkill(unit, skill) {
    if (!unit || !skill) return false;
    if (getSkillMpCost(unit, skill) > (unit.mp ?? 0)) return false;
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
    if (cmdId !== 'flee') this._fleeArmed = false;
    if (cmdId === 'flee' && !this._fleeArmed) {
      this._fleeArmed = true;
      this.subMenu = null;
      this._playSfx('cursor');
      return;
    }
    if (cmdId === 'move' && this._tryUndoMove(engine)) return;
    this._playSfx('confirm');
    if (cmdId === 'wait') {
      this.subMenu = null;
      engine.waitTurn();
      return;
    }
    if (cmdId === 'flee') {
      this._fleeArmed = false;
      this.subMenu = null;
      engine.flee?.();
      return;
    }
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
      this.subScroll = 0;
      return;
    }
    if (cmdId === 'ultimate') {
      this.subMenu = null;
      const ultId = activeUnit.ultId;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect('ultimate', ultId);
      } else {
        const called = callEngine(engine, ['beginUltSelect', 'beginSkillSelect', 'selectUlt', 'selectCommand'], ultId, 'ultimate');
        if (called === undefined && typeof engine.selectCommand === 'function') {
          engine.selectCommand('ultimate', ultId);
        }
      }
      this._syncCursorFromEngine(engine, true);
      return;
    }
    if (cmdId === 'defend') {
      this.subMenu = null;
      // 방어는 바라볼 방향까지 고른다: 배후를 내주지 않는 것이 방어의 절반이다
      if (typeof engine.beginTargetSelect === 'function' && engine.beginTargetSelect('defend')) {
        this._syncCursorFromEngine(engine, true);
      } else {
        callEngine(engine, ['executeDefend', 'defend', 'selectCommand'], 'defend');
      }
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
      const kind = this.subMenu === 'magic' ? 'magic' : 'skill';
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
      if (!(entry.qty > 0) || itemUsesLeft(engine) <= 0) {
        this._playSfx('cancel');
        return;
      }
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
      COMMAND_DEFS.forEach((cmd, idx) => {
        const enabled = this._canUseCommand(engine, activeUnit, cmd.id);
        this.buttons.register({
          id: `battle_cmd_${cmd.id}`,
          ...getCommandRect(idx),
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
        const entries = this._getSubEntries(engine, activeUnit);
        const subX = 224;
        const subY = MENU_Y;
        const itemW = 336;
        const itemH = 42;
        const offset = this._clampSubScroll(entries.length);
        entries.slice(offset, offset + SUB_ROWS).forEach((entry, row) => {
          const idx = offset + row;
          const affordable = this.subMenu === 'item' ? entry.qty > 0 && itemUsesLeft(engine) > 0 : this._canPaySkill(activeUnit, entry);
          this.buttons.register({
            id: `battle_sub_${idx}`,
            x: subX + 14,
            y: subY + 46 + row * (itemH + 6),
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
        if (entries.length > SUB_ROWS) {
          const page = (delta) => () => {
            this.subIndex = Math.max(0, Math.min(entries.length - 1, this.subIndex + delta));
            this._clampSubScroll(entries.length);
            this._playSfx('cursor');
          };
          this.buttons.register({ id: 'battle_sub_up', x: subX + 252, y: subY + 10, w: 48, h: 30, data: { type: 'sub_scroll' }, onClick: page(-SUB_ROWS) });
          this.buttons.register({ id: 'battle_sub_down', x: subX + 304, y: subY + 10, w: 48, h: 30, data: { type: 'sub_scroll' }, onClick: page(SUB_ROWS) });
        }
      }
    }

    // 위협 범위 보기 [T] / 성흔 가속 [1~4]
    if (phase !== 'VICTORY' && phase !== 'DEFEAT' && phase !== 'INTRO') {
      this.buttons.register({
        id: 'battle_toggle_threat',
        x: 1130,
        y: 152,
        w: 136,
        h: 34,
        data: { type: 'toggle_threat' },
        onClick: () => this._toggleThreat(),
      });
      (engine.units || []).filter((un) => isHeroUnit(un)).slice(0, 4).forEach((hero, idx) => {
        if (!engine.canUseDrive?.(hero)) return;
        this.buttons.register({
          id: `battle_drive_${hero.id}`,
          x: getPartyCardRect(idx).x,
          y: getPartyCardRect(idx).y,
          w: getPartyCardRect(idx).h,
          h: getPartyCardRect(idx).h,
          data: { type: 'drive', heroId: hero.id },
          onClick: () => this._useDrive(engine, hero),
        });
      });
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
      this._getDefeatOptions().forEach((opt, idx) => {
        this.buttons.register({
          id: `battle_defeat_${opt.id}`,
          x: opt.x,
          y: opt.y,
          w: opt.w,
          h: 48,
          data: { type: 'defeat', idx },
          onClick: () => {
            this.defeatIndex = idx;
            this._runDefeatOption(opt.id, engine, callbacks);
          },
        });
      });
    }
  }

  /** 자동 저장이 있을 때만 [자동 저장]이, 같은 싸움에서 거듭 지면 [쉽게 재도전]이 끼어든다. */
  _getDefeatOptions() {
    const options = [
      { id: 'retry', label: '재도전', accent: '#28528f' },
      ...(this._canLoadAuto ? [{ id: 'load', label: '자동 저장에서', accent: '#235940' }] : []),
      { id: 'title', label: '타이틀로', accent: '#632334' },
    ];
    const gap = 14;
    const w = Math.floor((468 - gap * (options.length - 1)) / options.length);
    const row = options.map((opt, i) => ({ ...opt, x: 406 + i * (w + gap), y: 422, w }));
    if (!this._easeTo) return row;
    const ease = { id: 'ease', label: `난이도를 ${this._easeTo.name}${josa(this._easeTo.name, '으로', '로')} 낮추고 재도전`, accent: '#6a5220', x: 406, y: 482, w: 468 };
    return [...row, ease];
  }

  _runDefeatOption(id, engine, callbacks) {
    this._playSfx(id === 'title' ? 'cancel' : 'confirm');
    if (id === 'retry') {
      if (callbacks?.onRetry) callbacks.onRetry();
      else callEngine(engine, ['retryBattle', 'retry']);
    } else if (id === 'ease') {
      this.defeatIndex = 0;
      if (callbacks?.onRetry) callbacks.onRetry({ ease: true });
      else engine?.retryBattle?.({ ease: true });
    } else if (id === 'load') {
      callbacks?.onLoad?.();
    } else {
      callbacks?.onTitle?.();
    }
  }

  update(dt, input, battleEngine, callbacks = {}) {
    this.elapsed += dt || 0;
    if (!battleEngine) return;

    const phase = battleEngine.phase;
    this._canLoadAuto = phase === 'DEFEAT' && Boolean(callbacks?.canLoad?.());
    this._easeTo = phase === 'DEFEAT' && battleEngine.retryCount > 0 ? getEasierDifficulty(battleEngine.difficulty?.id) : null;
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
          this._fleeArmed = false;
          if (activeUnit.hasMoved) {
            if (this.commandIndex === 0 || this.lastPhase !== 'TARGET_SELECT') this.commandIndex = 1;
          } else if (activeUnit.id !== this.lastActiveUnitId) {
            this.commandIndex = this._pickOpeningCommand(battleEngine, activeUnit);
          }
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
        // 엔진이 고른 최적 대상(마무리·저지 우선)을 그대로 따른다
        this._syncCursorFromEngine(battleEngine, true);
      }
      this.lastPhase = phase;
      this.lastActiveUnitId = activeUnit?.id || null;
    }

    this._syncButtons(battleEngine, callbacks);

    if (input) {
      battleEngine.setFastForward?.(Boolean(input.isSprintHeld?.()));
      if (phase === 'INTRO' && battleEngine.bossIntro && battleEngine.introTimer < battleEngine.bossIntro.duration - 0.5) {
        if (input.isConfirmPressed?.() || input.isCancelPressed?.() || input.mouse?.justClicked) battleEngine.skipIntro?.();
        return;
      }
      if (battleEngine.ultimate) {
        // 장면이 막 시작했을 때의 확인 입력은 기술을 고른 손길이므로 무시한다
        const settled = battleEngine.ultimate.t > 0.25 - battleEngine.ultimate.cutIn;
        if (settled && (input.isConfirmPressed?.() || input.isCancelPressed?.() || input.mouse?.justClicked)) battleEngine.skipUltimate?.();
        return;
      }

      if (phase !== 'VICTORY' && phase !== 'DEFEAT') {
        if (input.wasPressed?.('KeyQ')) {
          this._playSfx('confirm');
          battleEngine.toggleAutoBattle?.();
        }
        if (input.wasPressed?.('KeyE')) {
          this._playSfx('cursor');
          battleEngine.toggleBattleSpeed?.();
        }
        if (input.wasPressed?.('KeyT')) this._toggleThreat();
        const heroList = (battleEngine.units || []).filter((un) => isHeroUnit(un)).slice(0, 4);
        heroList.forEach((hero, idx) => {
          if (input.wasPressed?.(`Digit${idx + 1}`) || input.wasPressed?.(`Numpad${idx + 1}`)) {
            this._useDrive(battleEngine, hero);
          }
        });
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
          if (mouseMoved) {
            if (this.commandIndex !== hit.data.idx) this._fleeArmed = false;
            this.commandIndex = hit.data.idx;
          }
        } else if (hit?.data?.type === 'sub') {
          if (mouseMoved) this.subIndex = hit.data.idx;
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
        if (phase === 'PLAYER_COMMAND' && this._tryUndoMove(battleEngine)) {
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
                this._confirmTarget(battleEngine, gridCell.col, gridCell.row);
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
        const options = this._getDefeatOptions();
        this.defeatIndex = Math.min(this.defeatIndex, options.length - 1);
        if (dir) {
          const step = dir === 'left' || dir === 'up' ? -1 : 1;
          this.defeatIndex = (this.defeatIndex + step + options.length) % options.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          this._runDefeatOption(options[this.defeatIndex].id, battleEngine, callbacks);
        }
      } else if (phase === 'PLAYER_COMMAND' && activeUnit && isHeroUnit(activeUnit)) {
        const dir = input.getDirPressed?.();
        if (this.subMenu) {
          const entries = this._getSubEntries(battleEngine, activeUnit);
          const wheel = input.mouse?.wheel || 0;
          if (wheel !== 0 && entries.length > 0) {
            this.subIndex = Math.max(0, Math.min(entries.length - 1, this.subIndex + wheel));
            this._clampSubScroll(entries.length);
          }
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
          const total = COMMAND_DEFS.length;
          const half = COMMAND_DEFS[this.commandIndex]?.half;
          if (dir) this._fleeArmed = false;
          if (dir === 'up') {
            // 마지막 줄(대기|도주)에서는 한 번에 윗줄로 올라간다
            this.commandIndex = half === 1 ? this.commandIndex - 2 : (this.commandIndex - 1 + total) % total;
            this._playSfx('cursor');
          } else if (dir === 'down') {
            this.commandIndex = half === 0 ? 0 : (this.commandIndex + 1) % total;
            this._playSfx('cursor');
          } else if ((dir === 'left' || dir === 'right') && half !== undefined) {
            this.commandIndex += half === 0 ? 1 : -1;
            this._playSfx('cursor');
          } else if (input.isCancelPressed?.()) {
            this._fleeArmed = false;
            this._tryUndoMove(battleEngine);
          } else if (input.isConfirmPressed?.()) {
            this._triggerCommand(battleEngine, activeUnit, COMMAND_DEFS[this.commandIndex].id);
          }
        }
      } else if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
        const dir = input.getDirPressed?.();
        if (dir) {
          const vec = DIR_VECTORS[dir];
          const facingMode = phase === 'TARGET_SELECT' && battleEngine.pendingAction?.actionType === 'defend';
          const baseCol = facingMode ? activeUnit.col : this.cursorCol;
          const baseRow = facingMode ? activeUnit.row : this.cursorRow;
          const nc = Math.max(0, Math.min(BATTLE_COLS - 1, baseCol + vec.dx));
          const nr = Math.max(0, Math.min(BATTLE_ROWS - 1, baseRow + vec.dy));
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
              this._confirmTarget(battleEngine, this.cursorCol, this.cursorRow);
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
        : (type === 'defend' || type === 'ultimate' ? 70 : type === 'item' ? 85 : type === 'magic' ? 120 : 100);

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
      if (!cmd || cmd === 'move' || cmd === 'flee') return null;
      if (cmd === 'ultimate') return getW('ultimate', activeUnit.ultId);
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

  /** 지금 조준 중인 행동이 적의 차례를 얼마나 미는지(저지 포함). */
  _getPreviewGaugeShifts(battleEngine) {
    if (battleEngine.phase !== 'TARGET_SELECT' || typeof battleEngine.estimateActionPreview !== 'function') return null;
    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;
    const targets = getTargetableTiles(battleEngine);
    if (targets.length > 0 && !hasTile(targets, col, row)) return null;
    const map = new Map();
    for (const p of battleEngine.estimateActionPreview(col, row) || []) {
      const shift = p.delay || 0;
      if (shift > 0 && p.unit) map.set(p.unit.id, shift);
    }
    return map.size > 0 ? map : null;
  }

  _renderTurnOrderBar(ctx, battleEngine, renderer) {
    drawWindow(ctx, 16, 10, 862, 66, { alpha: 0.94, cornerOrnaments: false });

    ctx.font = `bold 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const previewWeight = this._getPreviewCtbWeight(battleEngine);
    drawTextShadow(ctx, '행동 순서', 28, 34, THEME_COLORS.textGold);
    if (previewWeight !== null) {
      const wLabel = previewWeight <= 75 ? '고속' : previewWeight >= 115 ? '영창' : '표준';
      ctx.font = `11px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `지연 ${previewWeight}(${wLabel})`, 28, 53, previewWeight <= 75 ? THEME_COLORS.positive : THEME_COLORS.textMuted);
    }

    let queue = [];
    let nextSelfIndex = -1;
    const shifts = this._getPreviewGaugeShifts(battleEngine);
    if (previewWeight !== null && typeof battleEngine.previewTurnQueue === 'function') {
      const sim = battleEngine.previewTurnQueue(7, previewWeight, shifts);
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

      const bonus = typeof battleEngine.getTurnBonusFor === 'function'
        ? battleEngine.getTurnBonusFor(battleEngine.getTurnNumberAt(idx))
        : null;
      // '성흔교단 암흑술사'처럼 소속이 앞에 붙은 이름은 뒤쪽 낱말이 그 적을 가리킨다
      const shortName = String(unit.name || '').trim().split(' ').pop().slice(0, 4);
      ctx.font = `bold ${shortName.length > 3 ? 11 : 12}px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      drawTextShadow(ctx, shortName, sx + 41, sy + (bonus ? 10 : 18), isNow ? '#fff6dc' : THEME_COLORS.textPrimary);

      ctx.font = `bold 10px ${FONT_FAMILY}`;
      const casting = Boolean(unit.casting) && !isNow;
      const delayed = !isNow && shifts?.has?.(unit.id);
      const badge = isNow ? '행동 중' : isPredictedNext ? '▼다음' : casting ? '⚠발동' : delayed ? '▶밀림' : (hero ? '아군' : '적');
      const badgeCol = isNow
        ? THEME_COLORS.goldHighlight
        : isPredictedNext || delayed
          ? THEME_COLORS.positive
          : casting
            ? '#ffb14a'
            : THEME_COLORS.textMuted;
      drawTextShadow(ctx, badge, sx + 41, sy + (bonus ? 24 : 36), badgeCol);
      if (bonus) {
        // 기세 칸: 5번째 차례마다 돌아오는 이득. 누가 가져갈지 순번으로 다툰다
        ctx.fillStyle = bonus.color;
        ctx.fillRect(sx + 39, sy + 33, slotW - 42, 14);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(sx + 39, sy + 33, slotW - 42, 2);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1c0e0a';
        ctx.fillText(`★${bonus.short}`, sx + 39 + (slotW - 42) / 2, sy + 41);
        ctx.textAlign = 'left';
      }
    });

    // AUTO [Q] & Speed [E] Header Toggle Buttons
    const autoOn = Boolean(battleEngine.autoBattle);
    const spd = battleEngine.battleSpeed === 2 ? 2 : 1;
    drawBevelButton(ctx, 734, 18, 66, 50, autoOn ? 'AUTO' : '수동', {
      selected: autoOn,
      accent: autoOn ? '#1e5e3a' : null,
      fontSize: 14,
      stackSub: true,
      subLabel: byInput('[Q]', null),
      subColor: autoOn ? '#a6ffcb' : THEME_COLORS.textMuted,
    });
    drawBevelButton(ctx, 804, 18, 64, 50, spd === 2 ? '▶▶×2' : '▶×1', {
      selected: spd === 2,
      accent: spd === 2 ? '#784212' : null,
      fontSize: 14,
      stackSub: true,
      subLabel: byInput('[E]', null),
      subColor: spd === 2 ? '#ffe394' : THEME_COLORS.textMuted,
    });
  }

  /** 커서가 가리키는 적에 대한 예측. 계산은 전부 엔진이 하고 UI는 보여 주기만 한다. */
  _getHoverPrediction(battleEngine, activeUnit, hoveredUnit, col, row) {
    if (!activeUnit || !isHeroUnit(activeUnit) || !hoveredUnit) return null;
    if (typeof battleEngine.estimateActionPreview !== 'function') return null;
    const phase = battleEngine.phase;
    let action = null;
    if (phase === 'PLAYER_COMMAND') {
      if (isHeroUnit(hoveredUnit)) return null;
      action = { actionType: 'attack', id: null };
    } else if (phase !== 'TARGET_SELECT') {
      return null;
    }
    const list = battleEngine.estimateActionPreview(col, row, action) || [];
    return list.find((p) => p.unit === hoveredUnit) || null;
  }

  _renderTerrainCard(ctx, cell) {
    const def = TERRAIN_TYPES[cell.type];
    if (!def) return;
    ctx.fillStyle = def.color;
    ctx.fillRect(908, 24, 14, 14);
    ctx.strokeStyle = '#1c0e0a';
    ctx.lineWidth = 1;
    ctx.strokeRect(908, 24, 14, 14);
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, def.name, 930, 21, def.color);
    ctx.font = `13px ${FONT_FAMILY}`;
    wrapKoreanText(ctx, def.desc, 336).slice(0, 3).forEach((line, idx) => {
      drawTextShadow(ctx, line, 908, 52 + idx * 20, THEME_COLORS.textPrimary);
    });
    if (Number.isFinite(cell.turns)) {
      ctx.font = `12px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `${cell.turns}차례 뒤 사라짐`, 908, 116, THEME_COLORS.textMuted);
    }
  }

  _renderHoveredInfoCard(ctx, battleEngine) {
    const units = battleEngine.units || [];
    const activeUnit = getActiveUnit(battleEngine);
    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;
    const hoveredUnit = units.find((un) => isUnitAlive(un) && un.col === col && un.row === row);
    const terrainCell = typeof battleEngine.getTerrainAt === 'function' ? battleEngine.getTerrainAt(col, row) : null;
    const target = hoveredUnit || activeUnit;

    if (!target && !(terrainCell && !hoveredUnit)) return; // 보여 줄 것이 없으면 빈 틀도 그리지 않는다
    drawWindow(ctx, 892, 10, 372, 134, { alpha: 0.93 });
    if (!hoveredUnit && terrainCell) {
      this._renderTerrainCard(ctx, terrainCell);
      return;
    }

    const hero = isHeroUnit(target);
    const prediction = this._getHoverPrediction(battleEngine, activeUnit, hoveredUnit, col, row);
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const title = `${target.name || '유닛'}  Lv.${target.level || 1}`;
    drawTextShadow(ctx, title, 908, 20, hero ? THEME_COLORS.textGold : '#ff94a8');
    const room = 1250 - 908 - 10 - ctx.measureText(title).width;

    // 이름이 긴 강적은 능력치를 짧게 줄여 적는다
    ctx.font = `12px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    const [atk, def, mag] = [target.atk ?? 0, target.def ?? 0, target.mag ?? 0];
    const stats = [`공격 ${atk} · 방어 ${def} · 마력 ${mag}`, `공 ${atk} 방 ${def} 마 ${mag}`].find((t) => ctx.measureText(t).width <= room);
    if (stats) drawTextShadow(ctx, stats, 1250, 23, THEME_COLORS.textMuted);

    // HP(예상 피해 구간은 밝게 깜빡인다) & MP
    const maxHp = Math.max(1, target.maxHp ?? 1);
    const hpRatio = (target.hp ?? 0) / maxHp;
    drawBar(ctx, 908, 45, 212, 17, hpRatio, hpRatio < 0.3 ? THEME_COLORS.hpLow : THEME_COLORS.hpFill, '#120a08', '');
    if (prediction?.kind === 'damage') {
      const after = Math.max(0, (target.hp ?? 0) - prediction.amount) / maxHp;
      const x0 = 909 + Math.round(210 * after);
      const x1 = 909 + Math.round(210 * hpRatio);
      ctx.save();
      ctx.globalAlpha = 0.62 + 0.30 * Math.sin(this.elapsed * 9);
      ctx.fillStyle = '#fff3a8';
      ctx.fillRect(x0, 46, Math.max(1, x1 - x0), 15);
      ctx.restore();
    }
    ctx.font = `bold 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, `HP ${target.hp ?? 0}/${target.maxHp ?? 0}`, 908 + 106, 54, '#fff8eb');
    const mpRatio = (target.mp ?? 0) / Math.max(1, target.maxMp ?? 1);
    drawBar(ctx, 1126, 45, 122, 17, mpRatio, THEME_COLORS.mpFill, '#120a08', `MP ${target.mp ?? 0}`);

    const line = (text, y, color, { size = 13, bold = false, align = 'left' } = {}) => {
      ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT_FAMILY}`;
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, text, align === 'right' ? 1250 : 908, y, color);
    };

    if (prediction && prediction.kind === 'damage') {
      const flankText = prediction.flank === 'BACK' ? '배후' : prediction.flank === 'SIDE' ? '측면' : '정면';
      const flankColor = prediction.flank === 'BACK' ? THEME_COLORS.positive : prediction.flank === 'SIDE' ? '#70e0ff' : THEME_COLORS.textPrimary;
      const hit = Number.isFinite(prediction.hitChance) ? Math.round(Math.min(1, prediction.hitChance) * 100) : 100;
      const crit = Number.isFinite(prediction.critChance) ? Math.round(Math.min(1, prediction.critChance) * 100) : 0;
      const kills = prediction.amount >= (target.hp ?? 0);
      line(`${flankText} ×${(prediction.flankMult ?? 1).toFixed(2)} · 명중 ${hit}% · 치명 ${crit}%`, 70, flankColor, { bold: true });
      line(kills ? `예상 ${prediction.amount} 격파!` : `예상 ${prediction.amount}`, 70, kills ? '#ffe875' : THEME_COLORS.textPrimary, { bold: true, size: 14, align: 'right' });

      const notes = [];
      if (prediction.elemRelation === 'weak') notes.push('약점 ×1.5');
      else if (prediction.elemRelation === 'resist') notes.push('내성 ×0.65');
      for (const tag of prediction.tags || []) notes.push(typeof tag === 'string' ? tag : tag?.label || tag?.name || '');
      if (prediction.hasCombo) notes.push('연계');
      if (prediction.pincer?.unit) notes.push(`${prediction.pincer.surround ? '에워싸기' : '협공'} ${prediction.pincer.unit.name} +${prediction.pincer.amount}`);
      if (prediction.delay > 0) notes.push(`차례 지연 ${prediction.delay}`);
      const noteLine = [...new Set(notes.filter(Boolean))].join(' · ');
      if (noteLine) line(wrapKoreanText(ctx, noteLine, 344)[0], 91, '#ffe4a0');

      if (target.casting) {
        const left = Math.max(0, Math.round((target.casting.poise ?? 0) - (prediction.poise ?? 0)));
        line(prediction.willBreak ? `저지 성공! ${target.casting.skillName} 무산` : `${target.casting.skillName} 저지까지 ${left} 남음`, 111, prediction.willBreak ? THEME_COLORS.positive : '#ffb14a', { bold: true });
      } else if (prediction.counter) {
        const chance = prediction.counterChance ?? 1;
        line(chance >= 1 ? '⚠ 정면 공격은 반격당한다' : `⚠ 정면 공격은 ${Math.round(chance * 100)}% 확률로 반격당한다`, 111, '#ff9a8a');
      } else if (prediction.knockInto) {
        const into = TERRAIN_TYPES[prediction.knockInto]?.name;
        line(prediction.knockInto === 'crash' ? '밀쳐서 충돌 피해' : into ? fixJosa(`${into}(으)로 밀어 넣는다`) : '한 칸 밀어낸다', 111, '#9ce8ff');
      } else {
        this._renderWeaknessLine(line, target, 111);
      }
      return;
    }

    const statuses = Array.isArray(target.statuses) ? target.statuses : [];
    const where = terrainCell && hoveredUnit ? ` · ${TERRAIN_TYPES[terrainCell.type]?.name}` : '';
    if (target.casting) {
      line(`⚠ ${target.casting.skillName} 준비 중 · 저지 ${Math.ceil(target.casting.poise ?? 0)}/${target.casting.maxPoise ?? 0}`, 70, '#ffb14a', { bold: true });
    } else if (statuses.length > 0) {
      line(`상태: ${statuses.map((s) => `${STATUS_LABELS[s.id || s] || s.id || s}${s.turns ? `(${s.turns})` : ''}`).join(', ')}`, 70, '#d8c8ff');
    } else {
      line(`이동 ${target.mov ?? 3} · 사거리 ${target.minRng ?? 1}~${target.rng ?? 1}${where}`, 70, THEME_COLORS.textMuted);
    }
    if (target.trait?.name) {
      line(wrapKoreanText(ctx, `[${target.trait.name}] ${target.trait.desc || ''}`, 344)[0], 91, '#9ce8ff', { size: 12 });
    } else {
      this._renderWeaknessLine(line, target, 91);
    }
    const lastLog = Array.isArray(battleEngine.battleLog) && battleEngine.battleLog.length > 0
      ? battleEngine.battleLog[battleEngine.battleLog.length - 1]
      : battleEngine.lastMessage;
    const logText = typeof lastLog === 'string' ? lastLog : lastLog?.text;
    ctx.font = `12px ${FONT_FAMILY}`;
    line(wrapKoreanText(ctx, logText || '측면과 배후를 노리고, 협공 자리를 만들자.', 344)[0], 112, THEME_COLORS.textGold, { size: 12 });
  }

  _renderWeaknessLine(line, target, y) {
    const weak = (target.weaknesses || []).map((w) => ELEMENT_LABELS[w] || w).join(', ');
    const res = (target.resistances || []).map((w) => ELEMENT_LABELS[w] || w).join(', ');
    const parts = [];
    if (weak) parts.push(`약점 ${weak}`);
    if (res) parts.push(`내성 ${res}`);
    if (parts.length > 0) line(parts.join('  ·  '), y, THEME_COLORS.textGold, { size: 12 });
  }

  _renderCommandMenu(ctx, battleEngine, renderer = null) {
    const activeUnit = getActiveUnit(battleEngine);
    if (!activeUnit || !isHeroUnit(activeUnit)) return;

    drawWindow(ctx, MENU_X, MENU_Y, MENU_W, MENU_H, {
      alpha: 0.94,
      title: activeUnit.name || '행동 선택',
    });

    const canUndo = Boolean(battleEngine.canUndoMove?.());
    COMMAND_DEFS.forEach((cmd, idx) => {
      const r = getCommandRect(idx);
      const enabled = this._canUseCommand(battleEngine, activeUnit, cmd.id);
      const isUltReady = cmd.id === 'ultimate' && enabled;
      const half = cmd.half !== undefined;
      const selected = !this.subMenu && idx === this.commandIndex;
      const label = cmd.id === 'move' && canUndo
        ? '이동 취소'
        : cmd.id === 'flee' && this._fleeArmed
          ? '정말?'
          : cmd.label;

      drawBevelButton(ctx, r.x, r.y, r.w, r.h, label, {
        selected,
        disabled: !enabled,
        accent: isUltReady ? '#944318' : cmd.id === 'flee' && this._fleeArmed ? '#8a2430' : null,
        align: half ? 'center' : 'left',
        fontSize: half ? 15 : 17,
        subLabel: isUltReady ? 'READY!' : cmd.id === 'move' && canUndo ? byInput('[X]', null) : cmd.id === 'item' ? itemUsesLabel(battleEngine) : null,
        subColor: cmd.id === 'item' && itemUsesLeft(battleEngine) <= 0 ? '#9a8878' : '#ffe97d',
      });
    });

    if (this.subMenu) {
      this._renderSubPanel(ctx, battleEngine, activeUnit, renderer);
    }
  }

  _renderSubPanel(ctx, battleEngine, activeUnit, renderer = null) {
    const subX = 224;
    const subY = MENU_Y;
    const subW = 364;
    const subH = MENU_H;
    const usesLabel = this.subMenu === 'item' ? itemUsesLabel(battleEngine) : null;
    const title = this.subMenu === 'skill' ? '기술 (투지)' : this.subMenu === 'magic' ? '마법 (MP)' : usesLabel ? `아이템 · 남은 횟수 ${usesLabel}` : '아이템';

    drawWindow(ctx, subX, subY, subW, subH, { alpha: 0.96, filigree: true, title });

    const entries = this._getSubEntries(battleEngine, activeUnit);
    const offset = this._clampSubScroll(entries.length);

    const itemW = 336;
    const itemH = 42;

    if (entries.length === 0) {
      ctx.font = `16px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '사용 가능한 항목이 없습니다.', subX + subW / 2, subY + 140, THEME_COLORS.textMuted);
      return;
    }

    if (entries.length > SUB_ROWS) {
      ctx.font = `bold 12px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      drawTextShadow(ctx, `${this.subIndex + 1}/${entries.length}`, subX + 244, subY + 25, THEME_COLORS.textMuted);
      drawBevelButton(ctx, subX + 252, subY + 10, 48, 30, '▲', { fontSize: 13, disabled: offset === 0 });
      drawBevelButton(ctx, subX + 304, subY + 10, 48, 30, '▼', { fontSize: 13, disabled: offset + SUB_ROWS >= entries.length });
    }

    entries.slice(offset, offset + SUB_ROWS).forEach((entry, row) => {
      const idx = offset + row;
      const bx = subX + 14;
      const by = subY + 46 + row * (itemH + 6);
      const affordable = this.subMenu === 'item' ? entry.qty > 0 && itemUsesLeft(battleEngine) > 0 : this._canPaySkill(activeUnit, entry);
      const costText = this.subMenu === 'item'
        ? `×${entry.qty}`
        : (entry.mpCost ? `MP ${getSkillMpCost(activeUnit, entry)}` : entry.cpCost ? `투지 ${entry.cpCost}` : '');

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
      lines.slice(0, 3).forEach((line, i) => {
        drawTextShadow(ctx, line, subX + 16, subY + subH - 84 + i * 18, THEME_COLORS.textPrimary);
      });
      if (this.subMenu !== 'item') {
        const w = battleEngine.getActionCtbWeight?.(this.subMenu, focused.id) ?? 100;
        const facts = [
          ELEMENT_LABELS[focused.element] || null,
          focused.power ? `위력 ${focused.power}` : null,
          focused.hits > 1 ? `${focused.hits}연타` : null,
          focused.knockback ? '밀치기' : null,
          `행동 지연 ${w}`,
        ].filter(Boolean).join(' · ');
        ctx.font = `bold 12px ${FONT_FAMILY}`;
        drawTextShadow(ctx, facts, subX + 16, subY + subH - 26, THEME_COLORS.textGold);
      }
    }
  }

  /** 성흔이 처음 깨어난 차례: 눌러야 할 명령을 빛내고 한 줄로 일러 준다. */
  _renderCoach(ctx, battleEngine, time) {
    const unit = getActiveUnit(battleEngine);
    if (!battleEngine.coach || battleEngine.coach.unitId !== unit?.id || battleEngine.autoBattle || unit.hasActed || this.subMenu) return;
    const ultimate = getSkillDef(unit.ultId);
    const near = (battleEngine.units || []).some(
      (u) => u.team === 'enemy' && u.hp > 0 && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) <= (ultimate?.range || 1),
    );
    const step = near ? 'ultimate' : unit.hasMoved ? null : 'move';
    const text = {
      ultimate: '성흔이 타오른다! [필살기]를 골라 성흔 오의를 펼치자',
      move: '성흔이 타오른다! 먼저 [이동]으로 적에게 다가가자',
    }[step] || '투지는 사라지지 않는다. 다음 차례에 적 가까이에서 [필살기]를 쓰자';
    const glow = 0.55 + 0.45 * Math.sin((time || this.elapsed) * 5);

    ctx.save();
    drawWindow(ctx, 232, 82, 644, 56, { alpha: 0.95, cornerOrnaments: false });
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, text, 554, 111, '#ffd98a', '#5a1010');
    if (step) {
      const r = getCommandRect(COMMAND_DEFS.findIndex((c) => c.id === step));
      ctx.globalAlpha = glow;
      ctx.strokeStyle = '#ffe97d';
      ctx.lineWidth = 4;
      ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
      ctx.globalAlpha = 1;
      const ax = r.x + r.w + 12 + glow * 8;
      const ay = r.y + r.h / 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + 18, ay - 12);
      ctx.lineTo(ax + 18, ay + 12);
      ctx.closePath();
      ctx.fillStyle = '#ffe97d';
      ctx.fill();
      ctx.strokeStyle = '#3a0c08';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderSubModeBar(ctx, battleEngine) {
    const phase = battleEngine.phase;
    if (phase !== 'MOVE_SELECT' && phase !== 'TARGET_SELECT') return;

    drawWindow(ctx, 232, 82, 644, 56, { alpha: 0.94, cornerOrnaments: false });
    const pending = battleEngine.pendingAction || battleEngine.selectedAction || {};
    const skill = getSkillDef(pending.skillId || pending.skill || (pending.actionType !== 'item' ? pending.id : null));
    const item = getItemDef(pending.itemId || pending.item || (pending.actionType === 'item' ? pending.id : null));
    const confirmHint = byInput('클릭 / Enter', this._touchPreviewCol !== null ? '같은 타일 다시 터치 / A 확정' : '터치로 미리보기 · A 확정');
    const label = phase === 'MOVE_SELECT'
      ? `이동할 파란색 타일 선택 (${confirmHint})`
      : pending.actionType === 'defend'
        ? `방어하며 바라볼 방향 선택 (${confirmHint})`
        : `대상 선택: ${skill?.name || item?.name || '기본 공격'} (${confirmHint})`;

    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, label, 250, 110, THEME_COLORS.textGold);

    drawBevelButton(ctx, 750, 92, 116, 36, withKey('취소', 'Esc'), {
      fontSize: 14,
      accent: '#631d25',
    });
  }

  /** 아군 상태창. 멀리서도 읽히도록 체력은 큰 숫자로, 나머지는 막대와 짧은 글자로 보여 준다. */
  _renderPartyStrip(ctx, battleEngine, renderer, time) {
    const heroes = (battleEngine.units || []).filter((u) => isHeroUnit(u)).slice(0, PARTY_CARD.max);
    const activeUnit = getActiveUnit(battleEngine);
    const now = time || 0;

    heroes.forEach((hero, idx) => {
      const isTurn = Boolean(activeUnit && activeUnit.id === hero.id);
      const { x, y, w, h } = getPartyCardRect(idx, isTurn);
      const alive = isUnitAlive(hero);
      const hp = Math.max(0, Math.round(hero.displayHp ?? hero.hp ?? 0));
      const maxHp = Math.max(1, hero.maxHp ?? 1);
      const hpRatio = hp / maxHp;
      const cp = hero.cp ?? 0;
      const maxCp = Math.max(1, hero.maxCp ?? 200);
      const ultReady = alive && cp >= 100;
      const hurt = alive && (hero.flashTimer || 0) > 0;
      const danger = alive && hpRatio <= 0.3;
      const beat = 0.5 + 0.5 * Math.sin(now * 8);

      ctx.save();
      const sx = hurt ? Math.sin(now * 90) * 3 : 0;
      ctx.translate(sx, 0);

      // 바탕: 차례인 사람은 밝은 금테, 위험하면 붉은 바탕
      ctx.fillStyle = '#05030a';
      ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      ctx.fillStyle = isTurn ? '#ffe27a' : ultReady ? '#c98a2e' : '#6a5136';
      ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      const bg = ctx.createLinearGradient(x, y, x, y + h);
      if (!alive) {
        bg.addColorStop(0, '#1a1618');
        bg.addColorStop(1, '#0c0a0c');
      } else if (danger) {
        bg.addColorStop(0, beat > 0.5 ? '#5a1418' : '#431014');
        bg.addColorStop(1, '#1c0709');
      } else {
        bg.addColorStop(0, isTurn ? '#4a3018' : '#241a1e');
        bg.addColorStop(1, isTurn ? '#20130c' : '#100b10');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);

      // 초상화
      const ps = h;
      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, x, y, ps, hero.name || '?', isTurn ? '#ffe27a' : '#8a6a42');
      if (!alive) {
        ctx.fillStyle = 'rgba(10, 6, 12, 0.72)';
        ctx.fillRect(x, y, ps, ps);
        ctx.font = `bold 17px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, '쓰러짐', x + ps / 2, y + ps / 2, '#ff8d8d');
      } else if (danger) {
        ctx.fillStyle = `rgba(255, 30, 40, ${(0.1 + beat * 0.16).toFixed(3)})`;
        ctx.fillRect(x, y, ps, ps);
      }

      const tx = x + ps + 10;
      const right = x + w - 10;
      const barW = right - tx;
      ctx.textBaseline = 'alphabetic';

      // 이름과 상태 배지
      ctx.textAlign = 'left';
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      drawTextShadow(ctx, hero.name || '영웅', tx, y + 20, isTurn ? '#fff3b8' : alive ? '#f3e6d2' : '#8f8078');
      const nameW = ctx.measureText(hero.name || '영웅').width;
      ctx.font = `bold 13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `Lv${hero.level || 1}`, tx + nameW + 6, y + 20, '#b59c7c');
      const statuses = (Array.isArray(hero.statuses) ? hero.statuses : []).filter((s) => STATUS_CHIPS[s.id]);
      statuses.slice(0, 4).forEach((st, i) => {
        const chip = STATUS_CHIPS[st.id];
        const bx = right - 22 - i * 25;
        ctx.fillStyle = '#08040a';
        ctx.fillRect(bx - 1, y + 3, 24, 22);
        ctx.fillStyle = chip.color;
        ctx.fillRect(bx, y + 4, 22, 20);
        ctx.font = `bold 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        drawTextShadow(ctx, chip.mark, bx + 9, y + 19, '#ffffff', '#1a0c10');
        ctx.font = `bold 10px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        drawTextShadow(ctx, String(st.duration ?? ''), bx + 21, y + 23, '#fff6c8', '#1a0c10');
      });

      // 체력: 큰 숫자
      const hpColor = !alive ? '#7c6f6a' : danger ? '#ff6b5e' : hpRatio <= 0.6 ? '#ffd166' : '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = `bold 29px ${FONT_FAMILY}`;
      drawTextShadow(ctx, String(hp), tx, y + 50, hpColor, '#000000');
      const hpW = ctx.measureText(String(hp)).width;
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `/ ${maxHp}`, tx + hpW + 6, y + 49, '#c9b9a4');
      ctx.textAlign = 'right';
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `MP ${hero.mp ?? 0}`, right, y + 49, '#8fc4ff');

      const gauge = (gy, gh, ratio, color, back = '#0a0608') => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(tx - 1, gy - 1, barW + 2, gh + 2);
        ctx.fillStyle = back;
        ctx.fillRect(tx, gy, barW, gh);
        const fw = Math.round(barW * Math.max(0, Math.min(1, ratio)));
        ctx.fillStyle = color;
        ctx.fillRect(tx, gy, fw, gh);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(tx, gy, fw, Math.max(1, Math.floor(gh * 0.35)));
      };
      gauge(y + 56, 10, hpRatio, danger ? '#ff4b3e' : hpRatio <= 0.6 ? '#f0b429' : '#3fcf6b', '#3a1216');
      gauge(y + 70, 4, (hero.mp ?? 0) / Math.max(1, hero.maxMp ?? 1), '#4b98f0', '#12203a');

      // 투지: 100마다 한 칸. 한 칸이 차면 오의를 쓸 수 있다
      const cells = Math.max(1, Math.round(maxCp / 100));
      const cpLabelW = ultReady ? 70 : 58;
      const cellW = (barW - cpLabelW - (cells - 1) * 3) / cells;
      for (let i = 0; i < cells; i += 1) {
        const bx = tx + i * (cellW + 3);
        const fill = Math.max(0, Math.min(1, (cp - i * 100) / 100));
        ctx.fillStyle = '#000000';
        ctx.fillRect(bx - 1, y + 79, cellW + 2, 11);
        ctx.fillStyle = '#33200c';
        ctx.fillRect(bx, y + 80, cellW, 9);
        ctx.fillStyle = fill >= 1 ? (beat > 0.5 ? '#ffd84a' : '#ffb52e') : '#d9822b';
        ctx.fillRect(bx, y + 80, cellW * fill, 9);
        if (i === 0 && cp < 100) {
          ctx.fillStyle = '#9cf0ff';
          ctx.fillRect(bx + cellW * (DRIVE_CP_COST / 100) - 1, y + 80, 2, 9);
        }
      }
      ctx.textAlign = 'right';
      ctx.font = `bold 14px ${FONT_FAMILY}`;
      drawTextShadow(
        ctx,
        ultReady ? (cp >= maxCp ? '오의 MAX' : '오의 가능') : `투지 ${cp}`,
        right,
        y + 89,
        ultReady ? (beat > 0.5 ? '#fff3a8' : '#ffd24a') : '#e0a867',
      );

      // 성흔 가속: 초상화를 누르거나 숫자 키로 차례를 끌어당긴다
      if (alive && battleEngine.canUseDrive?.(hero)) {
        drawBadgePill(ctx, x + 5, y + ps - 23, ps - 10, 20, `가속 ${idx + 1}`, {
          bgTop: '#1f86a8',
          bgBot: '#0c3350',
          borderColor: '#9cf0ff',
          textColor: '#ffffff',
          fontSize: 13,
        });
      }

      if (isTurn) {
        // 차례 표시 깃발
        const bob = Math.sin(now * 6) * 2;
        ctx.fillStyle = '#05030a';
        ctx.fillRect(x + 6, y - 19 + bob, 72, 20);
        ctx.fillStyle = '#ffe27a';
        ctx.fillRect(x + 7, y - 18 + bob, 70, 18);
        ctx.font = `bold 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#3a1c08';
        ctx.fillText('지금 차례', x + 42, y - 4 + bob);
      }
      ctx.restore();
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
    const crowded = previews.length > 2;
    for (const p of previews) {
      const kills = p.kind === 'damage' && p.amount >= (p.unit?.hp ?? Infinity);
      const hit = Number.isFinite(p.hitChance) ? Math.round(Math.min(1, p.hitChance) * 100) : 100;
      let main = '지원';
      if (p.kind === 'heal') main = `+${p.amount}`;
      else if (p.kind === 'damage') main = `≈${p.amount}${hit < 100 ? ` · ${hit}%` : ''}`;

      const tags = [];
      if (kills) tags.push('격파!');
      if (p.willBreak) tags.push('저지!');
      if (p.flank === 'BACK') tags.push('배후');
      else if (p.flank === 'SIDE') tags.push('측면');
      if (p.elemRelation === 'weak') tags.push('약점');
      else if (p.elemRelation === 'resist') tags.push('내성');
      if (p.pincer) tags.push(p.pincer.surround ? '에워싸기' : '협공');
      if (p.hasCombo) tags.push('연계');
      if (p.knockInto && p.knockInto !== 'move') tags.push(p.knockInto === 'crash' ? '충돌' : TERRAIN_TYPES[p.knockInto]?.short || '밀치기');
      if (p.counter) tags.push('반격주의');
      const sub = tags.slice(0, crowded ? 1 : 3).join(' · ');

      ctx.font = `bold 13px ${FONT_FAMILY}`;
      const w1 = ctx.measureText?.(main)?.width || main.length * 9;
      ctx.font = `bold 11px ${FONT_FAMILY}`;
      const w2 = sub ? ctx.measureText?.(sub)?.width || sub.length * 8 : 0;
      const tw = Math.max(64, Math.min(200, Math.max(w1, w2) + 18));
      const bh = sub ? 36 : 22;
      const cx = Math.round((BATTLE_ORIGIN_X + (p.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE);
      const by = Math.max(84, Math.round((BATTLE_ORIGIN_Y + p.row * BATTLE_CELL_H) * PIXEL_SCALE - bh - 6));
      const bx = Math.max(12, Math.min(DISPLAY_WIDTH - tw - 12, Math.round(cx - tw * 0.5)));

      const borderCol = p.kind === 'heal'
        ? THEME_COLORS.positive
        : kills || p.willBreak
          ? '#ffe066'
          : p.flank === 'BACK'
            ? '#6dffb3'
            : p.elemRelation === 'weak'
              ? '#ffd27a'
              : p.flank === 'SIDE'
                ? '#70e4ff'
                : THEME_COLORS.goldBright;

      drawBadgePill(ctx, bx, by, tw, bh, '', {
        bgTop: p.kind === 'heal' ? 'rgba(18, 68, 42, 0.94)' : 'rgba(38, 16, 20, 0.94)',
        bgBot: 'rgba(12, 7, 9, 0.96)',
        borderColor: borderCol,
        textColor: borderCol,
        fontSize: 12,
      });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, main, bx + tw / 2, by + 11.5, '#fff6dc');
      if (sub) {
        ctx.font = `bold 11px ${FONT_FAMILY}`;
        drawTextShadow(ctx, sub, bx + tw / 2, by + 26, p.counter && tags.length === 1 ? '#ff9a8a' : borderCol);
      }
    }
    ctx.restore();
  }

  /** 적이 힘을 모으는 동안 기술 이름과 남은 저지 수치를 머리 위에 띄운다. */
  _renderCastingLabels(ctx, battleEngine) {
    for (const un of battleEngine.units || []) {
      if (!un.casting || !isUnitAlive(un)) continue;
      const text = `⚠ ${un.casting.skillName}`;
      const sub = `저지 ${Math.ceil(un.casting.poise ?? 0)}/${un.casting.maxPoise ?? 0}`;
      ctx.save();
      ctx.font = `bold 12px ${FONT_FAMILY}`;
      const tw = Math.max(96, (ctx.measureText?.(text)?.width || text.length * 11) + 18);
      const cx = (BATTLE_ORIGIN_X + (un.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE;
      const rowTop = (BATTLE_ORIGIN_Y + un.row * BATTLE_CELL_H) * PIXEL_SCALE;
      const by = un.row === 0 ? rowTop + 78 : rowTop - 64;
      const bx = Math.max(12, Math.min(DISPLAY_WIDTH - tw - 12, Math.round(cx - tw / 2)));
      ctx.globalAlpha = 0.86 + 0.14 * Math.sin(this.elapsed * 8);
      drawBadgePill(ctx, bx, by, tw, 34, '', {
        bgTop: 'rgba(110, 26, 34, 0.95)',
        bgBot: 'rgba(38, 8, 18, 0.96)',
        borderColor: '#ffb14a',
        textColor: '#fff0c8',
        fontSize: 12,
      });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawTextShadow(ctx, text, bx + tw / 2, by + 11, '#fff0c8');
      ctx.font = `bold 11px ${FONT_FAMILY}`;
      drawTextShadow(ctx, sub, bx + tw / 2, by + 25, '#ffc46a');
      ctx.restore();
    }
  }

  /** 위협 범위 토글과 이번 전장에 깔린 지형 설명. */
  _renderTacticalSidebar(ctx, battleEngine) {
    if (battleEngine.phase === 'INTRO') return;
    drawBevelButton(ctx, 1130, 152, 136, 34, this.showThreat ? '위협 범위 끄기' : byInput('위협 범위 [T]', '위협 범위'), {
      selected: false,
      hovered: this.showThreat,
      accent: this.showThreat ? '#8a2430' : null,
      fontSize: 13,
    });
    const terrain = battleEngine.grid?.terrain;
    if (!(terrain instanceof Map) || terrain.size === 0) return;
    const types = [...new Set([...terrain.values()].map((c) => c.type))].filter((t) => TERRAIN_TYPES[t]);
    if (types.length === 0) return;
    const h = 30 + types.length * 36;
    drawWindow(ctx, 1130, 192, 136, h, { alpha: 0.86, cornerOrnaments: false });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 12px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '전장 지형', 1142, 208, THEME_COLORS.textGold);
    types.forEach((type, idx) => {
      const def = TERRAIN_TYPES[type];
      const y = 230 + idx * 36;
      ctx.fillStyle = def.color;
      ctx.fillRect(1142, y - 6, 11, 11);
      ctx.font = `bold 12px ${FONT_FAMILY}`;
      drawTextShadow(ctx, def.name, 1159, y, '#fff6dc');
      ctx.font = `11px ${FONT_FAMILY}`;
      drawTextShadow(ctx, TERRAIN_BRIEF[type] || '', 1159, y + 15, THEME_COLORS.textMuted);
    });
  }

  /** 보스 체력. 국면의 문턱을 눈금으로 보여 준다. */
  _renderBossBar(ctx, battleEngine) {
    const boss = findBoss(battleEngine);
    if (!boss) return;
    const { x, y, w, h } = BOSS_BAR;
    const ratio = Math.max(0, Math.min(1, (boss.displayHp ?? boss.hp) / Math.max(1, boss.maxHp)));
    if (this._bossLagOf !== boss) {
      this._bossLagOf = boss;
      this._bossLag = ratio;
    }
    if (this._bossLag > ratio && !(boss.flashTimer > 0)) this._bossLag = Math.max(ratio, this._bossLag - 0.008);
    if (this._bossLag < ratio) this._bossLag = ratio;
    ctx.save();
    ctx.fillStyle = '#05030a';
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
    ctx.fillStyle = '#a8793c';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#1c0b10';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(x, y, w * this._bossLag, h);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ff6a5a');
    g.addColorStop(0.5, '#c8202e');
    g.addColorStop(1, '#7a0c1c');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w * ratio, h);
    const phases = boss.script?.phases || [];
    phases.forEach((ph, i) => {
      if (!ph.at) return;
      const mx = x + w * ph.at;
      const passed = (boss.phaseIndex || 0) >= i;
      ctx.fillStyle = '#05030a';
      ctx.fillRect(mx - 1, y, 2, h);
      for (const [r, color] of [[8, '#05030a'], [6, passed ? '#6a4a30' : '#ffe27a']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(mx, y + h - r);
        ctx.lineTo(mx + r, y + h);
        ctx.lineTo(mx, y + h + r);
        ctx.lineTo(mx - r, y + h);
        ctx.closePath();
        ctx.fill();
      }
    });
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, boss.name, x + 10, y + h / 2, '#fff4e0', '#2a0408');
    ctx.textAlign = 'right';
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `${Math.max(0, Math.round(boss.displayHp ?? boss.hp))} / ${boss.maxHp}`, x + w - 10, y + h / 2 + 1, '#ffe3c8', '#2a0408');
    ctx.restore();
  }

  /** 보스 등장과 국면 전환을 알리는 큰 명패. */
  _renderBossCard(ctx, renderer, { unit, kicker, title, text, subtext, age, duration }) {
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const ease = (v) => 1 - Math.pow(1 - clamp(v), 3);
    const open = ease(age / 0.22) * (1 - ease((age - duration + 0.22) / 0.22));
    if (open <= 0.01) return;
    const cy = 330;
    const half = 122 * open;
    ctx.save();
    ctx.fillStyle = `rgba(6, 2, 10, ${(0.66 * open).toFixed(3)})`;
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
    ctx.beginPath();
    ctx.rect(0, cy - half, DISPLAY_WIDTH, half * 2);
    ctx.clip();
    const bg = ctx.createLinearGradient(0, 0, DISPLAY_WIDTH, 0);
    bg.addColorStop(0, '#12040c');
    bg.addColorStop(0.55, '#4a0a1a');
    bg.addColorStop(1, '#8a1626');
    ctx.fillStyle = bg;
    ctx.fillRect(0, cy - half, DISPLAY_WIDTH, half * 2);
    for (let i = 0; i < 26; i += 1) {
      const sx = ((this.elapsed * (260 + (i % 5) * 120) + i * 137) % (DISPLAY_WIDTH + 300)) - 300;
      ctx.fillStyle = i % 4 ? 'rgba(255, 120, 110, 0.12)' : 'rgba(255, 230, 190, 0.2)';
      ctx.fillRect(sx, cy - 118 + ((i * 47) % 236), 180 + (i % 4) * 60, 2);
    }
    const portrait = resolvePortrait(renderer, unit?.portraitId || unit?.id);
    const size = 480;
    const px = DISPLAY_WIDTH - size + 20 + (1 - ease((age - 0.05) / 0.35)) * 320 - age * 8;
    if (portrait && portrait.complete !== false && portrait.naturalWidth !== 0) {
      if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = true;
      try {
        ctx.drawImage(portrait, px, cy - size * 0.42, size, size);
      } catch {
        // 초상화가 아직 준비되지 않았다
      }
      if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
      const melt = ctx.createLinearGradient(px, 0, px + 220, 0);
      melt.addColorStop(0, 'rgba(98, 14, 30, 1)');
      melt.addColorStop(1, 'rgba(98, 14, 30, 0)');
      ctx.fillStyle = melt;
      ctx.fillRect(px - 2, cy - half, 224, half * 2);
    }
    ctx.fillStyle = '#ffce6a';
    ctx.fillRect(0, cy - half, DISPLAY_WIDTH, 4);
    ctx.fillRect(0, cy + half - 4, DISPLAY_WIDTH, 4);

    const slide = (1 - ease((age - 0.08) / 0.3)) * -160;
    ctx.globalAlpha = ease((age - 0.08) / 0.2) * open;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    drawTextShadow(ctx, kicker, 92 + slide, cy - 74, '#ffc98a');
    let fs = 56;
    ctx.font = `bold ${fs}px ${DISPLAY_FONT_FAMILY}`;
    while (fs > 34 && ctx.measureText(title).width > 700) {
      fs -= 4;
      ctx.font = `bold ${fs}px ${DISPLAY_FONT_FAMILY}`;
    }
    drawTextShadow(ctx, title, 94 + slide, cy - 20, 'rgba(0, 0, 0, 0.7)');
    drawTextShadow(ctx, title, 90 + slide, cy - 24, '#ffffff', '#4a0410');
    ctx.font = `bold 22px ${FONT_FAMILY}`;
    if (text) drawTextShadow(ctx, text, 92 + slide, cy + 32, '#ffe9cc');
    ctx.font = `bold 19px ${FONT_FAMILY}`;
    if (subtext) drawTextShadow(ctx, subtext, 92 + slide, cy + 68, '#ffd166');
    ctx.restore();
  }

  /** 필살기 직전: 얼굴이 화면을 가로지르는 띠를 가득 채운다. */
  _renderUltCutIn(ctx, cutIn, renderer, time) {
    if (!cutIn) return;
    if (this._cutInSeen !== cutIn) {
      this._cutInSeen = cutIn;
      this._cutInStart = this.elapsed;
    }
    const duration = Math.max(0.1, cutIn.duration || 0.95);
    const age = Number.isFinite(cutIn.timer) ? Math.max(0, duration - cutIn.timer) : Math.max(0, this.elapsed - this._cutInStart);
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const ease = (v) => 1 - Math.pow(1 - clamp(v), 3);
    const open = ease(age / 0.14) * (1 - clamp((age - duration + 0.1) / 0.1));
    const slide = ease((age - 0.03) / 0.22);
    const nameIn = ease((age - 0.14) / 0.18);
    const drift = clamp(age / duration);
    const t = time || this.elapsed;
    const midY = 350;
    const half = 178 * open;
    const skew = 74;

    const unit = cutIn.unit || {};
    const isFoe = unit.team === 'enemy';
    const skill = getSkillDef(cutIn.skill || cutIn.skillId) || {};
    const portrait = resolvePortrait(renderer, cutIn.portraitId || unit.portraitId || unit.id);
    const figure = renderer?.getCutInImage?.(unit.sourceId, unit.enemyId, unit.portraitId, unit.id) || null;
    const heroName = cutIn.heroName || unit.name || '영웅';
    const title = cutIn.title || unit.title || '';
    const skillName = cutIn.skillName || skill.name || '필살기';
    const hue = {
      fire: ['#5c0d14', '#d23a1e', '#ffb45c'],
      holy: ['#4a3410', '#c8902c', '#fff0b4'],
      lightning: ['#2a2458', '#6a5ad8', '#fff07a'],
      ice: ['#0e2c50', '#2f7ac4', '#c8f2ff'],
      dark: ['#1e0c34', '#6a2aa4', '#eeb8ff'],
      wind: ['#0c3a2a', '#2a9a68', '#c8ffdc'],
      earth: ['#3c2410', '#a8682c', '#ffdca0'],
      rose: ['#561232', '#e0668f', '#ffe08a'],
    }[getUltimate(skill.id)?.tone || skill.element] || ['#4f0c1e', '#b0243c', '#ffd875'];

    ctx.save();
    // 뒤의 전장과 상태창 숫자가 비치지 않을 만큼 어둡게 덮는다
    ctx.fillStyle = `rgba(6, 3, 12, ${(0.94 * Math.min(1, open * 1.4)).toFixed(3)})`;
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    const traceBand = (dy0, dy1) => {
      ctx.beginPath();
      ctx.moveTo(0, midY + dy0 + skew);
      ctx.lineTo(DISPLAY_WIDTH, midY + dy0 - skew);
      ctx.lineTo(DISPLAY_WIDTH, midY + dy1 - skew);
      ctx.lineTo(0, midY + dy1 + skew);
      ctx.closePath();
    };
    const band = (dy0, dy1, color) => {
      ctx.fillStyle = color;
      traceBand(dy0, dy1);
      ctx.fill();
    };
    if (half > 2) {
      band(-half - 14, half + 14, hue[2]);
      band(-half - 6, half + 6, '#140810');
      ctx.save();
      traceBand(-half, half);
      ctx.clip();
      const grad = ctx.createLinearGradient(0, 0, DISPLAY_WIDTH, 0);
      grad.addColorStop(0, hue[isFoe ? 0 : 1]);
      grad.addColorStop(0.5, hue[0]);
      grad.addColorStop(1, hue[isFoe ? 1 : 0]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

      // 빠르게 흐르는 속도선
      for (let i = 0; i < 46; i += 1) {
        const lane = (i / 45) * 2 - 1;
        const speed = 1500 + (i % 5) * 520;
        const len = 200 + (i % 4) * 160;
        const span = DISPLAY_WIDTH + len;
        const run = ((t * speed) + i * 233) % span;
        const x = isFoe ? run - len : DISPLAY_WIDTH - run;
        const y = midY + lane * 178 + skew - (x / DISPLAY_WIDTH) * skew * 2;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 226, 160, 0.18)';
        ctx.fillRect(x, y, len, i % 3 === 0 ? 4 : 2);
      }

      // 얼굴이 띠를 가득 채운다. 가장자리는 띠 색으로 녹아든다
      const size = 640 + drift * 34;
      const rest = isFoe ? DISPLAY_WIDTH - size + 60 : -60;
      const px = rest + (1 - slide) * (isFoe ? 720 : -720) + (isFoe ? -1 : 1) * drift * 16;
      const py = midY - size * 0.44;
      const ready = !figure && portrait && portrait.complete !== false && portrait.naturalWidth !== 0;
      if (ready && typeof ctx.drawImage === 'function') {
        if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = true;
        try {
          ctx.drawImage(portrait, px, py, size, size);
        } catch {
          // 아직 불러오지 못한 초상화는 건너뛴다
        }
        if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
        const inner = isFoe ? px : px + size;
        const dir = isFoe ? 1 : -1;
        const melt = ctx.createLinearGradient(inner, 0, inner + dir * 250, 0);
        const rgb = [1, 3, 5].map((k) => parseInt(hue[0].slice(k, k + 2), 16)).join(', ');
        melt.addColorStop(0, `rgba(${rgb}, 1)`);
        melt.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = melt;
        ctx.fillRect(Math.min(inner, inner + dir * 250) - (isFoe ? 2 : 0), 0, 252, DISPLAY_HEIGHT);
      }
      ctx.restore();
    }

    // 전용 상반신 그림이 있으면 띠 밖으로 몸을 내밀며 미끄러져 들어온다
    if (figure && half > 2 && typeof ctx.drawImage === 'function') {
      const ratio = figure.naturalWidth / figure.naturalHeight;
      const h = Math.min(690, 960 / ratio) + drift * 30;
      const w = h * ratio;
      const x = (isFoe ? DISPLAY_WIDTH - w + 30 : -30) + (1 - slide) * (isFoe ? 760 : -760) + (isFoe ? -1 : 1) * drift * 22;
      ctx.globalAlpha = Math.min(1, open * 1.3);
      if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = true;
      // 그림은 모두 오른쪽을 보게 그린다. 적은 뒤집어 왼쪽을 보게 한다
      ctx.save();
      if (isFoe) {
        ctx.translate(x * 2 + w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(figure, x, DISPLAY_HEIGHT - h, w, h);
      ctx.restore();
      if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;
    }

    // 기술 이름은 한 글자씩 내리꽂힌다
    const nameY = midY + (figure ? 192 : 4);
    const line = cutIn.shout ? `“${cutIn.shout}”` : skill.desc || skill.description || '';
    let tx = isFoe ? 96 : 560;
    let room = 660;
    if (figure) {
      // 상반신 그림이 있으면 그림 반대쪽 아래의 이름판에 새긴다.
      // 이름판이 손과 무기 끝을 덮지 않게, 이름판 높이에서 그림이 실제로 칠해진 끝을 재고 그 바깥에만 둔다
      room = cutInPlateRoom(figure, isFoe, nameY);
      if (isFoe) tx = 56;
    }
    let size = 76;
    ctx.font = `bold ${size}px ${DISPLAY_FONT_FAMILY}`;
    while (size > 34 && ctx.measureText(skillName).width > Math.min(610, room)) {
      size -= 4;
      ctx.font = `bold ${size}px ${DISPLAY_FONT_FAMILY}`;
    }
    ctx.font = `bold 23px ${FONT_FAMILY}`;
    const lines = wrapKoreanText(ctx, line, room).slice(0, 2);
    if (figure) {
      ctx.font = `bold ${size}px ${DISPLAY_FONT_FAMILY}`;
      const nameW = ctx.measureText(skillName).width;
      ctx.font = `bold 23px ${FONT_FAMILY}`;
      const lineW = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
      const plateW = Math.min(room, Math.max(nameW, lineW, 300));
      if (!isFoe) tx = DISPLAY_WIDTH - 56 - plateW;
      const extra = lines.length > 1 ? 28 : 0;
      this._renderCutInPlate(ctx, { isFoe, edge: isFoe ? tx + plateW + 60 : tx - 60, top: nameY - 86, bottom: nameY + 104 + extra, shown: nameIn * Math.min(1, open * 1.5), hue });
    }
    ctx.globalAlpha = nameIn * Math.min(1, open * 1.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 22px ${DISPLAY_FONT_FAMILY}`;
    drawTextShadow(ctx, title ? `${heroName} · ${title}` : heroName, tx + (1 - nameIn) * 120, nameY - (figure ? 60 : 82), hue[2]);
    ctx.font = `bold ${size}px ${DISPLAY_FONT_FAMILY}`;
    let cx = tx;
    [...skillName].forEach((ch, i) => {
      const drop = ease((age - 0.16 - i * 0.028) / 0.12);
      const w = ctx.measureText(ch).width;
      if (drop > 0) {
        ctx.globalAlpha = drop * Math.min(1, open * 1.5);
        const y = nameY - (1 - drop) * 70;
        drawTextShadow(ctx, ch, cx + 4, y + 5, 'rgba(0, 0, 0, 0.65)');
        drawTextShadow(ctx, ch, cx, y, '#ffffff', hue[0]);
      }
      cx += w;
    });
    ctx.globalAlpha = nameIn * Math.min(1, open * 1.5);
    ctx.fillStyle = hue[2];
    ctx.fillRect(tx, nameY + size * 0.5 + 6, Math.max(0, cx - tx) * nameIn, 3);
    ctx.font = `bold 23px ${FONT_FAMILY}`;
    lines.forEach((l, k) => drawTextShadow(ctx, l, tx + 2, nameY + size * 0.5 + 34 + k * 28, '#fff0d2'));
    if (cutIn.overcharge >= 0.05) {
      ctx.font = `bold 26px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      drawTextShadow(ctx, `과충전 +${Math.round(cutIn.overcharge * 100)}%`, isFoe ? 620 : DISPLAY_WIDTH - 48, midY - 108, '#ffe066', '#7a2a00');
    }
    ctx.globalAlpha = 1;

    if (age < 0.1) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * (1 - age / 0.1)).toFixed(3)})`;
      ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
    }
    ctx.restore();
  }

  /** 컷인 이름판. 그림 쪽 끝은 비스듬히 깎고, 화면 끝까지 이어진다. */
  _renderCutInPlate(ctx, { isFoe, edge, top, bottom, shown, hue }) {
    if (shown <= 0.02) return;
    const lean = 46;
    const push = (1 - shown) * 160;
    const far = isFoe ? -10 : DISPLAY_WIDTH + 10;
    const near = edge + (isFoe ? -push : push);
    const trace = (grow) => {
      const out = isFoe ? grow : -grow;
      ctx.beginPath();
      ctx.moveTo(far, top - grow);
      ctx.lineTo(near + lean + out, top - grow);
      ctx.lineTo(near - lean + out, bottom + grow);
      ctx.lineTo(far, bottom + grow);
      ctx.closePath();
    };
    ctx.globalAlpha = 0.95 * shown;
    ctx.fillStyle = hue[2];
    trace(4);
    ctx.fill();
    ctx.fillStyle = '#120710';
    trace(0);
    ctx.fill();
    ctx.globalAlpha = 0.75 * shown;
    const shade = ctx.createLinearGradient(near, 0, far, 0);
    shade.addColorStop(0, hue[0]);
    shade.addColorStop(1, '#120710');
    ctx.fillStyle = shade;
    trace(0);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** 필살기 장면 위의 최소 정보: 검은 띠, 기술 이름, 타격 수와 누적 피해. */
  _renderUltimateHud(ctx, ult) {
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const show = clamp(ult.t / 0.22) * (1 - clamp((ult.t - ult.length + 0.25) / 0.25));
    const bar = 62 * show;
    ctx.save();
    ctx.fillStyle = '#05020a';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, bar);
    ctx.fillRect(0, DISPLAY_HEIGHT - bar, DISPLAY_WIDTH, bar);
    ctx.globalAlpha = show;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `bold 24px ${DISPLAY_FONT_FAMILY}`;
    drawTextShadow(ctx, ult.name, 40, DISPLAY_HEIGHT - 31, '#ffe9b8');
    ctx.textAlign = 'right';
    ctx.font = `bold 16px ${FONT_FAMILY}`;
    drawTextShadow(ctx, byInput('Enter · 클릭  넘기기', '화면을 누르면 넘기기'), DISPLAY_WIDTH - 40, DISPLAY_HEIGHT - 31, 'rgba(226, 214, 196, 0.75)');
    if (ult.total > 0) {
      const pop = 1 + 0.55 * Math.max(0, 1 - (ult.t - ult.hitPulseAt) / 0.16);
      const final = ult.t >= ult.finalAt;
      const right = DISPLAY_WIDTH - 44;
      ctx.font = `bold ${Math.round(26 * (final ? 1 : pop))}px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `${ult.hits} HIT`, right, 96, '#ffd166');
      ctx.font = `bold ${Math.round((final ? 64 : 44) * pop)}px ${DISPLAY_FONT_FAMILY}`;
      drawTextShadow(ctx, String(ult.total), right + 3, 151, 'rgba(0, 0, 0, 0.7)');
      drawTextShadow(ctx, String(ult.total), right, 148, final ? '#ffffff' : '#ffe9c8', final ? '#8c1420' : '#3a1410');
    }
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

    ctx.font = `bold 28px ${DISPLAY_FONT_FAMILY}`;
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
      // 귀한 것부터: 네 개는 이름과 함께, 나머지는 그림으로
      const sorted = drops.map((d) => ({ def: ITEMS?.[d.itemId], qty: d.qty ?? 1 })).filter((d) => d.def)
        .sort((a, b) => dropRank(b.def) - dropRank(a.def));
      sorted.slice(0, 4).forEach(({ def, qty }, idx) => {
        const iy = my + 197 + idx * 39;
        drawGearIcon(ctx, renderer, def, mx + 44, iy, 34);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const gear = def.type === 'equipment';
        ctx.font = `${gear ? 'bold ' : ''}16px ${FONT_FAMILY}`;
        drawTextShadow(ctx, gear ? def.name : `${def.name} ×${qty}`, mx + 88, iy + (gear ? 0 : 8), gear ? getItemAccentColor(def) : THEME_COLORS.textPrimary);
        if (gear) {
          ctx.font = `13px ${FONT_FAMILY}`;
          drawTextShadow(ctx, describeStats(def.stats).slice(0, 3).join('  ') || describeFx(def.fx)[0] || '', mx + 88, iy + 19, THEME_COLORS.textMuted);
        }
      });
      sorted.slice(4, 11).forEach(({ def, qty }, idx) => {
        drawGearIcon(ctx, renderer, def, mx + 44 + idx * 41, my + 356, 34, { count: qty });
      });
    }

    // Level-ups
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '성장 & 레벨업', mx + 360, my + 172, THEME_COLORS.textGold);
    const levelUps = Array.isArray(rewards.levelUps) ? rewards.levelUps : [];
    const bondUps = rewards.bondUps || [];
    if (levelUps.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '파티 전원 경험치 획득', mx + 368, my + 202, THEME_COLORS.textMuted);
    } else {
      levelUps.slice(0, bondUps.length ? 3 : 4).forEach((lu, idx) => {
        const ly = my + 202 + idx * 46;
        const portrait = resolvePortrait(renderer, lu.portraitId || lu.heroId);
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

    bondUps.slice(0, 2).forEach((b, idx) => {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `bold 14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, fixJosa(`♥ ${b.name}와(과)의 인연이 깊어졌다 — ${b.title}`), mx + 364, my + 346 + idx * 21, '#ff9ec4');
    });

    const ev = rewards.evaluation;
    if (ev) {
      const gradeColor = { S: '#ffe066', A: '#7dffb8', B: '#7cd8ff', C: '#d8c8b0' }[ev.grade] || '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 46px ${DISPLAY_FONT_FAMILY}`;
      drawTextShadow(ctx, ev.grade, mx + mw - 74, my + 50, gradeColor);
      ctx.font = `bold 11px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '전술 평가', mx + mw - 74, my + 80, THEME_COLORS.textMuted);
      const facts = [
        ['배후', ev.backs], ['협공', ev.pincers], ['저지', ev.breaks],
        ['반격', ev.counters], ['지형', ev.hazards], ['가속', ev.drives],
      ].filter(([, n]) => n > 0).map(([label, n]) => `${label} ${n}`);
      if (ev.heroKos > 0) facts.push(`쓰러짐 ${ev.heroKos}`);
      const bonusText = ev.bonus > 0 ? `보상 +${Math.round(ev.bonus * 100)}%` : '';
      ctx.font = `bold 14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, [facts.join(' · ') || '배후·협공·저지를 성공시키면 평가가 오른다', bonusText].filter(Boolean).join('   '), mx + mw / 2, my + 402, gradeColor);
    }

    drawBevelButton(ctx, 510, 536, 260, 46, withKey('확인', 'Enter / 클릭'), {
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
    const mh = this._easeTo ? 356 : 296;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 4, 8, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, mx, my, mw, mh, {
      alpha: 0.97,
      filigree: true,
      bgTop: '#2c1218',
      bgBot: '#13080b',
      borderInner: '#e0667a',
      title: '전멸',
    });

    ctx.font = `bold 26px ${DISPLAY_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, '파티가 전멸했습니다...', mx + mw / 2, my + 48, '#ff9aa8');

    ctx.font = `16px ${FONT_FAMILY}`;
    const lines = wrapKoreanText(
      ctx,
      this._canLoadAuto
        ? '재도전하면 전투를 시작하던 때로 돌아갑니다. 준비가 모자랐다면 자동 저장에서 다시 채비할 수도 있습니다.'
        : '재도전하면 전투를 시작하던 때의 상태로 돌아갑니다.',
      mw - 68,
    );
    lines.forEach((line, i) => {
      drawTextShadow(ctx, line, mx + mw / 2, my + 104 + i * 26, '#e7d9e4');
    });

    this._getDefeatOptions().forEach((opt, idx) => {
      drawBevelButton(ctx, opt.x, opt.y, opt.w, 48, opt.label, {
        selected: this.defeatIndex === idx,
        hovered: this.defeatIndex === idx,
        accent: opt.accent,
        fontSize: 17,
      });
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
      const tx = Math.round((BATTLE_ORIGIN_X + (ft.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE);
      const ty = Math.round((BATTLE_ORIGIN_Y + (ft.row + 0.25) * BATTLE_CELL_H) * PIXEL_SCALE + (ft.yOffset || 0) * 1.35 - floatingRise(prog));

      ctx.save();
      ctx.globalAlpha = alpha;
      drawFloatingText(ctx, ft, tx, ty, prog);
      ctx.restore();
    }
    ctx.restore();
  }

  _renderBattleBanner(ctx, battleEngine) {
    const b = battleEngine?.banner;
    if (!b || !b.text) return;
    ctx.save();
    if (findBoss(battleEngine)) {
      // 보스전에는 체력바 바로 아래 한 줄로 알려 전장을 가리지 않는다
      const { x, y, w, h } = BOSS_BAR;
      const top = y + h + 5;
      ctx.fillStyle = 'rgba(8, 4, 12, 0.9)';
      ctx.fillRect(x - 4, top, w + 8, 28);
      ctx.fillStyle = b.color || THEME_COLORS.goldBright;
      ctx.fillRect(x - 4, top, 5, 28);
      ctx.fillRect(x - 4, top + 27, w + 8, 1);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      drawTextShadow(ctx, b.text, x + 10, top + 14, b.color || THEME_COLORS.goldHighlight);
      if (b.subtext) {
        const used = ctx.measureText(b.text).width + 26;
        ctx.font = `14px ${FONT_FAMILY}`;
        drawTextShadow(ctx, b.subtext, x + 10 + used, top + 14, THEME_COLORS.textPrimary);
      }
      ctx.restore();
      return;
    }
    const bw = 496; // 오른쪽 정보 창(x≈890)과 겹치지 않는 폭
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

    const scene = battleEngine.ultimate;
    if (scene && scene.t >= 0) {
      const cam = getUltimateCamera(scene);
      ctx.save();
      if (cam) {
        ctx.translate(DISPLAY_WIDTH / 2, DISPLAY_HEIGHT / 2);
        ctx.scale(cam.scale, cam.scale);
        ctx.translate(-cam.x * PIXEL_SCALE, -cam.y * PIXEL_SCALE);
      }
      this._renderFloatingTexts(ctx, battleEngine);
      ctx.restore();
      this._renderUltimateHud(ctx, scene);
      return;
    }

    this._renderTurnOrderBar(ctx, battleEngine, renderer);
    this._renderBossBar(ctx, battleEngine);
    this._renderHoveredInfoCard(ctx, battleEngine);
    this._renderPartyStrip(ctx, battleEngine, renderer, time);
    this._renderTacticalSidebar(ctx, battleEngine);
    this._renderCastingLabels(ctx, battleEngine);
    this._renderOnTileTacticalBadges(ctx, battleEngine);

    const phase = battleEngine.phase;
    if (phase === 'PLAYER_COMMAND') {
      this._renderCommandMenu(ctx, battleEngine, renderer);
      this._renderCoach(ctx, battleEngine, time);
    } else if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
      this._renderSubModeBar(ctx, battleEngine);
    }

    this._renderFloatingTexts(ctx, battleEngine);
    const intro = phase === 'INTRO' ? battleEngine.bossIntro : null;
    const card = battleEngine.phaseCard;
    if (intro) {
      this._renderBossCard(ctx, renderer, {
        ...intro,
        age: intro.duration - battleEngine.introTimer,
        duration: intro.duration,
      });
    } else if (card) {
      this._renderBossCard(ctx, renderer, {
        unit: card.unit,
        kicker: `${card.unit.name} · 제${card.index}국면`,
        title: card.name,
        text: card.text,
        subtext: card.subtext,
        age: card.duration - card.timer,
        duration: card.duration,
      });
    } else if (phase !== 'VICTORY' && phase !== 'DEFEAT' && !battleEngine.ultCutIn) {
      this._renderBattleBanner(ctx, battleEngine);
    }

    if (battleEngine.ultCutIn) {
      this._renderUltCutIn(ctx, battleEngine.ultCutIn, renderer, time);
    }

    if (phase === 'VICTORY') {
      this._renderVictoryModal(ctx, battleEngine, renderer);
    } else if (phase === 'DEFEAT') {
      this._renderDefeatModal(ctx);
    }
  }
}
