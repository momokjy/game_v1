/** 기술 화면: 범위 그림과 함께 실제 소모값을 보여 준다. */
import { SKILLS } from '../../data/skills.mjs';
import { ITEMS } from '../../data/items.mjs';
import { collectGearFx } from '../../data/equipment.mjs';
import { getHeroDef } from '../../data/roster.mjs';
import { THEME_COLORS, FONT_FAMILY, drawTextShadow, drawWindow, wrapKoreanText } from '../uiTheme.mjs';
import { PANEL_H, PANEL_Y, drawHeroList, drawHint, registerHeroList } from './panelKit.mjs';

const ELEMENT_TONE = { physical: '#e8dcc2', fire: '#ff9a5c', ice: '#8fd6ff', lightning: '#ffe24a', holy: '#fff2b0', dark: '#c79bff' };
const ELEMENT_NAME = { physical: '물리', fire: '화염', ice: '빙결', lightning: '뇌전', holy: '신성', dark: '암흑' };
const SHAPE_NAME = { single: '한 칸', cross: '십자', square3x3: '3×3', line4: '직선 4칸', all_enemies: '적 전체', all_allies: '아군 전체', self: '자신' };
const SHAPE_CELLS = {
  single: [[0, 0]],
  self: [[0, 0]],
  cross: [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]],
  square3x3: [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => [x, y])),
  line4: [[-2, 0], [-1, 0], [0, 0], [1, 0]],
  all_enemies: [-2, -1, 0, 1, 2].flatMap((y) => [-2, -1, 0, 1, 2].map((x) => [x, y])),
};
SHAPE_CELLS.all_allies = SHAPE_CELLS.all_enemies;

function drawShape(ctx, x, y, skill) {
  const cells = SHAPE_CELLS[skill.shape] || SHAPE_CELLS.single;
  const good = skill.targetType === 'ally' || skill.targetType === 'self' || skill.targetType === 'all_allies';
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const on = cells.some(([cx, cy]) => cx === c && cy === r);
      ctx.fillStyle = on ? (good ? '#62f295' : '#ff6f5c') : 'rgba(255, 240, 200, 0.10)';
      ctx.fillRect(x + (c + 2) * 9, y + (r + 2) * 9, 8, 8);
    }
  }
}

export const skillPanel = {
  sync(ui, state) {
    registerHeroList(ui, state?.party || []);
  },
  onHover() {},
  onWheel() {},
  onCancel: () => false,
  wantsHorizontal: () => false,
  onKeys(ui, input, state, dir) {
    const n = state.party?.length || 0;
    if (n > 0 && (dir === 'up' || dir === 'down')) {
      ui.heroIndex = (ui.heroIndex + (dir === 'up' ? n - 1 : 1)) % n;
      ui._playSfx('cursor');
    }
  },
  render(ui, ctx, state, renderer) {
    const party = state.party || [];
    drawHeroList(ctx, party, ui.heroIndex, renderer);
    const hero = party[ui.heroIndex];
    drawWindow(ctx, 264, PANEL_Y, 998, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    if (!hero) return;
    const def = getHeroDef(hero.id);
    const gear = collectGearFx(hero.equipment, ITEMS);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `${hero.name}의 기술`, 284, 116, THEME_COLORS.goldHighlight);
    if (def?.trait) {
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `타고난 재능 「${def.trait.name}」`, 440, 116, '#9ff2c4');
      ctx.font = `14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, def.trait.desc, 284, 142, THEME_COLORS.textPrimary);
    }
    const progression = def?.skillProgression || [];
    const ids = [...(hero.skills || [])];
    if (hero.sCraftId) ids.unshift(hero.sCraftId);
    const locked = progression.filter((p) => !ids.includes(p.skillId)).slice(0, 2);
    const rows = [...ids.map((id) => ({ id })), ...locked.map((p) => ({ id: p.skillId, level: p.unlockLevel }))].slice(0, 9);
    rows.forEach(({ id, level }, i) => {
      const sk = SKILLS[id];
      if (!sk) return;
      const ult = id === hero.sCraftId;
      const y = 160 + i * 53;
      drawWindow(ctx, 276, y, 974, 49, { alpha: 0.9, cornerOrnaments: false, shadow: false, borderInner: ult ? '#ffcf56' : '#6e4e2a' });
      if (ult) {
        ctx.fillStyle = 'rgba(216, 60, 80, 0.16)';
        ctx.fillRect(280, y + 4, 966, 41);
      }
      ctx.save();
      if (level) ctx.globalAlpha = 0.45;
      drawShape(ctx, 286, y + 2, sk);
      ctx.textAlign = 'left';
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      drawTextShadow(ctx, sk.name, 344, y + 16, ult ? '#ffe680' : THEME_COLORS.textPrimary);
      ctx.font = `13px ${FONT_FAMILY}`;
      const mp = sk.mpCost ? Math.max(1, Math.round(sk.mpCost * (1 - (gear.mpCost || 0)))) : 0;
      const cost = level ? `Lv.${level}에 배움` : ult ? '투지 100 이상' : mp ? `MP ${mp}` : `투지 ${sk.cpCost ?? 0}`;
      drawTextShadow(ctx, cost, 344, y + 35, level ? THEME_COLORS.textMuted : mp && !ult ? '#8fc2ff' : '#ffcf7a');
      ctx.font = `13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, ELEMENT_NAME[sk.element] || '', 470, y + 16, ELEMENT_TONE[sk.element] || '#ffffff');
      drawTextShadow(ctx, sk.shape === 'self' || String(sk.shape).startsWith('all_') ? SHAPE_NAME[sk.shape] : `${SHAPE_NAME[sk.shape] || ''} · 거리 ${sk.range}`, 470, y + 35, THEME_COLORS.textMuted);
      ctx.font = `14px ${FONT_FAMILY}`;
      const lines = wrapKoreanText(ctx, `${sk.desc || ''}${ult ? ' 투지를 200까지 모으면 위력이 최대 50% 오른다.' : ''}`, 650).slice(0, 2);
      lines.forEach((line, k) => drawTextShadow(ctx, line, 596, y + (lines.length === 1 ? 25 : 16 + k * 19), '#e6dac2'));
      ctx.restore();
    });
    drawHint(ctx, '오의의 위력은 모아 둔 투지에 따라 달라집니다', 284, 638);
  },
};
