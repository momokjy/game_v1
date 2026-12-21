/** 도감: 모은 물건의 그림과 쓰러뜨린 마물의 약점을 다시 볼 수 있다. */
import { ITEMS } from '../../data/items.mjs';
import { ENEMIES } from '../../data/enemies.mjs';
import { MAPS } from '../../data/maps.mjs';
import { CODEX_ITEMS, CODEX_REWARDS, claimCodexRewards, getClaimableRewards, getCodexCounts } from '../../core/codex.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBar, drawBevelButton, drawItemIconBox, drawPortraitBox, drawTextShadow, drawWindow, getRarity, wrapKoreanText } from '../uiTheme.mjs';
import { drawGearCard, drawGearIcon, itemIcon } from '../gearView.mjs';
import { PANEL_H, PANEL_Y, drawCellCursor, drawChips, drawGridScroll, drawHint, gridMove, gridScroll, gridStart, registerChips, registerGridScroll } from './panelKit.mjs';

const COLS = 10;
const ROWS = 7;
const CELL = 56;
const GAP = 6;
const GRID = Object.freeze({ x: 34, y: 152 });
const SCROLL = Object.freeze({ x: 660, y: 152, w: 28, h: ROWS * (CELL + GAP) - GAP });
const CLAIM_BTN = Object.freeze({ x: 480, y: 602, w: 206, h: 36 });
const ELEMENTS = { physical: '물리', fire: '화염', ice: '빙결', lightning: '뇌전', holy: '신성', dark: '암흑' };

const PAGES = [
  { id: 'weapon', label: '무기', list: CODEX_ITEMS.filter((i) => i.slot === 'weapon') },
  { id: 'wear', label: '방어구', list: CODEX_ITEMS.filter((i) => i.slot === 'head' || i.slot === 'armor') },
  { id: 'charm', label: '장신구·성흔석', list: CODEX_ITEMS.filter((i) => i.slot === 'accessory' || i.slot === 'relic') },
  { id: 'tool', label: '소모품·재료', list: CODEX_ITEMS.filter((i) => i.type !== 'equipment') },
  { id: 'enemy', label: '마물', list: null },
];
const CHIPS = PAGES.map((p, i) => ({ id: p.id, label: p.label, x: 34 + i * 131, y: 104, w: 125, h: 36, fontSize: 14 }));

const getPage = (ui) => PAGES.find((p) => p.id === ui.codexPage) || PAGES[0];
const getEntries = (ui) => {
  const page = getPage(ui);
  return page.list || Object.values(ENEMIES);
};
const cellPos = (i) => ({ x: GRID.x + (i % COLS) * (CELL + GAP), y: GRID.y + Math.floor(i / COLS) * (CELL + GAP) });

function claim(ui, state) {
  const got = claimCodexRewards(state);
  ui._playSfx(got.length ? 'levelup' : 'cancel');
  ui._showToast(got.length ? `수집 보상: ${got.map((r) => `${ITEMS[r.itemId].name} ×${r.qty}`).join(', ')}` : '아직 받을 보상이 없습니다', got.length === 0);
}

