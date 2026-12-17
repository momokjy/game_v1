import {
  SCENES,
  SAVE_SLOTS,
  TILE_SIZE,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  PIXEL_SCALE,
} from './core/constants.mjs';
import { createInitialGameState } from './core/contracts.mjs';
import { createRNG } from './core/rng.mjs';
import { InputManager } from './core/input.mjs';
import { SaveManager } from './core/save.mjs';
import { getStarterParty, createRecruitHero } from './data/heroes.mjs';
import { getItem } from './data/items.mjs';
import { getMap } from './data/maps.mjs';
import { Renderer } from './gfx/renderer.mjs';
import { SoundEngine } from './audio/soundEngine.mjs';
import { WorldEngine } from './world/worldEngine.mjs';
import { BattleEngine } from './combat/battleEngine.mjs';
import { DialogueUI } from './ui/dialogueUI.mjs';
import { BattleUI } from './ui/battleUI.mjs';
import { MenuUI } from './ui/menuUI.mjs';
import { MobileOverlayController } from './ui/mobileOverlay.mjs';
import { drawBadgePill, FONT_FAMILY, THEME_COLORS } from './ui/uiTheme.mjs';

export class GameApp {
  constructor(displayCanvas, options = {}) {
    this.canvas = displayCanvas;
    this.assets = options.assets || (typeof globalThis !== 'undefined' ? globalThis.__GAME_ASSETS__ : null);
    this.rng = options.rng || createRNG(options.seed ?? 20261216);
    this.saveManager = options.saveManager || new SaveManager(options.storage || null);
    this.input = options.input || new InputManager(displayCanvas);
    this.soundEngine = options.soundEngine || new SoundEngine();
    this.renderer = options.renderer || new Renderer(displayCanvas, this.assets);
    this.worldEngine = options.worldEngine || new WorldEngine();
    this.dialogueUI = options.dialogueUI || new DialogueUI(this.soundEngine);
    this.battleUI = options.battleUI || new BattleUI(this.soundEngine);
    this.menuUI = options.menuUI || new MenuUI(this.soundEngine);
    this.screenMode = 'fit';
    this.mobileOverlay = options.mobileOverlay || new MobileOverlayController(this.input, {
      onSyncViewport: (mode, cssW, cssH) => this.syncViewportLayout(mode, cssW, cssH),
    });

    this.gameState = createInitialGameState(getStarterParty());
    this.battleEngine = null;
    this.battleContext = null;
    this.dialogueContext = null;
    this.activeShopType = 'weapon';
    this.returnSceneAfterDialogue = SCENES.FIELD;

    this.elapsedTime = 0;
    this.noticeText = '';
    this.noticeTimer = 0;
    this._ambientAccum = 0;
    this._rafId = null;
    this._lastTimestamp = 0;
    this._running = false;

    this.input.setGestureCallback(() => {
      this.soundEngine.unlock();
    });

    this.soundEngine.playBgm('title');
  }

  attachBrowser() {
    this.input.attach();
    this.mobileOverlay?.attach?.();
    if (typeof globalThis !== 'undefined') {
      globalThis.__GAME__ = this.getDebugApi();
    }
    if (this._running) return;
    this._running = true;
    const raf = typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame
      : (cb) => setTimeout(() => cb(Date.now()), 16);
    const tick = (ts) => {
      if (!this._running) return;
      const now = typeof ts === 'number' ? ts : Date.now();
      const rawDt = this._lastTimestamp ? (now - this._lastTimestamp) / 1000 : 1 / 60;
      this._lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.step(dt);
      this.render();
      this._rafId = raf(tick);
    };
    this._rafId = raf(tick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
    }
    this.input.detach();
    this.mobileOverlay?.detach?.();
    this.soundEngine.dispose();
  }

  showNotice(text, duration = 2.6) {
    this.noticeText = text;
    this.noticeTimer = duration;
  }

