// 배경 음악과 효과음 크기를 따로 정하는 설정의 시험
import test from 'node:test';
import assert from 'node:assert/strict';

import { SOUND_OPTION_KEYS, SoundEngine, applySoundOptions } from '../src/audio/soundEngine.mjs';
import { DISPLAY_WIDTH, DISPLAY_HEIGHT, SCENES } from '../src/core/constants.mjs';
import { GameApp } from '../src/main.mjs';
import { getOptionValue, settingsPanel } from '../src/ui/panels/settingsPanel.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

/** 소리 노드를 흉내 내는 아주 작은 AudioContext. 만든 오실레이터 수를 센다. */
function fakeAudio() {
  const made = { oscillators: 0 };
  const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), connect() {}, disconnect() {} });
  class Ctx {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = {};
    }
    createGain() { return node(); }
    createDelay() { return { ...node(), delayTime: param() }; }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createOscillator() {
      made.oscillators += 1;
      return { ...node(), type: 'sine', frequency: param(), detune: param(), start() {}, stop() {}, onended: null };
    }
    createBufferSource() { return { ...node(), buffer: null, playbackRate: param(), start() {}, stop() {}, onended: null }; }
    createBiquadFilter() { return { ...node(), type: 'lowpass', frequency: param(), Q: param() }; }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  }
  return { Ctx, made };
}

function withFakeAudio(fn) {
  const { Ctx, made } = fakeAudio();
  const had = 'AudioContext' in globalThis;
  const prev = globalThis.AudioContext;
  globalThis.AudioContext = Ctx;
  try {
    return fn(made);
  } finally {
    if (had) globalThis.AudioContext = prev;
    else delete globalThis.AudioContext;
  }
}

const close = (a, b) => Math.abs(a - b) < 1e-9;

function memoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

test('music and sound effects have their own volume on top of the overall volume', () => {
  withFakeAudio(() => {
    const s = new SoundEngine();
    // 소리가 깨기 전에 정한 크기도 깨어날 때 들어간다
    s.setBgmVolume(0.5);
    assert.equal(s.unlock(), true);
    assert.ok(close(s.bgmGain.gain.value, 0.34 * 0.5));
    assert.ok(close(s.sfxGain.gain.value, 0.68));
    assert.ok(close(s.masterGain.gain.value, 0.45));

    s.setBgmVolume(0);
    assert.equal(s.bgmGain.gain.value, 0);
    assert.ok(close(s.sfxGain.gain.value, 0.68), 'music off must not touch sound effects');
    s.setSfxVolume(1.4);
    assert.ok(close(s.sfxGain.gain.value, 0.68 * 1.4));
    s.setVolume(0.2);
    assert.ok(close(s.masterGain.gain.value, 0.2));
    assert.equal(s.bgmGain.gain.value, 0, 'the overall volume must not reset the music volume');

    // 범위를 벗어나거나 숫자가 아니면 막는다
    s.setSfxVolume(9);
    assert.equal(s.sfxVolume, 1.5);
    s.setBgmVolume('x');
    assert.equal(s.bgmVolume, 0);
    s.setSfxVolume(-1);
    assert.equal(s.sfxVolume, 0);
  });
});

test('with sound effects off, no effect sound is made at all', () => {
  withFakeAudio((made) => {
    const s = new SoundEngine();
    s.unlock();
    s.playSfx('cursor');
    const one = made.oscillators;
    assert.ok(one > 0);
    s.setSfxVolume(0);
    s.playSfx('cursor');
    s.playSfx('confirm');
    assert.equal(made.oscillators, one);
  });
});

