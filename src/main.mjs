import { fixJosa } from './core/korean.mjs';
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
import { applyHeroXp, computeClearRank, ensureBlessings, fillHeroVitals, normalizeLoadedState } from './core/progression.mjs';
import { getGuidePoint, guideLive } from './world/objective.mjs';
import { InputManager } from './core/input.mjs';
import { SaveManager } from './core/save.mjs';
import { getStarterParty, createRecruitHero } from './data/heroes.mjs';
import { ITEMS } from './data/items.mjs';
import { grantItem, recordKills, syncCodex } from './core/loot.mjs';
import { applyEffects } from './core/effects.mjs';
import { addBond, findHero, getBondLevel, joinRoster, restReserve } from './core/partyOps.mjs';
import { BOND_TITLES } from './data/bonds.mjs';
import { drawLootToast } from './ui/gearView.mjs';
import { buildEvent } from './data/events.mjs';
import { getDialogue } from './data/dialogues.mjs';
import { getMap } from './data/maps.mjs';
import { Renderer } from './gfx/renderer.mjs';
import { SOUND_OPTION_KEYS, SoundEngine, applySoundOptions } from './audio/soundEngine.mjs';
import { WorldEngine } from './world/worldEngine.mjs';
import { BattleEngine, inferBackdrop } from './combat/battleEngine.mjs';
import { captureBattle, isBattleSuspendPoint, restoreBattle, summarizeBattle } from './combat/battleSuspend.mjs';
import { getHeroDef } from './data/roster.mjs';
import { ENEMIES, getEnemyGroup } from './data/enemies.mjs';
import { DialogueUI } from './ui/dialogueUI.mjs';
import { BattleUI } from './ui/battleUI.mjs';
import { MenuUI } from './ui/menuUI.mjs';
import { MobileOverlayController } from './ui/mobileOverlay.mjs';
import { SaveBackupPanel } from './ui/backupPanel.mjs';
import { byInput, drawBadgePill, FONT_FAMILY, DISPLAY_FONT_FAMILY, setTouchUi, THEME_COLORS } from './ui/uiTheme.mjs';
import { hasGameFonts, loadGameFonts } from './core/fonts.mjs';

