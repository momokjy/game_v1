/** 상태·장비 화면: 동료 → 다섯 칸 → 아이콘 격자. 갈아입기 전에 능력치 변화를 보여 준다. */
import { fixJosa } from '../../core/korean.mjs';
import { computeHeroTotalStats, nextLevelXp } from '../../core/contracts.mjs';
import { EQUIPMENT_SLOTS } from '../../core/constants.mjs';
import { ITEMS } from '../../data/items.mjs';
import { describeSetBonus, getSetProgress, GEAR_SETS, GEAR_KINDS } from '../../data/equipment.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBar, drawBevelButton, drawItemIconBox, drawTextShadow, drawWindow, getRarity, byInput, withKey } from '../uiTheme.mjs';
import { SLOT_NAMES, diffGearFx, drawGearCard, drawGearIcon, equipBest, getCandidates, previewTotals, scoreGear, summarizeGearFx } from '../gearView.mjs';
import { PANEL_H, PANEL_Y, drawCellCursor, drawGridScroll, drawHeroList, drawHint, gridMove, gridScroll, gridStart, registerGridScroll, registerHeroList } from './panelKit.mjs';

const COLS = 8;
const ROWS = 4;
const CELL = 58;
const GAP = 6;
const GRID = Object.freeze({ x: 712, y: 384 });
const SCROLL = Object.freeze({ x: 1228, y: 384, w: 26, h: ROWS * (CELL + GAP) - GAP });
const slotRect = (i) => ({ x: 274, y: 104 + i * 62, w: 412, h: 56 });
const BEST_BTN = Object.freeze({ x: 274, y: 604, w: 200, h: 36 });
const OFF_BTN = Object.freeze({ x: 486, y: 604, w: 200, h: 36 });
const EQUIP_BTN = Object.freeze({ x: 1090, y: 316, w: 160, h: 38 });

function getPool(state, hero, slot) {
  const list = hero ? getCandidates(state, hero, slot) : [];
  const worn = hero?.equipment?.[slot];
  if (worn) list.unshift({ id: null, qty: 1, def: null, isUnequip: true, score: 0 });
  return list;
}

function cellPos(row, col) {
  return { x: GRID.x + col * (CELL + GAP), y: GRID.y + row * (CELL + GAP) };
}

function wear(ui, state, hero, slot, cand) {
  ui._equipCandidate(state, hero, slot, cand);
  ui.equipPickerOpen = false;
  ui.equipArmed = -1;
  ui._showToast(cand.isUnequip ? `${SLOT_NAMES[slot]}을(를) 벗었습니다` : `${hero.name}: ${cand.def.name} 장착!`);
}

function runBest(ui, state, hero) {
  const before = { ...(hero.equipment || {}) };
  const n = equipBest(state, hero, (slot, cand) => ui._equipCandidate(state, hero, slot, cand));
  ui._playSfx(n > 0 ? 'levelup' : 'cancel');
  // 무엇이 달라졌는지 모르면 장비 효과를 지나치기 쉽다. 바뀐 특수 효과를 아래 한 줄로 알린다
  const detail = n > 0 ? summarizeGearFx(diffGearFx(before, hero.equipment)) : '';
  ui._showToast(n > 0 ? `${hero.name}의 장비 ${n}곳을 더 좋은 것으로 바꿨습니다` : '지금 장비가 가장 좋습니다', n === 0, { detail });
  ui.equipPickerOpen = false;
}

function stripHero(ui, state, hero) {
  for (const slot of EQUIPMENT_SLOTS) if (hero.equipment?.[slot]) ui._equipCandidate(state, hero, slot, { isUnequip: true });
  ui._showToast(`${hero.name}의 장비를 모두 벗겼습니다`);
}

