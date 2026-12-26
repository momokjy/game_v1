/** 의뢰 화면: 왼쪽 목록, 오른쪽에 내용·진행·보상. 길드 게시판도 같은 화면을 쓴다. */
import { ITEMS } from '../../data/items.mjs';
import { QUESTS, getQuestProgress } from '../../data/quests.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBar, drawTextShadow, drawWindow, getRarity, wrapKoreanText } from '../uiTheme.mjs';
import { drawGearIcon } from '../gearView.mjs';
import { describeQuestPlace, getTrackedQuestId, setTrackedQuest } from '../../world/objective.mjs';
import { drawBevelButton, withKey } from '../uiTheme.mjs';
import { drawHint } from './panelKit.mjs';

const ROWS = 8;
const rowRect = (row, y0) => ({ x: 34, y: y0 + row * 62, w: 560, h: 56 });
const scrollRect = (y0) => ({ x: 602, y: y0, w: 34, h: ROWS * 62 - 6 });
export const QUEST_ACTION = Object.freeze({ x: 682, y: 590, w: 560, h: 48 });

const TONE = { '완료 가능': '#62f295', 진행중: '#ffe394', 미수락: '#c2ae92', '보상 수령': '#7a6a52' };
const ORDER = { '완료 가능': 0, 진행중: 1, 미수락: 2, '보상 수령': 3 };

export function getQuestList(state, statusOf, { board = false } = {}) {
  return Object.values(QUESTS)
    .filter((q) => !q.hidden || state?.quests?.active?.[q.id] || state?.quests?.completed?.[q.id])
    .filter((q) => !q.requires || state?.flags?.[q.requires] || state?.quests?.active?.[q.id] || state?.quests?.completed?.[q.id])
    .map((q, i) => ({ quest: q, status: statusOf(q), i }))
    .sort(board ? (a, b) => Number(a.status === '보상 수령') - Number(b.status === '보상 수령') || a.i - b.i : (a, b) => ORDER[a.status] - ORDER[b.status] || (a.quest.recommendedLevel || 1) - (b.quest.recommendedLevel || 1) || a.i - b.i);
}

export function syncQuestList(ui, list, indexKey, y0, onPick) {
  ui[indexKey] = Math.max(0, Math.min(list.length - 1, ui[indexKey]));
  const start = ui._listStart('quest', ui[indexKey], list.length, ROWS);
  ui._registerListScroll('quest', scrollRect(y0), list.length, ROWS, (d) => {
    ui[indexKey] = ui._scrollList('quest', d, ui[indexKey], list.length, ROWS);
  });
  list.slice(start, start + ROWS).forEach((_, row) => {
    ui.buttons.register({
      id: `quest_row_${start + row}`,
      ...rowRect(row, y0),
      data: { type: 'quest_row', idx: start + row },
      onClick: () => {
        ui._playSfx('cursor');
        ui[indexKey] = start + row;
        onPick?.(start + row);
      },
    });
  });
}

export function renderQuestList(ui, ctx, state, list, index, renderer, y0 = 108) {
  ctx.textBaseline = 'middle';
  const tracked = getTrackedQuestId(state);
  const start = ui._listStart('quest', index, list.length, ROWS);
  list.slice(start, start + ROWS).forEach(({ quest, status }, row) => {
    const r = rowRect(row, y0);
    const sel = start + row === index;
    drawWindow(ctx, r.x, r.y, r.w, r.h, { alpha: 0.95, cornerOrnaments: false, shadow: false, borderInner: sel ? '#ffe394' : '#6e4e2a' });
    if (sel) {
      ctx.fillStyle = 'rgba(216, 70, 80, 0.22)';
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
    }
    ctx.textAlign = 'left';
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    const guided = quest.id === tracked;
    drawTextShadow(ctx, `${guided ? '➤ ' : ''}${quest.title}`, r.x + 16, r.y + 19, guided ? '#ffd88a' : status === '보상 수령' ? '#8f8674' : THEME_COLORS.textPrimary);
    ctx.font = `13px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `${quest.client || '길드'} · 권장 Lv.${quest.recommendedLevel || 1}`, r.x + 16, r.y + 40, THEME_COLORS.textMuted);
    ctx.textAlign = 'right';
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, status === '미수락' ? '새 의뢰' : status === '보상 수령' ? '끝냄' : status, r.x + r.w - 14, r.y + 28, TONE[status]);
  });
  ui._drawListScroll(ctx, 'quest', scrollRect(y0), list.length, ROWS);

  const picked = list[index];
  if (!picked) return;
  const { quest, status } = picked;
  const target = quest.requiredCount || 1;
  const prog = getQuestProgress(state, quest);
  ctx.textAlign = 'left';
  ctx.font = `bold 22px ${FONT_FAMILY}`;
  drawTextShadow(ctx, quest.title, 682, y0 + 24, THEME_COLORS.goldHighlight);
  ctx.font = `14px ${FONT_FAMILY}`;
  drawTextShadow(ctx, `의뢰인 ${quest.client || '길드'} · 권장 Lv.${quest.recommendedLevel || 1}`, 682, y0 + 54, THEME_COLORS.textMuted);
  let y = y0 + 82;
  const place = status === '보상 수령' ? null : describeQuestPlace(state, quest);
  if (place) {
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, place.report ? '보고  엘름하트 모험가 길드 (길드장 그레그)' : `장소  ${place.mapName}`, 682, y, '#ffd88a');
    y += 22;
    ctx.font = `13px ${FONT_FAMILY}`;
    // 지금 있는 곳부터 적는다. 바로 옆 지도면 '장소'와 같은 이름만 되풀이되기 때문이다
    const route = place.route.length <= 1 ? '지금 있는 곳입니다' : place.route.join(' → ');
    for (const line of wrapKoreanText(ctx, `가는 길  ${route}`, 556).slice(0, 2)) {
      drawTextShadow(ctx, line, 682, y, THEME_COLORS.textMuted);
      y += 19;
    }
    y += 8;
  }
  ctx.font = `17px ${FONT_FAMILY}`;
  y += 10;
  for (const line of wrapKoreanText(ctx, quest.desc || '', 556).slice(0, 6)) {
    drawTextShadow(ctx, line, 682, y, THEME_COLORS.textPrimary);
    y += 26;
  }
  y = Math.max(y + 10, y0 + 200);
  const done = status === '완료 가능' || status === '보상 수령';
  drawBar(ctx, 682, y, 556, 20, (done ? target : prog) / target, done ? THEME_COLORS.positive : '#d8a83c', '#120a08', status === '미수락' ? '아직 맡지 않은 의뢰' : `${done ? target : prog} / ${target}`);
  y += 44;
  ctx.font = `bold 16px ${FONT_FAMILY}`;
  drawTextShadow(ctx, '보상', 682, y, THEME_COLORS.textGold);
  ctx.font = `bold 16px ${FONT_FAMILY}`;
  drawTextShadow(ctx, `${quest.rewardGold || 0} G    경험치 ${quest.rewardXp || 0}`, 740, y, '#ffe9a8');
  y += 24;
  (quest.rewardItems || []).slice(0, 4).forEach((ri, i) => {
    const def = ITEMS[ri.itemId || ri.id];
    if (!def) return;
    const x = 682 + (i % 2) * 280;
    const iy = y + Math.floor(i / 2) * 68;
    drawGearIcon(ctx, renderer, def, x, iy, 58);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, def.name, x + 68, iy + 20, getRarity(def)?.color || THEME_COLORS.textPrimary);
    ctx.font = `14px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `×${ri.qty || 1}`, x + 68, iy + 42, THEME_COLORS.textMuted);
  });
  if (quest.rewardNote) {
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, quest.rewardNote, 682, y + 142, '#9ff2c4');
  }
}

