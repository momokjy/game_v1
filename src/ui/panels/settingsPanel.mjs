/** 설정: 난이도, 연출, 소리. 값은 저장 데이터의 options에 함께 남는다. */
import { DIFFICULTIES, DIFFICULTY_ORDER, getDifficulty, itemLimitLabel } from '../../data/difficulty.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBevelButton, drawTextShadow, drawWindow } from '../uiTheme.mjs';
import { PANEL_H, PANEL_Y, drawHint } from './panelKit.mjs';

const TONES = { story: '#9ff2c4', normal: '#ffe394', hard: '#ffb070', nightmare: '#ff7f90' };
const diffRect = (i) => ({ x: 46, y: 142 + i * 78, w: 590, h: 70 });

export function setOption(state, key, value) {
  if (!state.options) state.options = {};
  state.options[key] = value;
}

const CHANNEL_LEVELS = [[0, '끄기'], [0.5, '작게'], [1, '보통'], [1.4, '크게']];
const TOGGLES = [
  { id: 'shortCinematics', label: '성흔 오의 연출', values: [[false, '전부 보기'], [true, '짧게 보기']], desc: '짧게 보면 얼굴 컷과 화면 전환을 줄입니다' },
  { id: 'battleSpeed', label: '전투 속도', values: [[1, '보통'], [2, '빠르게']], desc: '움직임과 기다리는 시간이 빨라집니다' },
  { id: 'volume', label: '전체 소리', values: [[0, '끄기'], [0.2, '작게'], [0.45, '보통'], [0.75, '크게']], desc: '모든 소리의 크기입니다' },
  { id: 'bgmVolume', label: '배경 음악', values: CHANNEL_LEVELS, desc: '마을과 들판, 전투의 음악' },
  { id: 'sfxVolume', label: '효과음', values: CHANNEL_LEVELS, desc: '버튼과 공격, 마법 소리' },
];
const DEFAULTS = { shortCinematics: false, battleSpeed: 1, volume: 0.45, bgmVolume: 1, sfxVolume: 1 };
const toggleRect = (i) => ({ x: 668, y: 136 + i * 90, w: 570, h: 82 });

export function getOptionValue(state, t) {
  const v = state.options?.[t.id];
  return v === undefined ? DEFAULTS[t.id] ?? false : v;
}

function cycle(ui, state, t, step, cb) {
  const i = Math.max(0, t.values.findIndex(([v]) => v === getOptionValue(state, t)));
  const next = t.values[(i + step + t.values.length) % t.values.length][0];
  setOption(state, t.id, next);
  // 먼저 적용하고 소리를 내야, 효과음 크기를 바꿀 때 바뀐 크기로 들린다
  cb?.onOption?.(t.id, next);
  ui._playSfx('cursor');
}

export const ROW_COUNT = DIFFICULTY_ORDER.length + TOGGLES.length;

export const settingsPanel = {
  sync(ui, state, cb) {
    DIFFICULTY_ORDER.forEach((id, i) => {
      ui.buttons.register({
        id: `opt_diff_${id}`,
        ...diffRect(i),
        data: { type: 'opt', idx: i },
        onClick: () => {
          ui.optIndex = i;
          setOption(state, 'difficulty', id);
          ui._playSfx('confirm');
          ui._showToast(`난이도: ${DIFFICULTIES[id].name}`);
        },
      });
    });
    TOGGLES.forEach((t, i) => {
      const idx = DIFFICULTY_ORDER.length + i;
      ui.buttons.register({
        id: `opt_${t.id}`,
        ...toggleRect(i),
        data: { type: 'opt', idx },
        onClick: () => {
          ui.optIndex = idx;
          cycle(ui, state, t, 1, cb);
        },
      });
    });
  },
  onHover(ui, hit) {
    if (hit?.data?.type === 'opt') ui.optIndex = hit.data.idx;
  },
  onWheel() {},
  onCancel: () => false,
  wantsHorizontal: (ui) => ui.optIndex >= DIFFICULTY_ORDER.length,
  onKeys(ui, input, state, dir, cb) {
    if (dir === 'up' || dir === 'down') {
      ui.optIndex = (ui.optIndex + (dir === 'up' ? ROW_COUNT - 1 : 1)) % ROW_COUNT;
      ui._playSfx('cursor');
      return;
    }
    if (ui.optIndex < DIFFICULTY_ORDER.length) {
      if (input.isConfirmPressed?.()) {
        const id = DIFFICULTY_ORDER[ui.optIndex];
        setOption(state, 'difficulty', id);
        ui._playSfx('confirm');
        ui._showToast(`난이도: ${DIFFICULTIES[id].name}`);
      }
      return;
    }
    const t = TOGGLES[ui.optIndex - DIFFICULTY_ORDER.length];
    if (dir === 'left' || dir === 'right') cycle(ui, state, t, dir === 'left' ? -1 : 1, cb);
    else if (input.isConfirmPressed?.()) cycle(ui, state, t, 1, cb);
  },
  render(ui, ctx, state) {
    drawWindow(ctx, 18, PANEL_Y, 636, PANEL_H, { alpha: 0.95, title: '난이도' });
    drawWindow(ctx, 660, PANEL_Y, 602, PANEL_H, { alpha: 0.95, title: '편의' });
    const now = getDifficulty(state).id;
    ctx.textBaseline = 'middle';
    DIFFICULTY_ORDER.forEach((id, i) => {
      const r = diffRect(i);
      const d = DIFFICULTIES[id];
      drawBevelButton(ctx, r.x, r.y, r.w, r.h, '', { selected: ui.optIndex === i });
      ctx.textAlign = 'left';
      ctx.font = `bold 19px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `${now === id ? '● ' : '○ '}${d.name}`, r.x + 18, r.y + 23, TONES[id]);
      ctx.textAlign = 'right';
      ctx.font = `13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, itemLimitLabel(d), r.x + r.w - 18, r.y + 23, THEME_COLORS.textMuted);
      ctx.textAlign = 'left';
      ctx.font = `14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, d.desc, r.x + 40, r.y + 48, THEME_COLORS.textPrimary);
    });
    drawHint(ctx, '언제든 바꿀 수 있으며 다음 전투부터 적용됩니다.', 50, 474);
    TOGGLES.forEach((t, i) => {
      const r = toggleRect(i);
      const v = getOptionValue(state, t);
      drawBevelButton(ctx, r.x, r.y, r.w, r.h, '', { selected: ui.optIndex === DIFFICULTY_ORDER.length + i });
      ctx.textAlign = 'left';
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      drawTextShadow(ctx, t.label, r.x + 18, r.y + 22, THEME_COLORS.goldHighlight);
      ctx.font = `13px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      drawTextShadow(ctx, t.desc, r.x + r.w - 18, r.y + 22, THEME_COLORS.textMuted);
      ctx.textAlign = 'left';
      let x = r.x + 18;
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      for (const [val, label] of t.values) {
        const on = val === v;
        drawTextShadow(ctx, `${on ? '● ' : '○ '}${label}`, x, r.y + 56, on ? THEME_COLORS.positive : '#8f8674');
        x += 130;
      }
    });
  },
};
