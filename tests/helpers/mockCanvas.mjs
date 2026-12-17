import { setSurfaceFactory, resetSurfaceFactory } from '../../src/gfx/surface.mjs';

function assertFiniteArgs(methodName, args) {
  for (let i = 0; i < args.length; i += 1) {
    const val = args[i];
    if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) {
      throw new Error(
        `MockCanvas2D.${methodName}: invalid numeric argument at index ${i}: ${String(val)}`
      );
    }
  }
}

export function createMockCanvas(width = 1280, height = 720) {
  const listeners = new Map();

  const canvas = {
    width,
    height,
    style: {},
    clientWidth: width,
    clientHeight: height,
    _ctx: null,
    get drawCalls() {
      return this._ctx ? this._ctx.drawCalls : 0;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent(evt) {
      const set = listeners.get(evt?.type);
      if (!set) return true;
      for (const fn of set) fn(evt);
      return true;
    },
    getBoundingClientRect() {
      return {
        left: 0,
        top: 0,
        right: canvas.width,
        bottom: canvas.height,
        width: canvas.width,
        height: canvas.height,
        x: 0,
        y: 0,
      };
    },
    getContext(kind = '2d') {
      if (kind !== '2d') return null;
      if (canvas._ctx) return canvas._ctx;

      const ctx = {
        canvas,
        drawCalls: 0,
        fillStyle: '#000000',
        strokeStyle: '#000000',
        globalAlpha: 1,
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'top',
        imageSmoothingEnabled: false,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        lineCap: 'butt',
        lineJoin: 'miter',

        fillRect(x, y, w, h) {
          assertFiniteArgs('fillRect', [x, y, w, h]);
          ctx.drawCalls += 1;
        },
        strokeRect(x, y, w, h) {
          assertFiniteArgs('strokeRect', [x, y, w, h]);
          ctx.drawCalls += 1;
        },
        clearRect(x, y, w, h) {
          assertFiniteArgs('clearRect', [x, y, w, h]);
          ctx.drawCalls += 1;
        },
        fillText(text, x, y, maxWidth) {
          assertFiniteArgs('fillText', maxWidth !== undefined ? [x, y, maxWidth] : [x, y]);
          ctx.drawCalls += 1;
        },
        strokeText(text, x, y, maxWidth) {
          assertFiniteArgs('strokeText', maxWidth !== undefined ? [x, y, maxWidth] : [x, y]);
          ctx.drawCalls += 1;
        },
        measureText(text) {
          const str = String(text ?? '');
          return { width: str.length * 8 };
        },
        drawImage(img, ...coords) {
          if (coords.length === 2) {
            assertFiniteArgs('drawImage', coords);
          } else if (coords.length === 4) {
            assertFiniteArgs('drawImage', coords);
          } else if (coords.length === 8) {
            assertFiniteArgs('drawImage', coords);
          } else {
            assertFiniteArgs('drawImage', [coords[0], coords[1]]);
          }
          ctx.drawCalls += 1;
        },
        beginPath() {},
        closePath() {},
        moveTo(x, y) {
          assertFiniteArgs('moveTo', [x, y]);
        },
        lineTo(x, y) {
          assertFiniteArgs('lineTo', [x, y]);
        },
        arc(x, y, radius, startAngle, endAngle) {
          assertFiniteArgs('arc', [x, y, radius, startAngle, endAngle]);
        },
        quadraticCurveTo(cpx, cpy, x, y) {
          assertFiniteArgs('quadraticCurveTo', [cpx, cpy, x, y]);
        },
        rect(x, y, w, h) {
          assertFiniteArgs('rect', [x, y, w, h]);
        },
        roundRect(x, y, w, h) {
          assertFiniteArgs('roundRect', [x, y, w, h]);
        },
        ellipse(x, y, rx, ry, rot, startAngle, endAngle) {
          assertFiniteArgs('ellipse', [x, y, rx, ry, rot, startAngle, endAngle]);
        },
        fill() {
          ctx.drawCalls += 1;
        },
        stroke() {
          ctx.drawCalls += 1;
        },
        clip() {},
        save() {},
        restore() {},
        translate(x, y) {
          assertFiniteArgs('translate', [x, y]);
        },
        scale(x, y) {
          assertFiniteArgs('scale', [x, y]);
        },
        rotate(angle) {
          assertFiniteArgs('rotate', [angle]);
        },
        setLineDash() {},
        createLinearGradient(x0, y0, x1, y1) {
          assertFiniteArgs('createLinearGradient', [x0, y0, x1, y1]);
          return { addColorStop() {} };
        },
        createRadialGradient(x0, y0, r0, x1, y1, r1) {
          assertFiniteArgs('createRadialGradient', [x0, y0, r0, x1, y1, r1]);
          return { addColorStop() {} };
        },
        createPattern() {
          return {};
        },
        createImageData(w, h) {
          assertFiniteArgs('createImageData', [w, h]);
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        },
      };

      canvas._ctx = ctx;
      return ctx;
    },
  };

  return canvas;
}

export function installMockSurfaces() {
  setSurfaceFactory((w, h) => createMockCanvas(w, h));
}

export function uninstallMockSurfaces() {
  resetSurfaceFactory();
}
