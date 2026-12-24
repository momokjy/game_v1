import { DISPLAY_WIDTH, DISPLAY_HEIGHT, PIXEL_SCALE } from './constants.mjs';

const BLOCKED_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  ' ',
]);

export class InputManager {
  constructor(canvas = null) {
    this.canvas = canvas;
    this.displayWidth = DISPLAY_WIDTH;
    this.displayHeight = DISPLAY_HEIGHT;
    this.uiOffsetX = 0;
    this.heldKeys = new Set();
    this.justPressedKeys = new Set();
    this.mouse = {
      x: 0,
      y: 0,
      virtualX: 0,
      virtualY: 0,
      inside: false,
      down: false,
      justClicked: false,
      justRightClicked: false,
      isTouch: false,
      wheel: 0,
    };
    this.virtualPad = {
      dx: 0,
      dy: 0,
      heldDir: null,
      repeatTimer: 0,
      dirQueued: null,
      sprint: false,
    };
    this._activeTouchId = null;
    this._boundKeyDown = (e) => this._onKeyDown(e);
    this._boundKeyUp = (e) => this._onKeyUp(e);
    this._boundBlur = () => this.clearAll();
    this._boundMouseMove = (e) => this._onMouseMove(e);
    this._boundMouseDown = (e) => this._onMouseDown(e);
    this._boundMouseUp = () => {
      this.mouse.down = false;
    };
    this._boundTouchStart = (e) => this._onTouchStart(e);
    this._boundTouchMove = (e) => this._onTouchMove(e);
    this._boundTouchEnd = (e) => this._onTouchEnd(e);
    this._boundWheel = (e) => {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      const dy = Number.isFinite(e.deltaY) ? e.deltaY : 0;
      if (dy !== 0) this.mouse.wheel += dy > 0 ? 1 : -1;
    };
    this._boundContextMenu = (e) => {
      e.preventDefault();
      this.mouse.justRightClicked = true;
    };
    this._attached = false;
    this._onFirstGesture = null;
    // HTML 창(저장 백업)이 떠 있는 동안에는 키를 게임에 넘기지 않는다. 창 안의 단추가 Enter·Space를 받아야 한다
    this._suspended = false;
  }

  setSuspended(on) {
    const next = Boolean(on);
    if (next === this._suspended) return;
    this._suspended = next;
    // 창을 여닫을 때 누르고 있던 키가 게임에 남지 않게 비운다
    this.clearAll();
  }

  isSuspended() {
    return this._suspended;
  }

