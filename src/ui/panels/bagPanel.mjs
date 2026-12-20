/** 가방: 갈래별 아이콘 격자와 상세 카드. */
import { ITEMS } from '../../data/items.mjs';
import { RARITIES } from '../../data/equipment.mjs';
import { getFieldUseProblem, isConsumable, isWarpItem, previewFieldUse, targetsParty, consumeItem } from '../../core/fieldItems.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBar, drawBevelButton, drawPortraitBox, drawTextShadow, drawWindow, getItemAccentColor, getRarity, wrapKoreanText, byInput } from '../uiTheme.mjs';
import { drawGearCard, drawGearIcon } from '../gearView.mjs';
import { PANEL_H, PANEL_Y, drawCellCursor, drawChips, drawGridScroll, drawHint, gridMove, gridScroll, gridStart, portraitOf, registerChips, registerGridScroll } from './panelKit.mjs';

const COLS = 9;
const ROWS = 7;
const CELL = 62;
const GAP = 6;
const GRID = Object.freeze({ x: 34, y: 152 });
const SCROLL = Object.freeze({ x: 652, y: 152, w: 30, h: ROWS * (CELL + GAP) - GAP });
const FILTERS = [
  { id: 'all', label: '전체', test: () => true },
  { id: 'use', label: '소모품', test: (d) => d.type === 'consumable' },
  { id: 'gear', label: '장비', test: (d) => d.type === 'equipment' },
  { id: 'mat', label: '재료', test: (d) => d.type === 'material' },
  { id: 'key', label: '중요', test: (d) => d.type === 'key' },
];
const CHIPS = FILTERS.map((f, i) => ({ id: f.id, label: f.label, x: 34 + i * 128, y: 104, w: 120, h: 36, fontSize: 15 }));
const USE_BTN = Object.freeze({ x: 1070, y: 596, w: 178, h: 42 });
const targetRect = (i) => ({ x: 718, y: 336 + i * 64, w: 530, h: 58 });
const TYPE_ORDER = { consumable: 0, material: 1, key: 2, equipment: 3 };
const TYPE_NAMES = { consumable: '소모품', material: '재료', key: '중요한 물건', equipment: '장비' };
const SLOT_ORDER = { weapon: 0, head: 1, armor: 2, accessory: 3, relic: 4 };

export function getBagEntries(state, filter = 'all') {
  const f = FILTERS.find((x) => x.id === filter) || FILTERS[0];
  return Object.entries(state?.inventory || {})
    .filter(([id, qty]) => qty > 0 && ITEMS[id] && f.test(ITEMS[id]))
    .map(([id, qty], order) => ({ id, qty, def: ITEMS[id], order }))
    .sort((a, b) => (TYPE_ORDER[a.def.type] ?? 9) - (TYPE_ORDER[b.def.type] ?? 9)
      || (a.def.type === 'equipment' ? SLOT_ORDER[a.def.slot] - SLOT_ORDER[b.def.slot] || RARITIES[b.def.rarity].rank - RARITIES[a.def.rarity].rank : 0)
      || a.order - b.order);
}

function beginUse(ui, state, entry, cb) {
  const problem = entry ? getFieldUseProblem(entry.def) : '물건이 없습니다';
  if (problem) {
    ui._playSfx('cancel');
    ui._showToast(problem, true);
    return;
  }
  if (isWarpItem(entry.def)) {
    if (!cb?.onWarp) return;
    consumeItem(state, entry.id);
    ui._playSfx('confirm');
    cb.onWarp();
    return;
  }
  ui._playSfx('confirm');
  if (targetsParty(entry.def)) {
    ui._useFieldItem(state, entry, null);
    return;
  }
  ui.itemTargetMode = true;
  ui.itemTargetIndex = Math.max(0, state.party.findIndex((h) => !getFieldUseProblem(entry.def, h)));
}

function useOn(ui, state, entry, hero) {
  ui._useFieldItem(state, entry, hero);
  if (!state.inventory?.[entry.id]) ui.itemTargetMode = false;
}

const cellPos = (i) => ({ x: GRID.x + (i % COLS) * (CELL + GAP), y: GRID.y + Math.floor(i / COLS) * (CELL + GAP) });

