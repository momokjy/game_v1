// 전투의 피해·회복 숫자. 엔진이 띄운 글자(예: 'CRIT! WEAK! -380', '3HIT -300', '+120')를
// 크게 튀어 나왔다 자리 잡는 숫자와, 그 위의 작은 꼬리표(치명타·약점·연타)로 나눠 그린다.
// 숫자가 아닌 말(예: '배후 ×1.30!', '기절!')은 조금 작게, 테두리를 둘러 그린다.

import { DISPLAY_FONT_FAMILY, FONT_FAMILY } from './uiTheme.mjs';

const DAMAGE_RE = /^((?:(?:CRIT!|WEAK!|\d+HIT)\s+)*)-(\d+)$/;
const HEAL_RE = /^\+(\d+)$/;

/** 띄운 글자를 숫자와 꼬리표로 나눈다. */
export function classifyFloatingText(text) {
  const t = String(text ?? '').trim();
  const dmg = DAMAGE_RE.exec(t);
  if (dmg) {
    const tags = dmg[1].trim().split(/\s+/).filter(Boolean);
    const crit = tags.includes('CRIT!');
    const weak = tags.includes('WEAK!');
    const hitTag = tags.find((tag) => /HIT$/.test(tag));
    const badges = [];
    if (crit) badges.push({ text: '치명타', tone: 'crit' });
    if (weak) badges.push({ text: '약점', tone: 'weak' });
    if (hitTag) badges.push({ text: `${parseInt(hitTag, 10)}연타`, tone: 'hits' });
    return { kind: 'damage', number: `-${dmg[2]}`, value: Number(dmg[2]), crit, weak, badges };
  }
  const heal = HEAL_RE.exec(t);
  if (heal) return { kind: 'heal', number: `+${heal[1]}`, value: Number(heal[1]), crit: false, weak: false, badges: [] };
  return { kind: 'word', text: t, crit: false, weak: false, badges: [] };
}

/** 글자 크기(1280×720 화면 기준 px). */
export function floatingTextSize(info, ft = {}) {
  if (info.kind === 'damage') {
    if (ft.part) return 22;
    if (info.crit) return 40;
    if (info.weak) return 34;
    return 30;
  }
  if (info.kind === 'heal') return 28;
  return ft.isCrit ? 21 : 18;
}

/**
 * 튀어 나오는 크기. 처음엔 크게(start) 나왔다가 살짝 작아진 뒤 제 크기(1)로 돌아온다.
 * prog 는 0(막 뜸)~1(사라짐).
 */
export function popScale(prog, start) {
  const p1 = 0.09;
  const p2 = 0.2;
  if (!(prog > 0)) return start;
  if (prog < p1) {
    const u = prog / p1;
    return start + (0.88 - start) * (1 - (1 - u) * (1 - u));
  }
  if (prog < p2) {
    const u = (prog - p1) / (p2 - p1);
    return 0.88 + 0.12 * (1 - (1 - u) * (1 - u));
  }
  return 1;
}

/** 처음엔 빠르게, 나중엔 천천히 떠오른다(px). */
export function floatingRise(prog) {
  const p = Math.max(0, Math.min(1, prog));
  const fast = Math.min(1, p / 0.3);
  return 30 * (1 - (1 - fast) ** 3) + 16 * Math.max(0, (p - 0.3) / 0.7);
}

function popStart(info, ft) {
  if (info.kind === 'damage') {
    if (ft.part) return 1.3;
    return info.crit ? 2.0 : info.weak ? 1.7 : 1.55;
  }
  if (info.kind === 'heal') return 1.35;
  return ft.isCrit ? 1.4 : 1.2;
}

const NUMBER_TONES = Object.freeze({
  damage: ['#fff3e6', '#ff6b5b', '#b8232a'],
  weak: ['#fff4d6', '#ffa040', '#c94c16'],
  crit: ['#ffffff', '#ffe14d', '#ff8616'],
  part: ['#fffaf0', '#ffd9a0', '#c98236'],
  heal: ['#f0fff4', '#5ee68a', '#1b8f45'],
});

const BADGE_TONES = Object.freeze({
  crit: '#ffd23f',
  weak: '#ff9f43',
  hits: '#ffd9a0',
});

