/** 대장간의 강화·제작·분해 화면. */
import { ITEMS } from '../../data/items.mjs';
import { GEAR_KINDS } from '../../data/equipment.mjs';
import { getDismantleYield, getEnhanceCost, hasMaterials } from '../../data/recipes.mjs';
import { craftGear, enhanceGear, getForgeGear, getMeltAllTargets, getMeltGear, getNextGearId, getRecipeEntries, meltAll, meltGear } from '../../core/forge.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBevelButton, drawTextShadow, getRarity, withKey } from '../uiTheme.mjs';
import { drawGearCard, drawGearIcon, itemIcon } from '../gearView.mjs';
import { drawHint } from './panelKit.mjs';

export const FORGE_MODES = Object.freeze(['enhance', 'craft', 'melt']);
const ROWS = 9;
const SCROLL = Object.freeze({ x: 652, y: 112, w: 34, h: 500 });
const ACTION = Object.freeze({ x: 734, y: 626, w: 506, h: 50 });
// 왼쪽 아래 귀퉁이는 작은 휴대폰에서 B 단추가 앉는 자리라, 목록 창의 오른쪽 끝에 둔다
const ALL_BTN = Object.freeze({ x: 380, y: 636, w: 300, h: 40 });
const rowRect = (row) => ({ x: 40, y: 112 + row * 56, w: 604, h: 50 });

const listFor = (ui, state) => (ui.shopMode === 'enhance' ? getForgeGear(state) : ui.shopMode === 'craft' ? getRecipeEntries(state) : getMeltGear(state));

function act(ui, state) {
  const list = listFor(ui, state);
  const entry = list[ui.shopIndex];
  if (!entry) return;
  if (ui.shopMode === 'enhance') {
    const nextId = enhanceGear(state, entry);
    if (!nextId) {
      ui._playSfx('cancel');
      ui._showToast(getEnhanceCost(entry.def) ? '골드나 재료가 모자랍니다' : '더는 강화할 수 없습니다', true);
      return;
    }
    ui.forgeFlash = 1;
    ui._playSfx('levelup');
    ui._showToast(`강화 성공! ${ITEMS[nextId].name}`);
    // 강화한 장비를 계속 고른 채로 둔다
    const at = getForgeGear(state).findIndex((e) => (entry.hero ? e.key === entry.key : e.key === `bag:${nextId}`));
    if (at >= 0) ui.shopIndex = at;
  } else if (ui.shopMode === 'craft') {
    const id = craftGear(state, entry);
    if (!id) {
      ui._playSfx('cancel');
      ui._showToast(entry.known ? '골드나 재료가 모자랍니다' : '아직 본 적 없는 재료가 필요합니다', true);
      return;
    }
    ui.forgeFlash = 1;
    ui._playSfx('levelup');
    ui._showToast(`${ITEMS[id].name} 완성!`);
    const at = getRecipeEntries(state).findIndex((e) => e.id === id);
    if (at >= 0) ui.shopIndex = at;
  } else {
    const got = meltGear(state, entry, 1);
    if (!got) return;
    ui._playSfx('confirm');
    ui._showToast(`분해: ${Object.entries(got).map(([id, n]) => `${ITEMS[id].name} ×${n}`).join(', ')}`);
  }
}

function runMeltAll(ui, state) {
  const targets = getMeltAllTargets(state).reduce((s, e) => s + e.qty, 0);
  if (targets === 0) {
    ui._playSfx('cancel');
    ui._showToast('한꺼번에 풀 만한 장비가 없습니다', true);
    return;
  }
  if (!ui.meltConfirm) {
    ui.meltConfirm = true;
    ui._playSfx('cursor');
    ui._showToast(`일반·고급 장비 ${targets}개를 풉니다. 한 번 더 누르세요`, true);
    return;
  }
  ui.meltConfirm = false;
  const { count, total } = meltAll(state);
  ui._playSfx('levelup');
  ui._showToast(`${count}개 분해: ${Object.entries(total).map(([id, n]) => `${ITEMS[id].name} ×${n}`).join(', ')}`);
}

