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

export class MobileOverlayController {
  constructor(input) {
    this.input = input;
    this.attached = false;
    this.stickTouchId = null;
    this.stickMouseDown = false;
    this.sprintOn = false;
    this._lastTouchMs = 0;
    this._cleanups = [];
    this.els = {};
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
      btnFullscreen: document.getElementById('btn-fullscreen'),
    };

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
    };

    on(this.els.btnPadToggle, 'click', togglePad);
    on(this.els.btnLegendPad, 'click', togglePad);

    on(this.els.btnFullscreen, 'click', async () => {
      try {
        if (!document.fullscreenElement) {
          const root = document.documentElement;
          if (root.requestFullscreen) await root.requestFullscreen();
          else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
        } else if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore fullscreen API restrictions on iOS Safari
      }
    });

    this._syncPadToggleLabel();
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
    while (this._cleanups.length > 0) {
      const fn = this._cleanups.pop();
      fn();
    }
    this.attached = false;
  }
}