export const gearPanel = {
  sync(ui, state) {
    const party = state?.party || [];
    registerHeroList(ui, party, () => {
      ui.equipPickerOpen = false;
      ui.equipArmed = -1;
    });
    const hero = party[ui.heroIndex];
    if (!hero) return;
    EQUIPMENT_SLOTS.forEach((slot, idx) => {
      ui.buttons.register({
        id: `pause_slot_${slot}`,
        ...slotRect(idx),
        data: { type: 'slot', idx },
        onClick: () => {
          ui._playSfx('confirm');
          ui.slotIndex = idx;
          ui.equipPickerOpen = true;
          ui.equipPickIndex = hero.equipment?.[slot] ? 1 : 0;
          ui.equipArmed = -1;
        },
      });
    });
    ui.buttons.register({ id: 'pause_equip_best', ...BEST_BTN, onClick: () => runBest(ui, state, hero) });
    ui.buttons.register({ id: 'pause_equip_off', ...OFF_BTN, onClick: () => stripHero(ui, state, hero) });

    const slot = EQUIPMENT_SLOTS[ui.slotIndex];
    const pool = getPool(state, hero, slot);
    ui.equipPickIndex = Math.max(0, Math.min(pool.length - 1, ui.equipPickIndex));
    const start = gridStart(ui, 'equip', ui.equipPickIndex, pool.length, COLS, ROWS);
    registerGridScroll(ui, 'equip', SCROLL, pool.length, COLS, ROWS, (d) => {
      ui.equipPickIndex = gridScroll(ui, 'equip', d, ui.equipPickIndex, pool.length, COLS, ROWS);
    });
    pool.slice(start, start + COLS * ROWS).forEach((cand, i) => {
      const idx = start + i;
      const p = cellPos(Math.floor(i / COLS), i % COLS);
      ui.buttons.register({
        id: `pause_equip_cand_${idx}`,
        x: p.x,
        y: p.y,
        w: CELL,
        h: CELL,
        data: { type: 'equip_cand', idx },
        onClick: () => {
          ui.equipPickerOpen = true;
          ui.equipPickIndex = idx;
          if (ui.equipArmed !== idx) {
            // 첫 누름은 살펴보기, 같은 칸을 한 번 더 누르면 갈아입는다
            ui.equipArmed = idx;
            ui._playSfx('cursor');
            return;
          }
          wear(ui, state, hero, slot, cand);
        },
      });
    });
    if (ui.equipPickerOpen && pool[ui.equipPickIndex]) {
      ui.buttons.register({ id: 'pause_equip_apply', ...EQUIP_BTN, onClick: () => wear(ui, state, hero, slot, pool[ui.equipPickIndex]) });
    }
  },

  onHover(ui, hit) {
    if (hit?.data?.type === 'equip_cand' && ui.equipArmed < 0) {
      ui.equipPickerOpen = true;
      ui.equipPickIndex = hit.data.idx;
    }
  },

  onWheel(ui, state, step) {
    const pool = getPool(state, state.party?.[ui.heroIndex], EQUIPMENT_SLOTS[ui.slotIndex]);
    if (pool.length > 0) ui.equipPickIndex = gridScroll(ui, 'equip', step, ui.equipPickIndex, pool.length, COLS, ROWS);
  },

  onCancel(ui) {
    if (!ui.equipPickerOpen) return false;
    ui.equipPickerOpen = false;
    ui.equipArmed = -1;
    return true;
  },

  /** 격자 안에 있을 때만 좌우 키를 쓴다. */
  wantsHorizontal: (ui) => ui.equipPickerOpen,

  onKeys(ui, input, state, dir) {
    const party = state.party || [];
    const hero = party[ui.heroIndex];
    if (!hero) return;
    const slot = EQUIPMENT_SLOTS[ui.slotIndex];
    if (input.wasPressed?.('KeyF')) {
      runBest(ui, state, hero);
      return;
    }
    if (input.wasPressed?.('Tab') || input.wasPressed?.('KeyR')) {
      ui.heroIndex = (ui.heroIndex + 1) % party.length;
      ui._playSfx('cursor');
      return;
    }
    if (ui.equipPickerOpen) {
      const pool = getPool(state, hero, slot);
      if (dir && pool.length > 0) {
        ui.equipPickIndex = gridMove(ui.equipPickIndex, pool.length, COLS, dir);
        ui.equipArmed = -1;
        ui._playSfx('cursor');
      } else if (input.isConfirmPressed?.() && pool[ui.equipPickIndex]) wear(ui, state, hero, slot, pool[ui.equipPickIndex]);
      return;
    }
    if (dir === 'up' || dir === 'down') {
      const n = EQUIPMENT_SLOTS.length;
      ui.slotIndex = (ui.slotIndex + (dir === 'up' ? n - 1 : 1)) % n;
      ui._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      if (getPool(state, hero, slot).length === 0) {
        ui._playSfx('cancel');
        ui._showToast(`바꿔 낄 ${SLOT_NAMES[slot]}이(가) 없습니다`, true);
        return;
      }
      ui.equipPickerOpen = true;
      ui.equipPickIndex = hero.equipment?.[slot] ? 1 : 0;
      ui._playSfx('confirm');
    }
  },

  render(ui, ctx, state, renderer) {
    const party = state.party || [];
    drawHeroList(ctx, party, ui.heroIndex, renderer);
    const hero = party[ui.heroIndex];
    if (!hero) return;
    const slot = EQUIPMENT_SLOTS[ui.slotIndex];
    const pool = getPool(state, hero, slot);
    const picked = ui.equipPickerOpen ? pool[ui.equipPickIndex] : null;
    const worn = ITEMS[hero.equipment?.[slot]] || null;

    ctx.font = `bold 15px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, `소지금 ${state.gold ?? 0} G`, 34, 524, THEME_COLORS.goldHighlight);
    drawBar(ctx, 34, 544, 208, 18, (hero.xp || 0) / Math.max(1, nextLevelXp(hero.level)), '#a072e8', '#120a08', `EXP ${hero.xp || 0}/${nextLevelXp(hero.level)}`);
    ctx.font = `bold 14px ${FONT_FAMILY}`;
    drawTextShadow(ctx, hero.title || '', 34, 584, THEME_COLORS.textGold);
    ctx.font = `13px ${FONT_FAMILY}`;
    drawTextShadow(ctx, hero.role || '', 34, 606, THEME_COLORS.textMuted);
    drawHint(ctx, byInput('R: 다음 동료', '얼굴을 누르면 동료가 바뀝니다'), 34, 630);

    // 가운데: 다섯 칸
    drawWindow(ctx, 264, PANEL_Y, 432, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    EQUIPMENT_SLOTS.forEach((s, idx) => {
      const r = slotRect(idx);
      const def = ITEMS[hero.equipment?.[s]] || null;
      const sel = idx === ui.slotIndex;
      const rarity = getRarity(def);
      const better = getCandidates(state, hero, s)[0];
      const hasBetter = better && better.score > scoreGear(hero, def) + 0.01;
      drawWindow(ctx, r.x, r.y, r.w, r.h, { alpha: 0.95, cornerOrnaments: false, shadow: false, borderInner: sel ? '#ffe394' : '#6e4e2a' });
      if (sel) {
        ctx.fillStyle = ui.equipPickerOpen ? 'rgba(255, 212, 120, 0.08)' : 'rgba(216, 70, 80, 0.24)';
        ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
      }
      if (def) drawGearIcon(ctx, renderer, def, r.x + 6, r.y + 5, 46);
      else drawItemIconBox(ctx, null, r.x + 6, r.y + 5, 46, { dim: true });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `12px ${FONT_FAMILY}`;
      drawTextShadow(ctx, def?.kind ? `${SLOT_NAMES[s]} · ${rarity.name} ${GEAR_KINDS[def.kind].name}` : SLOT_NAMES[s], r.x + 62, r.y + 17, THEME_COLORS.textMuted);
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      drawTextShadow(ctx, def?.name || '비어 있음', r.x + 62, r.y + 38, rarity?.color || '#8f8674');
      if (hasBetter) {
        ctx.textAlign = 'right';
        ctx.font = `bold 13px ${FONT_FAMILY}`;
        drawTextShadow(ctx, '▲ 더 좋은 장비', r.x + r.w - 12, r.y + 17, THEME_COLORS.positive);
      }
    });

    // 가운데 아래: 능력치와 변화
    const now = computeHeroTotalStats(hero, ITEMS);
    const next = picked ? previewTotals(hero, slot, picked.id) : now;
    const pct = (v) => `${Math.round(v * 100)}%`;
    const rows = [
      ['HP', 'maxHp'], ['MP', 'maxMp'], ['공격', 'atk'], ['마력', 'mag'], ['방어', 'def'],
      ['속도', 'spd'], ['치명', 'crit', pct], ['회피', 'eva', pct], ['이동', 'mov'], ['사거리', 'rng'],
    ];
    rows.forEach(([label, key, fmt = String], i) => {
      const cx = 280 + Math.floor(i / 5) * 208;
      const cy = 428 + (i % 5) * 24;
      ctx.textAlign = 'left';
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, label, cx, cy, THEME_COLORS.textMuted);
      const diff = next[key] - now[key];
      ctx.textAlign = 'right';
      ctx.font = `bold 16px ${FONT_FAMILY}`;
      drawTextShadow(ctx, fmt(next[key]), cx + 108, cy, Math.abs(diff) < 1e-6 ? THEME_COLORS.textPrimary : diff > 0 ? THEME_COLORS.positive : THEME_COLORS.negative);
      if (Math.abs(diff) >= 1e-6) {
        ctx.textAlign = 'left';
        ctx.font = `bold 14px ${FONT_FAMILY}`;
        drawTextShadow(ctx, `${diff > 0 ? '▲' : '▼'}${fmt(Math.abs(diff))}`, cx + 116, cy, diff > 0 ? THEME_COLORS.positive : THEME_COLORS.negative);
      }
    });
    const sets = getSetProgress(picked ? { ...hero.equipment, [slot]: picked.id } : hero.equipment);
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT_FAMILY}`;
    if (sets.length === 0) drawHint(ctx, '같은 세트를 2개 이상 갖추면 힘이 깨어납니다', 280, 560);
    sets.slice(0, 2).forEach((s, i) => {
      const bonus = GEAR_SETS[s.setId].bonus;
      const need = Object.keys(bonus).map(Number).find((n) => n > s.count);
      const text = s.active.length ? describeSetBonus(s.active[s.active.length - 1]) : `${need}개: ${describeSetBonus(bonus[need])}`;
      drawTextShadow(ctx, `「${s.name}」 ${s.count}/${s.total}  ${text}`, 280, 554 + i * 20, s.active.length ? '#9ff2c4' : '#a79a82');
    });
    drawBevelButton(ctx, BEST_BTN.x, BEST_BTN.y, BEST_BTN.w, BEST_BTN.h, withKey('추천 장비 입기', 'F'), { accent: '#235940', fontSize: 15 });
    drawBevelButton(ctx, OFF_BTN.x, OFF_BTN.y, OFF_BTN.w, OFF_BTN.h, '모두 벗기', { fontSize: 15 });

    // 오른쪽: 카드와 격자
    drawWindow(ctx, 702, PANEL_Y, 560, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    const shown = picked ? picked.def : worn;
    if (shown) {
      const note = picked ? (picked.qty > 1 ? `${picked.qty}개 보유` : '') : '장착 중';
      drawGearCard(ctx, renderer, shown, 712, 102, 540, 254, { hero: picked ? { equipment: { ...hero.equipment, [slot]: picked.id } } : hero, time: ui.elapsed, note });
    } else {
      ctx.font = `16px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawTextShadow(ctx, picked ? fixJosa(`${worn?.name || SLOT_NAMES[slot]}을(를) 벗습니다`) : `${SLOT_NAMES[slot]} 칸이 비어 있습니다`, 982, 220, THEME_COLORS.textMuted);
    }
    if (picked) drawBevelButton(ctx, EQUIP_BTN.x, EQUIP_BTN.y, EQUIP_BTN.w, EQUIP_BTN.h, picked.isUnequip ? '벗기' : '장착', { accent: '#7a2430', selected: true, fontSize: 16 });

    ctx.font = `bold 14px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    const count = pool.filter((c) => !c.isUnequip).length;
    drawTextShadow(ctx, `가방 속 ${SLOT_NAMES[slot]} ${count}종`, 714, 370, THEME_COLORS.textGold);
    drawHint(ctx, ui.equipPickerOpen ? '누르면 살펴보고, 한 번 더 누르면 장착' : byInput('확인 키나 칸을 눌러 고르기', '칸을 눌러 고르기'), 1250, 370, 'right');
    const start = gridStart(ui, 'equip', ui.equipPickIndex, pool.length, COLS, ROWS);
    for (let i = 0; i < COLS * ROWS; i += 1) {
      const p = cellPos(Math.floor(i / COLS), i % COLS);
      const idx = start + i;
      const cand = pool[idx];
      if (!cand) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(p.x, p.y, CELL, CELL);
        ctx.strokeStyle = 'rgba(140, 102, 54, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, CELL - 1, CELL - 1);
        continue;
      }
      if (cand.isUnequip) {
        drawBevelButton(ctx, p.x, p.y, CELL, CELL, '벗기', { fontSize: 15 });
      } else {
        drawGearIcon(ctx, renderer, cand.def, p.x, p.y, CELL);
        const d = cand.score - scoreGear(hero, worn);
        if (Math.abs(d) > 0.5) {
          ctx.font = `bold 14px ${FONT_FAMILY}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          drawTextShadow(ctx, d > 0 ? '▲' : '▼', p.x + 4, p.y + 11, d > 0 ? THEME_COLORS.positive : THEME_COLORS.negative, '#000000');
        }
        if (cand.qty > 1) {
          ctx.font = `bold 13px ${FONT_FAMILY}`;
          ctx.textAlign = 'left';
          drawTextShadow(ctx, `×${cand.qty}`, p.x + 4, p.y + CELL - 10, '#ffffff', '#000000');
        }
      }
      if (ui.equipPickerOpen && idx === ui.equipPickIndex) drawCellCursor(ctx, p.x, p.y, CELL, ui.elapsed);
    }
    drawGridScroll(ui, ctx, 'equip', SCROLL, pool.length, COLS, ROWS);
  },
};