export const bagPanel = {
  sync(ui, state, cb) {
    registerChips(ui, CHIPS, (id) => {
      ui.bagFilter = id;
      ui.itemIndex = 0;
      ui.itemTargetMode = false;
      ui.itemArmed = -1;
    });
    const items = getBagEntries(state, ui.bagFilter);
    ui.itemIndex = Math.max(0, Math.min(items.length - 1, ui.itemIndex));
    const start = gridStart(ui, 'items', ui.itemIndex, items.length, COLS, ROWS);
    registerGridScroll(ui, 'items', SCROLL, items.length, COLS, ROWS, (d) => {
      ui.itemIndex = gridScroll(ui, 'items', d, ui.itemIndex, items.length, COLS, ROWS);
      ui.itemTargetMode = false;
    });
    items.slice(start, start + COLS * ROWS).forEach((entry, i) => {
      const idx = start + i;
      ui.buttons.register({
        id: `pause_item_${idx}`,
        ...cellPos(i),
        w: CELL,
        h: CELL,
        data: { type: 'item', idx },
        onClick: () => {
          const again = ui.itemArmed === idx;
          ui.itemIndex = idx;
          ui.itemArmed = idx;
          ui.itemTargetMode = false;
          if (again && !getFieldUseProblem(entry.def)) beginUse(ui, state, entry, cb);
          else ui._playSfx('cursor');
        },
      });
    });
    const entry = items[ui.itemIndex];
    if (!entry) return;
    if (ui.itemTargetMode) {
      state.party.slice(0, 4).forEach((hero, idx) => {
        ui.buttons.register({
          id: `pause_item_target_${idx}`,
          ...targetRect(idx),
          data: { type: 'item_target', idx },
          onClick: () => {
            ui.itemTargetIndex = idx;
            useOn(ui, state, entry, hero);
          },
        });
      });
    } else if (!getFieldUseProblem(entry.def)) {
      ui.buttons.register({ id: 'pause_item_use', ...USE_BTN, onClick: () => beginUse(ui, state, entry, cb) });
    }
  },

  onHover(ui, hit) {
    if (hit?.data?.type === 'item' && !ui.itemTargetMode) {
      if (ui.itemIndex !== hit.data.idx) ui.itemArmed = -1;
      ui.itemIndex = hit.data.idx;
    }
    if (hit?.data?.type === 'item_target') ui.itemTargetIndex = hit.data.idx;
  },

  onWheel(ui, state, step) {
    if (ui.itemTargetMode) return;
    const total = getBagEntries(state, ui.bagFilter).length;
    if (total > 0) ui.itemIndex = gridScroll(ui, 'items', step, ui.itemIndex, total, COLS, ROWS);
  },

  onCancel(ui) {
    if (!ui.itemTargetMode) return false;
    ui.itemTargetMode = false;
    return true;
  },

  wantsHorizontal: () => true,

  onKeys(ui, input, state, dir, cb) {
    const items = getBagEntries(state, ui.bagFilter);
    const entry = items[ui.itemIndex];
    if (ui.itemTargetMode) {
      const n = Math.min(4, state.party.length);
      if (dir === 'up' || dir === 'down') {
        ui.itemTargetIndex = (ui.itemTargetIndex + (dir === 'up' ? n - 1 : 1)) % n;
        ui._playSfx('cursor');
      } else if (input.isConfirmPressed?.() && entry) useOn(ui, state, entry, state.party[ui.itemTargetIndex]);
      return;
    }
    if (input.wasPressed?.('KeyF') || input.wasPressed?.('KeyR')) {
      const i = FILTERS.findIndex((f) => f.id === ui.bagFilter);
      ui.bagFilter = FILTERS[(i + 1) % FILTERS.length].id;
      ui.itemIndex = 0;
      ui._playSfx('cursor');
      return;
    }
    if (dir && items.length > 0) {
      ui.itemIndex = gridMove(ui.itemIndex, items.length, COLS, dir);
      ui._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) beginUse(ui, state, entry, cb);
  },

  render(ui, ctx, state, renderer) {
    drawWindow(ctx, 18, PANEL_Y, 676, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    drawChips(ctx, CHIPS, ui.bagFilter);
    const items = getBagEntries(state, ui.bagFilter);
    const start = gridStart(ui, 'items', ui.itemIndex, items.length, COLS, ROWS);
    for (let i = 0; i < COLS * ROWS; i += 1) {
      const p = cellPos(i);
      const entry = items[start + i];
      if (!entry) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(p.x, p.y, CELL, CELL);
        ctx.strokeStyle = 'rgba(140, 102, 54, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, CELL - 1, CELL - 1);
        continue;
      }
      drawGearIcon(ctx, renderer, entry.def, p.x, p.y, CELL);
      if (entry.qty > 1 || entry.def.type !== 'equipment') {
        ctx.font = `bold 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, `×${entry.qty}`, p.x + 5, p.y + CELL - 11, '#ffffff', '#000000');
      }
      if (start + i === ui.itemIndex) drawCellCursor(ctx, p.x, p.y, CELL, ui.elapsed);
    }
    drawGridScroll(ui, ctx, 'items', SCROLL, items.length, COLS, ROWS);
    drawHint(ctx, byInput(`${items.length}종 · F: 갈래 바꾸기`, `${items.length}종`), 34, 636);

    drawWindow(ctx, 702, PANEL_Y, 560, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    const entry = items[ui.itemIndex];
    if (!entry) {
      ctx.font = `16px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawTextShadow(ctx, '이 갈래의 물건이 없습니다', 982, 340, THEME_COLORS.textMuted);
      return;
    }
    const def = entry.def;
    if (def.type === 'equipment') {
      drawGearCard(ctx, renderer, def, 712, 102, 540, 330, { hero: state.party[0], time: ui.elapsed, note: `${entry.qty}개 보유` });
      ctx.font = `15px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const who = state.party.filter((h) => def.allowedHeroes.includes(h.id)).map((h) => h.name);
      drawTextShadow(ctx, who.length ? `쓸 수 있는 동료: ${who.join(', ')}` : '지금 동료 가운데 쓸 수 있는 사람이 없습니다', 722, 460, who.length ? THEME_COLORS.positive : THEME_COLORS.textMuted);
      drawTextShadow(ctx, `판매가 ${def.sellPrice} G`, 722, 488, THEME_COLORS.textGold);
      drawHint(ctx, '장비는 [장비] 화면에서 갈아입습니다', 722, 516);
      return;
    }
    drawGearIcon(ctx, renderer, def, 722, 112, 92, { pulse: 0.5 + 0.5 * Math.sin(ui.elapsed * 3) });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 21px ${FONT_FAMILY}`;
    drawTextShadow(ctx, def.name, 830, 126, getRarity(def)?.color || getItemAccentColor(def));
    ctx.font = `13px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `${TYPE_NAMES[def.type] || ''} · 보유 ${entry.qty}개${def.sellPrice ? ` · 판매가 ${def.sellPrice} G` : ''}`, 830, 150, THEME_COLORS.textMuted);
    ctx.font = `16px ${FONT_FAMILY}`;
    wrapKoreanText(ctx, def.desc || '', 410).slice(0, 4).forEach((line, i) => drawTextShadow(ctx, line, 830, 178 + i * 24, THEME_COLORS.textPrimary));

    if (ui.itemTargetMode) {
      ctx.font = `bold 16px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '누구에게 쓸까요?', 722, 314, THEME_COLORS.positive);
      state.party.slice(0, 4).forEach((hero, idx) => {
        const r = targetRect(idx);
        const problem = getFieldUseProblem(def, hero);
        const after = previewFieldUse(def, hero);
        const t = after.totals;
        drawBevelButton(ctx, r.x, r.y, r.w, r.h, '', { selected: idx === ui.itemTargetIndex, disabled: Boolean(problem) });
        drawPortraitBox(ctx, portraitOf(renderer, hero), r.x + 8, r.y + 6, 46, hero.name);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `bold 16px ${FONT_FAMILY}`;
        drawTextShadow(ctx, hero.name, r.x + 64, r.y + 29, problem ? '#8f8674' : THEME_COLORS.textPrimary);
        const bar = (y, h, now, next, max, color, tag) => {
          if (next > now) drawBar(ctx, r.x + 160, r.y + y, 356, h, next / Math.max(1, max), '#f2f7c8', '#120a08');
          drawBar(ctx, r.x + 160, r.y + y, 356, h, now / Math.max(1, max), color, next > now ? 'rgba(0,0,0,0)' : '#120a08', `${tag} ${now}${next > now ? ` → ${next}` : ''} / ${max}`);
        };
        bar(9, 18, hero.hp, after.hp, t.maxHp, THEME_COLORS.hpFill, 'HP');
        bar(32, 16, hero.mp, after.mp, t.maxMp, THEME_COLORS.mpFill, 'MP');
      });
      return;
    }
    const problem = getFieldUseProblem(def);
    if (!problem) drawBevelButton(ctx, USE_BTN.x, USE_BTN.y, USE_BTN.w, USE_BTN.h, '사용하기', { accent: '#235940', selected: true, fontSize: 17 });
    else if (isConsumable(def)) drawHint(ctx, problem, 722, 616);
    else if (def.type === 'material') drawHint(ctx, '대장간에서 장비를 강화하거나 만들 때 씁니다', 722, 616);
  },
};
