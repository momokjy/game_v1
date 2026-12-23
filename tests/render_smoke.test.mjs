import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  SCENES,
  MAP_IDS,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
} from '../src/core/constants.mjs';
import { GameApp } from '../src/main.mjs';
import { MAPS } from '../src/data/maps.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';
import { recolorPixels } from '../src/gfx/spriteVariants.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

test('Render smoke test across all scenes, all 5 maps, all 5 menu tabs, battle AoE & ultimate cut-in', () => {
  installMockSurfaces();
  try {
    const canvas = createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    const ctx = canvas.getContext('2d');
    const app = new GameApp(canvas, { storage: createMemoryStorage(), seed: 777 });

    const assertRendered = (label) => {
      const before = ctx.drawCalls;
      app.render();
      assert.ok(ctx.drawCalls > before, `${label} should emit drawCalls`);
    };

    // 1. TITLE
    app.gameState.scene = SCENES.TITLE;
    assertRendered('TITLE');

    // 2. FIELD on all 5 maps (verify virtual pixel layer actually draws map tiles, props & sprites)
    app.startNewGame({ skipIntro: true });
    const vCtx = app.renderer.getVirtualContext();
    for (const mapId of MAP_IDS) {
      app.worldEngine.initMap(app.gameState, mapId, 'default');
      app.gameState.scene = SCENES.FIELD;
      const vBefore = vCtx.drawCalls;
      assertRendered(`FIELD(${mapId})`);
      assert.ok(
        // 실내는 화면보다 작으므로 칸 수만큼만 그려도 충분하다
        vCtx.drawCalls - vBefore > Math.min(200, MAPS[mapId].width * MAPS[mapId].height),
        `FIELD(${mapId}) virtual layer should draw tiles and entities (got ${vCtx.drawCalls - vBefore})`,
      );
    }

    // 3. DIALOGUE
    app.startDialogue('dlg_intro');
    assert.equal(app.gameState.scene, SCENES.DIALOGUE);
    assertRendered('DIALOGUE');

    // 4. MENU across all 5 tabs
    app.gameState.scene = SCENES.MENU;
    for (let tab = 0; tab < 5; tab += 1) {
      app.menuUI.tabIndex = tab;
      assertRendered(`MENU(tab=${tab})`);
    }

    // 5. SHOP (weapon & item)
    app.gameState.scene = SCENES.SHOP;
    app.activeShopType = 'weapon';
    assertRendered('SHOP(weapon)');
    app.activeShopType = 'item';
    assertRendered('SHOP(item)');

    // 6. GUILD
    app.gameState.scene = SCENES.GUILD;
    assertRendered('GUILD');

    // 7. BATTLE with AoE preview & ultimate cut-in
    app.startBattle('grp_sanctum_valen', 'preemptive');
    app.battleEngine.skipIntro();
    const activeHero = app.battleEngine.activeUnit;
    activeHero.cp = 100;
    app.battleEngine.beginTargetSelect('ultimate', activeHero.ultId);
    app.battleUI.hoverCol = 8;
    app.battleUI.hoverRow = 2;
    app.battleUI.previewTiles = app.battleEngine.getAoEPreview(8, 2);
    assert.ok(app.battleEngine.previewAoETiles.length > 0);
    assertRendered('BATTLE(AoE preview)');

    // Execute ultimate so ultCutIn is active
    app.battleEngine.confirmTarget(8, 2, { animate: true, ignoreRange: true });
    assert.ok(app.battleEngine.ultCutIn !== null);
    assertRendered('BATTLE(ultimate cut-in)');

    // 8. ENDING
    app.gameState.flags.gameCleared = true;
    app.gameState.clearRank = 'S';
    app.gameState.scene = SCENES.ENDING;
    assertRendered('ENDING');

    app.stop();
  } finally {
    uninstallMockSurfaces();
  }
});