  syncViewportLayout(mode = 'fit', cssWidth = DISPLAY_WIDTH, cssHeight = DISPLAY_HEIGHT) {
    const normalizedMode = mode === 'wide' || mode === 'zoom' ? mode : 'fit';
    this.screenMode = normalizedMode;
    const w = Number.isFinite(cssWidth) && cssWidth > 0 ? cssWidth : DISPLAY_WIDTH;
    const h = Number.isFinite(cssHeight) && cssHeight > 0 ? cssHeight : DISPLAY_HEIGHT;
    const aspect = Math.max(0.5, Math.min(4.0, w / h));

    if (normalizedMode === 'fit') {
      const layout = this.renderer.setViewportLayout({
        displayWidth: DISPLAY_WIDTH,
        displayHeight: DISPLAY_HEIGHT,
        fieldViewWidth: DISPLAY_WIDTH / PIXEL_SCALE,
        fieldViewHeight: DISPLAY_HEIGHT / PIXEL_SCALE,
      });
      this.input.setViewportMetrics(layout.displayWidth, layout.displayHeight, layout.uiOffsetX);
      return layout;
    }

    let rawDW = Math.max(DISPLAY_WIDTH, Math.min(2560, Math.round(DISPLAY_HEIGHT * aspect)));
    if (rawDW % 2 !== 0) rawDW += 1;

    let fvw = DISPLAY_WIDTH / PIXEL_SCALE;
    let fvh = DISPLAY_HEIGHT / PIXEL_SCALE;

    if (normalizedMode === 'wide') {
      if (aspect >= 1.78) {
        fvh = aspect > 2.45 ? 264 : aspect > 1.95 ? 308 : 340;
        fvw = Math.round(fvh * aspect);
        if (fvw > 864) {
          fvw = 864;
          fvh = Math.max(216, Math.round(fvw / aspect));
        }
      } else {
        fvw = 544;
        fvh = 306;
      }
    } else {
      // 'zoom': Extra comfort zoom so characters & tiles fill the mobile screen boldly
      if (aspect >= 1.78) {
        fvh = aspect > 2.45 ? 220 : 252;
        fvw = Math.round(fvh * aspect);
        if (fvw > 864) {
          fvw = 864;
          fvh = Math.max(200, Math.round(fvw / aspect));
        }
      } else {
        fvw = 448;
        fvh = 252;
      }
    }

    const layout = this.renderer.setViewportLayout({
      displayWidth: rawDW,
      displayHeight: DISPLAY_HEIGHT,
      fieldViewWidth: fvw,
      fieldViewHeight: fvh,
    });
    this.input.setViewportMetrics(layout.displayWidth, layout.displayHeight, layout.uiOffsetX);
    return layout;
  }

  _playMapBgm() {
    const map = getMap(this.gameState.world?.mapId);
    this.soundEngine.playBgm(map?.bgm || 'town');
  }

