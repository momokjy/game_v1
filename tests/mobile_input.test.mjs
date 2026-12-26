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
import { GameApp } from '../src/main.mjs';
import { MobileOverlayController } from '../src/ui/mobileOverlay.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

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
    'id="btn-screen-mode"',
    'id="btn-fullscreen"',
    'id="btn-install-app"',
    'id="pwa-install-banner"',
    'id="btn-pwa-banner-action"',
    'id="btn-pwa-banner-close"',
    'id="ios-fs-modal"',
    'manifest.webmanifest',
    './sw.js',
    'beforeinstallprompt',
    'touch-action: none',
  ]) {
    assert.ok(html.includes(token), `index.html missing required mobile feature: ${token}`);
  }

  const manifestPath = path.join(ROOT_DIR, 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), 'manifest.webmanifest must exist for iOS/Android Home Screen fullscreen');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'fullscreen');
  assert.ok(manifest.icons.some((ic) => ic.sizes === '192x192'));
  assert.ok(manifest.icons.some((ic) => ic.sizes === '512x512'));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'pwa_icon.png')), 'assets/pwa_icon.png must exist');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'pwa_icon_512.png')), 'assets/pwa_icon_512.png must exist');

  const swPath = path.join(ROOT_DIR, 'sw.js');
  assert.ok(fs.existsSync(swPath), 'sw.js service worker must exist for PWA install & offline cache');
  const swSrc = fs.readFileSync(swPath, 'utf8');
  for (const cached of ['./index.html', './manifest.webmanifest', './dist/assets.bundle.js', './dist/game.bundle.js', './dist/fonts.bundle.js']) {
    assert.ok(swSrc.includes(cached), `sw.js should precache ${cached}`);
  }
});

test('Dynamic full-bleed widescreen & zoom modes render cleanly and align touch coordinates on iOS Safari aspect ratios', () => {
  installMockSurfaces();
  try {
    const canvas = createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    // Simulate iPhone Safari landscape viewport with toolbar visible (852 x 283)
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 852, height: 283 });

    const app = new GameApp(canvas);
    app.input.attach({
      addEventListener() {},
      removeEventListener() {},
    });

    const wideLayout = app.syncViewportLayout('wide', 852, 283);
    assert.ok(wideLayout.displayWidth > DISPLAY_WIDTH, 'Wide mode expands displayWidth beyond 1280 to eliminate black sidebars');
    assert.equal(wideLayout.displayHeight, DISPLAY_HEIGHT);
    assert.ok(wideLayout.uiOffsetX > 0);
    assert.ok(wideLayout.fieldViewWidth > 640 && wideLayout.fieldViewWidth <= 864);
    assert.ok(wideLayout.fieldViewHeight < 360, 'Wide mode on ultra-short Safari viewport zooms in characters vertically');

    // Touching exact center of 852x283 screen maps to canonical (640, 360) UI center
    canvas.dispatchEvent({
      type: 'touchstart',
      preventDefault() {},
      changedTouches: [{ identifier: 1, clientX: 426, clientY: 141.5 }],
      touches: [{ identifier: 1, clientX: 426, clientY: 141.5 }],
    });
    assert.equal(Math.round(app.input.mouse.x), 640);
    assert.equal(Math.round(app.input.mouse.y), 360);

    // Render across Title, Field, Dialogue, Menu, Battle, Ending without NaN or coordinate errors
    app.render(); // TITLE
    app.startNewGame({ skipIntro: true });
    app.render(); // FIELD widescreen

    const zoomLayout = app.syncViewportLayout('zoom', 852, 283);
    assert.ok(zoomLayout.fieldViewHeight < wideLayout.fieldViewHeight, 'Zoom mode zooms field characters even closer');
    app.render(); // FIELD zoomed

    app.startDialogue('dlg_intro');
    app.render(); // DIALOGUE over widescreen field

    app.gameState.scene = SCENES.MENU;
    app.render(); // PAUSE MENU centered over widescreen field

    app.startBattle('grp_road_slimes', 'normal', {});
    app.render(); // BATTLE with extended widescreen arena wings

    app.gameState.scene = SCENES.ENDING;
    app.render(); // ENDING with widescreen wings

    const fitLayout = app.syncViewportLayout('fit', 852, 283);
    assert.equal(fitLayout.displayWidth, DISPLAY_WIDTH);
    assert.equal(fitLayout.uiOffsetX, 0);
    assert.equal(fitLayout.fieldViewWidth, 640);
    assert.equal(fitLayout.fieldViewHeight, 360);
  } finally {
    uninstallMockSurfaces();
  }
});

