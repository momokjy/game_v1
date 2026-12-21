/** 동료 화면: 전투조 편성과 인연. 쉬는 동료를 고른 뒤 바꿀 자리를 누르면 교대한다. */
import { computeHeroTotalStats } from '../../core/contracts.mjs';
import { ITEMS } from '../../data/items.mjs';
import { SKILLS } from '../../data/skills.mjs';
import { describeFx } from '../../data/equipment.mjs';
import { BOND_REWARDS, BOND_TITLES, MAX_BOND } from '../../data/bonds.mjs';
import { getHeroDef } from '../../data/roster.mjs';
import { LEADER_ID, PARTY_MAX, getBondProgress, getReserve, reorderParty, restHero, swapIn } from '../../core/partyOps.mjs';
import { THEME_COLORS, FONT_FAMILY, drawBar, drawBevelButton, drawPortraitBox, drawTextShadow, drawWindow, wrapKoreanText, byInput, withKey } from '../uiTheme.mjs';
import { PANEL_H, PANEL_Y, drawHint, portraitOf } from './panelKit.mjs';

const partyRect = (i) => ({ x: 34 + i * 158, y: 136, w: 150, h: 176 });
const reserveRect = (i) => ({ x: 34 + (i % 4) * 158, y: 362 + Math.floor(i / 4) * 134, w: 150, h: 126 });
const REST_BTN = Object.freeze({ x: 690, y: 600, w: 270, h: 40 });
const SWAP_BTN = Object.freeze({ x: 974, y: 600, w: 274, h: 40 });

const slots = (state) => [
  ...Array.from({ length: PARTY_MAX }, (_, i) => ({ kind: 'party', index: i, hero: state.party[i] || null })),
  ...getReserve(state).map((hero, i) => ({ kind: 'reserve', index: i, hero })),
];
const rectOf = (s) => (s.kind === 'party' ? partyRect(s.index) : reserveRect(s.index));

function choose(ui, state, at) {
  const list = slots(state);
  const s = list[at];
  if (!s) return;
  const held = list.find((x) => x.hero && x.hero.id === ui.partyPick);
  ui.partyIndex = at;
  if (held && held !== s) {
    let ok = false;
    if (held.kind === 'reserve' && s.kind === 'party') ok = swapIn(state, held.hero.id, s.hero ? s.index : state.party.length);
    else if (held.kind === 'party' && s.kind === 'reserve') ok = swapIn(state, s.hero.id, held.index);
    else if (held.kind === 'party' && s.kind === 'party' && s.hero) ok = reorderParty(state, held.index, s.index);
    ui.partyPick = null;
    ui._playSfx(ok ? 'switch' : 'cancel');
    ui._showToast(ok ? '편성을 바꿨습니다' : '카이엔은 늘 맨 앞에서 함께합니다', !ok);
    ui.heroIndex = Math.min(ui.heroIndex, state.party.length - 1);
    return;
  }
  if (!s.hero) {
    ui._playSfx('cancel');
    return;
  }
  ui.partyPick = ui.partyPick === s.hero.id ? null : s.hero.id;
  ui._playSfx('confirm');
}

function rest(ui, state) {
  const s = slots(state)[ui.partyIndex];
  const ok = s?.kind === 'party' && restHero(state, s.index);
  ui.partyPick = null;
  ui.heroIndex = Math.min(ui.heroIndex, state.party.length - 1);
  ui._playSfx(ok ? 'switch' : 'cancel');
  ui._showToast(ok ? `${s.hero.name}이(가) 잠시 쉽니다` : '쉬게 할 수 없습니다', !ok);
}