export const codexPanel = {
  sync(ui, state) {
    registerChips(ui, CHIPS, (id) => {
      ui.codexPage = id;
      ui.codexIndex = 0;
      ui._scroll.codex = 0;
    });
    const list = getEntries(ui);
    ui.codexIndex = Math.max(0, Math.min(list.length - 1, ui.codexIndex));
    const start = gridStart(ui, 'codex', ui.codexIndex, list.length, COLS, ROWS);
    registerGridScroll(ui, 'codex', SCROLL, list.length, COLS, ROWS, (d) => {
      ui.codexIndex = gridScroll(ui, 'codex', d, ui.codexIndex, list.length, COLS, ROWS);
    });
    list.slice(start, start + COLS * ROWS).forEach((_, i) => {
      ui.buttons.register({
        id: `codex_cell_${start + i}`,
        ...cellPos(i),
        w: CELL,
        h: CELL,
        data: { type: 'codex', idx: start + i },
        onClick: () => {
          ui._playSfx('cursor');
          ui.codexIndex = start + i;
        },
      });
    });
    if (getClaimableRewards(state).length > 0) ui.buttons.register({ id: 'codex_claim', ...CLAIM_BTN, onClick: () => claim(ui, state) });
  },

  onHover(ui, hit) {
    if (hit?.data?.type === 'codex') ui.codexIndex = hit.data.idx;
  },

  onWheel(ui, state, step) {
    ui.codexIndex = gridScroll(ui, 'codex', step, ui.codexIndex, getEntries(ui).length, COLS, ROWS);
  },

  onCancel: () => false,
  wantsHorizontal: () => true,

  onKeys(ui, input, state, dir) {
    const list = getEntries(ui);
    if (input.wasPressed?.('KeyF') || input.wasPressed?.('KeyR')) {
      ui.codexPage = PAGES[(PAGES.indexOf(getPage(ui)) + 1) % PAGES.length].id;
      ui.codexIndex = 0;
      ui._playSfx('cursor');
    } else if (dir) {
      ui.codexIndex = gridMove(ui.codexIndex, list.length, COLS, dir);
      ui._playSfx('cursor');
    } else if (input.isConfirmPressed?.() && getClaimableRewards(state).length > 0) claim(ui, state);
  },

  render(ui, ctx, state, renderer) {
    const page = getPage(ui);
    const list = getEntries(ui);
    const known = page.id === 'enemy' ? state.codex?.enemies || {} : state.codex?.items || {};
    const counts = getCodexCounts(state);
    drawWindow(ctx, 18, PANEL_Y, 682, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    drawChips(ctx, CHIPS, page.id);
    const start = gridStart(ui, 'codex', ui.codexIndex, list.length, COLS, ROWS);
    list.slice(start, start + COLS * ROWS).forEach((entry, i) => {
      const p = cellPos(i);
      const seen = Boolean(known[entry.id]);
      if (page.id === 'enemy') {
        if (seen) drawPortraitBox(ctx, renderer?.getPortraitImage?.(entry.portraitId || entry.spriteId) || null, p.x, p.y, CELL, entry.name, entry.isBoss ? '#ff6f7d' : entry.elite ? '#ffb648' : THEME_COLORS.bronzeLip);
        else drawItemIconBox(ctx, null, p.x, p.y, CELL, { dim: true });
      } else if (seen) {
        drawGearIcon(ctx, renderer, entry, p.x, p.y, CELL);
      } else {
        // 아직 못 얻은 물건은 어두운 그림자만 보인다
        ctx.save();
        ctx.globalAlpha = 0.16;
        drawItemIconBox(ctx, itemIcon(renderer, entry.id), p.x, p.y, CELL, {});
        ctx.restore();
      }
      if (!seen) {
        ctx.font = `bold 20px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, '?', p.x + CELL / 2, p.y + CELL / 2, '#7a6a52');
      }
      if (start + i === ui.codexIndex) drawCellCursor(ctx, p.x, p.y, CELL, ui.elapsed);
    });
    drawGridScroll(ui, ctx, 'codex', SCROLL, list.length, COLS, ROWS);

    const nextReward = CODEX_REWARDS.find((r) => !state.codex?.claimed?.[r.need]);
    drawBar(ctx, 34, 602, 432, 16, counts.items / counts.itemTotal, '#d8a83c', '#120a08', `물건 ${counts.items} / ${counts.itemTotal}`);
    drawBar(ctx, 34, 624, 432, 14, counts.enemies / Math.max(1, counts.enemyTotal), '#c0485c', '#120a08', `마물 ${counts.enemies} / ${counts.enemyTotal}`);
    if (getClaimableRewards(state).length > 0) drawBevelButton(ctx, CLAIM_BTN.x, CLAIM_BTN.y, CLAIM_BTN.w, CLAIM_BTN.h, '수집 보상 받기', { accent: '#235940', selected: true, fontSize: 15 });
    else if (nextReward) {
      drawHint(ctx, `다음 보상까지 ${Math.max(0, nextReward.need - counts.items)}종`, 480, 611);
      drawHint(ctx, `${ITEMS[nextReward.itemId].name} ×${nextReward.qty}`, 480, 630);
    } else drawHint(ctx, '수집 보상을 모두 받았습니다', 480, 620);

    drawWindow(ctx, 708, PANEL_Y, 554, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    const entry = list[ui.codexIndex];
    if (!entry) return;
    const seen = Boolean(known[entry.id]);
    if (page.id === 'enemy') {
      this._renderEnemy(ctx, state, entry, seen, renderer);
      return;
    }
    if (!seen) {
      const rarity = getRarity(entry);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 20px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '아직 얻지 못한 물건', 985, 300, '#8f8674');
      ctx.font = `15px ${FONT_FAMILY}`;
      if (rarity) drawTextShadow(ctx, `등급: ${rarity.name}${entry.tier ? `   ·   ${['', '엘름하트 둘레', '가도와 폐광', '숲과 늪', '유적과 묘역', '칠흑 성소', '시련의 탑'][entry.tier]}에서 나온다는 소문` : ''}`, 985, 336, rarity.color);
      return;
    }
    if (entry.type === 'equipment') {
      const owner = [...(state.party || []), ...(state.reserve || [])].find((h) => Object.values(h.equipment || {}).some((id) => id && id.startsWith(entry.id)));
      drawGearCard(ctx, renderer, entry, 718, 102, 534, 400, { hero: owner || null, time: ui.elapsed, icon: 120 });
      return;
    }
    drawGearIcon(ctx, renderer, entry, 728, 112, 110);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 21px ${FONT_FAMILY}`;
    drawTextShadow(ctx, entry.name, 856, 128, getRarity(entry)?.color || THEME_COLORS.goldHighlight);
    ctx.font = `16px ${FONT_FAMILY}`;
    wrapKoreanText(ctx, entry.desc || '', 380).slice(0, 5).forEach((line, i) => drawTextShadow(ctx, line, 856, 164 + i * 25, THEME_COLORS.textPrimary));
  },

  _renderEnemy(ctx, state, enemy, seen, renderer) {
    ctx.textBaseline = 'middle';
    if (!seen) {
      ctx.textAlign = 'center';
      ctx.font = `bold 20px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '아직 쓰러뜨리지 못한 마물', 985, 320, '#8f8674');
      return;
    }
    const tone = enemy.isBoss ? '#ff8f9a' : enemy.elite ? '#ffb648' : THEME_COLORS.goldHighlight;
    drawPortraitBox(ctx, renderer?.getPortraitImage?.(enemy.portraitId || enemy.spriteId) || null, 728, 112, 150, enemy.name, tone);
    ctx.textAlign = 'left';
    ctx.font = `bold 23px ${FONT_FAMILY}`;
    drawTextShadow(ctx, enemy.name, 896, 128, tone);
    ctx.font = `15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `${enemy.isBoss ? '강대한 적' : enemy.elite ? '정예' : '마물'} · Lv.${enemy.level}`, 896, 158, THEME_COLORS.textMuted);
    drawTextShadow(ctx, `쓰러뜨린 수 ${state.codex.enemies[enemy.id]}`, 896, 182, THEME_COLORS.textPrimary);
    drawTextShadow(ctx, `HP ${enemy.hp}   공격 ${enemy.atk}   방어 ${enemy.def}`, 896, 212, THEME_COLORS.textPrimary);
    drawTextShadow(ctx, `마력 ${enemy.mag}   마법 방어 ${enemy.defMag}   속도 ${enemy.spd}`, 896, 236, THEME_COLORS.textPrimary);
    let y = 292;
    const row = (label, text, color) => {
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, label, 730, y, THEME_COLORS.textMuted);
      ctx.font = `16px ${FONT_FAMILY}`;
      for (const line of wrapKoreanText(ctx, text, 410).slice(0, 3)) {
        drawTextShadow(ctx, line, 830, y, color);
        y += 24;
      }
      y += 8;
    };
    row('약점', (enemy.weaknesses || []).map((e) => ELEMENTS[e] || e).join(', ') || '없음', '#ffb08a');
    row('저항', (enemy.resistances || []).map((e) => ELEMENTS[e] || e).join(', ') || '없음', '#9fc4ff');
    row('전리품', [...(enemy.drops || []).map((d) => ITEMS[d.itemId]?.name), ...(enemy.gearPool || []).map((id) => ITEMS[id]?.name)].filter(Boolean).join(', ') || '없음', '#ffe9a8');
    const maps = Object.values(MAPS).filter((m) => (m.symbols || m.enemies || []).some((s) => s.spriteId === enemy.spriteId)).map((m) => m.name);
    if (maps.length) row('사는 곳', maps.join(', '), '#c8ffd8');
    if (enemy.lore) row('이야기', enemy.lore, '#d8cbb4');
  },
};
