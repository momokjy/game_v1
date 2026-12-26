// Classic 32-bit JRPG UI Theme & Primitives

import { RARITIES } from '../data/equipment.mjs';
import { DISPLAY_FONT_STACK, SANS_FONT_STACK } from '../core/fonts.mjs';

export const FONT_FAMILY = SANS_FONT_STACK;
/** 제목·보스 이름·오의 이름·피해 숫자처럼 힘을 주는 글자. */
export const DISPLAY_FONT_FAMILY = DISPLAY_FONT_STACK;

export const THEME_COLORS = Object.freeze({
  // Mahogany-obsidian interiors (preserve navyTop/navyBottom/navyDeep keys for callers)
  navyTop: '#241611',
  navyBottom: '#120b09',
  navyDeep: '#0d0705',
  mahoganyTop: '#241611',
  mahoganyBot: '#120b09',
  mahoganyDeep: '#160c07',
  // Antique bronze & gold metallic relief
  bronzeDark: '#442b16',
  bronzeMid: '#6e4e2a',
  bronzeLip: '#b38844',
  goldBright: '#ebd18d',
  goldHighlight: '#ffe394',
  goldDark: '#6e4e2a',
  // Ruby cabochon & burgundy plaque tones
  rubyDark: '#6d0c1c',
  rubyBright: '#e02444',
  rubySpec: '#ffa6b4',
  crimsonTop: '#5a2228',
  crimsonBot: '#381217',
  // Typography & semantic meters
  textPrimary: '#f7eedc',
  textMuted: '#c2ae92',
  textGold: '#ffe394',
  hpFill: '#3cd070',
  hpLow: '#e84a4a',
  mpFill: '#4d96ff',
  cpFill: '#f5a623',
  cpFull: '#ffe066',
  positive: '#74f0a2',
  negative: '#ff7878',
});

function measureTextWidth(ctx, str) {
  if (!str) return 0;
  if (ctx && typeof ctx.measureText === 'function') {
    const measured = ctx.measureText(str);
    if (measured && typeof measured.width === 'number' && !Number.isNaN(measured.width)) {
      return measured.width;
    }
  }
  return str.length * 12;
}

function makeVerticalGradient(ctx, x, y, h, topColor, botColor) {
  if (typeof ctx.createLinearGradient === 'function') {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, topColor);
      grad.addColorStop(1, botColor);
      return grad;
    }
  }
  return topColor;
}

function drawRubyCabochon(ctx, cx, cy, r = 3.2) {
  if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
    ctx.beginPath();
    ctx.arc(cx, cy, r + 1.4, 0, Math.PI * 2);
    ctx.fillStyle = '#160c07';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r + 0.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ebd18d';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = THEME_COLORS.rubyDark;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - 0.3, cy - 0.3, r * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = THEME_COLORS.rubyBright;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - r * 0.32, cy - r * 0.34, Math.max(1, r * 0.32), 0, Math.PI * 2);
    ctx.fillStyle = THEME_COLORS.rubySpec;
    ctx.fill();
  } else {
    ctx.fillStyle = THEME_COLORS.rubyDark;
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = THEME_COLORS.rubyBright;
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    ctx.fillStyle = THEME_COLORS.rubySpec;
    ctx.fillRect(cx - 2, cy - 2, 1, 1);
  }
}

export class ButtonRegistry {
  constructor() {
    this.buttons = [];
  }

  clear() {
    this.buttons.length = 0;
  }

  register(entry) {
    if (!entry || typeof entry.x !== 'number' || typeof entry.y !== 'number') return null;
    const normalized = {
      id: entry.id || `btn_${this.buttons.length}`,
      x: entry.x,
      y: entry.y,
      w: Math.max(0, entry.w || 0),
      h: Math.max(0, entry.h || 0),
      onClick: typeof entry.onClick === 'function' ? entry.onClick : null,
      data: entry.data ?? null,
      disabled: Boolean(entry.disabled),
    };
    this.buttons.push(normalized);
    return normalized;
  }

