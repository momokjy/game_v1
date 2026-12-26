import { SCENES } from '../core/constants.mjs';

const SCENE_HINTS = Object.freeze({
  [SCENES.TITLE]: ['시작', '뒤로'],
  [SCENES.FIELD]: ['대화·조사', '메뉴'],
  [SCENES.DIALOGUE]: ['다음', '계속'],
  [SCENES.MENU]: ['선택', '닫기'],
  [SCENES.SHOP]: ['구매·판매', '나가기'],
  [SCENES.GUILD]: ['수락·완료', '나가기'],
  [SCENES.BATTLE]: ['결정', '취소'],
  [SCENES.ENDING]: ['결정', '확인'],
});

const SCREEN_MODE_ORDER = ['wide', 'zoom', 'fit'];
const SCREEN_MODE_LABELS = Object.freeze({
  wide: '화면: 채움',
  zoom: '화면: 확대',
  fit: '화면: 16:9',
});
const STORAGE_KEY_SCREEN_MODE = 'estellia_screen_mode';
const STORAGE_KEY_BANNER_DISMISSED = 'estellia_pwa_banner_dismissed';

export class MobileOverlayController {
  constructor(input, options = {}) {
    this.input = input;
    this.onSyncViewport = typeof options.onSyncViewport === 'function' ? options.onSyncViewport : null;
    this.attached = false;
    this.stickTouchId = null;
    this.stickMouseDown = false;
    this.sprintOn = false;
    this.screenMode = 'fit';
    this._lastTouchMs = 0;
    this._deferredPrompt = null;
    this._autoFsAttempted = false;
    this._bannerDismissed = false;
    this._cleanups = [];
    this._resizeTimers = [];
    this.els = {};
  }

  _isMobileViewport() {
    if (typeof window === 'undefined') return false;
    const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    const isCompact = (window.innerWidth || 1280) <= 960 || (window.innerHeight || 720) <= 560;
    return isCoarse || isCompact;
  }

  _detectInitialScreenMode() {
    if (typeof window === 'undefined') return 'fit';
    try {
      const saved = window.localStorage?.getItem(STORAGE_KEY_SCREEN_MODE);
      if (saved === 'wide' || saved === 'zoom' || saved === 'fit') {
        return saved;
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
    return this._isMobileViewport() ? 'wide' : 'fit';
  }

  _isStandaloneApp() {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.navigator?.standalone ||
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: fullscreen)')?.matches
    );
  }

  _isIosDevice() {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator?.userAgent || '';
    const platform = window.navigator?.platform || '';
    const maxTouch = window.navigator?.maxTouchPoints || 0;
    return /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
  }

  _canNativeFullscreen() {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement;
    if (!root) return false;
    return Boolean(
      (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      (typeof root.requestFullscreen === 'function' || typeof root.webkitRequestFullscreen === 'function')
    );
  }

  async _tryEnterFullscreen() {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement;
    if (!root || !this._canNativeFullscreen()) return false;
    try {
      if (root.requestFullscreen) await root.requestFullscreen();
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      window.screen?.orientation?.lock?.('landscape')?.catch?.(() => {});
      this._scheduleViewportSync();
      return true;
    } catch {
      return false;
    }
  }

  _readBannerDismissed() {
    if (this._bannerDismissed) return true;
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage?.getItem(STORAGE_KEY_BANNER_DISMISSED) === '1';
    } catch {
      return false;
    }
  }

