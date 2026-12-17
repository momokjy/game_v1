import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  PIXEL_SCALE,
  SCENES,
} from '../src/core/constants.mjs';
import { InputManager } from '../src/core/input.mjs';
import { createInitialGameState } from '../src/core/contracts.mjs';
import { getStarterParty } from '../src/data/heroes.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { WorldEngine } from '../src/world/worldEngine.mjs';
import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { BattleUI } from '../src/ui/battleUI.mjs';

const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(__filename), '..');

test('InputManager handles touch events and virtual stick + A/B/Sprint/Map controls', () => {
  const listeners = new Map();
  const mockCanvas = {
    addEventListener(evt, fn) { listeners.set(`canvas:${evt}`, fn); },
    removeEventListener(evt) { listeners.delete(`canvas:${evt}`); },
    getBoundingClientRect() { return { left: 100, top: 50, width: 640, height: 360 }; },
  };
  const mockWin = {
    addEventListener(evt, fn) { listeners.set(`win:${evt}`, fn); },
    removeEventListener(evt) { listeners.delete(`win:${evt}`); },
  };

  let gestureCount = 0;
  const input = new InputManager(mockCanvas);
  input.setGestureCallback(() => { gestureCount += 1; });
  input.attach(mockWin);

  assert.ok(listeners.has('canvas:touchstart'));
  assert.ok(listeners.has('canvas:touchmove'));
  assert.ok(listeners.has('canvas:touchend'));

  // Simulate center canvas touch
  let prevented = false;
  listeners.get('canvas:touchstart')({
    preventDefault() { prevented = true; },
    changedTouches: [{ identifier: 7, clientX: 420, clientY: 230 }],
    touches: [{ identifier: 7, clientX: 420, clientY: 230 }],
  });
  assert.equal(prevented, true);
  assert.equal(gestureCount, 1);
  assert.equal(input.mouse.isTouch, true);
  assert.equal(input.mouse.down, true);
  assert.equal(input.mouse.justClicked, true);
  assert.equal(Math.round(input.mouse.x), 640);
  assert.equal(Math.round(input.mouse.y), 360);

  listeners.get('canvas:touchend')({
    preventDefault() {},
    touches: [],
  });
  assert.equal(input.mouse.down, false);
  input.endFrame();

  // Virtual stick continuous move + menu direction repeat + sprint toggle + A/B
  input.setVirtualStick(0.85, -0.1);
  const vec = input.getMoveVector();
  assert.ok(vec.dx > 0.8 && vec.dy < 0);
  assert.equal(input.getDirPressed(), 'right');
  assert.equal(input.getDirPressed(), null);

  input.updateVirtualControls(0.35);
  assert.equal(input.getDirPressed(), 'right');

  input.setVirtualSprint(true);
  assert.equal(input.isSprintHeld(), true);
  input.tapConfirm();
  assert.equal(input.isConfirmPressed(), true);
  input.tapCancel();
  assert.equal(input.isCancelPressed(), true);
  input.tapMap();
  assert.equal(input.wasPressed('KeyM'), true);

  // Drives WorldEngine hero movement cleanly
  const state = createInitialGameState(getStarterParty());
  const world = new WorldEngine();
  world.initMap(state, 'elmheart_town', 'default');
  const startX = state.world.x;
  world.update(0.1, input, state, {});
  assert.ok(state.world.x > startX, 'Virtual thumbstick should move hero cleanly across the field');

  input.setVirtualStick(0, 0);
  input.detach(mockWin);
});

test('BattleUI requires safe two-tap preview -> confirm when using touch on grid', () => {
  const gs = createInitialGameState(getStarterParty());
  const eng = new BattleEngine(gs, 'grp_road_slimes', { mode: 'preemptive', instant: true, rng: createRNG(5) });
  const ui = new BattleUI();
  const kaien = eng.activeUnit;
  const startCol = kaien.col;
  const startRow = kaien.row;

  eng.beginMoveSelect();
  const dest = eng.reachableTiles.find((t) => t.col !== startCol || t.row !== startRow);
  assert.ok(dest);

  const tapX = (BATTLE_ORIGIN_X + (dest.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE;
  const tapY = (BATTLE_ORIGIN_Y + (dest.row + 0.5) * BATTLE_CELL_H) * PIXEL_SCALE;

  const touchInput = new InputManager(null);
  touchInput.simulateClick(tapX, tapY);
  touchInput.mouse.isTouch = true;

  // First touch: preview destination tile without moving immediately
  ui.update(1 / 60, touchInput, eng, {});
  assert.equal(eng.phase, 'MOVE_SELECT');
  assert.equal(kaien.col, startCol);
  assert.equal(ui.cursorCol, dest.col);
  assert.equal(ui.cursorRow, dest.row);
  assert.ok(eng.previewMovePath.length > 0);
  touchInput.endFrame();

  // Second touch on same tile: confirms move
  touchInput.simulateClick(tapX, tapY);
  touchInput.mouse.isTouch = true;
  ui.update(1 / 60, touchInput, eng, {});
  assert.equal(kaien.col, dest.col);
  assert.equal(kaien.row, dest.row);
  assert.equal(eng.phase, 'PLAYER_COMMAND');
});

test('index.html exposes mobile viewport, touch gamepad DOM controls, and responsive CSS', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  for (const token of [
    'viewport-fit=cover',
    'user-scalable=no',
    'id="mobile-deck"',
    'id="vpad-stick"',
    'id="vpad-knob"',
    'id="btn-confirm"',
    'id="btn-cancel"',
    'id="btn-sprint"',
    'id="btn-map"',
    'id="btn-pad-toggle"',
    'id="btn-fullscreen"',
    'touch-action: none',
  ]) {
    assert.ok(html.includes(token), `index.html missing required mobile feature: ${token}`);
  }
});
