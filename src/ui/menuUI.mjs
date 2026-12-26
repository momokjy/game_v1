import { fixJosa } from '../core/korean.mjs';
import {
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  TILE_SIZE,
  GAME_TITLE,
  GAME_SUBTITLE,
  EQUIPMENT_SLOTS,
  SAVE_SLOTS,
} from '../core/constants.mjs';
import { computeHeroTotalStats } from '../core/contracts.mjs';

import { ITEMS } from '../data/items.mjs';
import { getShopInfo, getShopStock } from '../data/shops.mjs';
import { getEpilogue } from '../data/epilogues.mjs';
import { computeClearRank } from '../core/progression.mjs';
import { SAVE_SLOT_LABELS } from '../core/save.mjs';
import { QUESTS, getQuestProgress } from '../data/quests.mjs';
import { MAPS } from '../data/maps.mjs';
import { getFieldObjective, getGuidePoint, guideLive, setTrackedQuest } from '../world/objective.mjs';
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
  drawCrestRibbon,
  drawTextShadow,
  wrapKoreanText,
  drawItemIconBox,
  getItemAccentColor,
  byInput,
  withKey,
} from './uiTheme.mjs';
import { DIFFICULTIES, DIFFICULTY_ORDER, itemLimitLabel } from '../data/difficulty.mjs';
import { syncCodex } from '../core/loot.mjs';
import { getCodexCounts } from '../core/codex.mjs';
import { getBondLevel } from '../core/partyOps.mjs';
import { useFieldItem } from '../core/fieldItems.mjs';
import { gearPanel } from './panels/gearPanel.mjs';
import { bagPanel } from './panels/bagPanel.mjs';
import { skillPanel } from './panels/skillPanel.mjs';
import { partyPanel } from './panels/partyPanel.mjs';
import { questPanel, getQuestList, renderQuestList, syncQuestList, QUEST_ACTION } from './panels/questPanel.mjs';
import { codexPanel } from './panels/codexPanel.mjs';
import { settingsPanel } from './panels/settingsPanel.mjs';
import { FORGE_MODES, forgePanel } from './panels/forgePanel.mjs';
import { drawGearCard, loadoutGain } from './gearView.mjs';

const PAUSE_TABS = [
  { id: 'status', label: '장비', panel: gearPanel },
  { id: 'items', label: '가방', panel: bagPanel },
  { id: 'skills', label: '기술', panel: skillPanel },
  { id: 'party', label: '동료', panel: partyPanel },
  { id: 'quests', label: '의뢰', panel: questPanel },
  { id: 'codex', label: '도감', panel: codexPanel },
  { id: 'save', label: '저장', panel: null },
  { id: 'settings', label: '설정', panel: settingsPanel },
];
const tabRect = (idx) => ({ x: 34 + idx * 134, y: 28, w: 128, h: 42 });
const SHOP_MODES = Object.freeze({ weapon: ['buy', 'sell', 'enhance', 'craft', 'melt'], item: ['buy', 'sell'] });
const SHOP_MODE_LABELS = Object.freeze({ buy: '구매', sell: '판매', enhance: '강화', craft: '제작', melt: '분해' });
const isEquipShop = (shopType) => ['weapon', 'blacksmith', 'armor', 'equip'].includes(shopType);
const shopModes = (shopType) => SHOP_MODES[isEquipShop(shopType) ? 'weapon' : 'item'];
const SHOP_ROWS = 9;
const SHOP_SCROLL = Object.freeze({ x: 644, y: 112, w: 38, h: 462 });
const TITLE_BUTTON = Object.freeze({ x: 44, y: 608, w: 260, h: 34 });
// 저장 화면 맨 아래 줄, [타이틀 화면으로] 오른쪽. 저장을 파일로 내보내는 창을 연다
const BACKUP_BUTTON = Object.freeze({ x: 320, y: 608, w: 200, h: 34 });
// 타이틀의 항목. 위에서부터 이 순서로 놓는다
const TITLE_ENTRIES = Object.freeze([
  { id: 'new_game', label: '새 게임' },
  { id: 'continue', label: '이어하기' },
  { id: 'controls', label: '조작 안내' },
  { id: 'backup', label: '저장 백업' },
]);
// The title art has a red crystal at about x 870-950, y 60-200 and the
// cathedral spires at about x 760-840 from y 230; the plaque stays left of
// both. It starts at x 150 because on 16:9 phones the [screen settings] pill
// sits over the game at about x 8-138, y 122-198.
export const TITLE_LOGO_BOX = Object.freeze({ x: 150, y: 44, w: 680, h: 176 });
// The last row ends at 602 so the phone install banner, pinned to the
// bottom of the screen on the title, does not cover it.
const TITLE_ROW_Y = 380;
const TITLE_ROW_GAP = 58;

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

const SLOT_LABELS = SAVE_SLOT_LABELS;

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
    iconDef: def,
    labelColor: def.rarity ? getItemAccentColor(def) : null,
  };
}