test('dist/assets.bundle.js + dist/game.bundle.js boot cleanly inside vm.runInNewContext', () => {
  const assetsBundlePath = path.join(ROOT_DIR, 'dist', 'assets.bundle.js');
  const gameBundlePath = path.join(ROOT_DIR, 'dist', 'game.bundle.js');
  assert.ok(fs.existsSync(assetsBundlePath), 'dist/assets.bundle.js must exist');
  assert.ok(fs.existsSync(gameBundlePath), 'dist/game.bundle.js must exist');

  const assetsCode = fs.readFileSync(assetsBundlePath, 'utf8');
  const gameCode = fs.readFileSync(gameBundlePath, 'utf8');

  const displayCanvas = createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
  const storage = createMemoryStorage();
  const winListeners = new Map();

  const mockDocument = {
    readyState: 'complete',
    getElementById(id) {
      return id === 'game-canvas' ? displayCanvas : null;
    },
    createElement(tag) {
      if (tag === 'canvas') return createMockCanvas(32, 32);
      return {};
    },
    addEventListener() {},
    removeEventListener() {},
  };

  class MockImage {
    constructor() {
      this._src = '';
    }
    set src(val) {
      this._src = val;
      if (typeof this.onload === 'function') this.onload();
    }
    get src() {
      return this._src;
    }
  }

  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    Error,
    TypeError,
    RangeError,
    Uint8ClampedArray,
    structuredClone,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    performance: { now: () => 0 },
    Image: MockImage,
    localStorage: storage,
    document: mockDocument,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(assetsCode, sandbox, { filename: 'dist/assets.bundle.js' });
  assert.ok(sandbox.__GAME_ASSETS__?.portraits?.kaien, 'Assets bundle should populate __GAME_ASSETS__');

  vm.runInContext(gameCode, sandbox, { filename: 'dist/game.bundle.js' });
  assert.ok(sandbox.window.__GAME__, 'Game bundle should boot and expose window.__GAME__');
  assert.equal(sandbox.window.__GAME__.getState().scene, SCENES.TITLE);

  // Step & render across bundled Title -> New Game -> Dialogue -> Field -> Menu -> Battle
  sandbox.window.__GAME__.step(1 / 60);
  assert.ok(displayCanvas.drawCalls > 0);

  // Start New Game via keyboard Enter on Title Screen, then confirm the difficulty (v9)
  sandbox.window.__GAME__.dispatchKey('Enter');
  assert.equal(sandbox.window.__GAME__.getState().scene, SCENES.TITLE);
  sandbox.window.__GAME__.dispatchKey('Enter');
  assert.equal(sandbox.window.__GAME__.getState().scene, SCENES.DIALOGUE);

  // Advance through dlg_intro into Elmheart Town FIELD
  for (let i = 0; i < 20; i += 1) {
    if (sandbox.window.__GAME__.getState().scene !== SCENES.DIALOGUE) break;
    sandbox.window.__GAME__.dispatchKey('Enter');
  }
  assert.equal(sandbox.window.__GAME__.getState().scene, SCENES.FIELD);

  // Toggle Minimap ('KeyM') and open Pause Menu ('Escape') -> close ('Escape')
  sandbox.window.__GAME__.dispatchKey('KeyM');
  assert.equal(sandbox.window.__GAME__.app.menuUI.showMinimap, true);
  sandbox.window.__GAME__.dispatchKey('Escape');
  assert.equal(sandbox.window.__GAME__.getState().scene, SCENES.MENU);
  sandbox.window.__GAME__.dispatchKey('Escape');
  assert.equal(sandbox.window.__GAME__.getState().scene, SCENES.FIELD);

  // Start bundled battle and step through intro to PLAYER_COMMAND
  sandbox.window.__GAME__.startTestBattle('grp_road_slimes', 'preemptive');
  assert.equal(sandbox.window.__GAME__.getState().scene, SCENES.BATTLE);
  for (let i = 0; i < 60; i += 1) {
    sandbox.window.__GAME__.step(0.05);
    if (sandbox.window.__GAME__.getBattle()?.phase === 'PLAYER_COMMAND') break;
  }
  assert.equal(sandbox.window.__GAME__.getBattle().phase, 'PLAYER_COMMAND');
  assert.ok(displayCanvas.drawCalls > 500);
  sandbox.window.__GAME__.app.stop();
});

test('robe recolor tints pale cloth below the head and keeps skin, trim and hair', () => {
  // 1px wide, 10px tall: the sprite robe starts at 37%, so rows 0-2 are the head and rows 3-9 the body
  const cream = [236, 226, 204, 255];
  const skin = [236, 190, 160, 255];
  const gold = [200, 160, 60, 255];
  const rows = [cream, cream, skin, cream, cream, cream, skin, gold, cream, [0, 0, 0, 0]];
  const data = new Uint8ClampedArray(rows.flat());
  recolorPixels(data, { robe: [96, 116, 178], keepSkin: true }, 1, 'sprite');
  const px = (y) => Array.from(data.slice(y * 4, y * 4 + 4));
  assert.deepEqual(px(0), cream, 'pale hair above the robe line stays');
  assert.deepEqual(px(2), skin, 'face skin stays');
  assert.deepEqual(px(6), skin, 'hands inside the robe area stay');
  assert.deepEqual(px(7), gold, 'gold trim stays');
  assert.deepEqual(px(9), [0, 0, 0, 0], 'transparent pixels stay');
  for (const y of [4, 5, 8]) {
    const [r, g, b] = px(y);
    assert.ok(b > r + 30 && b > g, `robe row ${y} turns blue, got ${[r, g, b]}`);
  }
});
