let customSurfaceFactory = null;
let surfaceEpoch = 1;

/**
 * Returns finite number or fallback (prevents NaN/Infinity in canvas draw calls).
 */
export function safeNum(val, fallback = 0) {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

/**
 * Returns rounded finite integer or fallback.
 */
export function safeInt(val, fallback = 0) {
  return typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
}

function createNoopContext(width, height) {
  const noop = () => {};
  const grad = () => ({ addColorStop: noop });
  return {
    canvas: { width, height },
    fillStyle: '#000000',
    strokeStyle: '#000000',
    globalAlpha: 1,
    lineWidth: 1,
    font: '10px monospace',
    textAlign: 'left',
    textBaseline: 'top',
    imageSmoothingEnabled: false,
    fillRect: noop,
    clearRect: noop,
    strokeRect: noop,
    drawImage: noop,
    fillText: noop,
    strokeText: noop,
    measureText: (t) => ({ width: String(t || '').length * 6 }),
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    createLinearGradient: grad,
    createRadialGradient: grad,
  };
}

/**
 * Registers a custom offscreen surface factory (used by headless Node tests).
 */
export function setSurfaceFactory(fn) {
  customSurfaceFactory = typeof fn === 'function' ? fn : null;
  surfaceEpoch += 1;
}

/**
 * Restores default browser document.createElement('canvas') behavior.
 */
export function resetSurfaceFactory() {
  customSurfaceFactory = null;
  surfaceEpoch += 1;
}

/**
 * Returns current surface factory epoch so sprite/tile caches can auto-invalidate.
 */
export function getSurfaceEpoch() {
  return surfaceEpoch;
}

/**
 * Creates a crisp 2D pixel surface with imageSmoothingEnabled = false.
 */
export function createSurface(width, height) {
  const w = Math.max(1, safeInt(width, 32));
  const h = Math.max(1, safeInt(height, 32));

  let surface = null;
  if (customSurfaceFactory) {
    surface = customSurfaceFactory(w, h);
    if (surface && typeof surface === 'object') {
      if (surface.width === undefined) surface.width = w;
      if (surface.height === undefined) surface.height = h;
    }
  } else if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    surface = canvas;
  } else {
    const ctx = createNoopContext(w, h);
    surface = {
      width: w,
      height: h,
      getContext() {
        return ctx;
      },
    };
  }

  if (surface && typeof surface.getContext === 'function') {
    const ctx = surface.getContext('2d');
    if (ctx && 'imageSmoothingEnabled' in ctx) {
      ctx.imageSmoothingEnabled = false;
    }
  }
  return surface;
}

/**
 * Safe ImageData / RGBA buffer creator that works in browser and headless Node.
 */
export function createColorImageData(widthOrCtx, heightOrW, rgbaOrH = [0, 0, 0, 0]) {
  let ctx = null;
  let w = 1;
  let h = 1;
  let rgba = [0, 0, 0, 0];

  if (typeof widthOrCtx === 'object' && widthOrCtx !== null && typeof widthOrCtx.createImageData === 'function') {
    ctx = widthOrCtx;
    w = Math.max(1, safeInt(heightOrW, 1));
    h = Math.max(1, safeInt(rgbaOrH, 1));
  } else {
    w = Math.max(1, safeInt(widthOrCtx, 1));
    h = Math.max(1, safeInt(heightOrW, 1));
    if (Array.isArray(rgbaOrH)) {
      rgba = rgbaOrH;
    }
  }

  if (ctx) {
    return ctx.createImageData(w, h);
  }
  if (typeof ImageData !== 'undefined') {
    const img = new ImageData(w, h);
    if (rgba[0] || rgba[1] || rgba[2] || rgba[3]) {
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = rgba[0];
        img.data[i + 1] = rgba[1];
        img.data[i + 2] = rgba[2];
        img.data[i + 3] = rgba[3];
      }
    }
    return img;
  }
  const data = new Uint8ClampedArray(w * h * 4);
  if (rgba[0] || rgba[1] || rgba[2] || rgba[3]) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = rgba[0];
      data[i + 1] = rgba[1];
      data[i + 2] = rgba[2];
      data[i + 3] = rgba[3];
    }
  }
  return { width: w, height: h, data };
}