test('MobileOverlayController handles Android auto-fullscreen/install prompt and iOS guide banner cleanly', async () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;

  const makeEl = (id) => {
    const handlers = new Map();
    const classes = new Set();
    return {
      id,
      hidden: false,
      textContent: '',
      style: {},
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        toggle(c, force) {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c);
            else classes.add(c);
          } else if (force) classes.add(c);
          else classes.delete(c);
        },
        contains(c) { return classes.has(c); },
      },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 360 }; },
      addEventListener(type, fn) {
        if (!handlers.has(type)) handlers.set(type, new Set());
        handlers.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        handlers.get(type)?.delete(fn);
      },
      dispatch(type, evt = { preventDefault() {} }) {
        for (const fn of handlers.get(type) || []) fn(evt);
      },
    };
  };

  try {
    const storageMap = new Map();
    const ids = new Map([
      'app-shell',
      'game-canvas',
      'vpad-stick',
      'vpad-knob',
      'btn-confirm',
      'btn-cancel',
      'btn-confirm-sub',
      'btn-cancel-sub',
      'btn-sprint',
      'btn-map',
      'btn-pad-toggle',
      'btn-legend-pad',
      'btn-screen-mode',
      'btn-legend-screen',
      'btn-fullscreen',
      'btn-install-app',
      'pwa-install-banner',
      'pwa-banner-text',
      'btn-pwa-banner-action',
      'btn-pwa-banner-close',
      'ios-fs-modal',
      'btn-ios-fs-close',
    ].map((k) => [k, makeEl(k)]));
    ids.get('ios-fs-modal').hidden = true;
    ids.get('pwa-install-banner').hidden = true;
    ids.get('btn-install-app').hidden = true;
    ids.set('mobile-deck', makeEl('mobile-deck'));

    const docListeners = new Map();
    let reqFsCount = 0;
    const rootEl = {
      style: { setProperty() {} },
      requestFullscreen: async () => { reqFsCount += 1; },
    };
    globalThis.document = {
      body: makeEl('body'),
      documentElement: rootEl,
      fullscreenEnabled: true,
      fullscreenElement: null,
      getElementById: (id) => ids.get(id) || null,
      addEventListener(type, fn) {
        if (!docListeners.has(type)) docListeners.set(type, new Set());
        docListeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        docListeners.get(type)?.delete(fn);
      },
    };

    const winListeners = new Map();
    globalThis.window = {
      innerWidth: 852,
      innerHeight: 360,
      navigator: {
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0 Mobile Safari/537.36',
        standalone: false,
      },
      matchMedia: (q) => ({ matches: q.includes('coarse') }),
      getComputedStyle: () => ({ display: 'flex' }),
      localStorage: {
        getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
        setItem: (k, v) => storageMap.set(k, String(v)),
      },
      addEventListener(type, fn) {
        if (!winListeners.has(type)) winListeners.set(type, new Set());
        winListeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        winListeners.get(type)?.delete(fn);
      },
    };

    // 1. Android Chrome: deferred install prompt + first tap auto-fullscreen
    let promptedCount = 0;
    globalThis.window.__DEFERRED_INSTALL_PROMPT__ = {
      prompt: async () => { promptedCount += 1; },
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    };

    const input = new InputManager(null);
    const ctrl = new MobileOverlayController(input);
    ctrl.attach();

    assert.equal(ids.get('btn-install-app').hidden, false);
    assert.equal(ids.get('pwa-install-banner').hidden, false);

    // First tap triggers auto-fullscreen once
    ids.get('game-canvas').dispatch('touchend', { preventDefault() {} });
    assert.equal(reqFsCount, 1);
    ids.get('game-canvas').dispatch('touchend', { preventDefault() {} });
    assert.equal(reqFsCount, 1);

    const resAndroid = await ctrl.triggerInstall();
    assert.equal(resAndroid, 'prompted');
    assert.equal(promptedCount, 1);
    assert.equal(ids.get('pwa-install-banner').hidden, true);
    ctrl.detach();

    // 2. iOS Safari tab: opens guide modal, hides cleanly in standalone mode
    storageMap.clear();
    globalThis.document.fullscreenEnabled = false;
    rootEl.requestFullscreen = undefined;
    globalThis.window.navigator = {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
      standalone: false,
    };
    const iosCtrl = new MobileOverlayController(input);
    iosCtrl.attach();
    assert.equal(ids.get('pwa-install-banner').hidden, false);
    // 안내 띠는 타이틀에서만 뜬다. 마을과 전투에서는 메뉴 단추와 전투 정보를 가린다
    iosCtrl.syncState(SCENES.FIELD);
    assert.equal(ids.get('pwa-install-banner').hidden, true);
    iosCtrl.syncState(SCENES.BATTLE);
    assert.equal(ids.get('pwa-install-banner').hidden, true);
    // 오의 컷인 동안에는 패드를 감춰 이름판을 가리지 않는다. 전투가 아니면 감추지 않는다
    const body = globalThis.document.body;
    iosCtrl.syncState(SCENES.BATTLE, 'ANIMATING', null, { cinematic: true });
    assert.equal(body.classList.contains('battle-cinematic'), true);
    iosCtrl.syncState(SCENES.BATTLE, 'PLAYER_COMMAND', null, { cinematic: false });
    assert.equal(body.classList.contains('battle-cinematic'), false);
    iosCtrl.syncState(SCENES.FIELD, null, null, { cinematic: true });
    assert.equal(body.classList.contains('battle-cinematic'), false);
    iosCtrl.syncState(SCENES.TITLE);
    assert.equal(ids.get('pwa-install-banner').hidden, false);
    const resIos = await iosCtrl.triggerInstall();
    assert.equal(resIos, 'ios_guide');
    assert.equal(ids.get('ios-fs-modal').hidden, false);
    iosCtrl.detach();

    // Standalone home screen mode hides install banner & button automatically
    globalThis.window.navigator.standalone = true;
    const standaloneCtrl = new MobileOverlayController(input);
    standaloneCtrl.attach();
    assert.equal(ids.get('btn-install-app').hidden, true);
    assert.equal(ids.get('pwa-install-banner').hidden, true);
    standaloneCtrl.detach();
  } finally {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
  }
});

test('sound pauses while the page is hidden and sfx do not wake it', async () => {
  const { SoundEngine } = await import('../src/audio/soundEngine.mjs');
  const calls = [];
  const ctx = {
    state: 'running',
    currentTime: 0,
    suspend() { calls.push('suspend'); this.state = 'suspended'; return Promise.resolve(); },
    resume() { calls.push('resume'); this.state = 'running'; return Promise.resolve(); },
  };
  const s = new SoundEngine();
  s.ctx = ctx;
  s.sfxGain = {};
  s.setPaused(true);
  assert.deepEqual(calls, ['suspend']);
  s.playSfx('cursor');
  const hadCtor = 'AudioContext' in globalThis;
  const prevCtor = globalThis.AudioContext;
  globalThis.AudioContext = function FakeAudioContext() {};
  try {
    assert.equal(s.unlock(), true);
  } finally {
    if (hadCtor) globalThis.AudioContext = prevCtor; else delete globalThis.AudioContext;
  }
  assert.deepEqual(calls, ['suspend'], 'hidden page must stay silent');
  s.setPaused(false);
  assert.deepEqual(calls, ['suspend', 'resume']);
});
