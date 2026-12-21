/** 메뉴 화면들이 함께 쓰는 부품. ui는 MenuUI 인스턴스다. */
import { computeHeroTotalStats } from '../../core/contracts.mjs';
import { ITEMS } from '../../data/items.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBar, drawBevelButton, drawPortraitBox, drawTextShadow, drawWindow } from '../uiTheme.mjs';

export const PANEL_Y = 92;
export const PANEL_H = 558;

export function portraitOf(renderer, hero) {
  const id = hero?.portraitId || hero?.id;
  return (id && renderer?.getPortraitImage?.(id)) || null;
}

export const heroListRect = (idx, x = 28, w = 220) => ({ x, y: 102 + idx * 100, w, h: 92 });

export function registerHeroList(ui, party, onPick) {
  party.slice(0, 4).forEach((hero, idx) => {
    ui.buttons.register({
      id: `pause_hero_${idx}`,
      ...heroListRect(idx),
      data: { type: 'hero', idx },
      onClick: () => {
        ui._playSfx('cursor');
        ui.heroIndex = idx;
        onPick?.(idx);
      },
    });
  });
}

export function drawHeroList(ctx, party, selected, renderer, focus = false) {
  drawWindow(ctx, 18, PANEL_Y, 240, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
  party.slice(0, 4).forEach((hero, idx) => {
    const r = heroListRect(idx);
    const sel = idx === selected;
    const totals = computeHeroTotalStats(hero, ITEMS);
    drawWindow(ctx, r.x, r.y, r.w, r.h, { alpha: 0.95, cornerOrnaments: false, shadow: false, borderInner: sel ? (focus ? '#fff3b8' : '#ffe394') : '#6e4e2a' });
    if (sel) {
      ctx.fillStyle = 'rgba(255, 212, 120, 0.10)';
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
    }
    drawPortraitBox(ctx, portraitOf(renderer, hero), r.x + 8, r.y + 12, 68, hero.name, sel ? THEME_COLORS.goldHighlight : THEME_COLORS.bronzeLip);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, hero.name, r.x + 84, r.y + 20, sel ? THEME_COLORS.goldHighlight : THEME_COLORS.textPrimary);
    ctx.textAlign = 'right';
    ctx.font = `bold 14px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `Lv.${hero.level}`, r.x + r.w - 10, r.y + 20, THEME_COLORS.textGold);
    drawBar(ctx, r.x + 84, r.y + 34, r.w - 94, 17, hero.hp / Math.max(1, totals.maxHp), THEME_COLORS.hpFill, '#120a08', `${hero.hp}/${totals.maxHp}`);
    drawBar(ctx, r.x + 84, r.y + 55, r.w - 94, 15, hero.mp / Math.max(1, totals.maxMp), THEME_COLORS.mpFill, '#120a08', `${hero.mp}/${totals.maxMp}`);
    drawBar(ctx, r.x + 84, r.y + 74, r.w - 94, 7, (hero.cp || 0) / (hero.maxCp || 200), (hero.cp || 0) >= 100 ? THEME_COLORS.cpFull : THEME_COLORS.cpFill);
  });
}

/** 격자에서 고른 칸이 보이도록 첫 칸 번호를 정한다. 줄 단위로만 움직인다. */
export function gridStart(ui, key, index, total, cols, rows) {
  const row = Math.floor(Math.max(0, index) / cols);
  const totalRows = Math.ceil(total / cols);
  return ui._listStart(key, row, totalRows, rows) * cols;
}

export function gridScroll(ui, key, delta, index, total, cols, rows) {
  const totalRows = Math.ceil(total / cols);
  const row = Math.floor(index / cols);
  const next = ui._scrollList(key, delta, row, totalRows, rows);
  return Math.max(0, Math.min(total - 1, next * cols + (index % cols)));
}

/** 방향키로 격자 안을 움직인다. */
export function gridMove(index, total, cols, dir) {
  if (total <= 0) return 0;
  if (dir === 'left') return index > 0 ? index - 1 : total - 1;
  if (dir === 'right') return index < total - 1 ? index + 1 : 0;
  if (dir === 'up') return index - cols >= 0 ? index - cols : index;
  if (dir === 'down') return index + cols < total ? index + cols : Math.floor(index / cols) < Math.floor((total - 1) / cols) ? total - 1 : index;
  return index;
}

export function registerGridScroll(ui, key, rect, total, cols, rows, onScroll) {
  ui._registerListScroll(key, rect, Math.ceil(total / cols), rows, onScroll);
}

export function drawGridScroll(ui, ctx, key, rect, total, cols, rows) {
  ui._drawListScroll(ctx, key, rect, Math.ceil(total / cols), rows);
}

export function drawCellCursor(ctx, x, y, size, time) {
  const p = 2 + Math.sin(time * 6) * 1.5;
  ctx.save();
  ctx.strokeStyle = '#fff6cf';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - p, y - p, size + p * 2, size + p * 2);
  ctx.strokeStyle = '#d8223c';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - p - 2, y - p - 2, size + p * 2 + 4, size + p * 2 + 4);
  ctx.restore();
}

export function drawHint(ctx, text, x, y, align = 'left') {
  ctx.font = `13px ${FONT_FAMILY}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  drawTextShadow(ctx, text, x, y, THEME_COLORS.textMuted);
}

/** 여러 갈래 중 하나를 고르는 작은 단추 줄. */
export function drawChips(ctx, chips, activeId) {
  for (const c of chips) drawBevelButton(ctx, c.x, c.y, c.w, c.h, c.label, { selected: c.id === activeId, fontSize: c.fontSize || 14 });
}

export function registerChips(ui, chips, onPick) {
  for (const c of chips) ui.buttons.register({ id: `chip_${c.id}`, x: c.x, y: c.y, w: c.w, h: c.h, data: { type: 'chip' }, onClick: () => { ui._playSfx('cursor'); onPick(c.id); } });
}