/**
 * Plots a single crisp 1x1 pixel via fillRect (no ImageData dependency).
 */
export function px(ctx, x, y, color) {
  if (!ctx || !color) return;
  const rx = safeInt(x, NaN);
  const ry = safeInt(y, NaN);
  if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, 1, 1);
}

/**
 * Draws a crisp filled rectangle via fillRect.
 */
export function rect(ctx, x, y, w, h, color) {
  if (!ctx || !color) return;
  const rx = safeInt(x, NaN);
  const ry = safeInt(y, NaN);
  const rw = safeInt(w, 0);
  const rh = safeInt(h, 0);
  if (!Number.isFinite(rx) || !Number.isFinite(ry) || rw <= 0 || rh <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, rw, rh);
}

/**
 * Draws a horizontal pixel span of length `len`.
 */
export function hline(ctx, x, y, len, color) {
  rect(ctx, x, y, len, 1, color);
}

/**
 * Draws a vertical pixel span of length `len`.
 */
export function vline(ctx, x, y, len, color) {
  rect(ctx, x, y, 1, len, color);
}

/**
 * Draws a 1px crisp rectangular outline.
 */
export function outlineRect(ctx, x, y, w, h, color) {
  if (!ctx || !color || w <= 0 || h <= 0) return;
  hline(ctx, x, y, w, color);
  hline(ctx, x, y + h - 1, w, color);
  vline(ctx, x, y, h, color);
  vline(ctx, x + w - 1, y, h, color);
}

/**
 * Draws a crisp pixelated filled ellipse using horizontal fillRect scanlines.
 */
export function ellipseFill(ctx, cx, cy, rx, ry, color) {
  if (!ctx || !color) return;
  const x0 = safeNum(cx, NaN);
  const y0 = safeNum(cy, NaN);
  const arx = Math.max(0.5, safeNum(rx, 1));
  const ary = Math.max(0.5, safeNum(ry, 1));
  if (!Number.isFinite(x0) || !Number.isFinite(y0)) return;

  ctx.fillStyle = color;
  const minY = Math.floor(y0 - ary);
  const maxY = Math.ceil(y0 + ary);
  for (let y = minY; y <= maxY; y += 1) {
    const dy = (y + 0.5 - y0) / ary;
    const inside = 1 - dy * dy;
    if (inside < 0) continue;
    const span = Math.floor(arx * Math.sqrt(inside));
    const sx = Math.round(x0 - span);
    const width = Math.max(1, span * 2 + 1);
    ctx.fillRect(sx, y, width, 1);
  }
}

/**
 * Draws a crisp pixelated filled circle using horizontal fillRect scanlines.
 */
export function circleFill(ctx, cx, cy, r, color) {
  ellipseFill(ctx, cx, cy, r, r, color);
}

/**
 * Renders an ASCII/character pixel matrix using horizontal run-length fillRect batching.
 */
export function drawPixelGrid(ctx, ox, oy, rows, colorMap, scale = 1) {
  if (!ctx || !Array.isArray(rows) || !colorMap) return;
  const bx = safeInt(ox, 0);
  const by = safeInt(oy, 0);
  const s = Math.max(1, safeInt(scale, 1));

  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    if (!row) continue;
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const color = colorMap[ch];
      if (!color || ch === '.' || ch === ' ') {
        x += 1;
        continue;
      }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) {
        run += 1;
      }
      ctx.fillStyle = color;
      ctx.fillRect(bx + x * s, by + y * s, run * s, s);
      x += run;
    }
  }
}