test('applySoundOptions only touches the values a save actually has', () => {
  const calls = [];
  const engine = {
    setVolume: (v) => calls.push(['volume', v]),
    setBgmVolume: (v) => calls.push(['bgm', v]),
    setSfxVolume: (v) => calls.push(['sfx', v]),
  };
  applySoundOptions(engine, { volume: 0.2 });
  applySoundOptions(engine, { bgmVolume: 0, sfxVolume: 1.4, difficulty: 'hard' });
  applySoundOptions(engine, undefined);
  assert.deepEqual(calls, [['volume', 0.2], ['bgm', 0], ['sfx', 1.4]]);
  assert.deepEqual([...SOUND_OPTION_KEYS], ['volume', 'bgmVolume', 'sfxVolume']);
});

test('the settings panel has music and effect rows that cycle and report the change before the cursor sound', () => {
  const order = [];
  const registered = [];
  const ui = {
    optIndex: 0,
    buttons: { register: (b) => registered.push(b) },
    _playSfx: (id) => order.push(`sfx:${id}`),
    _showToast() {},
  };
  const state = { options: {} };
  const cb = { onOption: (key, value) => order.push(`${key}=${value}`) };
  settingsPanel.sync(ui, state, cb);
  const ids = registered.map((b) => b.id);
  assert.ok(ids.includes('opt_bgmVolume'));
  assert.ok(ids.includes('opt_sfxVolume'));
  assert.ok(ids.includes('opt_volume'));
  // 기본은 보통
  assert.equal(getOptionValue(state, { id: 'bgmVolume' }), 1);
  assert.equal(getOptionValue(state, { id: 'sfxVolume' }), 1);

  registered.find((b) => b.id === 'opt_sfxVolume').onClick();
  assert.equal(state.options.sfxVolume, 1.4);
  assert.deepEqual(order, ['sfxVolume=1.4', 'sfx:cursor']);
  registered.find((b) => b.id === 'opt_bgmVolume').onClick();
  registered.find((b) => b.id === 'opt_bgmVolume').onClick();
  assert.equal(state.options.bgmVolume, 0, 'music cycles 보통 → 크게 → 끄기');

  // 다섯 줄 모두 패널 안에 들어간다(패널 아래 끝 650)
  for (const b of registered.filter((r) => r.id.startsWith('opt_') && !r.id.startsWith('opt_diff_'))) {
    assert.ok(b.y + b.h <= 650, `${b.id} ends at ${b.y + b.h}`);
  }
});

test('the game applies the music and effect volumes, keeps them on load, and carries them into a new game', () => {
  installMockSurfaces();
  try {
    withFakeAudio(() => {
      const app = new GameApp(createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT), { seed: 5, storage: memoryStorage() });
      // 소리를 깨우면 배경 음악 타이머가 돈다. 끝나면 꼭 멈춰야 시험이 끝난다
      try {
        runApp(app);
      } finally {
        app.soundEngine.dispose();
      }
    });
  } finally {
    uninstallMockSurfaces();
  }
});

function runApp(app) {
  app.soundEngine.unlock();
  app.startNewGame({ skipIntro: true });
  app.dialogueUI.close?.();
  app.gameState.scene = SCENES.MENU;
  app.gameState.options.bgmVolume = 0;
  app.gameState.options.sfxVolume = 0.5;
  app._applyOptions();
  assert.equal(app.soundEngine.bgmVolume, 0);
  assert.equal(app.soundEngine.sfxVolume, 0.5);
  assert.equal(app.soundEngine.bgmGain.gain.value, 0);

  // 저장을 불러오면 그 저장의 크기로 돌아간다
  app.saveManager.save('slot_1', app.gameState, '엘름하트');
  app.soundEngine.setBgmVolume(1);
  app.soundEngine.setSfxVolume(1);
  assert.equal(app.loadFromSlot('slot_1'), true);
  assert.equal(app.soundEngine.bgmVolume, 0);
  assert.equal(app.soundEngine.sfxVolume, 0.5);

  app.startNewGame({ skipIntro: true });
  assert.equal(app.gameState.options.bgmVolume, 0);
  assert.equal(app.gameState.options.sfxVolume, 0.5);
}