  attach(targetWindow = typeof window !== 'undefined' ? window : null) {
    if (this._attached || !targetWindow) return;
    this._attached = true;
    targetWindow.addEventListener('keydown', this._boundKeyDown);
    targetWindow.addEventListener('keyup', this._boundKeyUp);
    targetWindow.addEventListener('blur', this._boundBlur);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this._boundMouseMove);
      this.canvas.addEventListener('mousedown', this._boundMouseDown);
      this.canvas.addEventListener('touchstart', this._boundTouchStart, { passive: false });
      this.canvas.addEventListener('touchmove', this._boundTouchMove, { passive: false });
      this.canvas.addEventListener('touchend', this._boundTouchEnd, { passive: false });
      this.canvas.addEventListener('touchcancel', this._boundTouchEnd, { passive: false });
      this.canvas.addEventListener('contextmenu', this._boundContextMenu);
      this.canvas.addEventListener('wheel', this._boundWheel, { passive: false });
      targetWindow.addEventListener('mouseup', this._boundMouseUp);
    }
  }

  detach(targetWindow = typeof window !== 'undefined' ? window : null) {
    if (!this._attached || !targetWindow) return;
    this._attached = false;
    targetWindow.removeEventListener('keydown', this._boundKeyDown);
    targetWindow.removeEventListener('keyup', this._boundKeyUp);
    targetWindow.removeEventListener('blur', this._boundBlur);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this._boundMouseMove);
      this.canvas.removeEventListener('mousedown', this._boundMouseDown);
      this.canvas.removeEventListener('touchstart', this._boundTouchStart);
      this.canvas.removeEventListener('touchmove', this._boundTouchMove);
      this.canvas.removeEventListener('touchend', this._boundTouchEnd);
      this.canvas.removeEventListener('touchcancel', this._boundTouchEnd);
      this.canvas.removeEventListener('contextmenu', this._boundContextMenu);
      this.canvas.removeEventListener('wheel', this._boundWheel);
      targetWindow.removeEventListener('mouseup', this._boundMouseUp);
    }
  }

  setGestureCallback(fn) {
    this._onFirstGesture = fn;
  }

  _notifyGesture() {
    if (this._onFirstGesture) {
      this._onFirstGesture();
    }
  }

  _onKeyDown(e) {
    if (this._suspended) return;
    if (BLOCKED_KEYS.has(e.code) || BLOCKED_KEYS.has(e.key)) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
    }
    this._notifyGesture();
    const code = e.code || e.key;
    if (!this.heldKeys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.heldKeys.add(code);
  }

  _onKeyUp(e) {
    if (this._suspended) return;
    const code = e.code || e.key;
    this.heldKeys.delete(code);
  }

  setViewportMetrics(displayWidth = DISPLAY_WIDTH, displayHeight = DISPLAY_HEIGHT, uiOffsetX = 0) {
    this.displayWidth = Number.isFinite(displayWidth) && displayWidth > 0 ? displayWidth : DISPLAY_WIDTH;
    this.displayHeight = Number.isFinite(displayHeight) && displayHeight > 0 ? displayHeight : DISPLAY_HEIGHT;
    this.uiOffsetX = Number.isFinite(uiOffsetX) ? uiOffsetX : 0;
  }

  _mapClientToCanvas(clientX, clientY) {
    if (!this.canvas || typeof this.canvas.getBoundingClientRect !== 'function') {
      return { x: clientX, y: clientY };
    }
    const rect = this.canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: clientX, y: clientY };
    }
    const rawX = ((clientX - rect.left) / rect.width) * this.displayWidth;
    const rawY = ((clientY - rect.top) / rect.height) * this.displayHeight;
    const x = rawX - this.uiOffsetX;
    const minX = -this.uiOffsetX;
    const maxX = this.displayWidth - this.uiOffsetX;
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(0, Math.min(this.displayHeight, rawY)),
    };
  }

  _onMouseMove(e) {
    const pos = this._mapClientToCanvas(e.clientX, e.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.virtualX = pos.x / PIXEL_SCALE;
    this.mouse.virtualY = pos.y / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.isTouch = false;
  }

  _onMouseDown(e) {
    this._notifyGesture();
    this._onMouseMove(e);
    this.mouse.isTouch = false;
    if (e.button === 2) {
      this.mouse.justRightClicked = true;
    } else {
      this.mouse.down = true;
      this.mouse.justClicked = true;
    }
  }

  _findTouchById(touchList, id) {
    if (!touchList) return null;
    for (let i = 0; i < touchList.length; i += 1) {
      if (touchList[i].identifier === id) return touchList[i];
    }
    return null;
  }

  _onTouchStart(e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    this._notifyGesture();
    const touch = e.changedTouches?.[0] || e.touches?.[0];
    if (!touch) return;
    this._activeTouchId = touch.identifier ?? 0;
    const pos = this._mapClientToCanvas(touch.clientX, touch.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.virtualX = pos.x / PIXEL_SCALE;
    this.mouse.virtualY = pos.y / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.down = true;
    this.mouse.isTouch = true;
    this.mouse.justClicked = true;
  }

  _onTouchMove(e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    const touch = this._findTouchById(e.touches, this._activeTouchId) || e.changedTouches?.[0] || e.touches?.[0];
    if (!touch) return;
    const pos = this._mapClientToCanvas(touch.clientX, touch.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.virtualX = pos.x / PIXEL_SCALE;
    this.mouse.virtualY = pos.y / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.isTouch = true;
  }

  _onTouchEnd(e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    const stillHeld = this._findTouchById(e.touches, this._activeTouchId);
    if (!stillHeld) {
      this._activeTouchId = null;
      this.mouse.down = false;
    }
  }

  setVirtualStick(dx, dy) {
    let nx = Number.isFinite(dx) ? dx : 0;
    let ny = Number.isFinite(dy) ? dy : 0;
    const mag = Math.hypot(nx, ny);
    if (mag > 1) {
      nx /= mag;
      ny /= mag;
    }
    if (mag < 0.14) {
      this.virtualPad.dx = 0;
      this.virtualPad.dy = 0;
    } else {
      this.virtualPad.dx = nx;
      this.virtualPad.dy = ny;
    }

    let dir = null;
    if (mag >= 0.36) {
      dir = Math.abs(nx) >= Math.abs(ny)
        ? (nx < 0 ? 'left' : 'right')
        : (ny < 0 ? 'up' : 'down');
    }

    if (dir !== this.virtualPad.heldDir) {
      this.virtualPad.heldDir = dir;
      this.virtualPad.repeatTimer = 0.28;
      if (dir) {
        this.virtualPad.dirQueued = dir;
      }
    }
  }

  updateVirtualControls(dt) {
    if (!this.virtualPad.heldDir) return;
    this.virtualPad.repeatTimer -= dt || 0;
    if (this.virtualPad.repeatTimer <= 0) {
      this.virtualPad.repeatTimer = 0.15;
      this.virtualPad.dirQueued = this.virtualPad.heldDir;
    }
  }

  setVirtualSprint(active) {
    this.virtualPad.sprint = Boolean(active);
  }

  tapConfirm() {
    this._notifyGesture();
    this.tapKey('KeyZ');
  }

  tapCancel() {
    this._notifyGesture();
    this.tapKey('KeyX');
  }

  tapMap() {
    this._notifyGesture();
    this.tapKey('KeyM');
  }

  // Programmatic helpers for tests and browser automation
  pressKey(code) {
    if (!this.heldKeys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.heldKeys.add(code);
  }

  releaseKey(code) {
    this.heldKeys.delete(code);
  }

  tapKey(code) {
    if (this._suspended) return;
    this.justPressedKeys.add(code);
  }

  simulateClick(displayX, displayY) {
    this.mouse.x = displayX;
    this.mouse.y = displayY;
    this.mouse.virtualX = displayX / PIXEL_SCALE;
    this.mouse.virtualY = displayY / PIXEL_SCALE;
    this.mouse.inside = true;
    this.mouse.justClicked = true;
  }

  isHeld(code) {
    return this.heldKeys.has(code);
  }

  wasPressed(code) {
    return this.justPressedKeys.has(code);
  }

  wasAnyPressed(codes) {
    for (const c of codes) {
      if (this.justPressedKeys.has(c)) return true;
    }
    return false;
  }

  isConfirmPressed() {
    return this.wasAnyPressed(['KeyZ', 'Enter', 'Space']);
  }

  isCancelPressed() {
    return this.wasAnyPressed(['KeyX', 'Escape', 'Backspace']);
  }

  isSprintHeld() {
    return this.isHeld('ShiftLeft') || this.isHeld('ShiftRight') || this.virtualPad.sprint;
  }

  getMoveVector() {
    let dx = 0;
    let dy = 0;
    if (this.isHeld('ArrowLeft') || this.isHeld('KeyA')) dx -= 1;
    if (this.isHeld('ArrowRight') || this.isHeld('KeyD')) dx += 1;
    if (this.isHeld('ArrowUp') || this.isHeld('KeyW')) dy -= 1;
    if (this.isHeld('ArrowDown') || this.isHeld('KeyS')) dy += 1;
    dx += this.virtualPad.dx;
    dy += this.virtualPad.dy;
    return { dx, dy };
  }

  getDirPressed() {
    if (this.wasAnyPressed(['ArrowUp', 'KeyW'])) return 'up';
    if (this.wasAnyPressed(['ArrowDown', 'KeyS'])) return 'down';
    if (this.wasAnyPressed(['ArrowLeft', 'KeyA'])) return 'left';
    if (this.wasAnyPressed(['ArrowRight', 'KeyD'])) return 'right';
    if (this.virtualPad.dirQueued) {
      const d = this.virtualPad.dirQueued;
      this.virtualPad.dirQueued = null;
      return d;
    }
    return null;
  }

  endFrame() {
    this.justPressedKeys.clear();
    this.mouse.justClicked = false;
    this.mouse.justRightClicked = false;
    this.mouse.wheel = 0;
    this.virtualPad.dirQueued = null;
  }

  clearAll() {
    this.heldKeys.clear();
    this.justPressedKeys.clear();
    this.mouse.down = false;
    this.mouse.justClicked = false;
    this.mouse.justRightClicked = false;
    this.mouse.wheel = 0;
    this.virtualPad.dx = 0;
    this.virtualPad.dy = 0;
    this.virtualPad.heldDir = null;
    this.virtualPad.dirQueued = null;
    this.virtualPad.sprint = false;
    this._activeTouchId = null;
  }
}