function numberTone(info, ft) {
  if (info.kind === 'heal') return NUMBER_TONES.heal;
  if (ft.part) return NUMBER_TONES.part;
  if (info.crit) return NUMBER_TONES.crit;
  if (info.weak) return NUMBER_TONES.weak;
  return NUMBER_TONES.damage;
}

function canStroke(ctx) {
  return typeof ctx.strokeText === 'function';
}

function outlinedText(ctx, text, size, fill, rim) {
  if (canStroke(ctx)) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = Math.max(4, size * 0.24);
    ctx.strokeStyle = 'rgba(14, 4, 4, 0.96)';
    ctx.strokeText(text, 0, 0);
    if (rim) {
      ctx.lineWidth = Math.max(2, size * 0.09);
      ctx.strokeStyle = rim;
      ctx.strokeText(text, 0, 0);
    }
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
}

function verticalFill(ctx, size, tone) {
  if (typeof ctx.createLinearGradient !== 'function') return tone[1];
  const g = ctx.createLinearGradient(0, -size * 0.42, 0, size * 0.42);
  if (!g || typeof g.addColorStop !== 'function') return tone[1];
  g.addColorStop(0, tone[0]);
  g.addColorStop(0.5, tone[1]);
  g.addColorStop(1, tone[2]);
  return g;
}

function roundedRect(ctx, x, y, w, h, r) {
  if (typeof ctx.beginPath !== 'function') return false;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  return true;
}

function drawBadges(ctx, badges, y) {
  if (badges.length === 0) return;
  ctx.font = `bold 13px ${FONT_FAMILY}`;
  const gap = 4;
  const widths = badges.map((b) => (typeof ctx.measureText === 'function' ? ctx.measureText(b.text).width : b.text.length * 13) + 12);
  let x = -(widths.reduce((a, b) => a + b, 0) + gap * (badges.length - 1)) / 2;
  badges.forEach((badge, i) => {
    const w = widths[i];
    const color = BADGE_TONES[badge.tone] || '#ffffff';
    if (roundedRect(ctx, x, y - 10, w, 20, 6)) {
      ctx.fillStyle = 'rgba(20, 6, 6, 0.9)';
      ctx.fill?.();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = color;
      ctx.stroke?.();
    }
    ctx.fillStyle = color;
    ctx.fillText(badge.text, x + w / 2, y + 1);
    x += w + gap;
  });
}

function drawCritFlash(ctx, size, prog) {
  if (prog >= 0.22 || typeof ctx.createRadialGradient !== 'function' || typeof ctx.arc !== 'function') return;
  const k = 1 - prog / 0.22;
  const r = size * (0.8 + prog * 5);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  if (!g || typeof g.addColorStop !== 'function') return;
  g.addColorStop(0, `rgba(255, 244, 196, ${(0.7 * k).toFixed(3)})`);
  g.addColorStop(0.45, `rgba(255, 196, 64, ${(0.35 * k).toFixed(3)})`);
  g.addColorStop(1, 'rgba(255, 160, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill?.();
}

/** 띄운 글자 하나를 (x, y)를 가운데로 그린다. */
export function drawFloatingText(ctx, ft, x, y, prog) {
  const info = classifyFloatingText(ft.text);
  const size = floatingTextSize(info, ft);
  const scale = popScale(prog, popStart(info, ft));
  ctx.save();
  if (typeof ctx.translate === 'function') ctx.translate(x, y);
  if (scale !== 1 && typeof ctx.scale === 'function') ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (info.kind === 'word') {
    ctx.font = `bold ${size}px ${FONT_FAMILY}`;
    outlinedText(ctx, info.text, size, ft.color || '#ffffff', null);
  } else {
    if (info.crit && !ft.part) drawCritFlash(ctx, size, prog);
    const tone = numberTone(info, ft);
    ctx.font = `900 ${size}px ${DISPLAY_FONT_FAMILY}`;
    outlinedText(ctx, info.number, size, verticalFill(ctx, size, tone), tone[2]);
    drawBadges(ctx, info.badges, -size * 0.78);
  }
  ctx.restore();
}