  _dismissBanner() {
    this._bannerDismissed = true;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage?.setItem(STORAGE_KEY_BANNER_DISMISSED, '1');
      } catch {
        // Ignore storage restrictions
      }
    }
    this._syncInstallUi();
  }

  async triggerInstall() {
    if (this._deferredPrompt && typeof this._deferredPrompt.prompt === 'function') {
      const promptEvent = this._deferredPrompt;
      this._deferredPrompt = null;
      if (typeof window !== 'undefined') {
        window.__DEFERRED_INSTALL_PROMPT__ = null;
      }
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          this._dismissBanner();
        }
      } catch {
        // Ignore user prompt cancellations
      }
      this._syncInstallUi();
      return 'prompted';
    }

    if (this._isIosDevice() && this.els.iosModal) {
      this.els.iosModal.hidden = false;
      return 'ios_guide';
    }
    return 'unavailable';
  }

  attach() {
    if (this.attached || typeof document === 'undefined') return;
    const stick = document.getElementById('vpad-stick');
    const knob = document.getElementById('vpad-knob');
    const btnA = document.getElementById('btn-confirm');
    const btnB = document.getElementById('btn-cancel');
    if (!stick || !knob || !btnA || !btnB) return;

    this.attached = true;
    this.els = {
      shell: document.getElementById('app-shell') || document.body,
      canvas: document.getElementById('game-canvas'),
      stick,
      knob,
      arrows: Array.from(stick.querySelectorAll('[data-dir]')),
      btnA,
      btnB,
      subA: document.getElementById('btn-confirm-sub'),
      subB: document.getElementById('btn-cancel-sub'),
      btnSprint: document.getElementById('btn-sprint'),
      btnMap: document.getElementById('btn-map'),
      btnTopbarToggle: document.getElementById('btn-topbar-toggle'),
      btnPadToggle: document.getElementById('btn-pad-toggle'),
      btnLegendPad: document.getElementById('btn-legend-pad'),
      btnScreenMode: document.getElementById('btn-screen-mode'),
      btnLegendScreen: document.getElementById('btn-legend-screen'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      btnInstallApp: document.getElementById('btn-install-app'),
      pwaBanner: document.getElementById('pwa-install-banner'),
      pwaBannerText: document.getElementById('pwa-banner-text'),
      pwaBannerAction: document.getElementById('btn-pwa-banner-action'),
      pwaBannerClose: document.getElementById('btn-pwa-banner-close'),
      iosModal: document.getElementById('ios-fs-modal'),
      iosModalClose: document.getElementById('btn-ios-fs-close'),
    };

    this.screenMode = this._detectInitialScreenMode();
    if (typeof window !== 'undefined' && window.__DEFERRED_INSTALL_PROMPT__) {
      this._deferredPrompt = window.__DEFERRED_INSTALL_PROMPT__;
    }

    const on = (el, evt, fn, opts) => {
      if (!el) return;
      el.addEventListener(evt, fn, opts);
      this._cleanups.push(() => el.removeEventListener(evt, fn, opts));
    };

    const updateStickFromClient = (clientX, clientY) => {
      const rect = stick.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(20, rect.width * 0.34);
      let dx = (clientX - cx) / maxR;
      let dy = (clientY - cy) / maxR;
      const mag = Math.hypot(dx, dy);
      if (mag > 1) {
        dx /= mag;
        dy /= mag;
      }
      knob.style.transform = `translate3d(${(dx * maxR).toFixed(1)}px, ${(dy * maxR).toFixed(1)}px, 0)`;

      const activeDir = Math.hypot(dx, dy) >= 0.36
        ? (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'))
        : null;
      for (const arr of this.els.arrows) {
        arr.classList.toggle('is-lit', arr.dataset.dir === activeDir);
      }
      this.input?.setVirtualStick?.(dx, dy);
    };

    const resetStick = () => {
      this.stickTouchId = null;
      this.stickMouseDown = false;
      knob.style.transform = 'translate3d(0px, 0px, 0px)';
      for (const arr of this.els.arrows) arr.classList.remove('is-lit');
      this.input?.setVirtualStick?.(0, 0);
    };

    on(stick, 'touchstart', (e) => {
      e.preventDefault();
      this._lastTouchMs = Date.now();
      const t = e.changedTouches?.[0];
      if (!t) return;
      this.stickTouchId = t.identifier;
      updateStickFromClient(t.clientX, t.clientY);
    }, { passive: false });

    on(stick, 'touchmove', (e) => {
      e.preventDefault();
      const list = e.touches;
      let match = null;
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].identifier === this.stickTouchId) {
          match = list[i];
          break;
        }
      }
      if (match) updateStickFromClient(match.clientX, match.clientY);
    }, { passive: false });

    const onStickTouchEnd = (e) => {
      e.preventDefault();
      const list = e.touches;
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].identifier === this.stickTouchId) return;
      }
      resetStick();
    };
    on(stick, 'touchend', onStickTouchEnd, { passive: false });
    on(stick, 'touchcancel', onStickTouchEnd, { passive: false });

    on(stick, 'mousedown', (e) => {
      if (Date.now() - this._lastTouchMs < 450) return;
      this.stickMouseDown = true;
      updateStickFromClient(e.clientX, e.clientY);
    });
    if (typeof window !== 'undefined') {
      on(window, 'mousemove', (e) => {
        if (this.stickMouseDown) updateStickFromClient(e.clientX, e.clientY);
      });
      on(window, 'mouseup', () => {
        if (this.stickMouseDown) resetStick();
      });
    }

    const bindActionBtn = (el, onPress) => {
      if (!el) return;
      on(el, 'touchstart', (e) => {
        e.preventDefault();
        this._lastTouchMs = Date.now();
        el.classList.add('is-active');
        onPress();
      }, { passive: false });
      on(el, 'touchend', (e) => {
        e.preventDefault();
        el.classList.remove('is-active');
      }, { passive: false });
      on(el, 'touchcancel', () => el.classList.remove('is-active'));
      on(el, 'mousedown', (e) => {
        if (Date.now() - this._lastTouchMs < 450) return;
        e.preventDefault();
        el.classList.add('is-active');
        onPress();
      });
      on(el, 'mouseup', () => el.classList.remove('is-active'));
      on(el, 'mouseleave', () => el.classList.remove('is-active'));
    };

    bindActionBtn(btnA, () => this.input?.tapConfirm?.());
    bindActionBtn(btnB, () => this.input?.tapCancel?.());
    bindActionBtn(this.els.btnMap, () => this.input?.tapMap?.());
    bindActionBtn(this.els.btnSprint, () => {
      this.sprintOn = !this.sprintOn;
      this.els.btnSprint.classList.toggle('is-toggled', this.sprintOn);
      this.input?.setVirtualSprint?.(this.sprintOn);
    });

    // Android Chrome / Samsung Internet: enter true fullscreen automatically on first gameplay tap
    const maybeAutoFullscreen = () => {
      if (this._autoFsAttempted) return;
      this._autoFsAttempted = true;
      if (!this._isMobileViewport() || this._isStandaloneApp()) return;
      if (document.fullscreenElement || document.webkitFullscreenElement) return;
      if (!this._canNativeFullscreen()) return;
      this._tryEnterFullscreen();
    };
    on(this.els.canvas, 'touchend', maybeAutoFullscreen);
    on(this.els.canvas, 'click', maybeAutoFullscreen);
    on(btnA, 'touchend', maybeAutoFullscreen);
    on(btnA, 'click', maybeAutoFullscreen);

    const togglePad = (e) => {
      e?.preventDefault?.();
      const body = document.body;
      const deck = document.getElementById('mobile-deck');
      const currentlyVisible = deck
        ? window.getComputedStyle(deck).display !== 'none'
        : body.classList.contains('pad-visible');
      if (currentlyVisible) {
        body.classList.remove('pad-visible');
        body.classList.add('pad-hidden');
      } else {
        body.classList.remove('pad-hidden');
        body.classList.add('pad-visible');
      }
      this._syncPadToggleLabel();
      this._scheduleViewportSync();
    };

    // 가로 전화기에서는 화면 설정 단추들을 하나로 접어 둔다
    const openTopbar = (open) => {
      document.body.classList.toggle('topbar-open', open);
      if (!this.els.btnTopbarToggle) return;
      this.els.btnTopbarToggle.textContent = open ? '접기' : '화면 설정';
      this.els.btnTopbarToggle.setAttribute('aria-expanded', String(open));
    };
    on(this.els.btnTopbarToggle, 'click', (e) => {
      e?.preventDefault?.();
      openTopbar(!document.body.classList.contains('topbar-open'));
    });
    on(this.els.canvas, 'pointerdown', () => {
      if (document.body.classList.contains('topbar-open')) openTopbar(false);
    });

    on(this.els.btnPadToggle, 'click', togglePad);
    on(this.els.btnLegendPad, 'click', togglePad);

    const cycleScreenMode = (e) => {
      e?.preventDefault?.();
      const idx = SCREEN_MODE_ORDER.indexOf(this.screenMode);
      const nextMode = SCREEN_MODE_ORDER[(idx + 1) % SCREEN_MODE_ORDER.length];
      this.setScreenMode(nextMode);
    };

    on(this.els.btnScreenMode, 'click', cycleScreenMode);
    on(this.els.btnLegendScreen, 'click', cycleScreenMode);

    on(this.els.btnInstallApp, 'click', (e) => {
      e?.preventDefault?.();
      this.triggerInstall();
    });
    on(this.els.pwaBannerAction, 'click', (e) => {
      e?.preventDefault?.();
      this.triggerInstall();
    });
    on(this.els.pwaBannerClose, 'click', (e) => {
      e?.preventDefault?.();
      this._dismissBanner();
    });

    const closeIosModal = (e) => {
      e?.preventDefault?.();
      if (this.els.iosModal) {
        this.els.iosModal.hidden = true;
      }
    };
    on(this.els.iosModalClose, 'click', closeIosModal);
    on(this.els.iosModal, 'click', (e) => {
      if (e.target === this.els.iosModal) closeIosModal(e);
    });

    on(this.els.btnFullscreen, 'click', async (e) => {
      e?.preventDefault?.();
      const doc = document;
      const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (activeFs) {
        try {
          if (doc.exitFullscreen) await doc.exitFullscreen();
          else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
        } catch {
          // Ignore exit errors
        }
        this._scheduleViewportSync();
        return;
      }

      if (await this._tryEnterFullscreen()) {
        return;
      }

      // iPhone Safari disables Fullscreen API in browser tabs -> show 2-second guide
      if (this.els.iosModal) {
        this.els.iosModal.hidden = false;
      }
    });

    if (typeof window !== 'undefined') {
      const handleResize = () => this._scheduleViewportSync();
      on(window, 'resize', handleResize);
      on(window, 'orientationchange', handleResize);
      on(document, 'fullscreenchange', handleResize);
      on(document, 'webkitfullscreenchange', handleResize);
      if (window.visualViewport) {
        on(window.visualViewport, 'resize', handleResize);
      }

      on(window, 'beforeinstallprompt', (e) => {
        e.preventDefault?.();
        this._deferredPrompt = e;
        window.__DEFERRED_INSTALL_PROMPT__ = e;
        this._syncInstallUi();
      });
      on(window, 'estellia:installable', () => {
        if (window.__DEFERRED_INSTALL_PROMPT__) {
          this._deferredPrompt = window.__DEFERRED_INSTALL_PROMPT__;
        }
        this._syncInstallUi();
      });
      on(window, 'appinstalled', () => {
        this._deferredPrompt = null;
        window.__DEFERRED_INSTALL_PROMPT__ = null;
        this._dismissBanner();
      });
    }

    this._applyViewportLayout();
    this._syncPadToggleLabel();
    this._syncInstallUi();
  }

  _syncInstallUi() {
    if (typeof document === 'undefined') return;
    const standalone = this._isStandaloneApp();
    const isIos = this._isIosDevice();
    const hasPrompt = Boolean(this._deferredPrompt);
    const mobile = this._isMobileViewport();
    const showInstallPill = !standalone && (hasPrompt || (isIos && mobile));
    // 안내 띠는 타이틀에서만 띄운다. 마을과 전투에서는 메뉴 단추와 전투 정보를 가린다
    const onTitle = !this._shownScene || this._shownScene === SCENES.TITLE;
    const showBanner = showInstallPill && mobile && onTitle && !this._readBannerDismissed();

    if (this.els.btnInstallApp) {
      this.els.btnInstallApp.hidden = !showInstallPill;
      this.els.btnInstallApp.textContent = hasPrompt ? '앱 설치' : '전체화면 앱';
    }

    if (this.els.pwaBanner) {
      this.els.pwaBanner.hidden = !showBanner;
    }
    if (showBanner && this.els.pwaBannerText && this.els.pwaBannerAction) {
      if (hasPrompt) {
        this.els.pwaBannerText.textContent = '앱으로 설치하면 전체화면 · 오프라인으로 실행됩니다.';
        this.els.pwaBannerAction.textContent = '앱 설치';
      } else {
        this.els.pwaBannerText.textContent = '홈 화면에 추가하면 주소창 없이 전체화면으로 실행됩니다.';
        this.els.pwaBannerAction.textContent = '설치 방법';
      }
    }
  }

  setScreenMode(mode) {
    const valid = mode === 'wide' || mode === 'zoom' || mode === 'fit' ? mode : 'wide';
    this.screenMode = valid;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage?.setItem(STORAGE_KEY_SCREEN_MODE, valid);
      } catch {
        // Ignore storage restrictions
      }
    }
    this._applyViewportLayout();
    this._scheduleViewportSync();
  }

  _scheduleViewportSync() {
    this._applyViewportLayout();
    if (typeof setTimeout !== 'function') return;
    while (this._resizeTimers.length > 0) {
      clearTimeout(this._resizeTimers.pop());
    }
    for (const delay of [80, 260]) {
      this._resizeTimers.push(
        setTimeout(() => {
          if (this.attached) this._applyViewportLayout();
        }, delay)
      );
    }
  }

  _applyViewportLayout() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const vw = Math.max(240, Math.round(window.visualViewport?.width || window.innerWidth || 1280));
    const vh = Math.max(180, Math.round(window.visualViewport?.height || window.innerHeight || 720));
    const rootStyle = document.documentElement?.style;
    if (rootStyle) {
      rootStyle.setProperty('--app-w', `${vw}px`);
      rootStyle.setProperty('--app-h', `${vh}px`);
    }

    const body = document.body;
    if (body) {
      body.classList.toggle('screen-wide', this.screenMode === 'wide');
      body.classList.toggle('screen-zoom', this.screenMode === 'zoom');
      body.classList.toggle('screen-fit', this.screenMode === 'fit');
      body.classList.toggle('is-standalone', this._isStandaloneApp());
    }

    const label = SCREEN_MODE_LABELS[this.screenMode] || SCREEN_MODE_LABELS.wide;
    if (this.els.btnScreenMode) this.els.btnScreenMode.textContent = label;
    if (this.els.btnLegendScreen) this.els.btnLegendScreen.textContent = label;

    if (this.els.btnFullscreen) {
      const inFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      this.els.btnFullscreen.textContent = inFs ? '창모드' : '전체화면';
      this.els.btnFullscreen.style.display = this._isStandaloneApp() ? 'none' : '';
    }

    this._syncInstallUi();

    const canvas = this.els.canvas || document.getElementById('game-canvas');
    const rect = canvas?.getBoundingClientRect?.();
    const cssW = rect && rect.width > 0 ? rect.width : vw;
    const cssH = rect && rect.height > 0 ? rect.height : vh;
    this._syncCanvasSharpness(canvas, cssW);
    this.onSyncViewport?.(this.screenMode, cssW, cssH);
  }

  /** 화면 배율이 정수가 아닐 때 최근접 확대를 쓰면 글자 획이 군데군데 빠진다. 정수배일 때만 또렷한 도트로 둔다. */
  _syncCanvasSharpness(canvas, cssW) {
    if (!canvas?.style || !canvas.width) return;
    const ratio = (cssW * (window.devicePixelRatio || 1)) / canvas.width;
    const isWhole = ratio >= 0.99 && Math.abs(ratio - Math.round(ratio)) < 0.01;
    canvas.style.imageRendering = isWhole ? 'pixelated' : 'auto';
  }

  _syncPadToggleLabel() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const deck = document.getElementById('mobile-deck');
    const visible = deck ? window.getComputedStyle(deck).display !== 'none' : false;
    if (this.els.btnPadToggle) {
      this.els.btnPadToggle.textContent = visible ? '패드 숨김' : '패드 켜기';
    }
    if (this.els.btnLegendPad) {
      this.els.btnLegendPad.textContent = visible ? '가상패드 숨김' : '가상패드 켜기';
    }
  }

  syncState(scene, battlePhase = null, menuUI = null, { cinematic = false } = {}) {
    if (!this.attached) return;
    // 오의 컷인이 나오는 동안에는 패드를 감춰 이름판을 가리지 않는다(화면 어디를 눌러도 넘어간다)
    const showCinematic = scene === SCENES.BATTLE && Boolean(cinematic);
    if (this._shownCinematic !== showCinematic) {
      this._shownCinematic = showCinematic;
      document.body?.classList?.toggle?.('battle-cinematic', showCinematic);
    }
    if (this._shownScene !== scene) {
      this._shownScene = scene;
      // 전투·메뉴처럼 위쪽 줄에 정보가 있는 화면에서는 상단 버튼 자리를 CSS가 왼쪽으로 옮긴다
      const hasTopRow = ![SCENES.TITLE, SCENES.FIELD, SCENES.DIALOGUE].includes(scene);
      document.body?.classList?.toggle?.('scene-panel', hasTopRow);
      document.body?.classList?.toggle?.('pad-compact', scene !== SCENES.FIELD);
      document.body?.classList?.toggle?.('scene-battle', scene === SCENES.BATTLE);
      // 아래 띠가 없는 화면(상점·길드)은 B를 왼쪽 아래로 보낸다
      document.body?.classList?.toggle?.('scene-store', scene === SCENES.SHOP || scene === SCENES.GUILD);
      if (this.els.btnSprint) this.els.btnSprint.textContent = scene === SCENES.BATTLE ? '빠르게' : '달리기';
      this._syncInstallUi();
    }
    let [hintA, hintB] = SCENE_HINTS[scene] || ['확인', '취소'];
    if (scene === SCENES.BATTLE) {
      if (battlePhase === 'MOVE_SELECT' || battlePhase === 'TARGET_SELECT') {
        hintA = '확정';
        hintB = '취소';
      } else if (battlePhase === 'VICTORY') {
        hintA = '완료';
        hintB = '확인';
      }
    }
    if (this.els.subA && this.els.subA.textContent !== hintA) {
      this.els.subA.textContent = hintA;
    }
    if (this.els.subB && this.els.subB.textContent !== hintB) {
      this.els.subB.textContent = hintB;
    }
    if (this.els.btnMap && menuUI) {
      this.els.btnMap.classList.toggle('is-toggled', Boolean(menuUI.showMinimap));
    }
  }

  /** 화면에 가상패드가 떠 있는지. 조작 안내 문구를 고를 때 쓴다. */
  isVisible() {
    if (!this.attached || typeof window === 'undefined' || typeof document === 'undefined') return false;
    const deck = document.getElementById?.('mobile-deck');
    return deck ? window.getComputedStyle?.(deck)?.display !== 'none' : false;
  }

  detach() {
    while (this._resizeTimers.length > 0) {
      clearTimeout(this._resizeTimers.pop());
    }
    while (this._cleanups.length > 0) {
      const fn = this._cleanups.pop();
      fn();
    }
    this.attached = false;
  }
}