const ITEM_TYPE_LABELS = Object.freeze({
  weapon: '무기',
  head: '머리',
  armor: '갑옷',
  accessory: '장신구',
  relic: '성흔석',
  consumable: '소모품',
  material: '재료',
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

/** 저장한 때를 짧게: 오늘이면 '오늘 15:40', 아니면 '12월 26일 15:40'. 읽을 수 없으면 빈 글. */
export function formatSavedAt(iso, now = new Date()) {
  const d = typeof iso === 'string' ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  return sameDay ? `오늘 ${hm}` : `${d.getMonth() + 1}월 ${d.getDate()}일 ${hm}`;
}

/** 이어 할 것이 있는가: 저장 4칸 중 하나, 또는 멈춘 전투. */
function hasContinue(saveManager) {
  return Boolean(saveManager && (saveManager.hasAnySave() || saveManager.hasSuspend?.()));
}

/** 이어하기 창의 줄. 멈춘 전투가 있으면 맨 위에 놓는다. */
export function getContinueRows(saveManager) {
  if (!saveManager) return [];
  const rows = [];
  const suspend = saveManager.getSuspendSummary?.() || null;
  if (suspend) rows.push({ kind: 'suspend', slotId: 'battle_suspend', meta: suspend });
  for (const slot of saveManager.listSlots()) rows.push({ kind: 'slot', slotId: slot.slotId, meta: slot.meta });
  return rows;
}

/** 줄이 다섯이면 조금 좁혀 같은 창에 담는다. */
function continueRowLayout(count) {
  return count > 4 ? { top: 200, gap: 64, h: 56 } : { top: 214, gap: 74, h: 62 };
}

/** 멈춘 전투 줄의 아래 글: 어디서, 누가 남았고, 언제 멈췄나. */
export function describeSuspend(meta, now = new Date()) {
  if (!meta) return '';
  const when = formatSavedAt(meta.savedAt, now);
  const parts = [];
  if (meta.mapTitle) parts.push(meta.mapTitle);
  if (Number.isFinite(meta.heroesTotal)) parts.push(`아군 ${meta.heroesUp ?? 0}/${meta.heroesTotal}`);
  if (Number.isFinite(meta.enemiesLeft)) parts.push(`적 ${meta.enemiesLeft} 남음`);
  if (when) parts.push(`${when} 멈춤`);
  return parts.join(' · ');
}

function getQuestDef(questId) {
  if (!QUESTS) return null;
  if (Array.isArray(QUESTS)) return QUESTS.find((q) => q.id === questId) || null;
  return QUESTS[questId] || null;
}


function getQuestStatus(quest, gameState, worldEngine) {
  const qid = quest.id;
  const qState = gameState?.quests || {};
  if (qState.completed?.[qid]) return '보상 수령';
  const prog = getQuestProgress(gameState, quest);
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


function getShopItems(shopType, gameState = null) {
  return getShopStock(shopType, gameState).map((id) => ITEMS[id]).filter(Boolean);
}



/** 폭에 맞지 않으면 끝을 줄이고 말줄임표를 붙인다. */
function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let line = text;
  while (line.length > 1 && ctx.measureText(`${line}…`).width > maxWidth) line = line.slice(0, -1);
  return `${line}…`;
}

/** 필드 왼쪽 위 목표 상자. 자동 이동 단추 줄이 붙으면 hWalk 높이가 된다. */
const HUD_OBJECTIVE_BOX = Object.freeze({ x: 16, y: 14, w: 424, h: 86, hWalk: 116 });

const DIRECTION_WORDS = ['동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽', '북쪽', '북동쪽'];

function toTile(px) {
  return (Number.isFinite(px) ? px : 0) / TILE_SIZE;
}

/** 목표까지의 방향과 거리. 나침반 바늘과 목표 문구가 같은 값을 쓴다. */
function getGuideBearing(gameState, worldEngine = null) {
  const guide = getGuidePoint(gameState, guideLive(worldEngine, gameState));
  if (!guide) return null;
  const dx = guide.x - toTile(gameState?.world?.x);
  const dy = guide.y - toTile(gameState?.world?.y);
  const steps = Math.round(Math.abs(dx) + Math.abs(dy));
  const angle = Math.atan2(dy, dx);
  const octant = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  const label = steps <= 1 ? '바로 앞' : `${DIRECTION_WORDS[octant]} ${steps}칸`;
  return { guide, angle, steps, label: guide.viaPortal ? `${label} 출구` : label };
}

const MINIMAP_GROUND = Object.freeze({
  grass: '#4b7a3c',
  grass_flower: '#588a48',
  dirt_path: '#b08a58',
  dirt: '#b08a58',
  cobble: '#a48d6c',
  wood_floor: '#8a6540',
  wood_bridge: '#8a6540',
  stone_floor: '#8d95a6',
  ruins_floor: '#676d82',
  sanctum_floor: '#5c4270',
  carpet_red: '#93303f',
  carpet_blue: '#3b5796',
  cathedral_floor: '#9aa0ae',
  tree_base: '#1f4426',
  hedge: '#2a5a2c',
  cliff: '#5d5040',
  wall_ruins: '#1b1c28',
  wall_sanctum: '#170d22',
});

function minimapCellColor(mapDef, c, r, walkable) {
  const over = mapDef?.overhead?.[r]?.[c];
  if (over === 'roof_red') return '#8f3d36';
  if (over === 'roof_blue') return '#3c5391';
  if (over === 'roof_gold') return '#a9852f';
  const base = MINIMAP_GROUND[mapDef?.ground?.[r]?.[c]];
  if (!base) return walkable ? '#6e563d' : '#2a1a13';
  const isBlock = !walkable && !/^(tree|hedge|cliff|wall)/.test(mapDef.ground[r][c]);
  return isBlock ? '#4a3a2c' : base;
}

export class MenuUI {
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
    this.equipArmed = -1; // 누름으로 고른 칸. 한 번 더 누르면 장착한다
    this.itemArmed = -1;
    this.bagFilter = 'all';
    this.codexPage = 'weapon';
    this.codexIndex = 0;
    this.optIndex = 1;
    this.partyIndex = 0;
    this.partyPick = null;
    this.forgeFlash = 0;
    this.meltConfirm = false;
    this.difficultyIndex = 1;
    this.skillIndex = 0;
    this.questIndex = 0;
    this.saveIndex = 0;
    this.saveActionMode = 0; // 0: save, 1: load (for manual slots)
    this.toastText = '';
    this.toastDetail = '';
    this.toastTimer = 0;
    this.toastBad = false;
    this.titleConfirm = false; // 타이틀로 나가기 한 번 더 확인
    this._scroll = { items: 0, shop: 0, equip: 0, codex: 0, quest: 0 };
    this._lastMouseX = -1;
    this._lastMouseY = -1;

    // Shop state
    this.shopMode = 'buy'; // 'buy' | 'sell'
    this.shopIndex = 0;
    this.shopHeroIndex = 0;
    this.shopQty = 1;
    this.shopArmedIndex = -1; // 클릭으로 고른 줄. 한 번 더 누르면 거래한다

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

  /** 잠깐 뜨는 알림. detail을 주면 그 아래 작은 글씨로 한 줄 더 쓰고 조금 더 오래 둔다. */
  _showToast(msg, bad = false, { detail = '' } = {}) {
    this.toastText = msg ? fixJosa(msg) : msg;
    this.toastDetail = detail ? fixJosa(detail) : '';
    this.toastTimer = this.toastDetail ? 4.5 : 2.2;
    this.toastBad = bad;
  }

  _drawToast(ctx, x, y, w, h, fontSize) {
    if (!this.toastText) return;
    const detail = this.toastDetail || '';
    const extra = detail ? Math.round(fontSize * 1.25) : 0;
    drawBadgePill(ctx, x, y - extra, w, h + extra, detail ? '' : this.toastText, {
      bgTop: this.toastBad ? '#6b2230' : '#1f5438',
      bgBot: this.toastBad ? '#33101a' : '#103020',
      borderColor: this.toastBad ? THEME_COLORS.negative : THEME_COLORS.positive,
      textColor: '#ffffff',
      fontSize,
    });
    if (!detail) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`;
    drawTextShadow(ctx, this.toastText, x + w / 2, y - extra + h * 0.42, '#ffffff');
    const small = Math.max(12, fontSize - 3);
    ctx.font = `${small}px ${FONT_FAMILY}`;
    let line = detail;
    while (line.length > 4 && ctx.measureText(line).width > w - 24) line = `${line.slice(0, -2)}…`;
    drawTextShadow(ctx, line, x + w / 2, y + h - small * 0.95, '#cdeed8');
    ctx.restore();
  }

  /** 마우스가 실제로 움직였을 때만 참. 가만히 둔 커서가 키보드 선택을 빼앗지 않게 한다. */
  _pointerMoved(input) {
    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    const moved = mx !== this._lastMouseX || my !== this._lastMouseY || Boolean(input.mouse?.justClicked);
    this._lastMouseX = mx;
    this._lastMouseY = my;
    return moved && Boolean(input.mouse?.inside);
  }

  /** 긴 목록에서 지금 보여 줄 첫 줄. 고른 줄이 늘 화면 안에 들어오게 한다. */
  _listStart(key, index, total, visible) {
    let start = this._scroll[key] || 0;
    if (index < start) start = index;
    if (index >= start + visible) start = index - visible + 1;
    start = Math.max(0, Math.min(Math.max(0, total - visible), start));
    this._scroll[key] = start;
    return start;
  }

  /** 휠이나 ▲▼로 목록을 넘기고, 화면 안에 남은 줄 번호를 돌려준다. */
  _scrollList(key, delta, index, total, visible) {
    if (total <= visible) return index;
    const start = Math.max(0, Math.min(total - visible, (this._scroll[key] || 0) + delta));
    this._scroll[key] = start;
    return Math.max(start, Math.min(start + visible - 1, index));
  }

  /** 목록 오른쪽의 ▲▼ 버튼과 위치 막대. */
  _registerListScroll(key, rect, total, visible, onScroll) {
    if (total <= visible) return;
    this.buttons.register({ id: `scroll_${key}_up`, x: rect.x, y: rect.y, w: rect.w, h: 40, onClick: () => onScroll(-1) });
    this.buttons.register({ id: `scroll_${key}_down`, x: rect.x, y: rect.y + rect.h - 40, w: rect.w, h: 40, onClick: () => onScroll(1) });
  }

  _drawListScroll(ctx, key, rect, total, visible) {
    if (total <= visible) return;
    const start = this._scroll[key] || 0;
    drawBevelButton(ctx, rect.x, rect.y, rect.w, 40, '▲', { fontSize: 14, disabled: start <= 0 });
    drawBevelButton(ctx, rect.x, rect.y + rect.h - 40, rect.w, 40, '▼', { fontSize: 14, disabled: start >= total - visible });
    const trackY = rect.y + 46;
    const trackH = rect.h - 92;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(rect.x + rect.w / 2 - 3, trackY, 6, trackH);
    const knobH = Math.max(18, trackH * (visible / total));
    const knobY = trackY + (trackH - knobH) * (start / Math.max(1, total - visible));
    ctx.fillStyle = THEME_COLORS.goldBright;
    ctx.fillRect(rect.x + rect.w / 2 - 3, knobY, 6, knobH);
  }

  _tickToast(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - (dt || 0));
      if (this.toastTimer === 0) {
        this.toastText = '';
        this.toastDetail = '';
      }
    }
  }

  // ==================== TITLE SCREEN ====================

  _syncTitleButtons(saveManager, callbacks) {
    this.buttons.clear();
    const hasSave = hasContinue(saveManager);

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

    if (this.titleModal === 'difficulty') {
      DIFFICULTY_ORDER.forEach((id, idx) => {
        this.buttons.register({
          id: `title_diff_${id}`,
          x: 320,
          y: 206 + idx * 80,
          w: 640,
          h: 70,
          data: { type: 'title_diff', idx },
          onClick: () => this._startWithDifficulty(id, callbacks),
        });
      });
      this.buttons.register({
        id: 'title_diff_back',
        x: 520,
        y: 540,
        w: 240,
        h: 44,
        onClick: () => {
          this._playSfx('cancel');
          this.titleModal = null;
        },
      });
      return;
    }

    if (this.titleModal === 'continue') {
      const rows = getContinueRows(saveManager);
      const lay = continueRowLayout(rows.length);
      rows.forEach((row, idx) => {
        this.buttons.register({
          id: `title_slot_${row.slotId}`,
          x: 340,
          y: lay.top + idx * lay.gap,
          w: 600,
          h: lay.h,
          disabled: !row.meta,
          data: { type: 'continue_slot', idx, slotId: row.slotId },
          onClick: () => this._chooseContinueRow(row, callbacks),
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

    TITLE_ENTRIES.forEach((entry, idx) => {
      this.buttons.register({
        id: `title_${entry.id}`,
        x: 490,
        y: TITLE_ROW_Y + idx * TITLE_ROW_GAP,
        w: 300,
        h: 48,
        disabled: entry.id === 'continue' && !hasSave,
        data: { type: 'title_cmd', idx, id: entry.id },
        onClick: () => {
          this.titleIndex = idx;
          this._triggerTitleAction(entry.id, saveManager, callbacks);
        },
      });
    });
  }

  _startWithDifficulty(id, callbacks) {
    this._playSfx('confirm');
    this.titleModal = null;
    callbacks?.onNewGame?.({ difficulty: id });
  }

  _triggerTitleAction(actionId, saveManager, callbacks) {
    if (actionId === 'new_game') {
      this._playSfx('confirm');
      this.difficultyIndex = 1;
      this.titleModal = 'difficulty';
    } else if (actionId === 'continue') {
      if (!hasContinue(saveManager)) {
        this._playSfx('cancel');
        return;
      }
      this._playSfx('confirm');
      // 멈춘 전투가 있으면 그 줄이 맨 위다. 커서도 거기서 시작한다
      const rows = getContinueRows(saveManager);
      const firstPopulated = rows.findIndex((r) => r.meta !== null);
      this.continueIndex = firstPopulated >= 0 ? firstPopulated : 0;
      this.titleModal = 'continue';
    } else if (actionId === 'controls') {
      this._playSfx('confirm');
      this.titleModal = 'controls';
    } else if (actionId === 'backup') {
      // 파일을 고르고 내려받는 일은 캔버스로 할 수 없어 HTML 창이 맡는다
      this._playSfx('confirm');
      callbacks?.onBackup?.();
    }
  }

  _chooseContinueRow(row, callbacks) {
    if (!row || !row.meta) {
      this._playSfx('cancel');
      return;
    }
    this._playSfx('confirm');
    this.titleModal = null;
    if (row.kind === 'suspend') callbacks?.onResumeBattle?.();
    else callbacks?.onLoadGame?.(row.slotId);
  }

  /**
   * 타이틀에 들어설 때 한 번: 저장이 있으면 커서를 [이어하기]에 둔다.
   * 다시 켠 사람이 무심코 결정을 눌러 새 게임으로 들어가지 않게 한다.
   */
  _initTitleCursor(saveManager) {
    if (this._titleCursorReady) return;
    this._titleCursorReady = true;
    const hasSave = hasContinue(saveManager);
    const idx = TITLE_ENTRIES.findIndex((e) => e.id === (hasSave ? 'continue' : 'new_game'));
    this.titleIndex = Math.max(0, idx);
  }

  /** 타이틀로 돌아갈 때 부른다. 다음에 그릴 때 커서를 다시 정한다. */
  resetTitleCursor() {
    this._titleCursorReady = false;
    this.titleModal = null;
  }

  updateTitle(dt, input, gameState, saveManager, callbacks = {}) {
    this.elapsed += dt || 0;
    this._initTitleCursor(saveManager);
    this._syncTitleButtons(saveManager, callbacks);
    if (!input) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'title_cmd') this.titleIndex = hit.data.idx;
      if (hit?.data?.type === 'continue_slot') this.continueIndex = hit.data.idx;
      if (hit?.data?.type === 'title_diff') this.difficultyIndex = hit.data.idx;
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

    if (this.titleModal === 'difficulty') {
      const n = DIFFICULTY_ORDER.length;
      const dir = input.getDirPressed?.();
      if (dir === 'up' || dir === 'down') {
        this.difficultyIndex = (this.difficultyIndex + (dir === 'up' ? n - 1 : 1)) % n;
        this._playSfx('cursor');
      } else if (input.isConfirmPressed?.()) this._startWithDifficulty(DIFFICULTY_ORDER[this.difficultyIndex], callbacks);
      else if (input.isCancelPressed?.()) {
        this._playSfx('cancel');
        this.titleModal = null;
      }
      return;
    }

    if (this.titleModal === 'continue') {
      const rows = getContinueRows(saveManager);
      const dir = input.getDirPressed?.();
      if (dir === 'up' && rows.length > 0) {
        this.continueIndex = (this.continueIndex - 1 + rows.length) % rows.length;
        this._playSfx('cursor');
      } else if (dir === 'down' && rows.length > 0) {
        this.continueIndex = (this.continueIndex + 1) % rows.length;
        this._playSfx('cursor');
      } else if (input.isConfirmPressed?.()) {
        this._chooseContinueRow(rows[this.continueIndex], callbacks);
      } else if (input.isCancelPressed?.()) {
        this._playSfx('cancel');
        this.titleModal = null;
      }
      return;
    }

    const dir = input.getDirPressed?.();
    const n = TITLE_ENTRIES.length;
    if (dir === 'up') {
      this.titleIndex = (this.titleIndex + n - 1) % n;
      this._playSfx('cursor');
    } else if (dir === 'down') {
      this.titleIndex = (this.titleIndex + 1) % n;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      this._triggerTitleAction(TITLE_ENTRIES[this.titleIndex % n].id, saveManager, callbacks);
    }
  }

  renderTitle(ctx, gameState, renderer, saveManager, time = 0) {
    if (!ctx) return;
    this._initTitleCursor(saveManager);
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

    // 창이 열리면 제목 상자와 단추는 그리지 않고 그림을 어둡게 덮는다.
    // 창이 제목 상자와 겹쳐 글자가 반쯤 잘려 보이지 않게 한다
    if (this.titleModal) {
      ctx.fillStyle = 'rgba(8, 4, 5, 0.55)';
      ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
    } else {
      this._drawTitleFront(ctx, saveManager);
    }

    // Modals
    this._drawTitleModal(ctx, saveManager);

    ctx.restore();
  }

  /** 제목 상자, 단추, 아래 조작 줄. 창이 없을 때만 그린다. */
  _drawTitleFront(ctx, saveManager) {
    // Ornate game logo plaque. It sits in the empty sky on the left so the
    // red crystal and the cathedral spires of the title art stay in view.
    const lp = TITLE_LOGO_BOX;
    const lcx = lp.x + lp.w / 2;
    drawWindow(ctx, lp.x, lp.y, lp.w, lp.h, { alpha: 0.86, filigree: true });
    drawCrestRibbon(ctx, lcx, lp.y, 340, 'CHRONICLES OF ESTELLIA');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, GAME_SUBTITLE.toUpperCase(), lcx, lp.y + 44, THEME_COLORS.goldBright);

    ctx.font = `bold 40px ${DISPLAY_FONT_FAMILY}`;
    drawTextShadow(ctx, `《${GAME_TITLE}》`, lcx, lp.y + 96, '#fff5d4', 'rgba(28, 6, 8, 0.96)');

    ctx.font = `16px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '성흔을 지닌 이들의 여정 · 전술 스토리 RPG', lcx, lp.y + 144, '#e6d4b8');

    // Menu buttons
    const hasSave = hasContinue(saveManager);
    TITLE_ENTRIES.forEach((entry, idx) => {
      drawBevelButton(ctx, 490, TITLE_ROW_Y + idx * TITLE_ROW_GAP, 300, 48, entry.label, {
        selected: !this.titleModal && idx === this.titleIndex,
        disabled: entry.id === 'continue' && !hasSave,
        fontSize: 20,
      });
    });

    ctx.font = `13px ${FONT_FAMILY}`;
    drawTextShadow(
      ctx,
      byInput('방향키/WASD 선택 · Z/Enter/클릭 결정 · X/Esc 취소', '누르면 바로 골라집니다'),
      DISPLAY_WIDTH / 2,
      676,
      '#dfd0b8',
    );
  }

  _drawTitleModal(ctx, saveManager) {
    if (this.titleModal === 'difficulty') {
      drawWindow(ctx, 280, 130, 720, 476, { alpha: 0.97, title: '난이도를 골라 주세요' });
      DIFFICULTY_ORDER.forEach((id, idx) => {
        const d = DIFFICULTIES[id];
        const y = 206 + idx * 80;
        drawBevelButton(ctx, 320, y, 640, 70, '', { selected: idx === this.difficultyIndex });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `bold 20px ${FONT_FAMILY}`;
        drawTextShadow(ctx, d.name, 344, y + 24, ['#9ff2c4', '#ffe394', '#ffb070', '#ff7f90'][idx]);
        ctx.textAlign = 'right';
        ctx.font = `13px ${FONT_FAMILY}`;
        drawTextShadow(ctx, itemLimitLabel(d), 936, y + 24, THEME_COLORS.textMuted);
        ctx.textAlign = 'left';
        ctx.font = `14px ${FONT_FAMILY}`;
        drawTextShadow(ctx, d.desc, 344, y + 50, '#eef3ff');
      });
      ctx.textAlign = 'center';
      ctx.font = `13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '메뉴의 [설정]에서 언제든 바꿀 수 있습니다', DISPLAY_WIDTH / 2, 186, THEME_COLORS.textMuted);
      drawBevelButton(ctx, 520, 540, 240, 44, withKey('뒤로', 'Esc'), { fontSize: 16 });
    } else if (this.titleModal === 'continue') {
      drawWindow(ctx, 300, 146, 680, 444, { alpha: 0.96, title: '저장 데이터 불러오기' });
      const rows = getContinueRows(saveManager);
      const lay = continueRowLayout(rows.length);
      rows.forEach((row, idx) => {
        const sy = lay.top + idx * lay.gap;
        const meta = row.meta;
        const selected = idx === this.continueIndex;
        if (row.kind === 'suspend') {
          // 두 줄로 쓴다: 위는 어떤 싸움인지, 아래는 남은 사람과 멈춘 때
          drawBevelButton(ctx, 340, sy, 600, lay.h, '', { selected, accent: '#235940', frameOnly: true });
          ctx.save();
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const tx = 340 + (selected ? 12 : 14);
          ctx.font = `bold 17px ${FONT_FAMILY}`;
          drawTextShadow(ctx, `${selected ? '▶ ' : ''}전투 이어하기 · ${meta.groupName || '전투'}`, tx, sy + lay.h * 0.34, '#ffe394');
          ctx.font = `13px ${FONT_FAMILY}`;
          drawTextShadow(ctx, describeSuspend(meta), tx + (selected ? 22 : 0), sy + lay.h * 0.72, '#eef3ff');
          ctx.restore();
          return;
        }
        const label = SLOT_LABELS[row.slotId] || row.slotId;
        if (!meta) {
          drawBevelButton(ctx, 340, sy, 600, lay.h, `${label}  —  빈 슬롯`, {
            selected,
            disabled: true,
            align: 'left',
            fontSize: 17,
          });
        } else {
          const clearedTag = meta.cleared ? ' ★CLEAR' : '';
          const titleLine = `${label} · ${meta.mapTitle || '에스텔리아'}${clearedTag}`;
          const when = formatSavedAt(meta.savedAt);
          const sub = `${meta.leaderName || '카이엔'} Lv.${meta.leaderLevel || 1} · 플레이 ${formatDuration(meta.playTimeSec)}${when ? ` · ${when} 저장` : ''}`;
          drawBevelButton(ctx, 340, sy, 600, lay.h, titleLine, {
            selected,
            align: 'left',
            fontSize: 17,
            subLabel: sub,
          });
        }
      });
      drawBevelButton(ctx, 520, 526, 240, 44, withKey('뒤로', 'Esc'), { fontSize: 16 });
    } else if (this.titleModal === 'controls') {
      drawWindow(ctx, 290, 130, 700, 476, { alpha: 0.97, title: '조작 안내' });
      const rows = [
        ['이동', byInput('방향키 · WASD (Shift 달리기) / 가고 싶은 바닥을 클릭', '왼쪽 스틱 / 가고 싶은 바닥을 누르기 ([달리기]를 켜면 빠르게)')],
        ['대화 · 조사 · 결정', byInput('Z · Enter · Space / 사람·상자·장치를 클릭', '[A] / 사람·상자·장치를 누르기')],
        ['메뉴 · 취소', byInput('X · Esc / 마우스 우클릭', '[B]')],
        ['지도', byInput('M 키 또는 오른쪽 위 [지도] 버튼', '오른쪽 [지도] 단추')],
        ['전투 위치 잡기', byInput('배후 1.3배 · 측면 1.15배 · 고지대 · 협공 (T: 위협 범위)', '배후 1.3배 · 측면 1.15배 · 고지대 · 협공')],
        ['성흔 가속', byInput('투지 60을 써서 그 동료의 차례를 앞당김 (숫자 1~4)', '투지 60을 써서 그 동료의 차례를 앞당김 (상태창을 누르기)')],
        ['필살기', '투지 100부터 발동, 200이면 위력이 더 커짐'],
      ];
      rows.forEach(([k, v], i) => {
        const ry = 188 + i * 48;
        ctx.font = `bold 16px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        drawTextShadow(ctx, k, 322, ry, THEME_COLORS.textGold);
        ctx.font = `15px ${FONT_FAMILY}`;
        drawTextShadow(ctx, v, 478, ry, '#eef3ff');
      });
      drawBevelButton(ctx, 520, 540, 240, 46, withKey('닫기', 'Esc / 클릭'), { selected: true, fontSize: 17 });
    }
  }

  // ==================== FIELD HUD & MINIMAP ====================

  _syncFieldHudButtons(callbacks, guideReady = this._hudGuideReady) {
    this.buttons.clear();
    if (guideReady || this.guideWalking) {
      // 목표 상자 어디를 눌러도 된다: 손가락으로 누르기 쉽게 상자 전체를 단추로 쓴다
      this.buttons.register({
        id: 'hud_guide_walk',
        ...HUD_OBJECTIVE_BOX,
        h: HUD_OBJECTIVE_BOX.hWalk,
        onClick: () => callbacks?.onGuideWalk?.(),
      });
    }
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

  /** 나침반. needle(라디안)을 주면 붉은 바늘이 다음 목표 쪽을 가리킨다. */
  _drawSunCompassMedallion(ctx, cx, cy, r = 24, needle = null) {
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
          const theta = (i * Math.PI) / 4;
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
            ? (needle === null ? THEME_COLORS.goldHighlight : THEME_COLORS.bronzeMid)
            : THEME_COLORS.bronzeLip;
          ctx.fill();
        }
        if (needle !== null && Number.isFinite(needle)) {
          const nx = Math.cos(needle);
          const ny = Math.sin(needle);
          const tip = r - 1;
          ctx.beginPath();
          ctx.moveTo(cx + nx * tip, cy + ny * tip);
          ctx.lineTo(cx - ny * 6, cy + nx * 6);
          ctx.lineTo(cx - nx * 8, cy - ny * 8);
          ctx.lineTo(cx + ny * 6, cy - nx * 6);
          ctx.closePath();
          ctx.fillStyle = THEME_COLORS.rubyBright;
          ctx.fill();
          ctx.strokeStyle = '#ffe9b8';
          ctx.lineWidth = 1.2;
          ctx.stroke();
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
    this._hudGuideReady = Boolean(gameState && getGuidePoint(gameState, guideLive(worldEngine, gameState)));
    this._syncFieldHudButtons(callbacks || {});
    if (!input) return false;

    if (input.wasPressed?.('KeyM')) {
      this._playSfx('cursor');
      this.showMinimap = !this.showMinimap;
      return true;
    }
    if (input.wasPressed?.('KeyG')) {
      callbacks?.onGuideWalk?.();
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

    const live = guideLive(worldEngine, gameState);
    const bearing = getGuideBearing(gameState, worldEngine);
    const objective = getFieldObjective(gameState, live);
    const walkRow = Boolean(bearing) || this.guideWalking;
    const box = HUD_OBJECTIVE_BOX;
    drawWindow(ctx, box.x, box.y, box.w, walkRow ? box.hWalk : box.h, { alpha: 0.92, cornerOrnaments: true });
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, `✦ ${mapName}`, 32, 24, THEME_COLORS.textGold);

    ctx.font = `13px ${FONT_FAMILY}`;
    if (objective.quest) {
      // 길 안내 중인 의뢰가 먼저, 다음 줄에 기다릴 까닭이나 곁길·이야기 목표
      drawTextShadow(ctx, wrapKoreanText(ctx, `의뢰: ${objective.text}`, 390)[0], 32, 50, '#ffd88a');
      const second = objective.waitText || (objective.main.local ? `이곳: ${objective.main.text}` : `목표: ${objective.main.text}`);
      drawTextShadow(ctx, wrapKoreanText(ctx, second, 390)[0], 32, 68, objective.waitText ? '#ffb9a4' : THEME_COLORS.textMuted);
    } else if (objective.local) {
      // 곁길: 이곳에서 할 일을 먼저, 이야기 목표는 한 줄로 흐리게
      drawTextShadow(ctx, wrapKoreanText(ctx, `이곳: ${objective.text}`, 390)[0], 32, 50, '#ffe4a0');
      drawTextShadow(ctx, wrapKoreanText(ctx, `목표: ${objective.main.text}`, 390)[0], 32, 68, THEME_COLORS.textMuted);
    } else {
      const objLines = wrapKoreanText(ctx, `목표: ${objective.text}`, 390);
      objLines.slice(0, 2).forEach((line, i) => {
        drawTextShadow(ctx, line, 32, 50 + i * 18, THEME_COLORS.textPrimary);
      });
    }

    if (bearing) {
      ctx.font = `bold 13px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      drawTextShadow(ctx, `➤ ${bearing.label}`, 424, 28, '#ffb9a4');
      ctx.textAlign = 'left';
    }
    if (walkRow) {
      const walking = Boolean(this.guideWalking);
      const label = walking ? '■ 자동 이동 멈추기' : byInput('➤ 목표로 자동 이동 (G)', '➤ 눌러서 목표로 자동 이동');
      drawBevelButton(ctx, 28, 88, 214, 26, label, { accent: walking ? '#6b1d26' : '#2f4a2a', fontSize: 12 });
      if (objective.quest) {
        ctx.font = `12px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, fitText(ctx, `안내 중: ${objective.title}`, 172), 424, 101, THEME_COLORS.textMuted);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
      }
    }

    // Top-right: Golden Sun-Compass Medallion + Crimson-Framed Gold (G) & Party Mini-Strip
    drawWindow(ctx, 820, 14, 444, 98, { alpha: 0.92, cornerOrnaments: true });
    this._drawSunCompassMedallion(ctx, 856, 46, 22, bearing ? bearing.angle : null);

    const party = Array.isArray(gameState.party) ? gameState.party : [];
    party.slice(0, 4).forEach((hero, idx) => {
      const totals = computeHeroTotalStats(hero, ITEMS || {});
      const hx = 890 + idx * 91;
      const hy = 24;
      ctx.font = `bold 12px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const low = hero.hp <= 0 || hero.hp / Math.max(1, totals.maxHp) < 0.3;
      drawTextShadow(ctx, `${hero.name} Lv${hero.level}`, hx, hy, low ? THEME_COLORS.negative : THEME_COLORS.textPrimary);
      drawBar(ctx, hx, hy + 16, 86, 8, (hero.hp ?? 0) / Math.max(1, totals.maxHp), THEME_COLORS.hpFill);
      drawBar(ctx, hx, hy + 27, 86, 6, (hero.mp ?? 0) / Math.max(1, totals.maxMp), THEME_COLORS.mpFill);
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
    drawBevelButton(ctx, 974, 74, 92, 28, byInput('메뉴(Esc)', '메뉴'), { fontSize: 12 });
    drawBevelButton(ctx, 1072, 74, 90, 28, byInput('지도(M)', '지도'), { selected: this.showMinimap, fontSize: 12 });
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

    drawWindow(ctx, mx, my, mw, mh, { alpha: 0.88, title: withKey('지역 미니맵', 'M') });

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
        ctx.fillStyle = isWater && !walkable ? '#2c6a92' : minimapCellColor(mapDef, c, r, walkable);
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
    const npcs = worldEngine?.getActiveNpcs?.(gameState) || mapDef?.npcs || [];
    npcs.forEach((npc) => {
      // 움직이는 주민은 px/py(픽셀), 지도 자료는 x/y(타일)
      const pos = toMiniPos(
        Number.isFinite(npc.px) ? npc.px / TILE_SIZE : npc.x ?? 0,
        Number.isFinite(npc.py) ? npc.py / TILE_SIZE : npc.y ?? 0,
      );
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

    // 다음 목표
    const guide = getGuidePoint(gameState, guideLive(worldEngine, gameState));
    if (guide) {
      const gp = toMiniPos(guide.x, guide.y);
      const gr = 6 + Math.sin((time || this.elapsed) * 4) * 1.6;
      ctx.strokeStyle = '#ffb83c';
      ctx.lineWidth = 2;
      ctx.strokeRect(gp.x - gr, gp.y - gr, gr * 2, gr * 2);
    }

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
      ['#5ee8ff', '출구'],
      ['#ffb83c', '목표'],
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



  _equipCandidate(gameState, hero, slot, candidate) {
    if (!gameState || !hero) return;
    if (!hero.equipment) hero.equipment = Object.fromEntries(EQUIPMENT_SLOTS.map((s) => [s, null]));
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



  /** 물건을 쓰고 결과를 알린다. 효과가 없으면 물건을 축내지 않는다. */
  _useFieldItem(gameState, entry, targetHero) {
    const r = useFieldItem(gameState, entry?.id, targetHero);
    this._playSfx(r.ok ? 'heal' : 'cancel');
    this._showToast(r.message, !r.ok);
    return r.ok;
  }

  _saveToSlot(slotId, gameState, saveManager, callbacks) {
    const mapName = MAPS?.[gameState?.world?.mapId]?.name || '';
    if (callbacks?.onSave) callbacks.onSave(slotId);
    else saveManager?.save(slotId, gameState, mapName);
    this._playSfx('confirm');
    this._showToast(`${SLOT_LABELS[slotId]}에 저장되었습니다!`);
  }

  _requestTitle(callbacks) {
    if (!this.titleConfirm) {
      this.titleConfirm = true;
      this._playSfx('cursor');
      this._showToast('저장하지 않은 진행은 사라집니다. 한 번 더 누르면 나갑니다', true);
      return;
    }
    this.titleConfirm = false;
    this._playSfx('confirm');
    callbacks?.onTitle?.();
  }

  _questStatus(quest, gameState, worldEngine = null) {
    return getQuestStatus(quest, gameState, worldEngine);
  }

  _getInventoryEntries(gameState) {
    return Object.entries(gameState?.inventory || {})
      .filter(([id, qty]) => qty > 0 && ITEMS[id])
      .map(([id, qty]) => ({ id, qty, def: ITEMS[id] }));
  }

  _setTab(idx, gameState = null) {
    this.tabIndex = (idx + PAUSE_TABS.length) % PAUSE_TABS.length;
    this.equipPickerOpen = false;
    this.itemTargetMode = false;
    this.partyPick = null;
    this.equipArmed = -1;
    this.itemArmed = -1;
    if (gameState) syncCodex(gameState);
    this._playSfx('cursor');
  }

  _syncPauseButtons(gameState, saveManager, callbacks) {
    this.buttons.clear();
    PAUSE_TABS.forEach((tab, idx) => {
      this.buttons.register({ id: `pause_tab_${tab.id}`, ...tabRect(idx), data: { type: 'tab', idx }, onClick: () => this._setTab(idx, gameState) });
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
    const partySize = gameState?.party?.length || 0;
    this.heroIndex = Math.max(0, Math.min(partySize - 1, this.heroIndex));
    const tab = PAUSE_TABS[this.tabIndex] || PAUSE_TABS[0];
    if (tab.panel) tab.panel.sync(this, gameState, callbacks);
    else this._syncSaveButtons(gameState, saveManager, callbacks);
  }

  _syncSaveButtons(gameState, saveManager, callbacks) {
    const slots = saveManager ? saveManager.listSlots() : [];
    slots.forEach((slot, idx) => {
      const sy = 122 + idx * 124;
      if (slot.slotId !== SAVE_SLOTS.AUTO) {
        this.buttons.register({
          id: `pause_save_btn_${idx}`,
          x: 880,
          y: sy + 24,
          w: 158,
          h: 46,
          data: { type: 'save_btn', idx },
          onClick: () => {
            this.saveIndex = idx;
            this._saveToSlot(slot.slotId, gameState, saveManager, callbacks);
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
    this.buttons.register({
      id: 'pause_to_title',
      ...TITLE_BUTTON,
      data: { type: 'to_title' },
      onClick: () => {
        this.saveIndex = slots.length;
        this.saveActionMode = 0;
        this._requestTitle(callbacks);
      },
    });
    this.buttons.register({
      id: 'pause_backup',
      ...BACKUP_BUTTON,
      data: { type: 'backup' },
      onClick: () => {
        this.saveIndex = slots.length;
        this.saveActionMode = 1;
        this._openBackup(callbacks);
      },
    });
  }

  _openBackup(callbacks) {
    this.titleConfirm = false;
    this._playSfx('confirm');
    callbacks?.onBackup?.();
  }

  updatePauseMenu(dt, input, gameState, saveManager, callbacks = {}) {
    this.elapsed += dt || 0;
    this._tickToast(dt);
    this._syncPauseButtons(gameState, saveManager, callbacks);
    if (!input || !gameState) return;
    if (this.toastTimer === 0) this.titleConfirm = false;

    const { panel } = PAUSE_TABS[this.tabIndex];
    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (this._pointerMoved(input)) panel?.onHover(this, this.buttons.hitTest(mx, my, false));
    if (input.mouse?.wheel) panel?.onWheel(this, gameState, Math.sign(input.mouse.wheel));
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }
    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      this._playSfx('cancel');
      if (!panel?.onCancel(this)) callbacks?.onClose?.();
      return;
    }
    if (input.wasPressed?.('KeyQ') || input.wasPressed?.('KeyE')) {
      this._setTab(this.tabIndex + (input.wasPressed('KeyQ') ? -1 : 1), gameState);
      return;
    }
    const dir = input.getDirPressed?.();
    if (!panel) {
      this._updateSaveTab(input, dir, gameState, saveManager, callbacks);
      return;
    }
    if ((dir === 'left' || dir === 'right') && !panel.wantsHorizontal(this)) {
      this._setTab(this.tabIndex + (dir === 'left' ? -1 : 1), gameState);
      return;
    }
    panel.onKeys(this, input, gameState, dir, callbacks);
  }

  _updateSaveTab(input, dir, gameState, saveManager, callbacks) {
    if (dir === 'left' || dir === 'right') {
      this.saveActionMode = this.saveActionMode === 0 ? 1 : 0;
      this._playSfx('cursor');
      return;
    }
    const slots = saveManager ? saveManager.listSlots() : [];
    if (slots.length === 0) return;
    const rows = slots.length + 1; // 마지막 줄은 [타이틀 화면으로] [저장 백업]. 좌우로 둘 중 하나를 고른다
    if (dir === 'up' || dir === 'down') {
      this.saveIndex = (this.saveIndex + (dir === 'up' ? rows - 1 : 1)) % rows;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      if (this.saveIndex === slots.length) {
        if (this.saveActionMode === 1) this._openBackup(callbacks);
        else this._requestTitle(callbacks);
        return;
      }
      const slot = slots[this.saveIndex];
      if (this.saveActionMode === 0 && slot.slotId !== SAVE_SLOTS.AUTO) this._saveToSlot(slot.slotId, gameState, saveManager, callbacks);
      else if (slot.meta) {
        this._playSfx('confirm');
        callbacks?.onLoadGame?.(slot.slotId);
      } else this._playSfx('cancel');
    }
  }

  renderPauseMenu(ctx, gameState, saveManager, renderer = null) {
    if (!ctx || !gameState) return;
    this._syncPauseButtons(gameState, saveManager, {});

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.80)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
    drawWindow(ctx, 18, 16, 1244, 66, { alpha: 0.96, cornerOrnaments: false });
    PAUSE_TABS.forEach((tab, idx) => {
      const r = tabRect(idx);
      drawBevelButton(ctx, r.x, r.y, r.w, r.h, tab.label, { selected: idx === this.tabIndex, fontSize: 17 });
    });
    drawBevelButton(ctx, 1112, 28, 134, 42, withKey('닫기', 'Esc'), { accent: '#631d25', fontSize: 15 });

    const { panel } = PAUSE_TABS[this.tabIndex];
    if (panel) panel.render(this, ctx, gameState, renderer);
    else this._renderSaveTab(ctx, gameState, saveManager);

    if (this.toastText) this._drawToast(ctx, 330, 660, 620, 42, 16);
    else {
      ctx.font = `13px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawTextShadow(ctx, byInput('Q / E: 화면 바꾸기', '위쪽 이름을 누르면 화면이 바뀝니다'), DISPLAY_WIDTH / 2, 682, THEME_COLORS.textMuted);
    }
    ctx.restore();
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
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, SLOT_LABELS[slot.slotId] || slot.slotId, 68, sy + 24, THEME_COLORS.textGold);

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
    const tb = TITLE_BUTTON;
    const onBottom = this.saveIndex === slots.length;
    drawBevelButton(ctx, tb.x, tb.y, tb.w, tb.h, this.titleConfirm ? '정말 나갈까요? (한 번 더)' : '타이틀 화면으로', {
      selected: onBottom && this.saveActionMode !== 1,
      accent: this.titleConfirm ? '#7a2230' : null,
      fontSize: 15,
    });
    const bb = BACKUP_BUTTON;
    drawBevelButton(ctx, bb.x, bb.y, bb.w, bb.h, '저장 백업 (파일)', {
      selected: onBottom && this.saveActionMode === 1,
      fontSize: 15,
    });
  }

  // ==================== SHOP SCREEN ====================

  _getShopContext(gameState, shopType) {
    const list = this.shopMode === 'buy'
      ? getShopItems(shopType, gameState)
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
      this._showToast('골드가 부족합니다!', true);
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

  _setShopMode(mode) {
    this.shopMode = mode;
    this.shopIndex = 0;
    this.shopQty = 1;
    this.shopArmedIndex = -1;
    this.meltConfirm = false;
    this._scroll.shop = 0;
  }

  _selectShopRow(idx) {
    if (this.shopIndex === idx) return;
    this.shopIndex = idx;
    this.shopQty = 1;
    this.shopArmedIndex = -1;
  }

  /** 산 장비를 상점에서 바로 채울 수 있으면 그 동료를 돌려준다. */
  _getQuickEquipHero(gameState, focused, slot) {
    const hero = gameState?.party?.[this.shopHeroIndex];
    if (!hero || !focused || !slot) return null;
    if (!(gameState.inventory?.[focused.id] > 0) || !canHeroEquip(hero, focused)) return null;
    return hero.equipment?.[slot] === focused.id ? null : hero;
  }

  _quickEquip(gameState, focused, slot) {
    const hero = this._getQuickEquipHero(gameState, focused, slot);
    if (!hero) {
      this._playSfx('cancel');
      return;
    }
    this._equipCandidate(gameState, hero, slot, focused);
    this._showToast(`${hero.name}이(가) ${focused.name} 장착!`);
  }

  _syncShopButtons(gameState, shopType, callbacks) {
    this.buttons.clear();
    const modes = shopModes(shopType);
    if (!modes.includes(this.shopMode)) this.shopMode = 'buy';
    modes.forEach((mode, i) => {
      this.buttons.register({
        id: `shop_tab_${mode}`,
        x: 36 + i * 110,
        y: 34,
        w: 104,
        h: 40,
        onClick: () => {
          this._playSfx('cursor');
          this._setShopMode(mode);
        },
      });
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

    if (FORGE_MODES.includes(this.shopMode)) {
      forgePanel.sync(this, gameState);
      return;
    }
    const { list, focusedRaw, focused, slot, unitPrice, maxQty, qty } = this._getShopContext(gameState, shopType);

    const start = this._listStart('shop', this.shopIndex, list.length, SHOP_ROWS);
    this._registerListScroll('shop', SHOP_SCROLL, list.length, SHOP_ROWS, (d) => {
      this._selectShopRow(this._scrollList('shop', d, this.shopIndex, list.length, SHOP_ROWS));
    });
    list.slice(start, start + SHOP_ROWS).forEach((entry, row) => {
      const idx = start + row;
      this.buttons.register({
        id: `shop_row_${idx}`,
        x: 40,
        y: 112 + row * 52,
        w: list.length > SHOP_ROWS ? 596 : 640,
        h: 46,
        data: { type: 'shop_row', idx, entry },
        onClick: () => {
          // 첫 클릭은 고르기만, 같은 줄을 한 번 더 눌러야 거래한다
          this._selectShopRow(idx);
          if (this.shopArmedIndex !== idx) {
            this.shopArmedIndex = idx;
            this._playSfx('cursor');
            return;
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
      const quickHero = this._getQuickEquipHero(gameState, focused, slot);
      if (quickHero) {
        this.buttons.register({
          id: 'shop_quick_equip',
          x: 992,
          y: 626,
          w: 248,
          h: 48,
          onClick: () => this._quickEquip(gameState, focused, slot),
        });
      }
      this.buttons.register({
        id: 'shop_confirm_action',
        x: 734,
        y: 626,
        w: quickHero ? 250 : 506,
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
    if (this.toastTimer === 0) this.meltConfirm = false;
    this.forgeFlash = Math.max(0, this.forgeFlash - dt * 1.6);
    this._syncShopButtons(gameState, shopType, callbacks || {});
    if (!input || !gameState) return;
    const forging = FORGE_MODES.includes(this.shopMode);

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (this._pointerMoved(input)) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'shop_row') this._selectShopRow(hit.data.idx);
    }
    if (input.mouse?.wheel && forging) forgePanel.onWheel(this, gameState, Math.sign(input.mouse.wheel));
    else if (input.mouse?.wheel) {
      const total = this._getShopContext(gameState, shopType).list.length;
      this._selectShopRow(this._scrollList('shop', Math.sign(input.mouse.wheel), this.shopIndex, total, SHOP_ROWS));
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

    if (input.wasPressed?.('KeyQ') || input.wasPressed?.('KeyE')) {
      const modes = shopModes(shopType);
      const step = input.wasPressed('KeyQ') ? modes.length - 1 : 1;
      this._setShopMode(modes[(modes.indexOf(this.shopMode) + step) % modes.length]);
      this._playSfx('cursor');
      return;
    }
    if (forging) {
      forgePanel.onKeys(this, input, gameState, input.getDirPressed?.());
      return;
    }
    const { list, focusedRaw, focused, slot, qty, maxQty } = this._getShopContext(gameState, shopType);
    if (input.wasPressed?.('KeyF') && focused && slot) {
      this._quickEquip(gameState, focused, slot);
      return;
    }

    const dir = input.getDirPressed?.();
    if (dir === 'left' || dir === 'right') {
      const step = dir === 'right' ? 1 : -1;
      const partySize = gameState.party?.length || 0;
      if (slot && partySize > 0) {
        // 장비는 비교할 동료를, 소모품은 수량을 바꾼다
        this.shopHeroIndex = (this.shopHeroIndex + step + partySize) % partySize;
      } else if (focused) {
        this.shopQty = Math.max(1, Math.min(maxQty, qty + step));
      }
      this._playSfx('cursor');
    } else if (dir === 'up' && list.length > 0) {
      this._selectShopRow((this.shopIndex - 1 + list.length) % list.length);
      this._playSfx('cursor');
    } else if (dir === 'down' && list.length > 0) {
      this._selectShopRow((this.shopIndex + 1) % list.length);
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
        const gain = loadoutGain(hero, slot, focused.id);
        if (Math.abs(gain) > 0.5) {
          ctx.font = `bold 13px ${FONT_FAMILY}`;
          ctx.textAlign = 'right';
          drawTextShadow(ctx, gain > 0 ? '▲ 추천' : '▼', cardX + cardW - 12, cardY + 12, gain > 0 ? THEME_COLORS.positive : THEME_COLORS.negative);
          ctx.textAlign = 'left';
        }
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
    const modes = shopModes(shopType);
    const shop = getShopInfo(shopType);

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, 18, 18, 1244, 72, { alpha: 0.96, cornerOrnaments: false });
    modes.forEach((mode, i) => drawBevelButton(ctx, 36 + i * 110, 34, 104, 40, SHOP_MODE_LABELS[mode], { selected: this.shopMode === mode, fontSize: 17 }));
    ctx.font = `bold 19px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, shop.name, 710, 54, THEME_COLORS.textGold);
    ctx.textAlign = 'right';
    drawTextShadow(ctx, `보유 골드: ${gameState.gold ?? 0} G`, 1072, 54, THEME_COLORS.goldHighlight);
    drawBevelButton(ctx, 1094, 34, 150, 40, withKey('나가기', 'Esc'), { accent: '#631d25', fontSize: 15 });

    drawWindow(ctx, 18, 98, 684, 598, { alpha: 0.95, filigree: true });
    if (FORGE_MODES.includes(this.shopMode)) {
      drawWindow(ctx, 712, 98, 550, 598, { alpha: 0.95, cornerOrnaments: false });
      forgePanel.render(this, ctx, gameState, renderer);
      if (this.toastText) this._drawToast(ctx, 120, 576, 480, 38, 15);
      ctx.restore();
      return;
    }
    const { list, focusedRaw, focused, slot, unitPrice, maxQty, qty } = this._getShopContext(gameState, shopType);

    if (list.length === 0) {
      ctx.font = `17px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '품목이 없습니다.', 360, 320, THEME_COLORS.textMuted);
    } else {
      const start = this._listStart('shop', this.shopIndex, list.length, SHOP_ROWS);
      this._drawListScroll(ctx, 'shop', SHOP_SCROLL, list.length, SHOP_ROWS);
      list.slice(start, start + SHOP_ROWS).forEach((entry, row) => {
        const idx = start + row;
        const def = this.shopMode === 'buy' ? entry : entry.def;
        const price = this.shopMode === 'buy'
          ? def.price
          : (def.sellPrice ?? Math.max(1, Math.floor((def.price || 10) * 0.5)));
        const owned = gameState.inventory?.[def.id] || 0;
        const canAfford = this.shopMode === 'sell' || (gameState.gold || 0) >= price;
        drawBevelButton(
          ctx,
          40,
          112 + row * 52,
          list.length > SHOP_ROWS ? 596 : 640,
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
    drawWindow(ctx, 712, 98, 550, 598, { alpha: 0.95, cornerOrnaments: false });
    if (focused && slot) {
      const hero = gameState.party?.[this.shopHeroIndex];
      drawGearCard(ctx, renderer, focused, 720, 106, 534, 222, { hero, time: this.elapsed, frame: false, icon: 84, note: `${this.shopMode === 'buy' ? '구매가' : '판매가'} ${unitPrice} G · 보유 ${gameState.inventory?.[focused.id] || 0}` });
    } else if (focused) {
      drawItemIconBox(ctx, resolveItemIcon(renderer, focused.id), 734, 124, 76, {
        borderColor: getItemAccentColor(focused),
        def: focused,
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
    }
    if (focused) {
      if (slot) {
        this._renderShopEquipComparisonGrid(ctx, gameState, focused, slot, renderer);
      } else {
        this._renderShopQuantityBox(ctx, gameState, unitPrice, qty, maxQty);
      }

      const totalPrice = unitPrice * qty;
      const canConfirm = this.shopMode === 'buy'
        ? (gameState.gold || 0) >= totalPrice
        : Boolean(focusedRaw && (focusedRaw.qty ?? 0) > 0);
      const quickHero = this._getQuickEquipHero(gameState, focused, slot);
      if (quickHero) {
        drawBevelButton(ctx, 992, 626, 248, 48, withKey(`${quickHero.name} 장착`, 'F'), { accent: '#235940', fontSize: 17 });
      }
      drawBevelButton(
        ctx,
        734,
        626,
        quickHero ? 250 : 506,
        48,
        quickHero
          ? (this.shopMode === 'buy' ? '구매' : '판매')
          : withKey(this.shopMode === 'buy' ? '구매하기' : '판매하기', 'Enter'),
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
      this._drawToast(ctx, 120, 618, 480, 38, 15);
    } else {
      ctx.font = `13px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawTextShadow(
        ctx,
        slot
          ? byInput('↑↓ 물건 · ←→ 비교할 동료 · Q/E 화면 · 클릭 두 번으로 거래', '같은 물건을 두 번 누르면 거래합니다')
          : byInput('↑↓ 물건 · ←→ 수량 · Q/E 화면 · 클릭 두 번으로 거래', '같은 물건을 두 번 누르면 거래합니다'),
        360,
        640,
        THEME_COLORS.textMuted,
      );
    }
    ctx.restore();
  }

  // ==================== ADVENTURER'S GUILD BOARD ====================

  _acceptOrClaimQuest(quest, gameState, worldEngine, callbacks = null) {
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
      // 맡은 의뢰로 바로 길 안내를 켠다. 의뢰 화면에서 다른 의뢰나 이야기 목표로 바꿀 수 있다
      setTrackedQuest(gameState, quest.id);
      this._playSfx('confirm');
      this._showToast(`[${quest.title || quest.name}] 수락 · 길 안내를 켰습니다`);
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
      if (gameState.quests?.tracked === quest.id) setTrackedQuest(gameState, null);
      this._playSfx('levelup');
      this._showToast(`의뢰 [${quest.title || quest.name}] 보상 수령 완료!`);
      syncCodex(gameState);
      callbacks?.onQuestClaimed?.(quest);
    } else {
      this._playSfx('cancel');
    }
  }

  _getGuildQuests(gameState, worldEngine) {
    return getQuestList(gameState, (q) => getQuestStatus(q, gameState, worldEngine), { board: true });
  }

  _syncGuildButtons(gameState, worldEngine, callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'guild_close',
      x: 1094,
      y: 34,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cancel');
        callbacks?.onClose?.();
      },
    });
    const list = this._getGuildQuests(gameState, worldEngine);
    syncQuestList(this, list, 'guildIndex', 112);
    const picked = list[this.guildIndex];
    if (picked && (picked.status === '미수락' || picked.status === '완료 가능')) {
      this.buttons.register({
        id: `guild_action_${picked.quest.id}`,
        ...QUEST_ACTION,
        onClick: () => this._acceptOrClaimQuest(picked.quest, gameState, worldEngine, callbacks),
      });
    }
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
    const list = this._getGuildQuests(gameState, worldEngine);
    if (input.mouse?.wheel) this.guildIndex = this._scrollList('quest', Math.sign(input.mouse.wheel), this.guildIndex, list.length, 8);
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }
    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      this._playSfx('cancel');
      callbacks?.onClose?.();
      return;
    }

    const dir = input.getDirPressed?.();
    if ((dir === 'up' || dir === 'down') && list.length > 0) {
      this.guildIndex = (this.guildIndex + (dir === 'up' ? list.length - 1 : 1)) % list.length;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.() && list[this.guildIndex]) {
      this._acceptOrClaimQuest(list[this.guildIndex].quest, gameState, worldEngine, callbacks);
    }
  }

  renderGuild(ctx, gameState, worldEngine, renderer = null) {
    if (!ctx || !gameState) return;
    this._syncGuildButtons(gameState, worldEngine, {});

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.80)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
    drawWindow(ctx, 18, 18, 1244, 72, { alpha: 0.96, cornerOrnaments: false });
    drawPortraitBox(ctx, resolvePortrait(renderer, 'npc_guild'), 34, 26, 56, '그레그', THEME_COLORS.goldBright);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '모험가 길드 의뢰 게시판', 106, 44, THEME_COLORS.textGold);
    ctx.font = `14px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '길드장 그레그: "맡을 일이 있으면 골라 보게. 끝냈으면 보상을 받아 가고."', 106, 70, THEME_COLORS.textMuted);
    ctx.textAlign = 'right';
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `보유 골드 ${gameState.gold ?? 0} G`, 1072, 54, THEME_COLORS.goldHighlight);
    drawBevelButton(ctx, 1094, 34, 150, 40, withKey('나가기', 'Esc'), { accent: '#631d25', fontSize: 15 });

    drawWindow(ctx, 18, 98, 630, 598, { alpha: 0.95, cornerOrnaments: false });
    drawWindow(ctx, 656, 98, 606, 598, { alpha: 0.95, cornerOrnaments: false });
    const list = this._getGuildQuests(gameState, worldEngine);
    renderQuestList(this, ctx, gameState, list, this.guildIndex, renderer, 112);
    const picked = list[this.guildIndex];
    if (picked) {
      const open = picked.status === '미수락' || picked.status === '완료 가능';
      const label = { 미수락: withKey('의뢰 맡기', 'Enter'), '완료 가능': withKey('보상 받기', 'Enter'), 진행중: '진행 중인 의뢰', '보상 수령': '끝낸 의뢰' }[picked.status];
      drawBevelButton(ctx, QUEST_ACTION.x, QUEST_ACTION.y, QUEST_ACTION.w, QUEST_ACTION.h, label, {
        selected: open, disabled: !open, accent: picked.status === '완료 가능' ? '#256b43' : null, fontSize: 18,
      });
    }
    if (this.toastText) this._drawToast(ctx, 400, 650, 480, 38, 15);
    ctx.restore();
  }

  // ==================== ENDING SCREEN ====================

  _endingOptions(gameState, saveManager, callbacks) {
    return [
      {
        id: 'ending_save_clear',
        label: '클리어 저장',
        accent: '#28528f',
        run: () => {
          if (callbacks?.onSaveClear) callbacks.onSaveClear();
          else saveManager?.save(SAVE_SLOTS.SLOT_1, gameState, '클리어 데이터');
          this._showToast('클리어 데이터가 슬롯 1에 저장되었습니다!');
        },
      },
      { id: 'ending_continue', label: '여정 계속하기', accent: '#235940', run: () => callbacks?.onContinue?.() },
      { id: 'ending_title', label: '타이틀로', accent: null, run: () => callbacks?.onTitle?.() },
    ];
  }

  _syncEndingButtons(gameState, saveManager, callbacks) {
    this.buttons.clear();
    this._endingOptions(gameState, saveManager, callbacks).forEach((opt, idx) => {
      this.buttons.register({
        id: opt.id,
        x: 250 + idx * 268,
        y: 628,
        w: 244,
        h: 50,
        data: { idx },
        onClick: () => {
          this.endingIndex = idx;
          this._playSfx('confirm');
          opt.run();
        },
      });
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

    const options = this._endingOptions(gameState, saveManager, callbacks);
    const dir = input.getDirPressed?.();
    if (dir === 'left' || dir === 'right') {
      this.endingIndex = (this.endingIndex + (dir === 'left' ? options.length - 1 : 1)) % options.length;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      this._playSfx('confirm');
      options[this.endingIndex]?.run();
    }
  }

  renderEnding(ctx, gameState, renderer = null, time = 0) {
    if (!ctx || !gameState) return;
    this._syncEndingButtons(gameState, null, {});
    const t = time || this.elapsed;

    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, DISPLAY_HEIGHT);
    sky.addColorStop(0, '#182b63');
    sky.addColorStop(0.5, '#994e66');
    sky.addColorStop(1, '#f2b872');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    for (let i = 0; i < 28; i += 1) {
      const x = (i * 197 + 60) % DISPLAY_WIDTH;
      const y = DISPLAY_HEIGHT - ((t * (18 + (i % 4) * 8) + i * 71) % DISPLAY_HEIGHT);
      ctx.fillStyle = 'rgba(255, 245, 196, 0.55)';
      ctx.fillRect(x, y, 4, 4);
    }

    drawWindow(ctx, 90, 40, 1100, 566, { alpha: 0.92, filigree: true });
    drawCrestRibbon(ctx, DISPLAY_WIDTH / 2, 40, 360, 'EPILOGUE · DAWN OF ESTELLIA');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `bold 34px ${DISPLAY_FONT_FAMILY}`;
    drawTextShadow(ctx, '에필로그 · 홍연의 여명', DISPLAY_WIDTH / 2, 68, THEME_COLORS.goldHighlight);
    ctx.font = `17px ${FONT_FAMILY}`;
    const epilogue = '대사교 발렌이 쓰러지고, 홍연의 성흔은 다시 평온한 빛을 되찾았다. 엘름하트 성당 위로 해가 떠오른다. 오랫동안 아무도 똑바로 바라보지 못했던, 붉지 않은 아침이었다.';
    wrapKoreanText(ctx, epilogue, 900).forEach((line, i) => drawTextShadow(ctx, line, DISPLAY_WIDTH / 2, 120 + i * 27, THEME_COLORS.textPrimary));

    // 함께한 모두의 초상. 지금 이야기를 들려주는 사람에게 빛이 든다
    const roster = [...(gameState.party || []), ...(gameState.reserve || [])];
    const size = roster.length > 7 ? 92 : 108;
    const step = Math.min(size + 22, 1040 / Math.max(1, roster.length));
    const startX = DISPLAY_WIDTH / 2 - (roster.length * step - (step - size)) / 2;
    const turn = roster.length ? Math.floor(t / 6) % roster.length : 0;
    const local = t % 6;
    roster.forEach((hero, idx) => {
      const px = startX + idx * step;
      const lit = idx === turn;
      ctx.globalAlpha = lit ? 1 : 0.5;
      drawPortraitBox(ctx, resolvePortrait(renderer, hero.portraitId || hero.id), px, lit ? 188 : 196, size, hero.name, lit ? THEME_COLORS.goldBright : '#6e4e2a');
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, hero.name, px + size / 2, 204 + size, lit ? '#fff7de' : '#b8a68c');
    });
    ctx.globalAlpha = 1;

    const teller = roster[turn];
    if (teller) {
      const bond = getBondLevel(gameState, teller.id);
      drawWindow(ctx, 170, 344, 940, 104, { alpha: 0.8, cornerOrnaments: false });
      ctx.globalAlpha = Math.max(0, Math.min(1, local * 1.6, (6 - local) * 2.5));
      ctx.textAlign = 'center';
      ctx.font = `18px ${FONT_FAMILY}`;
      const lines = wrapKoreanText(ctx, getEpilogue(teller.id, bond), 880).slice(0, 3);
      lines.forEach((line, i) => drawTextShadow(ctx, line, DISPLAY_WIDTH / 2, 396 - lines.length * 14 + i * 28, '#fff3d6'));
      ctx.globalAlpha = 1;
    }

    const rank = gameState.clearRank || computeClearRank(gameState);
    const stats = gameState.stats || {};
    const codex = getCodexCounts(gameState);
    const quests = Object.values(gameState.quests?.completed || {}).filter(Boolean).length;
    drawWindow(ctx, 170, 462, 940, 124, { alpha: 0.85, cornerOrnaments: false });
    ctx.textAlign = 'center';
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '최종 평가', 262, 482, THEME_COLORS.textGold);
    ctx.font = `bold 56px ${DISPLAY_FONT_FAMILY}`;
    drawTextShadow(ctx, rank, 262, 508, '#ffe678');
    ctx.textAlign = 'left';
    ctx.font = `17px ${FONT_FAMILY}`;
    const facts = [
      `플레이 시간  ${formatDuration(gameState.playTimeSec)}`, `전투 승리  ${stats.battlesWon ?? 0}회`,
      `함께한 동료  ${roster.length}명`, `끝낸 의뢰  ${quests}건`,
      `도감  ${codex.items} / ${codex.itemTotal}`, `최대 피해량  ${stats.maxDamageDealt ?? 0}`,
    ];
    facts.forEach((text, i) => drawTextShadow(ctx, text, 360 + (i % 3) * 250, 490 + Math.floor(i / 3) * 42, '#e6eeff'));

    this._endingOptions(gameState, null, {}).forEach((opt, idx) => {
      drawBevelButton(ctx, 250 + idx * 268, 628, 244, 50, opt.label, { selected: this.endingIndex === idx, accent: opt.accent, fontSize: 18 });
    });

    if (this.toastText) {
      drawBadgePill(ctx, 420, 684, 440, 32, this.toastText, {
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