  startNewGame({ skipIntro = false } = {}) {
    this.gameState = createInitialGameState(getStarterParty());
    this.gameState.scene = SCENES.FIELD;
    this.battleEngine = null;
    this.battleContext = null;
    this.worldEngine.initMap(this.gameState, 'elmheart_town', 'default');
    this._playMapBgm();
    this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, getMap('elmheart_town')?.name || '');
    if (!skipIntro) {
      this.startDialogue('dlg_intro');
    }
  }

  loadFromSlot(slotId) {
    const loaded = this.saveManager.load(slotId);
    if (!loaded || !loaded.state) {
      this.showNotice('저장 데이터를 불러올 수 없습니다.');
      return false;
    }
    this.gameState = loaded.state;
    this.gameState.scene = SCENES.FIELD;
    this.battleEngine = null;
    this.battleContext = null;
    this.worldEngine.ensureSymbolsInitialized(this.gameState);
    this._playMapBgm();
    this.showNotice('저장 데이터를 불러왔습니다!');
    return true;
  }

  startDialogue(dialogueId, context = null, returnScene = SCENES.FIELD) {
    this.dialogueContext = context;
    this.returnSceneAfterDialogue = returnScene;
    this.gameState.scene = SCENES.DIALOGUE;
    this.dialogueUI.start(dialogueId, {
      onAction: (action) => this._handleDialogueAction(action),
      onComplete: () => {
        if (this.gameState.scene === SCENES.DIALOGUE) {
          this.gameState.scene = this.returnSceneAfterDialogue;
          if (this.returnSceneAfterDialogue === SCENES.FIELD) {
            this._playMapBgm();
          }
        }
      },
    });
  }

  _handleDialogueAction(action) {
    if (!action || !action.type) return;
    switch (action.type) {
      case 'set_flag': {
        if (action.flag) {
          this.gameState.flags[action.flag] = action.value !== undefined ? action.value : true;
        }
        break;
      }
      case 'recruit': {
        const heroId = action.heroId;
        if (heroId && !this.gameState.party.some((h) => h.id === heroId)) {
          const hero = createRecruitHero(heroId, action.level || 3);
          this.gameState.party.push(hero);
          if (heroId === 'raven') this.gameState.flags.ravenJoined = true;
          if (heroId === 'aira') this.gameState.flags.airaJoined = true;
          this.soundEngine.playSfx('levelup');
          this.showNotice(`${hero.name}이(가) 파티에 합류했습니다!`, 3.2);
        }
        break;
      }
      case 'start_battle': {
        const ctx = this.dialogueContext || {};
        this.startBattle(action.groupId, action.mode || 'normal', ctx);
        break;
      }
      case 'heal_party': {
        this.worldEngine.healParty(this.gameState);
        this.soundEngine.playSfx('heal');
        this.showNotice('파티의 HP와 MP가 모두 회복되었습니다!', 2.6);
        break;
      }
      case 'open_shop': {
        this.activeShopType = action.shopType || 'weapon';
        this.gameState.scene = SCENES.SHOP;
        break;
      }
      case 'open_guild': {
        this.gameState.scene = SCENES.GUILD;
        break;
      }
      case 'trigger_ending': {
        this.gameState.flags.gameCleared = true;
        this.gameState.clearRank = this._computeClearRank();
        this.gameState.scene = SCENES.ENDING;
        this.soundEngine.playBgm('victory');
        break;
      }
      default:
        break;
    }
  }

  _computeClearRank() {
    const completedQuests = Object.keys(this.gameState.quests?.completed || {}).length;
    const turns = this.gameState.stats?.turnsTaken || 0;
    if (completedQuests >= 3 && turns <= 140) return 'S';
    if (completedQuests >= 2) return 'A';
    return 'B';
  }

  startBattle(groupId, mode = 'normal', context = {}) {
    this.battleContext = {
      groupId,
      mode,
      symbolId: context.symbolId || null,
      trigger: context.trigger || null,
    };
    this.gameState.scene = SCENES.BATTLE;

    const particles = this.renderer.getParticleSystem();
    this.battleEngine = new BattleEngine(this.gameState, groupId, {
      mode,
      rng: this.rng,
      audio: this.soundEngine,
      particles,
      onEnemyKilled: (unitOrId) => {
        const enemyId = typeof unitOrId === 'string' ? unitOrId : (unitOrId?.enemyId || unitOrId?.id);
        if (enemyId) {
          this.worldEngine.recordQuestKill(this.gameState, enemyId, 1);
        }
      },
      onBossPhase2: () => {
        this.startDialogue('dlg_valen_phase2', { bossPhase2: true }, SCENES.BATTLE);
      },
    });
    this.soundEngine.playBgm(this.battleEngine.bgm || 'battle');
  }

  _finalizeBattleVictory() {
    const ctx = this.battleContext || {};
    if (ctx.symbolId) {
      this.gameState.world.defeatedSymbols[ctx.symbolId] = true;
    }

    if (ctx.groupId === 'grp_road_ambush') {
      this.gameState.flags.ravenJoined = true;
    } else if (ctx.groupId === 'grp_woods_treant') {
      this.gameState.flags.treantDefeated = true;
      this.gameState.inventory.key_sylph_crest = 1;
    } else if (ctx.groupId === 'grp_sanctum_captain') {
      this.gameState.flags.cultCaptainDefeated = true;
    } else if (ctx.groupId === 'grp_sanctum_valen') {
      this.gameState.flags.valenDefeated = true;
    }

    if (ctx.groupId === 'grp_woods_treant' || ctx.groupId === 'grp_sanctum_captain') {
      const mapName = getMap(this.gameState.world.mapId)?.name || '';
      this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, mapName);
    }

    const afterDlg = ctx.trigger?.afterDialogueId || (
      ctx.groupId === 'grp_road_ambush'
        ? 'dlg_raven_after'
        : ctx.groupId === 'grp_woods_treant'
          ? 'dlg_treant_after'
          : ctx.groupId === 'grp_sanctum_valen'
            ? 'dlg_epilogue'
            : null
    );

    this.battleEngine = null;
    this.battleContext = null;
    this.worldEngine.grantPostBattleGrace?.(2.2);

    if (afterDlg) {
      this.startDialogue(afterDlg, { afterBattle: true }, SCENES.FIELD);
    } else {
      this.gameState.scene = SCENES.FIELD;
      this._playMapBgm();
    }
  }

  _buildWorldCallbacks() {
    return {
      onStep: () => this.soundEngine.playSfx('step'),
      onMapChanged: (nextMap) => {
        this._playMapBgm();
        this.renderer.getParticleSystem().clear();
        this.showNotice(`${nextMap.name}`, 2.4);
        this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, nextMap.name);
      },
      onDialogue: (dialogueId, ctx) => {
        this.startDialogue(dialogueId, ctx, SCENES.FIELD);
      },
      onTrigger: (trg) => {
        if (trg.dialogueId) {
          this.startDialogue(trg.dialogueId, { trigger: trg }, SCENES.FIELD);
        } else if (trg.battleGroupId) {
          this.startBattle(trg.battleGroupId, 'normal', { trigger: trg });
        }
      },
      onEncounter: (enc) => {
        this.soundEngine.playSfx('confirm');
        this.startBattle(enc.groupId, enc.advantage || 'normal', { symbolId: enc.symbolId });
      },
      onSymbolAlert: () => {
        this.soundEngine.playSfx('cursor');
      },
      onOpenShop: (shopType) => {
        this.activeShopType = shopType || 'weapon';
        this.gameState.scene = SCENES.SHOP;
        this.soundEngine.playSfx('confirm');
      },
      onOpenGuild: () => {
        this.gameState.scene = SCENES.GUILD;
        this.soundEngine.playSfx('confirm');
      },
      onHeal: () => {
        this.soundEngine.playSfx('heal');
        this.startDialogue('dlg_heal_statue', null, SCENES.FIELD);
      },
      onChestOpened: (chest) => {
        this.soundEngine.playSfx('chest');
        const parts = [];
        if (chest.itemId) {
          const item = getItem(chest.itemId);
          parts.push(`${item?.name || chest.itemId}${chest.qty > 1 ? ` ×${chest.qty}` : ''}`);
        }
        if (chest.gold) {
          parts.push(`${chest.gold} G`);
        }
        this.showNotice(`보물상자에서 ${parts.join(', ')} 획득!`, 3.0);
      },
      onSwitchFlipped: (sw) => {
        this.soundEngine.playSfx('switch');
        this.showNotice(`${sw.name || '장치'} 작동!`, 2.6);
      },
      onNodeCollected: (node) => {
        this.soundEngine.playSfx('confirm');
        if (node.itemId) {
          const item = getItem(node.itemId);
          this.showNotice(`${item?.name || node.itemId} 획득!`, 2.6);
        }
      },
      onNotice: (msg) => {
        this.showNotice(msg, 2.2);
      },
    };
  }

  step(dt = 1 / 60) {
    this.elapsedTime += dt;
    if (this.noticeTimer > 0) {
      this.noticeTimer = Math.max(0, this.noticeTimer - dt);
    }

    const particles = this.renderer.getParticleSystem();
    particles.update(dt);
    this.input.updateVirtualControls?.(dt);
    this.mobileOverlay?.syncState?.(this.gameState.scene, this.battleEngine?.phase, this.menuUI);

    const scene = this.gameState.scene;
    if (scene !== SCENES.TITLE && scene !== SCENES.ENDING) {
      this.gameState.playTimeSec = (this.gameState.playTimeSec || 0) + dt;
    }

    if (scene === SCENES.TITLE) {
      this.menuUI.updateTitle(dt, this.input, this.gameState, this.saveManager, {
        onNewGame: () => this.startNewGame(),
        onLoadGame: (slotId) => this.loadFromSlot(slotId),
      });
    } else if (scene === SCENES.FIELD) {
      const map = this.worldEngine.getMapForState(this.gameState);
      if (map?.ambient && map.ambient !== 'none') {
        this._ambientAccum += dt;
        if (this._ambientAccum >= 0.35) {
          this._ambientAccum = 0;
          const cam = this.renderer._resolveFieldCamera(this.worldEngine, this.gameState, map.width, map.height);
          particles.spawnAmbient(map.ambient, cam.camX, cam.camY, this.renderer.fieldViewWidth, this.renderer.fieldViewHeight);
        }
      }

      const hudConsumed = this.menuUI.updateFieldHud(dt, this.input, this.worldEngine, this.gameState, {
        onOpenMenu: () => {
          this.gameState.scene = SCENES.MENU;
        },
        onToggleMute: () => {
          this.soundEngine.toggleMute();
          this.showNotice(this.soundEngine.isMuted() ? '사운드 음소거됨' : '사운드 켜짐', 1.6);
        },
      });

      if (!hudConsumed) {
        if (this.input.isCancelPressed()) {
          this.soundEngine.playSfx('confirm');
          this.gameState.scene = SCENES.MENU;
        } else if (this.input.isConfirmPressed()) {
          this.worldEngine.interact(this.gameState, this._buildWorldCallbacks());
        } else {
          this.worldEngine.update(dt, this.input, this.gameState, this._buildWorldCallbacks());
        }
      }
    } else if (scene === SCENES.DIALOGUE) {
      this.dialogueUI.update(dt, this.input);
    } else if (scene === SCENES.MENU) {
      this.menuUI.updatePauseMenu(dt, this.input, this.gameState, this.saveManager, {
        onClose: () => {
          this.gameState.scene = SCENES.FIELD;
        },
        onSave: (slotId) => {
          const mapName = getMap(this.gameState.world.mapId)?.name || '';
          this.saveManager.save(slotId, this.gameState, mapName);
        },
        onLoad: (slotId) => this.loadFromSlot(slotId),
        onTitle: () => {
          this.gameState.scene = SCENES.TITLE;
          this.soundEngine.playBgm('title');
        },
      });
    } else if (scene === SCENES.SHOP) {
      this.menuUI.updateShop(dt, this.input, this.gameState, this.activeShopType, {
        onClose: () => {
          this.gameState.scene = SCENES.FIELD;
        },
      });
    } else if (scene === SCENES.GUILD) {
      this.menuUI.updateGuild(dt, this.input, this.gameState, this.worldEngine, {
        onClose: () => {
          this.gameState.scene = SCENES.FIELD;
        },
      });
    } else if (scene === SCENES.BATTLE) {
      if (this.battleEngine) {
        this.battleEngine.update(dt);
        this.battleUI.update(dt, this.input, this.battleEngine, {
          onVictoryConfirm: () => this._finalizeBattleVictory(),
          onRetry: () => {
            this.battleEngine.retryBattle();
          },
          onTitle: () => {
            this.battleEngine = null;
            this.battleContext = null;
            this.gameState.scene = SCENES.TITLE;
            this.soundEngine.playBgm('title');
          },
        });
      }
    } else if (scene === SCENES.ENDING) {
      this.menuUI.updateEnding(dt, this.input, this.gameState, this.saveManager, {
        onSaveClear: () => {
          this.saveManager.save(SAVE_SLOTS.SLOT_1, this.gameState, '클리어 데이터');
        },
        onTitle: () => {
          this.gameState.scene = SCENES.TITLE;
          this.soundEngine.playBgm('title');
        },
      });
    }

    this.input.endFrame();
  }

  render() {
    const displayCtx = this.renderer.getDisplayContext();
    if (!displayCtx) return;

    this.renderer.beginFrame();
    const scene = this.gameState.scene;
    const uiOffsetX = this.renderer.uiOffsetX || 0;
    const withUiOffset = (fn) => {
      if (uiOffsetX !== 0 && typeof displayCtx.save === 'function' && typeof displayCtx.translate === 'function') {
        displayCtx.save();
        displayCtx.translate(uiOffsetX, 0);
        try {
          fn();
        } finally {
          displayCtx.restore();
        }
      } else {
        fn();
      }
    };

    if (scene === SCENES.TITLE) {
      if (uiOffsetX > 0) {
        const titleUri = this.renderer._getAssetStore()?.portraits?.title_bg;
        const titleImg = titleUri ? this.renderer._loadCachedImage('portrait:title_bg', titleUri) : null;
        this.renderer.drawWidescreenBackdrop(titleImg && titleImg.complete ? titleImg : null);
      }
      withUiOffset(() => {
        this.menuUI.renderTitle(displayCtx, this.gameState, this.renderer, this.saveManager, this.elapsedTime);
      });
    } else if (scene === SCENES.ENDING) {
      if (uiOffsetX > 0) {
        this.renderer.drawWidescreenBackdrop(null);
      }
      withUiOffset(() => {
        this.menuUI.renderEnding(displayCtx, this.gameState, this.renderer, this.elapsedTime);
      });
    } else if (scene === SCENES.BATTLE || (scene === SCENES.DIALOGUE && this.battleEngine && this.returnSceneAfterDialogue === SCENES.BATTLE)) {
      const hoverState = this.battleUI.getHoverState();
      this.renderer.renderBattle(this.battleEngine, hoverState, this.elapsedTime);
      this.renderer.blitToDisplay();
      withUiOffset(() => {
        this.battleUI.render(displayCtx, this.battleEngine, this.renderer, this.elapsedTime);
        if (scene === SCENES.DIALOGUE) {
          this.dialogueUI.render(displayCtx, this.renderer);
        }
      });
    } else {
      this.renderer.renderField(this.worldEngine, this.gameState, this.elapsedTime);
      this.renderer.blitToDisplay();

      withUiOffset(() => {
        if (scene === SCENES.FIELD) {
          this.menuUI.renderFieldHud(displayCtx, this.worldEngine, this.gameState, this.elapsedTime);
          const facingPrompt = this.worldEngine.getFacingInteraction?.(this.gameState);
          if (facingPrompt) {
            const label = `[A / Enter] ${facingPrompt.targetName} — ${facingPrompt.actionLabel}`;
            displayCtx.save();
            displayCtx.font = `bold 15px ${FONT_FAMILY}`;
            const textW = displayCtx.measureText?.(label)?.width || label.length * 10;
            const pw = Math.max(240, Math.min(540, Math.round(textW + 44)));
            const px = Math.round((DISPLAY_WIDTH - pw) * 0.5);
            drawBadgePill(displayCtx, px, 646, pw, 36, label, {
              bgTop: 'rgba(48, 26, 18, 0.94)',
              bgBot: 'rgba(18, 9, 6, 0.96)',
              borderColor: THEME_COLORS.goldHighlight,
              textColor: '#fff6dc',
              fontSize: 15,
            });
            displayCtx.restore();
          }
        } else if (scene === SCENES.DIALOGUE) {
          this.menuUI.renderFieldHud(displayCtx, this.worldEngine, this.gameState, this.elapsedTime);
          this.dialogueUI.render(displayCtx, this.renderer);
        } else if (scene === SCENES.MENU) {
          this.menuUI.renderPauseMenu(displayCtx, this.gameState, this.saveManager, this.renderer);
        } else if (scene === SCENES.SHOP) {
          this.menuUI.renderShop(displayCtx, this.gameState, this.activeShopType, this.renderer);
        } else if (scene === SCENES.GUILD) {
          this.menuUI.renderGuild(displayCtx, this.gameState, this.worldEngine, this.renderer);
        }
      });
    }

    if (this.noticeTimer > 0 && this.noticeText && scene === SCENES.FIELD) {
      withUiOffset(() => {
        displayCtx.save();
        displayCtx.font = `bold 16px ${FONT_FAMILY}`;
        drawBadgePill(displayCtx, 390, 114, 500, 38, this.noticeText, {
          bgTop: '#1c3c6e',
          bgBot: '#0e1d3d',
          borderColor: THEME_COLORS.goldBright,
          textColor: '#fff7d6',
          fontSize: 16,
        });
        displayCtx.restore();
      });
    }
  }

  getDebugApi() {
    return {
      app: this,
      getState: () => this.gameState,
      getBattle: () => this.battleEngine,
      step: (dt = 1 / 60) => {
        this.step(dt);
        this.render();
      },
      dispatchKey: (code) => {
        this.input.tapKey(code);
        this.step(1 / 60);
        this.render();
      },
      click: (x, y) => {
        this.input.simulateClick(x, y);
        this.step(1 / 60);
        this.render();
      },
      teleport: (mapId, tileX, tileY) => {
        this.worldEngine.initMap(this.gameState, mapId, 'default');
        this.gameState.world.x = tileX * TILE_SIZE;
        this.gameState.world.y = tileY * TILE_SIZE;
        this.gameState.scene = SCENES.FIELD;
        this._playMapBgm();
        this.render();
      },
      startTestBattle: (groupId, mode = 'normal') => {
        this.startBattle(groupId, mode, {});
        this.render();
      },
    };
  }
}