/** 자동 이동이 한 번에 지나가는 지도 수와, 돌아다니는 적을 다시 겨누는 횟수의 한도 */
const GUIDE_MAX_LEGS = 12;
const GUIDE_HUNT_RETRIES = 6;
const GUIDE_BOSS_NOTICE = '이 앞에 강한 적이 기다립니다. 채비가 되면 걸어 들어가세요';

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
    // 저장 백업 창(HTML). 문서가 없는 곳(시험)에서는 열리지 않는다
    this.backupPanel = options.backupPanel || new SaveBackupPanel(this.saveManager, this.input, {
      document: options.document,
      playSfx: (id) => this.soundEngine.playSfx(id),
    });

    this.gameState = createInitialGameState(getStarterParty());
    this.battleEngine = null;
    this.battleContext = null;
    // 전투 중간 저장을 마지막으로 남긴 엔진과 그 차례. 같은 차례를 두 번 쓰지 않는다
    this._suspendEngine = null;
    this._suspendMark = null;
    this.dialogueContext = null;
    this.activeShopType = 'weapon';
    this.returnSceneAfterDialogue = SCENES.FIELD;

    this.elapsedTime = 0;
    this.noticeText = '';
    this.noticeTimer = 0;
    /** 길 안내 따라 걷기(자동 이동) 중이면 { mapId, legs, … } */
    this.guideWalk = null;
    this._ambientAccum = new Map();
    this._mapCard = null;
    this._lootQueue = [];
    this._lootAge = 0;
    this._fade = 0;
    this._holdMoveTimer = 0;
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
    if (!this._visibilityBound && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      // 앱을 내리거나 탭을 바꾸면 소리도 멈춘다(안드로이드 앱은 화면이 가려져도 소리를 계속 낸다)
      this._visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        const hidden = document.visibilityState === 'hidden';
        this.soundEngine.setPaused?.(hidden);
        // 휴대폰에서 앱을 내리면 그대로 꺼질 수 있다. 그 자리를 자동 저장에 남긴다
        if (hidden) this.saveOnLeave();
      });
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('pagehide', () => this.saveOnLeave());
      }
    }
    if (typeof globalThis !== 'undefined') {
      globalThis.__GAME__ = this.getDebugApi();
    }
    if (this._running) return;
    this.renderer._preloadTiles();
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
    this.noticeText = text ? fixJosa(text) : text;
    this.noticeTimer = duration;
  }

  /** 손에 넣은 물건을 큰 그림으로 알린다. 여러 개면 차례로 보여 준다. */
  showLoot(itemId, qty = 1, title = '획득') {
    const def = ITEMS[itemId];
    if (!def) return;
    const isNew = syncCodex(this.gameState) > 0;
    this._lootQueue.push({ def, qty, title, isNew });
    if (this._lootQueue.length === 1) this._lootAge = 0;
  }

  /** 물건을 주고 알린다. */
  giveItem(itemId, qty = 1, title = '획득') {
    const known = Boolean(this.gameState.codex?.items?.[itemId]);
    if (!grantItem(this.gameState, itemId, qty)) return;
    this.worldEngine.recordQuestCollect(this.gameState, itemId, qty);
    this._lootQueue.push({ def: ITEMS[itemId], qty, title, isNew: !known });
    if (this._lootQueue.length === 1) this._lootAge = 0;
  }

  _lootDuration() {
    const rank = { common: 0, uncommon: 0, rare: 0.3, epic: 0.7, legendary: 1.2 }[this._lootQueue[0]?.def.rarity] || 0;
    return (this._lootQueue.length > 2 ? 1.3 : 2.1) + rank;
  }

  _applyOptions() {
    applySoundOptions(this.soundEngine, this.gameState.options);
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
    this._preloadGroups([...(map?.symbols || []), ...(map?.triggers || [])].map((e) => e.groupId));
  }

  _preloadGroups(groupIds) {
    const groups = groupIds.filter(Boolean).map((id) => getEnemyGroup(id)).filter(Boolean);
    const foes = groups.flatMap((g) => g.members.map((m) => ENEMIES[m.enemyId]?.spriteId));
    const heroes = (this.gameState.party || []).map((h) => getHeroDef(h.id)?.spriteId || h.id);
    this.renderer.preloadBattle?.([...foes, ...heroes], groups.map((g) => g.backdrop || inferBackdrop(g.id)));
  }

  startNewGame({ skipIntro = false, difficulty = null } = {}) {
    // 소리 설정은 새 게임에도 이어 간다
    const prevOptions = this.gameState?.options || {};
    this.gameState = createInitialGameState(getStarterParty());
    if (difficulty) this.gameState.options.difficulty = difficulty;
    for (const key of SOUND_OPTION_KEYS) {
      if (prevOptions[key] !== undefined) this.gameState.options[key] = prevOptions[key];
    }
    this._lootQueue = [];
    this._pendingAutoSave = false;
    this._guideResume = false;
    syncCodex(this.gameState);
    for (const hero of this.gameState.party) fillHeroVitals(hero);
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

  /** 지금 있는 곳을 자동 저장 칸에 남긴다. */
  _autoSave() {
    const mapName = getMap(this.gameState?.world?.mapId)?.name || '';
    try {
      this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, mapName);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 앱을 내리거나 닫을 때. 들판과 그 위의 창(메뉴·상점·길드)에서만 저장한다.
   * 전투 도중에는 아군 차례마다 따로 남기는 전투 중간 저장이 그 몫을 한다(_maybeSuspendBattle).
   * 대화 도중에는 저장하지 않는다: 그 직전의 자동 저장으로 돌아간다.
   */
  saveOnLeave() {
    const scene = this.gameState?.scene;
    if (![SCENES.FIELD, SCENES.MENU, SCENES.SHOP, SCENES.GUILD].includes(scene)) return false;
    return this._autoSave();
  }

  loadFromSlot(slotId) {
    const loaded = this.saveManager.load(slotId);
    if (!loaded || !loaded.state) {
      this.showNotice('저장 데이터를 불러올 수 없습니다.');
      return false;
    }
    // 다른 저장을 골랐다. 멈춘 전투는 그 저장과 이어지지 않는다
    this.saveManager.clearSuspend();
    this.gameState = normalizeLoadedState(loaded.state);
    this.gameState.scene = SCENES.FIELD;
    this._lootQueue = [];
    this._pendingAutoSave = false;
    this._guideResume = false;
    this._applyOptions();
    this.battleEngine = null;
    this.battleContext = null;
    this.worldEngine.resetForState(this.gameState);
    this.renderer.getParticleSystem().clear();
    this._showMapCard(getMap(this.gameState.world.mapId));
    this._playMapBgm();
    this.showNotice('저장 데이터를 불러왔습니다!');
    return true;
  }

  /**
   * 저장 백업 창을 연다. 불러오기는 타이틀에서만 한다(게임 중에 바꾸면 자동 저장이 곧 덮어쓴다).
   * 창을 열 수 없는 곳(문서가 없는 시험 등)에서는 알림만 띄운다.
   */
  openBackup(allowImport = false) {
    const ok = this.backupPanel?.open?.({ allowImport: Boolean(allowImport) && this.gameState.scene === SCENES.TITLE });
    if (!ok) this.showNotice('이 화면에서는 저장 백업 창을 열 수 없습니다.', 2);
    return Boolean(ok);
  }

  /** 지도에 들어설 때 화면이 밝아지며 지명이 떠오른다. */
  _showMapCard(map) {
    this._fade = 1;
    this._mapCard = map ? { name: map.name, subtitle: map.subtitle || '', time: 0, duration: 2.6 } : null;
  }

  startDialogue(dialogueId, context = null, returnScene = SCENES.FIELD) {
    this.worldEngine.clearMoveTarget?.();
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
        const next = this._queuedEvent;
        this._queuedEvent = null;
        if (next) this.startEvent(next);
      },
    });
  }

  /**
   * 사건을 시작한다. 지금 벌어질 일이 없으면 false를 돌려주고, 부른 쪽은 평소 대화를 잇는다.
   * context: { npc, node, trigger, defaultDialogueId }
   */
  startEvent(eventId, context = {}) {
    const steps = buildEvent(eventId, this.gameState, {
      ...context,
      rng: this.rng,
      bondLevel: (heroId) => getBondLevel(this.gameState, heroId),
      defaultLines: context.defaultDialogueId ? getDialogue(context.defaultDialogueId) : [],
    });
    if (!steps?.length) return false;
    this.startDialogue(steps, context, SCENES.FIELD);
    return true;
  }

  _runEffects(list) {
    const res = applyEffects(this.gameState, list);
    for (const l of res.loot) {
      this.worldEngine.recordQuestCollect(this.gameState, l.itemId, l.qty);
      this.showLoot(l.itemId, l.qty, l.title || '획득');
    }
    if (res.gold !== 0 && !res.commands.some((c) => c.notice)) this.showNotice(res.gold > 0 ? `${res.gold} G를 얻었다!` : `${-res.gold} G를 썼다`, 2.6);
    if (res.bondUps.length > 0) {
      const { heroId, level } = res.bondUps[0];
      this.showNotice(`${findHero(this.gameState, heroId)?.name}와(과) ${BOND_TITLES[level]}이(가) 되었다!`, 3.4);
      this.soundEngine.playSfx('levelup');
    }
    for (const c of res.commands) {
      if (c.sfx) this.soundEngine.playSfx(c.sfx);
      if (c.notice) this.showNotice(c.notice, 3.2);
      if (c.recruit) this._recruit(c.recruit, { level: c.level, matchLevel: true });
      if (c.event) this._queuedEvent = c.event;
      if (c.shop) this._handleDialogueAction({ type: 'open_shop', shopType: c.shop });
      if (c.battle) this.startBattle(c.battle, c.mode || 'normal', { afterEvent: c.after || null });
    }
  }

  /** 동료 합류. 먼저 만났든 늦게 만났든 일행과 어깨를 나란히 한다. */
  _recruit(heroId, { level = 3, matchLevel = false } = {}) {
    if (!heroId) return;
    let hero = findHero(this.gameState, heroId);
    if (hero && !hero.guest) return;
    if (hero) delete hero.guest; // 먼저 어깨를 나란히 한 손님이 정식으로 합류한다
    else hero = this._addHero(heroId, { level, matchLevel });
    const active = this.gameState.party.includes(hero);
    syncCodex(this.gameState);
    if (heroId === 'raven') this.gameState.flags.ravenJoined = true;
    if (heroId === 'aira') this.gameState.flags.airaJoined = true;
    this.soundEngine.playSfx('levelup');
    this.showNotice(active ? `${hero.name}이(가) 파티에 합류했습니다!` : `${hero.name} 합류! 메뉴의 [동료]에서 함께 싸울 사람을 고르세요`, 4.2);
  }

  _addHero(heroId, { level = 3, matchLevel = false } = {}) {
    const avg = Math.floor(this.gameState.party.reduce((s, h) => s + h.level, 0) / this.gameState.party.length);
    const hero = createRecruitHero(heroId, matchLevel ? Math.max(level, avg) : level);
    // 먼저 푼 퍼즐의 축복은 나중에 합류한 동료에게도 돌아간다
    ensureBlessings(hero, this.gameState.flags);
    fillHeroVitals(hero);
    joinRoster(this.gameState, hero);
    return hero;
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
        this._recruit(action.heroId, action);
        break;
      }
      case 'effects': {
        this._runEffects(action.list);
        break;
      }
      case 'start_battle': {
        const ctx = this.dialogueContext || {};
        this.startBattle(action.groupId, action.mode || 'normal', ctx);
        break;
      }
      case 'heal_party': {
        this.worldEngine.restoreParty(this.gameState);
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
        this.gameState.clearRank = computeClearRank(this.gameState);
        this.gameState.scene = SCENES.ENDING;
        this.soundEngine.playBgm('victory');
        break;
      }
      default:
        break;
    }
  }

  /** 엔딩 뒤에도 여행은 이어진다. 마을에서 깨어나 남은 곳을 마저 둘러본다. */
  _continueAfterEnding() {
    const state = this.gameState;
    state.flags.postGame = true;
    this.worldEngine.initMap(state, 'elmheart_town', 'default');
    this.worldEngine.restoreParty(state);
    state.scene = SCENES.FIELD;
    this._showMapCard(getMap('elmheart_town'));
    this._playMapBgm();
    this.showNotice('여명이 밝았다. 남은 이야기를 마저 찾아가 보자', 4);
    this.saveManager.save(SAVE_SLOTS.AUTO, state, getMap('elmheart_town')?.name || '');
  }

  startBattle(groupId, mode = 'normal', context = {}) {
    // 길 안내를 따라 걷다 들판의 적과 부딪혔으면, 이긴 뒤에 이어서 걷는다
    this._guideResume = Boolean(this.guideWalk && context.symbolId);
    this.battleContext = {
      groupId,
      mode,
      symbolId: context.symbolId || null,
      trigger: context.trigger || null,
      afterEvent: context.afterEvent || null,
    };
    this.gameState.scene = SCENES.BATTLE;

    // 이야기 속에서 함께 싸우는 손님. 지면 저장된 때로 돌아가므로 이겨야만 일행에 남는다
    const { ally } = getEnemyGroup(groupId) || {};
    if (ally && !findHero(this.gameState, ally.heroId)) this._addHero(ally.heroId, ally).guest = true;

    this.battleEngine = this._createBattleEngine(groupId, mode, context);
    this.soundEngine.playBgm(this.battleEngine.bgm || 'battle');
    this._preloadGroups([this.battleEngine.groupId]);
  }

  _createBattleEngine(groupId, mode, context = {}, extra = {}) {
    const particles = this.renderer.getParticleSystem();
    return new BattleEngine(this.gameState, groupId, {
      ...extra,
      mode,
      battleSpeed: this.gameState.options?.battleSpeed,
      shortCinematics: Boolean(this.gameState.options?.shortCinematics),
      rng: this.rng,
      audio: this.soundEngine,
      particles,
      canFlee: Boolean(context.symbolId),
      onBattleEnd: (res) => {
        if (res?.result === 'fled') this._finalizeFlee(res.stolen);
        else if (res?.result === 'victory') this._settleVictory(res.summary);
      },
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
  }

  /**
   * 아군 차례가 막 시작되면 전장을 따로 남긴다. 앱이 꺼져도 타이틀의 [이어하기]에서 그 차례부터 다시 한다.
   * 진 싸움은 남기지 않는다: 다시 도전하면 처음부터, 그만두면 전투 직전의 자동 저장으로 돌아간다.
   */
  _maybeSuspendBattle() {
    const engine = this.battleEngine;
    if (!engine || this.gameState.scene !== SCENES.BATTLE) return false;
    if (engine.phase === 'DEFEAT') {
      if (this._suspendEngine !== engine || this._suspendMark !== 'defeat') {
        this._suspendEngine = engine;
        this._suspendMark = 'defeat';
        this.saveManager.clearSuspend();
      }
      return false;
    }
    if (!isBattleSuspendPoint(engine)) return false;
    const mark = `${engine.retryCount || 0}:${engine.turnsTaken}`;
    if (this._suspendEngine === engine && this._suspendMark === mark) return false;
    this._suspendEngine = engine;
    this._suspendMark = mark;
    try {
      this.saveManager.saveSuspend({
        state: this.gameState,
        context: { ...this.battleContext, guideResume: Boolean(this._guideResume) },
        battle: captureBattle(engine),
        summary: summarizeBattle(engine),
        mapTitle: getMap(this.gameState.world?.mapId)?.name || '',
      });
      return true;
    } catch {
      // 기기 저장 공간이 모자라도 싸움은 계속된다. 전투 직전의 자동 저장은 남아 있다
      return false;
    }
  }

  /** 타이틀의 [이어하기]에서 멈춘 전투를 골랐을 때. 이을 수 없으면 전투 직전의 자동 저장을 불러온다. */
  resumeSuspendedBattle() {
    const data = this.saveManager.loadSuspend();
    const ctx = data?.context || {};
    if (!data || !getEnemyGroup(ctx.groupId)) return this._resumeFallback();
    try {
      this.gameState = normalizeLoadedState(data.state);
      this._lootQueue = [];
      this._pendingAutoSave = false;
      this._queuedEvent = null;
      this.guideWalk = null;
      this._guideResume = Boolean(ctx.guideResume);
      this._applyOptions();
      this.worldEngine.resetForState(this.gameState);
      this.renderer.getParticleSystem().clear();
      this.battleContext = {
        groupId: ctx.groupId,
        mode: ctx.mode || 'normal',
        symbolId: ctx.symbolId || null,
        trigger: ctx.trigger || null,
        afterEvent: ctx.afterEvent || null,
      };
      this.gameState.scene = SCENES.BATTLE;
      const engine = this._createBattleEngine(ctx.groupId, this.battleContext.mode, this.battleContext, { resume: true });
      restoreBattle(engine, data.battle);
      this.battleEngine = engine;
      this.battleUI.resetForBattle?.();
      this._suspendEngine = engine;
      this._suspendMark = `${engine.retryCount || 0}:${engine.turnsTaken}`;
      this.soundEngine.playBgm(engine.bgm || 'battle');
      this._preloadGroups([engine.groupId]);
      return true;
    } catch {
      return this._resumeFallback();
    }
  }

  _resumeFallback() {
    this.saveManager.clearSuspend();
    this.battleEngine = null;
    this.battleContext = null;
    if (this.saveManager.getSlotSummary(SAVE_SLOTS.AUTO) && this.loadFromSlot(SAVE_SLOTS.AUTO)) {
      this.showNotice('멈춘 전투를 이을 수 없어 전투 직전의 자동 저장을 불러왔습니다', 3.6);
      return true;
    }
    this.gameState.scene = SCENES.TITLE;
    this.menuUI.resetTitleCursor?.();
    this.showNotice('멈춘 전투를 이을 수 없습니다', 3);
    return false;
  }

  /** 승리 화면이 뜨는 순간: 도감·인연·쉬는 동료의 몫을 정리한다. */
  _settleVictory(summary) {
    const engine = this.battleEngine;
    const state = this.gameState;
    recordKills(state, engine?.enemiesKilled || []);
    syncCodex(state);
    const ups = [];
    for (const hero of state.party) {
      const level = addBond(state, hero.id, summary?.isBoss ? 22 : 6);
      if (level) ups.push({ name: hero.name, level, title: BOND_TITLES[level] });
    }
    if (summary) summary.bondUps = ups;
    // 쉬는 동료는 경험치의 70%를 나눠 받는다
    for (const hero of state.reserve || []) applyHeroXp(hero, Math.round((summary?.xpGained || 0) * 0.7));
    restReserve(state);
  }

  _finalizeFlee(stolen = []) {
    const ctx = this.battleContext || {};
    this.battleEngine = null;
    this.battleContext = null;
    this.saveManager.clearSuspend();
    if (ctx.symbolId) this.worldEngine.retreatFrom(ctx.symbolId);
    this.gameState.scene = SCENES.FIELD;
    this._playMapBgm();
    for (const itemId of stolen) this.giveItem(itemId, 1, '훔친 물건');
    this.showNotice('무사히 달아났다. 적이 잠시 추격을 멈췄다.', 2.6);
    this._resumeGuideWalk();
  }

  _finalizeBattleVictory() {
    const ctx = this.battleContext || {};
    if (ctx.symbolId) {
      this.gameState.world.defeatedSymbols[ctx.symbolId] = true;
      this.gameState.world.defeatedAt = { ...this.gameState.world.defeatedAt, [ctx.symbolId]: this.gameState.playTimeSec || 0 };
    }
    if (ctx.groupId === 'grp_lake_alpha') this.gameState.flags.alphaDefeated = true;
    if (ctx.trigger?.battleGroupId === ctx.groupId && ctx.trigger.onceFlag) this.gameState.flags[ctx.trigger.onceFlag] = true;
    for (const itemId of ctx.trigger?.winItems || []) this.giveItem(itemId, 1, '되찾은 물건');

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

    // 이긴 뒤 들판으로 돌아오면 자동 저장한다. 싸움 뒤 대화나 사건이 있으면 그것이 끝난 뒤에 한다.
    // 그 자동 저장이 전투 중간 저장을 지운다. 그 전에 앱이 꺼지면 마지막 차례부터 다시 이긴다.
    // 마지막 결전 뒤에는 엔딩이 저장을 맡는다
    if (ctx.groupId !== 'grp_sanctum_valen') this._pendingAutoSave = true;
    else this.saveManager.clearSuspend();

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

    if (ctx.afterEvent && this.startEvent(ctx.afterEvent)) {
      this._guideResume = false;
      return;
    }
    if (afterDlg) {
      this._guideResume = false;
      this.startDialogue(afterDlg, { afterBattle: true }, SCENES.FIELD);
    } else {
      this.gameState.scene = SCENES.FIELD;
      this._playMapBgm();
      this._resumeGuideWalk();
    }
  }

  /** 길을 따라 걷다 들판의 적과 싸웠으면, 싸움이 끝난 뒤 이어서 걷는다. */
  _resumeGuideWalk() {
    const resume = this._guideResume;
    this._guideResume = false;
    if (!resume || this.guideWalk || this.gameState.scene !== SCENES.FIELD) return false;
    if (!getGuidePoint(this.gameState, guideLive(this.worldEngine, this.gameState))) return false;
    this.guideWalk = { mapId: null, legs: 0, retries: 0, retarget: 0, kind: null, zone: false };
    if (!this._guideWalkLeg()) return false;
    if (this.guideWalk) this.showNotice('자동 이동을 이어 갑니다', 1.6);
    return true;
  }

  _buildWorldCallbacks() {
    return {
      onStep: (pos) => {
        this.soundEngine.playSfx('step');
        if (pos) this._spawnFootstep(pos);
      },
      onMapChanged: (nextMap) => {
        this._playMapBgm();
        this.renderer.getParticleSystem().clear();
        this._showMapCard(nextMap);
        // 처음 마을 밖으로 나설 때 한 번만, 달리는 법을 일러 준다
        if (nextMap.id === 'windwhisper_road' && !this.gameState.flags.ravenJoined && !this.gameState.flags.sprintTip) {
          this.gameState.flags.sprintTip = true;
          this.showNotice(byInput('Shift를 누른 채 움직이면 달릴 수 있습니다', '오른쪽 [달리기]를 켜면 달릴 수 있습니다'), 4.5);
        }
        this.saveManager.save(SAVE_SLOTS.AUTO, this.gameState, nextMap.name);
      },
      onDialogue: (dialogueId, ctx) => {
        // 여러 곳에 놓인 같은 사물(여신상, 치유석)은 그 자리의 이름으로 말한다
        const raw = typeof dialogueId === 'string' && ctx?.node?.name ? getDialogue(dialogueId) : null;
        const steps = raw?.some((s) => s.nodeSpeaker)
          ? raw.map((s) => (s.nodeSpeaker ? { ...s, speaker: ctx.node.name } : s))
          : dialogueId;
        this.startDialogue(steps, ctx, SCENES.FIELD);
      },
      onTrigger: (trg) => {
        // 강적 앞: 대화나 첫 아군 차례(전투 중간 저장) 전에 앱이 꺼져도 이 자리부터 다시 할 수 있게 남긴다
        if (trg.battleGroupId) this._autoSave();
        if (trg.eventId) {
          this.startEvent(trg.eventId, { trigger: trg });
        } else if (trg.dialogueId) {
          const raw = getDialogue(trg.dialogueId);
          // 강적과의 대화가 끝나면 곧바로 전투로 이어진다
          const fights = trg.battleGroupId && !raw.some((s) => s.action?.type === 'start_battle' || s.choices);
          const steps = fights ? raw.map((s, i) => (i === raw.length - 1 ? { ...s, action: { type: 'start_battle', groupId: trg.battleGroupId } } : s)) : trg.dialogueId;
          this.startDialogue(steps, { trigger: trg }, SCENES.FIELD);
        } else if (trg.battleGroupId) {
          this.startBattle(trg.battleGroupId, 'normal', { trigger: trg });
        }
      },
      onEncounter: (enc) => {
        this.soundEngine.playSfx('confirm');
        this._autoSave();
        this.startBattle(enc.groupId, enc.advantage || 'normal', { symbolId: enc.symbolId });
      },
      onEvent: (eventId, ctx) => this.startEvent(eventId, ctx),
      onSearchFound: (node) => {
        this.soundEngine.playSfx('chest');
        if (node.itemId) this.showLoot(node.itemId, node.qty || 1, node.name);
        if (node.gold) this.showNotice(`${node.name}에서 ${node.gold} G를 찾았다!`, 2.6);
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
        if (chest.itemId) this.showLoot(chest.itemId, chest.qty || 1, '보물상자');
        if (chest.gold) this.showNotice(`${chest.gold} G를 얻었다!`, 3.0);
      },
      onSwitchFlipped: (sw) => {
        this.soundEngine.playSfx('switch');
        this.showNotice(`${sw.name || '장치'} 작동!`, 2.6);
      },
      onNodeCollected: (node) => {
        this.soundEngine.playSfx('confirm');
        if (node.itemId) this.showLoot(node.itemId, node.qty || 1, node.name || '획득');
      },
      onNotice: (msg) => {
        this.showNotice(msg, 2.2);
      },
    };
  }

  /** 밟은 바닥에 맞는 흙먼지·풀잎. 달릴 때 더 많이 인다. */
  _spawnFootstep({ x, y, sprint }) {
    const map = getMap(this.gameState.world.mapId);
    const tx = Math.floor((x + TILE_SIZE / 2) / TILE_SIZE);
    const ty = Math.floor((y + TILE_SIZE / 2) / TILE_SIZE);
    const ground = String(map?.ground?.[ty]?.[tx] || '');
    const tint = ground.includes('grass') ? '#a8c878'
      : ground.includes('dirt') || ground.includes('sand') ? '#d6b98a'
        : ground.includes('carpet') ? null
          : '#c9c6cf';
    if (!tint || (!sprint && !ground.includes('dirt'))) return;
    this.renderer.getParticleSystem().spawnDust(x + TILE_SIZE / 2, y + TILE_SIZE - 3, sprint ? 3 : 1, tint);
  }

  _updateAmbient(dt, map) {
    const mix = Array.isArray(map?.ambient) ? map.ambient : map?.ambient && map.ambient !== 'none' ? [{ kind: map.ambient, interval: 0.35 }] : [];
    if (mix.length === 0) return;
    const particles = this.renderer.getParticleSystem();
    for (const entry of mix) {
      const acc = (this._ambientAccum.get(entry.kind) || 0) + dt;
      if (acc < entry.interval) {
        this._ambientAccum.set(entry.kind, acc);
        continue;
      }
      this._ambientAccum.set(entry.kind, 0);
      const cam = this.renderer._resolveFieldCamera(this.worldEngine, this.gameState, map.width, map.height);
      particles.spawnAmbient(entry.kind, cam.camX, cam.camY, this.renderer.fieldViewWidth, this.renderer.fieldViewHeight);
    }
  }

  /** 화면 위 길잡이: 다음 목표 지점과 새 이야기가 있는 주민. */
  _getFieldHints() {
    if (this.gameState.scene !== SCENES.FIELD) return null;
    const talkIds = new Set();
    for (const npc of this.worldEngine.getActiveNpcs(this.gameState)) {
      if (this.worldEngine.hasFreshDialogue(this.gameState, npc)) talkIds.add(npc.id);
    }
    return { guide: getGuidePoint(this.gameState, guideLive(this.worldEngine, this.gameState)), talkIds };
  }

  /**
   * 길 안내 따라 걷기. 목표 지점까지, 출구를 지나 다음 지도까지 이어서 걷는다.
   * 싸움·대화·메뉴가 열리거나 손으로 움직이면 멈춘다. 보스 자리 앞에서도 멈춘다.
   * @returns {boolean} 걷기 시작했으면 true
   */
  toggleGuideWalk() {
    if (this.guideWalk) {
      this.guideWalk = null;
      this.worldEngine.clearMoveTarget();
      this.soundEngine.playSfx('cancel');
      this.showNotice('자동 이동을 멈췄습니다', 1.6);
      return false;
    }
    if (this.gameState.scene !== SCENES.FIELD) return false;
    this.guideWalk = { mapId: null, legs: 0, retries: 0, retarget: 0, kind: null, zone: false };
    const ok = this._guideWalkLeg();
    if (ok) this.soundEngine.playSfx('confirm');
    return ok;
  }

  /** 지금 지도에서 다음 안내 지점까지 한 구간을 걷기 시작한다. */
  _guideWalkLeg() {
    const gw = this.guideWalk;
    const guide = getGuidePoint(this.gameState, guideLive(this.worldEngine, this.gameState));
    const result = guide ? this.worldEngine.walkToGuide(this.gameState, guide) : false;
    if (result === 'near') {
      this.guideWalk = null;
      this.showNotice(GUIDE_BOSS_NOTICE, 3.4);
      return true;
    }
    if (!result) {
      this.guideWalk = null;
      this.soundEngine.playSfx('cancel');
      this.showNotice(guide ? '목표까지 걸어갈 길을 찾지 못했습니다' : '지금은 따라갈 목표 지점이 없습니다', 2.4);
      return false;
    }
    gw.mapId = this.gameState.world.mapId;
    gw.kind = guide.kind;
    gw.zone = Boolean(guide.zone);
    gw.retarget = 0;
    return true;
  }

  /** 매 프레임: 지도를 넘었으면 다음 구간, 길이 끝났으면 멈춘다. */
  _updateGuideWalk(dt) {
    const gw = this.guideWalk;
    if (!gw) return;
    if (this.gameState.scene !== SCENES.FIELD) {
      this.guideWalk = null;
      return;
    }
    if (this.gameState.world.mapId !== gw.mapId) {
      gw.legs += 1;
      if (gw.legs > GUIDE_MAX_LEGS) this.guideWalk = null;
      else this._guideWalkLeg();
      return;
    }
    if (this.worldEngine.moveTarget) {
      // 돌아다니는 적은 자리를 바꾸므로 가끔 다시 겨눈다
      gw.retarget += dt;
      if (gw.kind === 'hunt' && gw.retarget >= 0.8) this._guideWalkLeg();
      return;
    }
    const reason = this.worldEngine.moveEndReason;
    if (reason === 'arrived' && gw.kind === 'hunt' && gw.retries < GUIDE_HUNT_RETRIES) {
      gw.retries += 1;
      this._guideWalkLeg();
      return;
    }
    this.guideWalk = null;
    if (reason === 'arrived' && gw.zone) this.showNotice(GUIDE_BOSS_NOTICE, 3.4);
    else if (reason === 'stuck') this.showNotice('길이 막혀 자동 이동을 멈췄습니다', 2.2);
  }

  /** 필드를 누르면 그곳으로 걸어간다. 누른 채 끌면 손가락을 따라온다. */
  _handleFieldPointer(dt) {
    const mouse = this.input.mouse;
    if (!mouse) return false;
    const clicked = Boolean(mouse.justClicked);
    if (!clicked) {
      if (!mouse.down || !this.worldEngine.moveTarget || this.worldEngine.moveTarget.face) return false;
      this._holdMoveTimer -= dt;
      if (this._holdMoveTimer > 0) return false;
    }
    this._holdMoveTimer = 0.18;
    const map = this.worldEngine.getMapForState(this.gameState);
    if (!map) return false;
    const cam = this.renderer._resolveFieldCamera(this.worldEngine, this.gameState, map.width, map.height);
    const rawX = mouse.x + (this.renderer.uiOffsetX || 0);
    const wx = cam.camX + (rawX / this.renderer.displayWidth) * this.renderer.fieldViewWidth;
    const wy = cam.camY + (mouse.y / this.renderer.displayHeight) * this.renderer.fieldViewHeight;
    const ok = this.worldEngine.setMoveTarget(this.gameState, wx, wy);
    if (clicked) this.soundEngine.playSfx(ok ? 'cursor' : 'cancel');
    return ok;
  }

  _openMenu() {
    syncCodex(this.gameState);
    this.gameState.scene = SCENES.MENU;
  }

  /** 귀환의 깃털: 마지막으로 들른 마을로 돌아간다. */
  _warpToTown() {
    const town = this.gameState.world.lastTown || 'elmheart_town';
    this.gameState.scene = SCENES.FIELD;
    this.worldEngine.initMap(this.gameState, town, 'default');
    this.renderer.getParticleSystem().clear();
    this._showMapCard(getMap(town));
    this._playMapBgm();
    this.showNotice('깃털이 바람에 흩어지며 마을로 이끌었다.', 2.6);
  }

  step(dt = 1 / 60) {
    this.elapsedTime += dt;
    if (this.guideWalk && this.gameState.scene !== SCENES.FIELD) this.guideWalk = null;
    if (this._pendingAutoSave && this.gameState.scene === SCENES.FIELD && !this._queuedEvent) {
      this._pendingAutoSave = false;
      this._autoSave();
    }
    if (this.noticeTimer > 0) {
      this.noticeTimer = Math.max(0, this.noticeTimer - dt);
    }

    if (this._lootQueue.length > 0 && (this.gameState.scene === SCENES.FIELD || this.gameState.scene === SCENES.DIALOGUE)) {
      this._lootAge += dt;
      if (this._lootAge >= this._lootDuration()) {
        this._lootQueue.shift();
        this._lootAge = 0;
      }
    }
    if (this._fade > 0) this._fade = Math.max(0, this._fade - dt * 2.4);
    if (this._mapCard) {
      this._mapCard.time += dt;
      if (this._mapCard.time >= this._mapCard.duration) this._mapCard = null;
    }

    const particles = this.renderer.getParticleSystem();
    particles.update(dt);
    this.input.updateVirtualControls?.(dt);
    this.mobileOverlay?.syncState?.(this.gameState.scene, this.battleEngine?.phase, this.menuUI, { cinematic: Boolean(this.battleEngine?.ultCutIn) });
    setTouchUi(this.mobileOverlay?.isVisible?.() || this.input.mouse?.isTouch);

    const scene = this.gameState.scene;
    if (scene !== SCENES.TITLE && scene !== SCENES.ENDING) {
      this.gameState.playTimeSec = (this.gameState.playTimeSec || 0) + dt;
    }

    if (scene === SCENES.TITLE) {
      this.menuUI.updateTitle(dt, this.input, this.gameState, this.saveManager, {
        onNewGame: (opts) => this.startNewGame(opts),
        onLoadGame: (slotId) => this.loadFromSlot(slotId),
        onResumeBattle: () => this.resumeSuspendedBattle(),
        onBackup: () => this.openBackup(true),
      });
    } else if (scene === SCENES.FIELD) {
      const map = this.worldEngine.getMapForState(this.gameState);
      this._updateAmbient(dt, map);

      this.menuUI.guideWalking = Boolean(this.guideWalk);
      const hudConsumed = this.menuUI.updateFieldHud(dt, this.input, this.worldEngine, this.gameState, {
        onOpenMenu: () => {
          this._openMenu();
        },
        onGuideWalk: () => this.toggleGuideWalk(),
        onToggleMute: () => {
          this.soundEngine.toggleMute();
          this.showNotice(this.soundEngine.isMuted() ? '사운드 음소거됨' : '사운드 켜짐', 1.6);
        },
      });

      if (!hudConsumed) {
        if (this.input.isCancelPressed()) {
          this.soundEngine.playSfx('confirm');
          this._openMenu();
        } else if (this.input.isConfirmPressed()) {
          this.worldEngine.clearMoveTarget();
          this.worldEngine.interact(this.gameState, this._buildWorldCallbacks());
        } else {
          // 화면을 눌러 직접 걸으면 자동 이동은 거기서 끝난다
          if (this.guideWalk && this.input.mouse?.justClicked) this.guideWalk = null;
          this._handleFieldPointer(dt);
          this.worldEngine.update(dt, this.input, this.gameState, this._buildWorldCallbacks());
          this._updateGuideWalk(dt);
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
        onLoadGame: (slotId) => this.loadFromSlot(slotId),
        onOption: (key) => {
          if (SOUND_OPTION_KEYS.includes(key)) this._applyOptions();
        },
        onWarp: () => this._warpToTown(),
        onBackup: () => this.openBackup(false),
        onTitle: () => {
          this.gameState.scene = SCENES.TITLE;
          this.menuUI.resetTitleCursor?.();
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
        onQuestClaimed: (quest) => {
          for (const r of quest.rewardItems || []) this.showLoot(r.itemId, r.qty || 1, '의뢰 보상');
        },
        onClose: () => {
          this.gameState.scene = SCENES.FIELD;
        },
      });
    } else if (scene === SCENES.BATTLE) {
      if (this.battleEngine) {
        this.battleEngine.update(dt);
        this._maybeSuspendBattle();
        this.battleUI.update(dt, this.input, this.battleEngine, {
          onVictoryConfirm: () => this._finalizeBattleVictory(),
          onRetry: (opts) => {
            this.battleEngine.retryBattle(opts);
          },
          canLoad: () => Boolean(this.saveManager.getSlotSummary(SAVE_SLOTS.AUTO)),
          onLoad: () => this.loadFromSlot(SAVE_SLOTS.AUTO),
          onTitle: () => {
            this.battleEngine = null;
            this.battleContext = null;
            this.gameState.scene = SCENES.TITLE;
            this.menuUI.resetTitleCursor?.();
            this.soundEngine.playBgm('title');
          },
        });
      }
    } else if (scene === SCENES.ENDING) {
      this.menuUI.updateEnding(dt, this.input, this.gameState, this.saveManager, {
        onSaveClear: () => {
          this.saveManager.save(SAVE_SLOTS.SLOT_1, this.gameState, '클리어 데이터');
        },
        onContinue: () => this._continueAfterEnding(),
        onTitle: () => {
          this.gameState.scene = SCENES.TITLE;
          this.menuUI.resetTitleCursor?.();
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
        const titleImg = this.renderer.getTitleBgImage();
        this.renderer.drawWidescreenBackdrop(titleImg?.complete && titleImg.naturalWidth > 0 ? titleImg : null, { soft: 48 });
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
      this.renderer.renderField(this.worldEngine, this.gameState, this.elapsedTime, this._getFieldHints());
      this.renderer.blitToDisplay();

      withUiOffset(() => {
        if (scene === SCENES.FIELD) {
          this.menuUI.renderFieldHud(displayCtx, this.worldEngine, this.gameState, this.elapsedTime);
          const facingPrompt = this.worldEngine.getFacingInteraction?.(this.gameState);
          if (facingPrompt) {
            const label = `[${this.mobileOverlay?.isVisible?.() ? 'A' : 'Z · 클릭'}] ${facingPrompt.targetName} — ${facingPrompt.actionLabel}`;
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

    if (scene === SCENES.FIELD || scene === SCENES.DIALOGUE) {
      this._renderMapCard(displayCtx, withUiOffset);
    }

    if (this._lootQueue.length > 0 && (scene === SCENES.FIELD || scene === SCENES.DIALOGUE)) {
      withUiOffset(() => drawLootToast(displayCtx, this.renderer, this._lootQueue[0], this._lootAge, this._lootDuration()));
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

  _renderMapCard(ctx, withUiOffset) {
    if (this._fade > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this._fade);
      ctx.fillStyle = '#0a0608';
      ctx.fillRect(0, 0, this.renderer.displayWidth, this.renderer.displayHeight);
      ctx.restore();
    }
    const card = this._mapCard;
    if (!card || this.gameState.scene !== SCENES.FIELD) return;
    const inT = Math.min(1, card.time / 0.45);
    const outT = Math.min(1, Math.max(0, (card.duration - card.time) / 0.55));
    const alpha = Math.min(inT, outT);
    if (alpha <= 0) return;
    withUiOffset(() => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = DISPLAY_WIDTH / 2;
      const y = 196 - (1 - inT) * 14;
      const half = 250 * (0.4 + 0.6 * inT);
      ctx.fillStyle = 'rgba(10, 6, 8, 0.50)';
      ctx.fillRect(cx - half - 40, y - 40, (half + 40) * 2, 92);
      ctx.fillStyle = THEME_COLORS.goldBright;
      ctx.fillRect(cx - half, y - 40, half * 2, 1.5);
      ctx.fillRect(cx - half, y + 50, half * 2, 1.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 36px ${DISPLAY_FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillText(card.name, cx + 2, y + 2);
      ctx.fillStyle = '#fff3cf';
      ctx.fillText(card.name, cx, y);
      if (card.subtitle) {
        ctx.font = `italic 15px ${FONT_FAMILY}`;
        ctx.fillStyle = THEME_COLORS.textMuted || '#c8b08a';
        ctx.fillText(card.subtitle, cx, y + 32);
      }
      ctx.restore();
    });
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
  // 넣어 둔 글꼴을 먼저 읽는다. 오래 걸리면 기다리지 않고 기본 글꼴로 시작한다(다 읽히면 다음 장면부터 바뀐다).
  // 읽을 글꼴이 없으면(글꼴 묶음이 없거나 FontFace 를 못 쓰는 곳) 기다리지 않고 바로 시작한다.
  if (hasGameFonts()) {
    loadGameFonts({ timeoutMs: 1500 }).then(() => startGame(canvas), () => startGame(canvas));
  } else {
    startGame(canvas);
  }
}

function startGame(canvas) {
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
