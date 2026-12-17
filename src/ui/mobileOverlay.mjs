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
    this._cleanups = [];
    this._resizeTimers = [];
    this.els = {};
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
    const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    const isCompact = (window.innerWidth || 1280) <= 960 || (window.innerHeight || 720) <= 560;
    return isCoarse || isCompact ? 'wide' : 'fit';
  }

  _isStandaloneApp() {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.navigator?.standalone ||
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: fullscreen)')?.matches
    );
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
      btnPadToggle: document.getElementById('btn-pad-toggle'),
      btnLegendPad: document.getElementById('btn-legend-pad'),
      btnScreenMode: document.getElementById('btn-screen-mode'),
      btnLegendScreen: document.getElementById('btn-legend-screen'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      iosModal: document.getElementById('ios-fs-modal'),
      iosModalClose: document.getElementById('btn-ios-fs-close'),
    };

    this.screenMode = this._detectInitialScreenMode();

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
      const root = doc.documentElement;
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

      const canNativeFs = Boolean(
        (doc.fullscreenEnabled || doc.webkitFullscreenEnabled) &&
        (typeof root.requestFullscreen === 'function' || typeof root.webkitRequestFullscreen === 'function')
      );

      if (canNativeFs) {
        try {
          if (root.requestFullscreen) await root.requestFullscreen();
          else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
          window.screen?.orientation?.lock?.('landscape')?.catch?.(() => {});
          this._scheduleViewportSync();
          return;
        } catch {
          // Fall through to iOS Safari guide modal
        }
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
    }

    this._applyViewportLayout();
    this._syncPadToggleLabel();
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

    const canvas = this.els.canvas || document.getElementById('game-canvas');
    const rect = canvas?.getBoundingClientRect?.();
    const cssW = rect && rect.width > 0 ? rect.width : vw;
    const cssH = rect && rect.height > 0 ? rect.height : vh;
    this.onSyncViewport?.(this.screenMode, cssW, cssH);
  }

  _syncPadToggleLabel() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const deck = document.getElementById('mobile-deck');
    const visible = deck ? window.getComputedStyle(deck).display !== 'none' : false;
    if (this.els.btnPadToggle) {
      this.els.btnPadToggle.textContent = visible ? '패드 OFF' : '패드 ON';
    }
    if (this.els.btnLegendPad) {
      this.els.btnLegendPad.textContent = visible ? '가상패드 숨김' : '가상패드 켜기';
    }
  }

  syncState(scene, battlePhase = null, menuUI = null) {
    if (!this.attached) return;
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