function applyPreviewMode(app, previewMode) {
  if (!previewMode || previewMode === 'title') return;

  app.startNewGame({ skipIntro: true });

  if (previewMode === 'dialogue' || previewMode === 'town') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'elmheart_town', 'default');
    app.gameState.world.x = 11 * TILE_SIZE;
    app.gameState.world.y = (previewMode === 'town' ? 7.5 : 10) * TILE_SIZE;
    app.gameState.world.dir = 'down';
    app.gameState.world.trail = [];
    const baseY = previewMode === 'town' ? 7.5 : 10;
    for (let i = 0; i < 60; i += 1) {
      app.gameState.world.trail.push({
        x: (11 - i * 0.08) * TILE_SIZE,
        y: (baseY - i * 0.03) * TILE_SIZE,
        dir: 'right',
      });
    }
    if (previewMode === 'dialogue') {
      app.startDialogue('dlg_intro');
      const stepObj = app.dialogueUI.getCurrentStep();
      if (stepObj) {
        app.dialogueUI.revealedChars = String(stepObj.text ?? '').length;
      }
    } else {
      app.menuUI.showMinimap = true;
    }
  } else if (previewMode === 'npc_dialogue' || previewMode === 'npc_dialogue_priest') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'elmheart_town', 'default');
    app.startDialogue(previewMode === 'npc_dialogue' ? 'dlg_npc_blacksmith' : 'dlg_npc_priest');
    const stepObj = app.dialogueUI.getCurrentStep();
    if (stepObj) {
      app.dialogueUI.revealedChars = String(stepObj.text ?? '').length;
    }
  } else if (previewMode === 'shop' || previewMode === 'equip' || previewMode === 'items' || previewMode === 'guild') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'elmheart_town', 'default');
    app.gameState.gold = 1280;
    const inv = app.gameState.inventory;
    for (const id of ['it_herb_small', 'it_herb_medium', 'it_herb_high', 'it_ether_small', 'it_ether_high', 'it_revive_leaf', 'it_panacea', 'it_fire_bomb']) {
      inv[id] = (inv[id] || 0) + 2;
    }
    for (const id of ['eq_steel_sword', 'eq_crimson_sword', 'eq_knight_plate', 'eq_crimson_pendant', 'eq_gale_boots', 'eq_power_crest']) {
      inv[id] = (inv[id] || 0) + 1;
    }
    inv.key_sylph_crest = 1;
    if (previewMode === 'guild') {
      app.gameState.scene = SCENES.GUILD;
    } else if (previewMode === 'shop') {
      app.activeShopType = 'weapon';
      app.menuUI.shopIndex = 2;
      app.menuUI.shopHeroIndex = 0;
      app.gameState.scene = SCENES.SHOP;
    } else if (previewMode === 'equip') {
      app.menuUI.tabIndex = 0;
      app.menuUI.heroIndex = 0;
      app.menuUI.slotIndex = 0;
      app.menuUI.equipPickerOpen = true;
      app.menuUI.equipPickIndex = 1;
      app.gameState.scene = SCENES.MENU;
    } else {
      app.menuUI.tabIndex = 1;
      app.menuUI.itemIndex = 3;
      app.gameState.scene = SCENES.MENU;
    }
  } else if (previewMode === 'road') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.worldEngine.initMap(app.gameState, 'windwhisper_road', 'from_town');
    app.gameState.world.x = 15 * TILE_SIZE;
    app.gameState.world.y = 10 * TILE_SIZE;
    app.gameState.world.dir = 'right';
    app.gameState.world.trail = [];
    for (let i = 0; i < 40; i += 1) {
      app.gameState.world.trail.push({
        x: (15 - i * 0.1) * TILE_SIZE,
        y: 10 * TILE_SIZE,
        dir: 'right',
      });
    }
  } else if (previewMode === 'ruins_puzzle') {
    app.gameState.party.push(createRecruitHero('raven', 5));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.worldEngine.initMap(app.gameState, 'ashen_ruins', 'from_woods');
    app.gameState.world.x = 16 * TILE_SIZE;
    app.gameState.world.y = 14 * TILE_SIZE;
    app.gameState.world.dir = 'up';
    app.gameState.world.trail = [
      { x: 16 * TILE_SIZE, y: 14.5 * TILE_SIZE, dir: 'up' },
      { x: 16 * TILE_SIZE, y: 15.0 * TILE_SIZE, dir: 'up' },
      { x: 16 * TILE_SIZE, y: 15.5 * TILE_SIZE, dir: 'up' },
    ];
  } else if (previewMode === 'sanctum_battle') {
    app.gameState.party.push(createRecruitHero('raven', 9));
    app.gameState.party.push(createRecruitHero('aira', 9));
    app.startBattle('grp_sanctum_valen', 'preemptive', {});
    app.battleEngine.skipIntro();
    const kaien = app.battleEngine.getUnitById('kaien');
    const target = app.battleEngine.getEnemies(true)[0];
    if (kaien && target) {
      app.battleEngine.activeUnit = kaien;
      app.battleEngine.phase = 'PLAYER_COMMAND';
      kaien.cp = 160;
      kaien.col = Math.max(1, target.col - 1);
      kaien.row = target.row;
      kaien.visualX = kaien.col;
      kaien.visualY = kaien.row;
      app.battleEngine.beginTargetSelect('skill', 'sk_flame_edge');
      app.battleUI.cursorCol = target.col;
      app.battleUI.cursorRow = target.row;
      app.battleUI.hoverCol = target.col;
      app.battleUI.hoverRow = target.row;
      app.battleUI.previewTiles = app.battleEngine.getAoEPreview(target.col, target.row);
    }
  } else if (previewMode === 'battle' || previewMode === 'battle_move' || previewMode === 'battle_attack' || previewMode === 'battle_bow' || previewMode === 'battle_cast') {
    app.gameState.party.push(createRecruitHero('raven', 4));
    app.gameState.party.push(createRecruitHero('aira', 5));
    app.startBattle('grp_woods_treant', 'preemptive', {});
    app.battleEngine.skipIntro();
    const kaien = app.battleEngine.getUnitById('kaien');
    const raven = app.battleEngine.getUnitById('raven');
    const aira = app.battleEngine.getUnitById('aira');
    const active = app.battleEngine.activeUnit;
    if (previewMode === 'battle_move' && kaien) {
      app.battleEngine.activeUnit = kaien;
      app.battleEngine.phase = 'PLAYER_COMMAND';
      app.battleEngine.beginMoveSelect();
      const dest = { col: Math.min(9, kaien.col + 3), row: Math.min(5, kaien.row + 1) };
      app.battleEngine.confirmMove(dest.col, dest.row);
      for (let i = 0; i < 16; i += 1) app.step(1 / 60);
    } else if (previewMode === 'battle_attack' && kaien) {
      const target = app.battleEngine.getEnemies(true)[0];
      if (target) {
        app.battleEngine.activeUnit = kaien;
        app.battleEngine.phase = 'PLAYER_COMMAND';
        kaien.col = Math.max(1, target.col - 1);
        kaien.row = target.row;
        kaien.visualX = kaien.col;
        kaien.visualY = kaien.row;
        app.battleEngine.executeAttack(target.col, target.row, { animate: true, ignoreRange: true });
        for (let i = 0; i < 11; i += 1) app.step(1 / 60);
      }
    } else if (previewMode === 'battle_bow' && raven) {
      const target = app.battleEngine.getEnemies(true)[0];
      if (target) {
        app.battleEngine.activeUnit = raven;
        app.battleEngine.phase = 'PLAYER_COMMAND';
        app.battleEngine.executeSkill('sk_piercing_arrow', target.col, target.row, { animate: true, ignoreRange: true });
        for (let i = 0; i < 12; i += 1) app.step(1 / 60);
      }
    } else if (previewMode === 'battle_cast' && aira) {
      const target = app.battleEngine.getEnemies(true)[0];
      if (target) {
        app.battleEngine.activeUnit = aira;
        app.battleEngine.phase = 'PLAYER_COMMAND';
        app.battleEngine.executeSkill('sk_thunder_arc', target.col, target.row, { animate: true, ignoreRange: true });
        for (let i = 0; i < 16; i += 1) app.step(1 / 60);
      }
    } else if (active) {
      const target = app.battleEngine.getEnemies(true)[0];
      active.cp = 156;
      if (target) {
        active.col = Math.max(1, target.col - 1);
        active.row = target.row;
        active.visualX = active.col;
        active.visualY = active.row;
        app.battleEngine.beginTargetSelect('skill', active.skills?.[0] || 'sk_gale_slash');
        app.battleUI.cursorCol = target.col;
        app.battleUI.cursorRow = target.row;
        app.battleUI.hoverCol = target.col;
        app.battleUI.hoverRow = target.row;
        app.battleUI.previewTiles = app.battleEngine.getAoEPreview(target.col, target.row);
      }
    }
  }
  app.render();
}

function bootInBrowser() {
  if (typeof document === 'undefined') return;
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const app = new GameApp(canvas);
  app.attachBrowser();
  if (typeof window !== 'undefined' && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const previewMode = params.get('preview');
    if (previewMode) {
      applyPreviewMode(app, previewMode);
    }
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootInBrowser);
  } else {
    bootInBrowser();
  }
}