export const forgePanel = {
  sync(ui, state) {
    const list = listFor(ui, state);
    ui.shopIndex = Math.max(0, Math.min(list.length - 1, ui.shopIndex));
    const start = ui._listStart('shop', ui.shopIndex, list.length, ROWS);
    ui._registerListScroll('shop', SCROLL, list.length, ROWS, (d) => {
      ui.shopIndex = ui._scrollList('shop', d, ui.shopIndex, list.length, ROWS);
    });
    list.slice(start, start + ROWS).forEach((_, row) => {
      ui.buttons.register({
        id: `forge_row_${start + row}`,
        ...rowRect(row),
        data: { type: 'forge_row', idx: start + row },
        onClick: () => {
          ui._playSfx('cursor');
          ui.shopIndex = start + row;
        },
      });
    });
    if (list.length > 0) ui.buttons.register({ id: 'forge_action', ...ACTION, onClick: () => act(ui, state) });
    if (ui.shopMode === 'melt') ui.buttons.register({ id: 'forge_melt_all', ...ALL_BTN, onClick: () => runMeltAll(ui, state) });
  },
  onHover() {},
  onWheel(ui, state, step) {
    ui.shopIndex = ui._scrollList('shop', step, ui.shopIndex, listFor(ui, state).length, ROWS);
  },
  onKeys(ui, input, state, dir) {
    const n = listFor(ui, state).length;
    if ((dir === 'up' || dir === 'down') && n > 0) {
      ui.shopIndex = (ui.shopIndex + (dir === 'up' ? n - 1 : 1)) % n;
      ui.meltConfirm = false;
      ui._playSfx('cursor');
    } else if (input.wasPressed?.('KeyF') && ui.shopMode === 'melt') runMeltAll(ui, state);
    else if (input.isConfirmPressed?.()) act(ui, state);
  },

  render(ui, ctx, state, renderer) {
    const list = listFor(ui, state);
    const entry = list[ui.shopIndex];
    const start = ui._listStart('shop', ui.shopIndex, list.length, ROWS);
    ctx.textBaseline = 'middle';
    if (list.length === 0) {
      ctx.font = `17px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, ui.shopMode === 'melt' ? '가방에 풀 장비가 없습니다' : '장비가 없습니다', 360, 320, THEME_COLORS.textMuted);
    }
    list.slice(start, start + ROWS).forEach((e, row) => {
      const r = rowRect(row);
      const sel = start + row === ui.shopIndex;
      let sub = '';
      let subColor = THEME_COLORS.textMuted;
      if (ui.shopMode === 'enhance') {
        const cost = getEnhanceCost(e.def);
        const ok = cost && hasMaterials(state.inventory, state.gold, cost);
        sub = !cost ? '최고 강화' : ok ? `강화 가능 · ${cost.gold} G` : `${cost.gold} G`;
        subColor = !cost ? THEME_COLORS.textGold : ok ? THEME_COLORS.positive : THEME_COLORS.textMuted;
      } else if (ui.shopMode === 'craft') {
        sub = e.ready ? '제작 가능' : e.known ? '재료 부족' : '';
        subColor = e.ready ? THEME_COLORS.positive : THEME_COLORS.textMuted;
      } else sub = e.qty > 1 ? `×${e.qty}` : '';
      const hidden = ui.shopMode === 'craft' && !e.known;
      const owner = e.hero ? `  (${e.hero.name})` : '';
      drawBevelButton(ctx, r.x, r.y, r.w, r.h, hidden ? `??? · ${GEAR_KINDS[e.def.kind].name}` : `${e.def.name}${owner}`, {
        selected: sel,
        align: 'left',
        fontSize: 16,
        subLabel: sub,
        subColor,
        showIconSlot: true,
        iconImg: hidden ? null : itemIcon(renderer, e.id),
        iconDef: hidden ? null : e.def,
        labelColor: hidden ? '#8f8674' : getRarity(e.def)?.color,
      });
    });
    ui._drawListScroll(ctx, 'shop', SCROLL, list.length, ROWS);
    if (ui.shopMode === 'melt') drawBevelButton(ctx, ALL_BTN.x, ALL_BTN.y, ALL_BTN.w, ALL_BTN.h, ui.meltConfirm ? '정말 풀까요? (한 번 더)' : withKey('일반·고급 모두 풀기', 'F'), { accent: ui.meltConfirm ? '#7a2230' : null, fontSize: 15 });
    else drawHint(ctx, ui.shopMode === 'enhance' ? '강화는 실패하지 않고, 걸친 장비도 맡길 수 있습니다.' : '강적에게서 얻은 재료로 특별한 장비를 만듭니다.', 360, 656, 'center');

    if (!entry) return;
    const hidden = ui.shopMode === 'craft' && !entry.known;
    if (hidden) {
      ctx.textAlign = 'center';
      ctx.font = `bold 20px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '아직 알 수 없는 제작법', 987, 250, '#8f8674');
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '필요한 재료를 모두 한 번씩 손에 넣으면 드러납니다', 987, 284, THEME_COLORS.textMuted);
      return;
    }
    const cost = ui.shopMode === 'enhance' ? getEnhanceCost(entry.def) : ui.shopMode === 'craft' ? entry.recipe : null;
    const next = ui.shopMode === 'enhance' && cost ? ITEMS[getNextGearId(entry.id)] : null;
    drawGearCard(ctx, renderer, next || entry.def, 722, 108, 530, 300, {
      hero: entry.hero || state.party[0],
      time: ui.elapsed,
      frame: false,
      note: next ? `지금 ${entry.def.plus ? `+${entry.def.plus}` : '+0'} → ${next.plus ? `+${next.plus}` : ''}` : '',
    });
    if (ui.forgeFlash > 0) this._spark(ctx, 782, 168, ui.forgeFlash);

    ctx.fillStyle = 'rgba(179, 136, 68, 0.35)';
    ctx.fillRect(734, 418, 506, 1);
    ctx.textAlign = 'left';
    if (ui.shopMode === 'enhance' && next) {
      const diff = Object.keys(next.stats).map((k) => [k, (next.stats[k] || 0) - (entry.def.stats[k] || 0)]).filter(([, v]) => v);
      const names = { atk: '공격', def: '방어', mag: '마력', maxHp: 'HP', maxMp: 'MP', spd: '속도', crit: '치명', eva: '회피', mov: '이동' };
      ctx.font = `bold 16px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `오르는 능력  ${diff.map(([k, v]) => `${names[k] || k} +${v < 1 ? `${Math.round(v * 100)}%` : v}`).join('   ') || '효과 강화'}`, 738, 440, THEME_COLORS.positive);
    }
    const mats = cost ? Object.entries(cost.mats) : Object.entries(getDismantleYield(entry.def));
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, ui.shopMode === 'melt' ? '돌려받는 재료' : cost ? '필요한 재료' : '더는 강화할 수 없습니다', 738, 468, THEME_COLORS.textGold);
    mats.forEach(([id, n], i) => {
      const have = state.inventory?.[id] || 0;
      const mx = 738 + i * 168;
      drawGearIcon(ctx, renderer, ITEMS[id], mx, 486, 54);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, ITEMS[id].name, mx + 62, 502, THEME_COLORS.textPrimary);
      ctx.font = `bold 16px ${FONT_FAMILY}`;
      drawTextShadow(ctx, ui.shopMode === 'melt' ? `×${n}` : `${have} / ${n}`, mx + 62, 526, ui.shopMode === 'melt' || have >= n ? THEME_COLORS.positive : THEME_COLORS.negative);
    });
    if (cost) {
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `${ui.shopMode === 'craft' ? '제작' : '강화'} 비용  ${cost.gold} G`, 738, 578, (state.gold || 0) >= cost.gold ? THEME_COLORS.goldHighlight : THEME_COLORS.negative);
    }
    const ok = ui.shopMode === 'melt' || (cost && hasMaterials(state.inventory, state.gold, cost));
    const label = ui.shopMode === 'enhance' ? (cost ? withKey('강화하기', 'Enter') : '최고 단계입니다') : withKey(ui.shopMode === 'craft' ? '만들기' : '분해하기', 'Enter');
    drawBevelButton(ctx, ACTION.x, ACTION.y, ACTION.w, ACTION.h, label, { selected: ok, disabled: !ok, accent: ok ? '#5a2228' : null, fontSize: 18 });
  },

  _spark(ctx, cx, cy, t) {
    const k = 1 - t;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = t;
    ctx.strokeStyle = '#ffe28a';
    ctx.lineWidth = 6 * t + 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + k * 110, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 22; i += 1) {
      const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.2;
      const r = 24 + k * (90 + (i % 5) * 26);
      ctx.fillStyle = i % 2 ? '#fff3c0' : '#ff9a3c';
      ctx.fillRect(cx + Math.cos(a) * r - 2, cy + Math.sin(a) * r + k * k * 40 - 2, 5, 5);
    }
    ctx.restore();
  },
};