/** 고른 의뢰가 길 안내를 켤 수 있는(맡아서 하는 중인) 의뢰면 그 의뢰. */
function guidable(ui, state) {
  const picked = getQuestList(state, (q) => ui._questStatus(q, state))[ui.questIndex];
  return picked && (picked.status === '진행중' || picked.status === '완료 가능') ? picked.quest : null;
}

/** 길 안내를 이 의뢰로 켜거나, 이미 켜져 있으면 이야기 목표로 되돌린다. */
function toggleGuide(ui, state, quest) {
  const on = getTrackedQuestId(state) === quest.id;
  setTrackedQuest(state, on ? null : quest.id);
  ui._playSfx(on ? 'cancel' : 'confirm');
  ui._showToast?.(on ? '길 안내를 이야기 목표로 되돌렸습니다' : `[${quest.title}] 쪽으로 길을 안내합니다`);
}

export const questPanel = {
  sync(ui, state) {
    syncQuestList(ui, getQuestList(state, (q) => ui._questStatus(q, state)), 'questIndex', 108);
    const quest = guidable(ui, state);
    if (quest) ui.buttons.register({ id: 'quest_guide', ...QUEST_ACTION, onClick: () => toggleGuide(ui, state, quest) });
  },
  onHover() {},
  onWheel(ui, state, step) {
    ui.questIndex = ui._scrollList('quest', step, ui.questIndex, getQuestList(state, (q) => ui._questStatus(q, state)).length, ROWS);
  },
  onCancel: () => false,
  wantsHorizontal: () => false,
  onKeys(ui, input, state, dir) {
    const n = getQuestList(state, (q) => ui._questStatus(q, state)).length;
    if (n > 0 && (dir === 'up' || dir === 'down')) {
      ui.questIndex = (ui.questIndex + (dir === 'up' ? n - 1 : 1)) % n;
      ui._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      const quest = guidable(ui, state);
      if (quest) toggleGuide(ui, state, quest);
    }
  },
  render(ui, ctx, state, renderer) {
    drawWindow(ctx, 18, 92, 630, 558, { alpha: 0.95, cornerOrnaments: false });
    drawWindow(ctx, 656, 92, 606, 558, { alpha: 0.95, cornerOrnaments: false });
    const list = getQuestList(state, (q) => ui._questStatus(q, state));
    renderQuestList(ui, ctx, state, list, ui.questIndex, renderer);
    const quest = guidable(ui, state);
    if (quest) {
      const on = getTrackedQuestId(state) === quest.id;
      const a = QUEST_ACTION;
      drawBevelButton(ctx, a.x, a.y, a.w, a.h, on ? withKey('길 안내 끄기 (이야기 목표로)', 'Enter') : withKey('➤ 이 의뢰로 길 안내', 'Enter'), {
        accent: on ? '#4a2a22' : '#2f5a36', fontSize: 17,
      });
    } else {
      drawHint(ctx, '새 의뢰는 모험가 길드에서 맡고, 끝낸 뒤 길드에 알리면 보상을 받습니다', 682, 628);
    }
  },
};