  hitTest(mx, my, includeDisabled = false) {
    if (typeof mx !== 'number' || typeof my !== 'number') return null;
    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
      const b = this.buttons[i];
      if (!includeDisabled && b.disabled) continue;
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  clickAt(mx, my) {
    const hit = this.hitTest(mx, my, false);
    if (!hit) return null;
    if (hit.onClick) {
      hit.onClick(hit);
    }
    return hit;
  }

  isHovered(id, mx, my) {
    const hit = this.hitTest(mx, my, true);
    return Boolean(hit && hit.id === id);
  }
}

export function drawTextShadow(
  ctx,
  text,
  x,
  y,
  color = THEME_COLORS.textPrimary,
  shadowColor = 'rgba(10, 4, 2, 0.92)',
) {
  if (!ctx || text === null || text === undefined) return;
  const str = String(text);
  ctx.fillStyle = shadowColor;
  ctx.fillText(str, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/**
 * Draws subtle translucent gothic pointed arches & rose-tracery linework inside
 * large windows and dialogue consoles.
 */
export function drawGothicFiligree(ctx, x, y, w, h) {
  if (!ctx || w < 64 || h < 48) return;
  if (typeof ctx.beginPath !== 'function' || typeof ctx.moveTo !== 'function' || typeof ctx.lineTo !== 'function') {
    return;
  }

  const ix = x + 8;
  const iy = y + 8;
  const iw = Math.max(0, w - 16);
  const ih = Math.max(0, h - 16);
  if (iw < 40 || ih < 32) return;

  ctx.save();
  if (typeof ctx.rect === 'function' && typeof ctx.clip === 'function') {
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
  }

  const bayCount = Math.max(2, Math.min(14, Math.round(iw / 96)));
  const bayW = iw / bayCount;
  const springY = iy + Math.min(ih * 0.44, 58);
  const apexY = iy + 6;
  const botY = iy + ih - 4;

  // Primary translucent gothic tracery
  ctx.strokeStyle = 'rgba(116, 74, 44, 0.22)';
  ctx.lineWidth = 1.4;

  for (let i = 0; i < bayCount; i += 1) {
    const bx = ix + i * bayW;
    const midX = bx + bayW * 0.5;
    const rightX = bx + bayW;

    // Pointed gothic lancet arch
    ctx.beginPath();
    ctx.moveTo(bx + 2, botY);
    ctx.lineTo(bx + 2, springY);
    if (typeof ctx.quadraticCurveTo === 'function') {
      ctx.quadraticCurveTo(bx + bayW * 0.14, apexY + 8, midX, apexY);
      ctx.quadraticCurveTo(rightX - bayW * 0.14, apexY + 8, rightX - 2, springY);
    } else {
      ctx.lineTo(midX, apexY);
      ctx.lineTo(rightX - 2, springY);
    }
    ctx.lineTo(rightX - 2, botY);
    ctx.stroke();

    // Inner sub-lancet mullion & rose-tracery circle
    if (bayW >= 54) {
      ctx.beginPath();
      ctx.moveTo(midX, springY + 12);
      ctx.lineTo(midX, botY);
      ctx.stroke();

      if (typeof ctx.arc === 'function') {
        const roseR = Math.min(11, bayW * 0.14);
        ctx.beginPath();
        ctx.arc(midX, apexY + (springY - apexY) * 0.46, roseR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // Subtle horizontal transom tracery bar
  ctx.strokeStyle = 'rgba(196, 146, 84, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ix, springY);
  ctx.lineTo(ix + iw, springY);
  ctx.moveTo(ix, botY - 8);
  ctx.lineTo(ix + iw, botY - 8);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a sculpted antique-bronze & crimson crest ribbon plaque centered at (cx, y).
 */
export function drawCrestRibbon(ctx, cx, y, width = 320, text = '') {
  if (!ctx || width <= 40) return;
  const h = 28;
  const halfW = width * 0.5;
  const rx = cx - halfW;
  const ry = y - h * 0.5;

  ctx.save();

  // Swallowtail ribbon wings extending left & right
  if (typeof ctx.beginPath === 'function' && typeof ctx.moveTo === 'function' && typeof ctx.lineTo === 'function') {
    const tailW = 22;
    const drawWing = (dir) => {
      const baseX = dir < 0 ? rx + 4 : rx + width - 4;
      const tipX = baseX + dir * tailW;
      ctx.beginPath();
      ctx.moveTo(baseX, ry + 4);
      ctx.lineTo(tipX, ry + 4);
      ctx.lineTo(tipX - dir * 8, ry + h * 0.5);
      ctx.lineTo(tipX, ry + h - 4);
      ctx.lineTo(baseX, ry + h - 4);
      ctx.closePath();
      ctx.fillStyle = makeVerticalGradient(ctx, baseX, ry + 4, h - 8, '#5a1820', '#2b090e');
      ctx.fill();
      ctx.strokeStyle = THEME_COLORS.bronzeLip;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };
    drawWing(-1);
    drawWing(1);
  }

  // Main beveled ribbon plaque
  ctx.fillStyle = 'rgba(10, 4, 3, 0.65)';
  ctx.fillRect(rx + 2, ry + 3, width, h);

  ctx.fillStyle = makeVerticalGradient(ctx, rx, ry, h, '#6b1d26', '#2e0b11');
  ctx.fillRect(rx, ry, width, h);

  // Sculpted bronze/gold border layers
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 2;
  ctx.strokeRect(rx, ry, width, h);

  ctx.strokeStyle = THEME_COLORS.goldBright;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 2, ry + 2, Math.max(0, width - 4), h - 4);

  ctx.strokeStyle = THEME_COLORS.bronzeDark;
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 4, ry + 4, Math.max(0, width - 8), h - 8);

  // Flanking ruby cabochons
  if (width >= 120) {
    drawRubyCabochon(ctx, rx + 16, y, 2.8);
    drawRubyCabochon(ctx, rx + width - 16, y, 2.8);
  }

  if (text) {
    ctx.font = `bold 13px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, text, cx, y + 0.5, THEME_COLORS.goldHighlight, 'rgba(14, 3, 4, 0.95)');
  }

  ctx.restore();
}

export function drawWindow(ctx, x, y, w, h, options = {}) {
  if (!ctx || w <= 0 || h <= 0) return;
  const {
    alpha = 0.95,
    bgTop = THEME_COLORS.mahoganyTop,
    bgBot = THEME_COLORS.mahoganyBot,
    borderOuter = THEME_COLORS.bronzeMid,
    borderInner = THEME_COLORS.goldBright,
    cornerOrnaments = true,
    filigree = false,
    shadow = true,
    title = null,
  } = options;

  ctx.save();

  if (shadow) {
    ctx.fillStyle = 'rgba(6, 2, 2, 0.62)';
    ctx.fillRect(x + 4, y + 5, w, h);
  }

  // Warm dark mahogany-obsidian interior
  ctx.globalAlpha = alpha;
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, h, bgTop, bgBot);
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;

  // Subtle darker border vignette inside frame
  if (w > 20 && h > 20) {
    ctx.strokeStyle = 'rgba(8, 4, 3, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 8, y + 8, Math.max(0, w - 16), Math.max(0, h - 16));
  }

  // Optional gothic tracery inside window
  if (filigree) {
    drawGothicFiligree(ctx, x, y, w, h);
  }

  // Inner top warm highlight sheen
  ctx.fillStyle = 'rgba(255, 227, 148, 0.08)';
  ctx.fillRect(x + 7, y + 7, Math.max(0, w - 14), 2);

  // 5-layer sculpted antique-bronze & gold metallic relief border:
  // 1. Dark edge (#160c07)
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));

  // 2. Antique bronze (#6e4e2a)
  ctx.strokeStyle = borderOuter;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));

  // 3. Bright gold ridge (#ebd18d)
  ctx.strokeStyle = borderInner;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 3.5, y + 3.5, Math.max(0, w - 7), Math.max(0, h - 7));

  // 4. Recessed groove (#442b16)
  ctx.strokeStyle = THEME_COLORS.bronzeDark;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 5, y + 5, Math.max(0, w - 10), Math.max(0, h - 10));

  // 5. Inner metallic lip (#b38844)
  ctx.strokeStyle = THEME_COLORS.bronzeLip;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 6, Math.max(0, w - 12), Math.max(0, h - 12));

  // Ornate corner filigree brackets with glowing ruby cabochon gems
  if (cornerOrnaments && w >= 28 && h >= 28) {
    const arm = Math.min(16, Math.floor(Math.min(w, h) * 0.25));
    const corners = [
      { cx: x + 7, cy: y + 7, sx: 1, sy: 1 },
      { cx: x + w - 7, cy: y + 7, sx: -1, sy: 1 },
      { cx: x + 7, cy: y + h - 7, sx: 1, sy: -1 },
      { cx: x + w - 7, cy: y + h - 7, sx: -1, sy: -1 },
    ];
    for (const c of corners) {
      // Filigree bracket L-arms
      ctx.fillStyle = THEME_COLORS.bronzeMid;
      ctx.fillRect(
        c.sx > 0 ? c.cx - 4 : c.cx - arm,
        c.sy > 0 ? c.cy - 4 : c.cy - 1,
        arm + 4,
        4,
      );
      ctx.fillRect(
        c.sx > 0 ? c.cx - 4 : c.cx - 1,
        c.sy > 0 ? c.cy - 4 : c.cy - arm,
        4,
        arm + 4,
      );

      // Gold filigree highlight trace
      ctx.fillStyle = THEME_COLORS.goldHighlight;
      ctx.fillRect(
        c.sx > 0 ? c.cx - 2 : c.cx - arm + 2,
        c.sy > 0 ? c.cy - 3 : c.cy,
        Math.max(2, arm - 1),
        1.5,
      );
      ctx.fillRect(
        c.sx > 0 ? c.cx - 3 : c.cx,
        c.sy > 0 ? c.cy - 2 : c.cy - arm + 2,
        1.5,
        Math.max(2, arm - 1),
      );

      drawRubyCabochon(ctx, c.cx, c.cy, 3.1);
    }
  }

  if (title) {
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const tw = Math.min(w - 28, Math.max(128, measureTextWidth(ctx, title) + 36));
    drawBadgePill(ctx, x + 16, y - 14, tw, 28, title, {
      bgTop: '#561b22',
      bgBot: '#290b10',
      textColor: THEME_COLORS.textGold,
      borderColor: borderInner,
    });
  }

  ctx.restore();
}

export function drawBadgePill(ctx, x, y, w, h, text, options = {}) {
  if (!ctx || w <= 0 || h <= 0) return;
  const {
    bgTop = '#541b22',
    bgBot = '#280b10',
    borderColor = THEME_COLORS.goldBright,
    textColor = THEME_COLORS.textGold,
    fontSize = 16,
    align = 'center',
  } = options;

  ctx.save();
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, h, bgTop, bgBot);
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));

  if (text) {
    ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    const tx = align === 'left' ? x + 12 : align === 'right' ? x + w - 12 : x + w / 2;
    drawTextShadow(ctx, text, tx, y + h / 2, textColor);
  }
  ctx.restore();
}

export function getRarity(item) {
  return item?.rarity ? RARITIES[item.rarity] || null : null;
}

export function getItemAccentColor(item) {
  if (!item) return THEME_COLORS.bronzeLip;
  if (item.rarity) return getRarity(item).color;
  if (item.type === 'key') return '#ffe380';
  if (item.type === 'consumable') return '#74f0a2';
  if (item.slot === 'weapon') return '#ff9470';
  if (item.slot === 'armor') return '#78b8ff';
  if (item.slot === 'accessory') return '#e3a8ff';
  return THEME_COLORS.bronzeLip;
}

/**
 * Recessed antique-bronze socket holding a crisp pixel-art item icon.
 */
export function drawItemIconBox(ctx, iconImg, x, y, size, options = {}) {
  if (!ctx || size <= 0) return;
  const { borderColor = null, dim = false, def = null, pulse = 0 } = options;
  const rarity = getRarity(def);
  ctx.save();
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, size, rarity?.rank > 0 ? rarity.dark : '#241713', '#0f0806');
  ctx.fillRect(x, y, size, size);
  if (rarity && rarity.rank >= 2 && typeof ctx.createRadialGradient === 'function') {
    // 귀한 물건은 뒤에서 은은하게 빛난다
    const halo = ctx.createRadialGradient(x + size / 2, y + size * 0.52, size * 0.08, x + size / 2, y + size * 0.52, size * 0.62);
    halo.addColorStop(0, `${rarity.color}${rarity.rank >= 4 ? 'b0' : '78'}`);
    halo.addColorStop(1, `${rarity.color}00`);
    ctx.globalAlpha = 0.75 + 0.25 * pulse;
    ctx.fillStyle = halo;
    ctx.fillRect(x, y, size, size);
    ctx.globalAlpha = 1;
  }

  const pad = Math.max(2, Math.round(size * 0.1));
  const inner = Math.max(4, size - pad * 2);
  let drew = false;
  if (iconImg && typeof ctx.drawImage === 'function') {
    const ready = iconImg.complete !== false;
    const hasDims =
      (iconImg.naturalWidth === undefined || iconImg.naturalWidth > 0) &&
      (iconImg.width === undefined || iconImg.width > 0);
    if (ready && hasDims) {
      try {
        if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
        if (dim) ctx.globalAlpha = 0.55;
        ctx.drawImage(iconImg, x + pad, y + pad, inner, inner);
        ctx.globalAlpha = 1;
        drew = true;
      } catch {
        drew = false;
      }
    }
  }
  if (!drew) {
    const c = x + size / 2;
    const cy = y + size / 2;
    const r = Math.max(3, size * 0.22);
    ctx.fillStyle = 'rgba(235, 209, 141, 0.35)';
    if (typeof ctx.beginPath === 'function' && typeof ctx.moveTo === 'function' && typeof ctx.lineTo === 'function') {
      ctx.beginPath();
      ctx.moveTo(c, cy - r);
      ctx.lineTo(c + r, cy);
      ctx.lineTo(c, cy + r);
      ctx.lineTo(c - r, cy);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(c - r / 2, cy - r / 2, r, r);
    }
  }

  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  ctx.strokeStyle = THEME_COLORS.bronzeMid;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 1.5, y + 1.5, Math.max(0, size - 3), Math.max(0, size - 3));
  ctx.strokeStyle = borderColor || THEME_COLORS.bronzeLip;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 2.5, y + 2.5, Math.max(0, size - 5), Math.max(0, size - 5));
  ctx.fillStyle = 'rgba(255, 227, 148, 0.14)';
  ctx.fillRect(x + 3, y + 3, Math.max(0, size - 6), 1);
  if (rarity && rarity.rank > 0) {
    const t = size >= 56 ? 3 : 2;
    ctx.strokeStyle = rarity.color;
    ctx.lineWidth = t;
    ctx.strokeRect(x + 1 + t / 2, y + 1 + t / 2, size - 2 - t, size - 2 - t);
    if (rarity.rank >= 3) {
      const c = Math.max(4, Math.round(size * 0.14));
      ctx.fillStyle = rarity.color;
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + size, y, -1, 1], [x, y + size, 1, -1], [x + size, y + size, -1, -1]]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + c * sx, cy);
        ctx.lineTo(cx, cy + c * sy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  if (def?.plus > 0) {
    const fs = Math.max(11, Math.round(size * 0.24));
    ctx.font = `bold ${fs}px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    drawTextShadow(ctx, `+${def.plus}`, x + size - 4, y + size - 5, '#fff3a8', '#000000');
  }
  ctx.restore();
}

let touchUi = false;

/** 손가락으로 하는 중이면 화면에서 키보드 안내를 모두 거둔다. */
export function setTouchUi(on) {
  touchUi = Boolean(on);
}

/** 키보드로 할 때와 손가락으로 할 때 다른 글을 고른다. */
export function byInput(keyboard, touch) {
  return touchUi ? touch : keyboard;
}

/** 단추 이름 뒤에 단축키를 붙인다. */
export function withKey(label, key) {
  return touchUi ? label : `${label} (${key})`;
}

export function drawBevelButton(ctx, x, y, w, h, label, options = {}) {
  if (!ctx || w <= 0 || h <= 0) return;
  const {
    selected = false,
    hovered = false,
    disabled = false,
    accent = null,
    fontSize = 18,
    align = 'center',
    subLabel = null,
    subColor = THEME_COLORS.textGold,
    iconImg = null,
    showIconSlot = false,
    iconBorderColor = null,
    iconDef = null,
    labelColor = null,
    stackSub = false,
    // 단추 안의 글을 부르는 쪽이 직접 쓸 때는 바탕만 그린다
    frameOnly = false,
  } = options;

  ctx.save();

  let topCol = '#241814';
  let botCol = '#170f0c';
  let borderCol = '#8c6636';
  let innerCol = '#4a311a';
  let textCol = '#f2e4cc';

  if (disabled) {
    topCol = '#181210';
    botCol = '#100b09';
    borderCol = '#4a3a2d';
    innerCol = '#2a1f18';
    textCol = '#7a6858';
  } else if (selected || hovered) {
    topCol = accent || '#5a2228';
    botCol = '#381217';
    borderCol = '#ffe394';
    innerCol = '#b38844';
    textCol = '#fff6dc';
  } else if (accent) {
    topCol = accent;
    botCol = '#1b0f0c';
    borderCol = THEME_COLORS.bronzeLip;
    innerCol = '#5c3c1e';
  }

  ctx.fillStyle = makeVerticalGradient(ctx, x, y, h, topCol, botCol);
  ctx.fillRect(x, y, w, h);

  // Engraved metallic bevel highlight & shadow
  ctx.fillStyle = disabled ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 227, 148, 0.16)';
  ctx.fillRect(x + 2, y + 2, Math.max(0, w - 4), 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(x + 2, y + h - 3, Math.max(0, w - 4), 2);

  // Outer dark rim + bronze/gold ridge + recessed groove
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = selected || hovered ? 1.8 : 1.3;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));

  ctx.strokeStyle = innerCol;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x + 3.5, y + 3.5, Math.max(0, w - 7), Math.max(0, h - 7));

  if ((selected || hovered) && !disabled) {
    ctx.fillStyle = 'rgba(255, 212, 120, 0.11)';
    ctx.fillRect(x + 4, y + 4, Math.max(0, w - 8), Math.max(0, h - 8));
  }

  if (frameOnly) {
    ctx.restore();
    return;
  }

  ctx.font = `${selected ? 'bold ' : ''}${fontSize}px ${FONT_FAMILY}`;
  ctx.textBaseline = 'middle';

  if (stackSub) {
    // 좁은 정사각 버튼: 글자를 위, 단축키를 아래에 나눠 겹치지 않게 한다
    ctx.textAlign = 'center';
    drawTextShadow(ctx, label ?? '', x + w / 2, y + h * (subLabel ? 0.36 : 0.5), textCol);
    ctx.font = `bold 11px ${FONT_FAMILY}`;
    drawTextShadow(ctx, subLabel ?? '', x + w / 2, y + h * 0.74, subColor);
    ctx.restore();
    return;
  }

  const centerY = y + h / 2;
  const hasIcon = align === 'left' && (iconImg || showIconSlot);
  const iconSize = Math.min(36, Math.max(24, h - 8));
  if (hasIcon) {
    drawItemIconBox(ctx, iconImg, x + 8, Math.round(y + (h - iconSize) / 2), iconSize, {
      borderColor: iconBorderColor,
      def: iconDef,
      dim: disabled,
    });
  }
  if (align === 'left') {
    ctx.textAlign = 'left';
    const prefix = selected && !disabled && label ? '▶ ' : '';
    const offset = hasIcon ? iconSize + 18 : (selected && !disabled ? 12 : 14);
    drawTextShadow(ctx, `${prefix}${label ?? ''}`, x + offset, centerY, labelColor && !disabled ? labelColor : textCol);
  } else {
    ctx.textAlign = 'center';
    const prefix = selected && !disabled && label ? '▶ ' : '';
    drawTextShadow(ctx, `${prefix}${label ?? ''}`, x + w / 2, centerY, textCol);
  }

  if (subLabel !== null && subLabel !== undefined && subLabel !== '') {
    ctx.font = `bold ${Math.max(12, fontSize - 3)}px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    drawTextShadow(ctx, String(subLabel), x + w - 12, centerY, disabled ? '#7a6858' : subColor);
  }

  ctx.restore();
}

export function drawBar(
  ctx,
  x,
  y,
  w,
  h,
  ratio,
  fillColor,
  bgColor = '#100908',
  labelText = '',
) {
  if (!ctx || w <= 0 || h <= 0) return;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));

  ctx.save();
  ctx.fillStyle = bgColor === '#080e20' ? '#120a08' : bgColor;
  ctx.fillRect(x, y, w, h);

  const fillW = Math.round((w - 2) * clamped);
  if (fillW > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(x + 1, y + 1, fillW, Math.max(1, h - 2));
    // Gloss highlight along top edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(x + 1, y + 1, fillW, Math.max(1, Math.floor((h - 2) * 0.35)));
  }

  ctx.strokeStyle = '#8f6b3a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  if (labelText) {
    const fontSize = Math.max(10, Math.min(14, h - 2));
    ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, labelText, x + w / 2, y + h / 2 + 0.5, '#fff8eb');
  }
  ctx.restore();
}

export function wrapKoreanText(ctx, text, maxWidth) {
  const source = String(text ?? '');
  if (!source) return [''];
  const limit = Math.max(16, maxWidth || 200);
  const paragraphs = source.split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    let current = '';
    const tokens = para.split(/(\s+)/);
    for (const token of tokens) {
      if (!token) continue;
      const candidate = current + token;
      if (measureTextWidth(ctx, candidate) <= limit) {
        current = candidate;
        continue;
      }

      if (/^\s+$/.test(token)) {
        if (current) {
          lines.push(current.trimEnd());
          current = '';
        }
        continue;
      }

      if (current && measureTextWidth(ctx, token) <= limit) {
        lines.push(current.trimEnd());
        current = token;
        continue;
      }

      for (const ch of token) {
        const next = current + ch;
        if (current && measureTextWidth(ctx, next) > limit) {
          lines.push(current.trimEnd());
          current = ch === ' ' ? '' : ch;
        } else {
          current = next;
        }
      }
    }
    if (current) {
      lines.push(current.trimEnd());
    }
  }

  return lines.length > 0 ? lines : [''];
}

export function drawPortraitBox(
  ctx,
  portraitImg,
  x,
  y,
  size,
  label = '',
  accentColor = THEME_COLORS.goldBright,
) {
  if (!ctx || size <= 0) return;
  ctx.save();

  // Warm mahogany-obsidian bust backing
  ctx.fillStyle = makeVerticalGradient(ctx, x, y, size, '#2c1914', '#120a08');
  ctx.fillRect(x, y, size, size);

  const pad = 5;
  const innerSize = Math.max(4, size - pad * 2);

  let drewImage = false;
  if (portraitImg && typeof ctx.drawImage === 'function') {
    const ready = portraitImg.complete !== false;
    const hasDims =
      (portraitImg.naturalWidth === undefined || portraitImg.naturalWidth > 0) &&
      (portraitImg.width === undefined || portraitImg.width > 0);
    if (ready && hasDims) {
      try {
        ctx.drawImage(portraitImg, x + pad, y + pad, innerSize, innerSize);
        drewImage = true;
      } catch {
        drewImage = false;
      }
    }
  }

  if (!drewImage) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.fillStyle = 'rgba(235, 209, 141, 0.08)';
    if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
      ctx.beginPath();
      ctx.arc(cx, cy, innerSize * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillRect(x + pad + 4, y + pad + 4, innerSize - 8, innerSize - 8);
    }

    const monogram = (label && String(label).trim()[0]) || '?';
    const monoSize = Math.max(16, Math.round(size * 0.42));
    ctx.font = `bold ${monoSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, monogram, cx, cy, accentColor);
  }

  // Sculpted antique-bronze & gold bust frame
  ctx.strokeStyle = THEME_COLORS.mahoganyDeep;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);

  ctx.strokeStyle = THEME_COLORS.bronzeMid;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 2, y + 2, Math.max(0, size - 4), Math.max(0, size - 4));

  ctx.strokeStyle = accentColor || THEME_COLORS.goldBright;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 3.5, y + 3.5, Math.max(0, size - 7), Math.max(0, size - 7));

  if (size >= 72) {
    drawRubyCabochon(ctx, x + 4, y + 4, 2.4);
    drawRubyCabochon(ctx, x + size - 4, y + 4, 2.4);
    drawRubyCabochon(ctx, x + 4, y + size - 4, 2.4);
    drawRubyCabochon(ctx, x + size - 4, y + size - 4, 2.4);
  }

  ctx.restore();
}