export const partyPanel = {
  sync(ui, state) {
    const list = slots(state);
    ui.partyIndex = Math.max(0, Math.min(list.length - 1, ui.partyIndex));
    list.forEach((s, i) => {
      ui.buttons.register({ id: `party_slot_${i}`, ...rectOf(s), data: { type: 'party_slot', idx: i }, onClick: () => choose(ui, state, i) });
    });
    const cur = list[ui.partyIndex];
    if (cur?.hero && cur.hero.id !== LEADER_ID) {
      if (cur.kind === 'party') ui.buttons.register({ id: 'party_rest', ...REST_BTN, onClick: () => rest(ui, state) });
      ui.buttons.register({
        id: 'party_pick',
        ...SWAP_BTN,
        onClick: () => {
          if (cur.kind === 'reserve' && state.party.length < PARTY_MAX) {
            swapIn(state, cur.hero.id, state.party.length);
            ui.partyPick = null;
            ui._playSfx('switch');
            ui._showToast(`${cur.hero.name}이(가) 함께 싸웁니다`);
          } else {
            ui.partyPick = cur.hero.id;
            ui._playSfx('confirm');
            ui._showToast('바꿀 자리를 골라 주세요');
          }
        },
      });
    }
  },
  onHover(ui, hit) {
    if (hit?.data?.type === 'party_slot' && !ui.partyPick) ui.partyIndex = hit.data.idx;
  },
  onWheel() {},
  onCancel(ui) {
    if (!ui.partyPick) return false;
    ui.partyPick = null;
    return true;
  },
  wantsHorizontal: () => true,
  onKeys(ui, input, state, dir) {
    const n = slots(state).length;
    let i = ui.partyIndex;
    if (dir === 'left') i = Math.max(0, i - 1);
    else if (dir === 'right') i = Math.min(n - 1, i + 1);
    else if (dir === 'up') i = i >= 4 ? i - 4 : i;
    else if (dir === 'down') i = i + 4 < n ? i + 4 : Math.max(i, n > 4 ? n - 1 : i);
    if (i !== ui.partyIndex) {
      ui.partyIndex = i;
      ui._playSfx('cursor');
    } else if (input.wasPressed?.('KeyF')) rest(ui, state);
    else if (input.isConfirmPressed?.()) choose(ui, state, ui.partyIndex);
  },

  render(ui, ctx, state, renderer) {
    const list = slots(state);
    drawWindow(ctx, 18, PANEL_Y, 650, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '함께 싸우는 동료', 36, 116, THEME_COLORS.goldHighlight);
    drawTextShadow(ctx, '쉬는 동료', 36, 342, THEME_COLORS.goldHighlight);
    drawHint(ctx, ui.partyPick ? byInput('바꿀 상대를 고르세요 (취소: X)', '바꿀 상대를 고르세요 (취소: B)') : '고른 뒤 다른 칸을 누르면 자리를 바꿉니다', 650, 116, 'right');
    if (getReserve(state).length === 0) drawHint(ctx, '마을과 던전 곳곳에 힘이 되어 줄 사람들이 있습니다.', 36, 382);
    list.forEach((s, i) => {
      const r = rectOf(s);
      const sel = i === ui.partyIndex;
      const held = s.hero && s.hero.id === ui.partyPick;
      drawWindow(ctx, r.x, r.y, r.w, r.h, { alpha: s.hero ? 0.95 : 0.5, cornerOrnaments: false, shadow: false, borderInner: held ? '#62f295' : sel ? '#ffe394' : '#6e4e2a' });
      if (!s.hero) {
        ctx.textAlign = 'center';
        ctx.font = `15px ${FONT_FAMILY}`;
        drawTextShadow(ctx, '빈자리', r.x + r.w / 2, r.y + r.h / 2, '#7a6a52');
        return;
      }
      const size = s.kind === 'party' ? 96 : 72;
      drawPortraitBox(ctx, portraitOf(renderer, s.hero), r.x + (r.w - size) / 2, r.y + 10, size, s.hero.name, held ? '#62f295' : sel ? THEME_COLORS.goldHighlight : THEME_COLORS.bronzeLip);
      ctx.textAlign = 'center';
      ctx.font = `bold 16px ${FONT_FAMILY}`;
      drawTextShadow(ctx, s.hero.name, r.x + r.w / 2, r.y + size + 24, THEME_COLORS.textPrimary);
      ctx.font = `13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `Lv.${s.hero.level}`, r.x + r.w / 2, r.y + size + 42, THEME_COLORS.textGold);
      if (s.kind === 'party') {
        const t = computeHeroTotalStats(s.hero, ITEMS);
        drawBar(ctx, r.x + 12, r.y + 156, r.w - 24, 10, s.hero.hp / Math.max(1, t.maxHp), THEME_COLORS.hpFill);
      }
    });

    drawWindow(ctx, 676, PANEL_Y, 586, PANEL_H, { alpha: 0.95, cornerOrnaments: false });
    const cur = list[ui.partyIndex];
    const hero = cur?.hero;
    if (!hero) return;
    const def = getHeroDef(hero.id);
    drawPortraitBox(ctx, portraitOf(renderer, hero), 692, 108, 124, hero.name, THEME_COLORS.goldBright);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 24px ${FONT_FAMILY}`;
    drawTextShadow(ctx, hero.name, 832, 124, THEME_COLORS.goldHighlight);
    ctx.font = `14px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `${hero.title || ''}  ·  ${hero.role || ''}`, 832, 152, THEME_COLORS.textMuted);
    ctx.font = `15px ${FONT_FAMILY}`;
    const tactics = def?.tactics || { kaien: '앞장서서 파고들어 베는 전위. 이동한 만큼 세게 벤다.', seria: '치유와 부활, 신성 공격을 맡는 일행의 심장.', raven: '멀리서 약한 곳을 꿰뚫는 저격수.', aira: '약점을 찔러 적의 차례를 늦추는 광역 마도사.' }[hero.id] || '';
    wrapKoreanText(ctx, tactics, 410).slice(0, 2).forEach((l, i) => drawTextShadow(ctx, l, 832, 180 + i * 22, THEME_COLORS.textPrimary));
    if (def?.trait) {
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `재능 「${def.trait.name}」`, 694, 254, '#9ff2c4');
      ctx.font = `14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, def.trait.desc, 694, 276, THEME_COLORS.textPrimary);
    }
    const ult = SKILLS[hero.sCraftId];
    if (ult) {
      ctx.font = `bold 15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `오의 「${ult.name}」`, 694, 306, '#ffd56a');
      ctx.font = `14px ${FONT_FAMILY}`;
      wrapKoreanText(ctx, ult.desc, 550).slice(0, 2).forEach((l, i) => drawTextShadow(ctx, l, 694, 328 + i * 20, THEME_COLORS.textPrimary));
    }
    const rewards = BOND_REWARDS[hero.id];
    if (!rewards) {
      drawHint(ctx, '성흔을 지닌 여행의 주인공입니다.', 694, 400);
      return;
    }
    const bond = getBondProgress(state, hero.id);
    ctx.fillStyle = 'rgba(179, 136, 68, 0.35)';
    ctx.fillRect(692, 374, 554, 1);
    ctx.font = `bold 16px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `인연 ${bond.level}단계 · ${BOND_TITLES[bond.level]}`, 694, 396, '#ffb9d2');
    for (let i = 0; i < MAX_BOND; i += 1) drawHeart(ctx, 1130 + i * 24, 396, 9, i < bond.level ? '#ff5c8a' : '#4a3038');
    drawBar(ctx, 694, 414, 552, 10, bond.ratio, '#ff7aa6');
    Object.entries(rewards).forEach(([need, fx], i) => {
      const on = bond.level >= Number(need);
      ctx.font = `bold 14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `${need}단계`, 694, 448 + i * 26, on ? '#ffb9d2' : '#7a6a62');
      ctx.font = `14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, describeFx(fx).join(', '), 752, 448 + i * 26, on ? THEME_COLORS.textPrimary : '#8f8674');
    });
    drawHint(ctx, '함께 싸우거나 모닥불에서 이야기를 나누면 깊어집니다', 694, 566);
    if (hero.id !== LEADER_ID) {
      if (cur.kind === 'party') drawBevelButton(ctx, REST_BTN.x, REST_BTN.y, REST_BTN.w, REST_BTN.h, withKey('쉬게 하기', 'F'), { fontSize: 15 });
      drawBevelButton(ctx, SWAP_BTN.x, SWAP_BTN.y, SWAP_BTN.w, SWAP_BTN.h, cur.kind === 'reserve' && state.party.length < PARTY_MAX ? '함께 싸우기' : '자리 바꾸기', { accent: '#235940', fontSize: 15 });
    }
  },
};

function drawHeart(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.lineTo(x - r, y - r * 0.1);
  ctx.lineTo(x - r * 0.55, y - r * 0.8);
  ctx.lineTo(x, y - r * 0.3);
  ctx.lineTo(x + r * 0.55, y - r * 0.8);
  ctx.lineTo(x + r, y - r * 0.1);
  ctx.closePath();
  ctx.fill();
}
