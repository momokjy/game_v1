import { BGM_IDS, SFX_IDS } from '../core/constants.mjs';
import { AREA_TRACKS } from './areaTracks.mjs';

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 32-step (8th-note = 4 bars of 4/4) FM/Chiptune BGM arrangements
const BGM_TRACKS = Object.freeze({
  title: {
    bpm: 94,
    leadWave: 'triangle',
    fmRatio: 2,
    fmDepth: 85,
    lead: [
      62, null, 69, null, 65, null, 64, 62,
      65, null, 67, null, 69, null, null, null,
      70, null, 69, 67, 65, null, 64, null,
      62, null, 64, null, 61, null, null, null,
    ],
    pad: [
      [50, 57, 62], null, null, null, null, null, null, null,
      [46, 53, 58], null, null, null, null, null, null, null,
      [48, 55, 60], null, null, null, null, null, null, null,
      [45, 52, 57], null, null, null, [45, 52, 55], null, null, null,
    ],
    bass: [
      38, null, 45, null, 38, null, 45, null,
      34, null, 41, null, 34, null, 41, null,
      36, null, 43, null, 36, null, 43, null,
      33, null, 40, null, 33, null, 40, null,
    ],
    drums: [
      'k', null, null, null, 'h', null, null, null,
      'k', null, null, null, 'h', null, null, null,
      'k', null, null, null, 'h', null, null, null,
      'k', null, null, null, 'h', null, 'h', null,
    ],
  },
  town: {
    bpm: 106,
    leadWave: 'triangle',
    fmRatio: 1,
    fmDepth: 32,
    lead: [
      60, null, 64, 67, 72, null, 71, 67,
      69, null, 67, 64, 62, null, null, null,
      64, null, 67, 69, 67, null, 64, 60,
      62, null, 65, 64, 60, null, null, null,
    ],
    pad: [
      [48, 52, 55], null, null, null, null, null, null, null,
      [45, 48, 52], null, null, null, null, null, null, null,
      [41, 45, 48], null, null, null, null, null, null, null,
      [43, 47, 50], null, null, null, null, null, null, null,
    ],
    bass: [
      36, null, 43, null, 36, null, 43, null,
      33, null, 40, null, 33, null, 40, null,
      29, null, 36, null, 29, null, 36, null,
      31, null, 38, null, 31, null, 38, null,
    ],
    drums: [
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, 's', null, 'h', null,
    ],
  },
  field: {
    bpm: 124,
    leadWave: 'square',
    fmRatio: 1,
    fmDepth: 95,
    lead: [
      67, null, 71, 74, 79, null, 78, 74,
      76, null, 74, 71, 74, null, null, null,
      72, null, 71, 69, 67, null, 69, 71,
      69, null, 66, null, 67, null, null, null,
    ],
    pad: [
      [43, 47, 50], null, null, null, null, null, null, null,
      [40, 43, 47], null, null, null, null, null, null, null,
      [48, 52, 55], null, null, null, null, null, null, null,
      [50, 54, 57], null, null, null, null, null, null, null,
    ],
    bass: [
      43, 43, null, 43, 47, null, 50, null,
      40, 40, null, 40, 43, null, 47, null,
      36, 36, null, 36, 40, null, 43, null,
      38, 38, null, 38, 45, null, 50, null,
    ],
    drums: [
      'k', null, 'h', null, 's', null, 'h', null,
      'k', 'k', 'h', null, 's', null, 'h', null,
      'k', null, 'h', null, 's', null, 'h', null,
      'k', null, 'h', 'k', 's', null, 's', 'h',
    ],
  },
  woods: {
    bpm: 98,
    leadWave: 'sine',
    fmRatio: 3,
    fmDepth: 120,
    lead: [
      64, null, 71, null, 69, 67, 66, null,
      67, null, 64, null, 62, null, null, null,
      64, 67, 71, null, 74, null, 73, 71,
      69, null, 67, 66, 64, null, null, null,
    ],
    pad: [
      [40, 47, 52], null, null, null, null, null, null, null,
      [45, 52, 57], null, null, null, null, null, null, null,
      [48, 55, 60], null, null, null, null, null, null, null,
      [47, 54, 59], null, null, null, null, null, null, null,
    ],
    bass: [
      40, null, null, 47, 40, null, 47, null,
      45, null, null, 52, 45, null, 52, null,
      36, null, null, 43, 36, null, 43, null,
      35, null, null, 42, 35, null, 42, null,
    ],
    drums: [
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, null, null, 'h', null,
      'k', null, 'h', null, 'h', null, 'h', null,
    ],
  },
  dungeon: {
    bpm: 112,
    leadWave: 'sawtooth',
    fmRatio: 2.5,
    fmDepth: 110,
    lead: [
      57, null, 60, null, 64, null, 65, 64,
      60, null, 59, null, 57, null, null, null,
      62, null, 65, null, 64, 62, 60, null,
      59, null, 56, null, 57, null, null, null,
    ],
    pad: [
      [45, 48, 52], null, null, null, null, null, null, null,
      [41, 45, 48], null, null, null, null, null, null, null,
      [38, 41, 45], null, null, null, null, null, null, null,
      [40, 44, 47], null, null, null, null, null, null, null,
    ],
    bass: [
      33, null, 33, null, 45, null, 33, null,
      29, null, 29, null, 41, null, 29, null,
      38, null, 38, null, 50, null, 38, null,
      40, null, 40, null, 44, null, 40, null,
    ],
    drums: [
      'k', null, null, 'h', 's', null, null, 'h',
      'k', null, 'k', null, 's', null, 'h', null,
      'k', null, null, 'h', 's', null, null, 'h',
      'k', null, 's', null, 'k', 's', 'h', null,
    ],
  },
  battle: {
    bpm: 144,
    leadWave: 'square',
    fmRatio: 2,
    fmDepth: 150,
    lead: [
      64, 67, 71, null, 72, 71, 69, 67,
      71, null, 69, 67, 66, null, 67, 69,
      72, 71, 69, 67, 69, 67, 66, 64,
      67, null, 66, null, 64, null, 71, null,
    ],
    pad: [
      [40, 47, 52], null, null, null, null, null, null, null,
      [36, 43, 48], null, null, null, null, null, null, null,
      [38, 45, 50], null, null, null, null, null, null, null,
      [35, 42, 47], null, null, null, null, null, null, null,
    ],
    bass: [
      40, 52, 40, 52, 40, 52, 40, 52,
      36, 48, 36, 48, 36, 48, 36, 48,
      38, 50, 38, 50, 38, 50, 38, 50,
      35, 47, 35, 47, 35, 47, 38, 50,
    ],
    drums: [
      'k', 'h', 's', 'h', 'k', 'h', 's', 'h',
      'k', 'h', 's', 'k', 'k', 'h', 's', 'h',
      'k', 'h', 's', 'h', 'k', 'h', 's', 'h',
      'k', 'k', 's', 'h', 'k', 's', 's', 'c',
    ],
  },
  boss: {
    bpm: 158,
    leadWave: 'sawtooth',
    fmRatio: 1,
    fmDepth: 210,
    lead: [
      60, 63, 67, 72, 71, 67, 68, 67,
      65, 67, 68, 72, 74, null, 71, null,
      72, 75, 74, 72, 71, 68, 67, 65,
      63, 65, 67, 71, 72, null, null, null,
    ],
    pad: [
      [36, 43, 48], null, null, null, null, null, null, null,
      [32, 39, 44], null, null, null, null, null, null, null,
      [29, 36, 41], null, null, null, null, null, null, null,
      [31, 38, 43], null, null, null, null, null, null, null,
    ],
    bass: [
      36, 36, 48, 36, 36, 36, 48, 36,
      32, 32, 44, 32, 32, 32, 44, 32,
      29, 29, 41, 29, 29, 29, 41, 29,
      31, 31, 43, 31, 31, 38, 43, 47,
    ],
    drums: [
      'c', 'h', 's', 'h', 'k', 'k', 's', 'h',
      'k', 'h', 's', 'k', 'k', 'h', 's', 'h',
      'k', 'h', 's', 'h', 'k', 'k', 's', 'h',
      'k', 's', 'k', 's', 'k', 's', 's', 'c',
    ],
  },
  victory: {
    bpm: 132,
    leadWave: 'square',
    fmRatio: 1,
    fmDepth: 85,
    lead: [
      65, 65, 65, 69, 72, null, 70, 72,
      74, null, 72, 70, 69, null, null, null,
      67, 69, 70, 72, 74, null, 72, 69,
      67, null, 72, null, 69, null, null, null,
    ],
    pad: [
      [41, 45, 48], null, null, null, null, null, null, null,
      [46, 50, 53], null, null, null, null, null, null, null,
      [48, 52, 55], null, null, null, null, null, null, null,
      [41, 45, 48], null, null, null, null, null, null, null,
    ],
    bass: [
      41, null, 48, null, 41, null, 48, null,
      46, null, 53, null, 46, null, 53, null,
      48, null, 55, null, 48, null, 55, null,
      41, null, 48, null, 41, null, 48, null,
    ],
    drums: [
      'c', null, 'h', null, 's', null, 'h', null,
      'k', null, 'h', 'k', 's', null, 'h', null,
      'k', null, 'h', null, 's', null, 'h', null,
      'k', 'k', 's', null, 'k', null, 'c', null,
    ],
  },
  ...AREA_TRACKS,
});

// 같은 32박을 그대로 되풀이하면 금방 물린다. 네 번 도는 동안 편곡을 바꿔 4배 긴 곡처럼 들리게 한다.
const ARRANGEMENT = Object.freeze([
  Object.freeze({ lead: 1, harmony: 0, arp: 0, drums: 1 }),
  Object.freeze({ lead: 1, harmony: 0.55, arp: 0, drums: 1 }),
  Object.freeze({ lead: 0.5, harmony: 0, arp: 0.8, drums: 0.6 }),
  Object.freeze({ lead: 1, harmony: 0.5, arp: 0.5, drums: 1 }),
]);

/** 배경 음악과 효과음 통로의 기본 크기. 설정의 크기(0~1.5)는 여기에 곱한다. */
const BGM_BUS_GAIN = 0.34;
const SFX_BUS_GAIN = 0.68;
const MAX_CHANNEL_VOLUME = 1.5;

/** 저장의 options에 남는 소리 설정과, 그 값을 엔진에 넣는 방법. 값이 없으면 엔진의 지금 값을 그대로 둔다. */
export const SOUND_OPTION_KEYS = Object.freeze(['volume', 'bgmVolume', 'sfxVolume']);

export function applySoundOptions(engine, options = {}) {
  if (!engine || !options) return;
  if (options.volume !== undefined) engine.setVolume?.(options.volume);
  if (options.bgmVolume !== undefined) engine.setBgmVolume?.(options.bgmVolume);
  if (options.sfxVolume !== undefined) engine.setSfxVolume?.(options.sfxVolume);
}

const clampChannel = (v) => {
  const num = Number(v);
  return Number.isFinite(num) ? Math.max(0, Math.min(MAX_CHANNEL_VOLUME, num)) : null;
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.volume = 0.45;
    this.bgmVolume = 1;
    this.sfxVolume = 1;
    this.currentBgmId = null;
    this.stepIndex = 0;
    this.loopIndex = 0;
    this.tempo = 1;
    this._chord = null;
    this.nextStepTime = 0;
    this._timer = null;
    this._disposed = false;
    this._paused = false;
  }

  _getAudioContextCtor() {
    if (typeof globalThis === 'undefined') return null;
    return globalThis.AudioContext || globalThis.webkitAudioContext || null;
  }

  unlock() {
    if (this._disposed) return false;
    const AudioCtx = this._getAudioContextCtor();
    if (!AudioCtx) return false;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.bgmGain.gain.value = BGM_BUS_GAIN * this.bgmVolume;
        this.sfxGain.gain.value = SFX_BUS_GAIN * this.sfxVolume;

        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this._connectEcho();
        this.masterGain.connect(this.ctx.destination);

        // Pre-bake 1s white noise buffer for percussion & elemental SFX
        const sampleRate = this.ctx.sampleRate || 44100;
        const buf = this.ctx.createBuffer(1, sampleRate, sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      } catch {
        this.ctx = null;
        return false;
      }
    }

    if (!this._paused && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }

    if (this.currentBgmId && !this._timer) {
      this._startSequencer();
    }
    return true;
  }

  /**
   * 화면이 가려지면(앱을 내리거나 다른 탭으로 가면) 소리를 멈추고, 다시 보이면 잇는다.
   * 멈춘 동안에는 효과음이 소리를 다시 깨우지 않는다.
   */
  setPaused(paused) {
    this._paused = Boolean(paused);
    if (!this.ctx) return;
    if (this._paused) {
      if (this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') this.ctx.suspend().catch(() => {});
    } else if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }
  }

  /** 배경음에 옅은 메아리를 얹어 건조한 칩 음색에 공간감을 준다. 지원하지 않으면 건너뛴다. */
  _connectEcho() {
    if (typeof this.ctx?.createDelay !== 'function') return;
    try {
      const delay = this.ctx.createDelay(1);
      const feedback = this.ctx.createGain();
      const wet = this.ctx.createGain();
      delay.delayTime.value = 0.27;
      feedback.gain.value = 0.26;
      wet.gain.value = 0.22;
      this.bgmGain.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(this.masterGain);
    } catch {
      // 메아리가 없어도 연주는 된다
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._applyMasterGain();
    return this.muted;
  }

  setVolume(v) {
    const num = Number(v);
    if (!Number.isFinite(num)) return;
    this.volume = Math.max(0, Math.min(1, num));
    this._applyMasterGain();
  }

  /** 배경 음악 크기(0~1.5, 보통 1). 전체 크기에 곱해진다. */
  setBgmVolume(v) {
    const num = clampChannel(v);
    if (num === null) return;
    this.bgmVolume = num;
    this._applyGain(this.bgmGain, BGM_BUS_GAIN * num);
  }

  /** 효과음 크기(0~1.5, 보통 1). 0이면 효과음을 만들지 않는다. */
  setSfxVolume(v) {
    const num = clampChannel(v);
    if (num === null) return;
    this.sfxVolume = num;
    this._applyGain(this.sfxGain, SFX_BUS_GAIN * num);
  }

  _applyMasterGain() {
    this._applyGain(this.masterGain, this.muted ? 0 : this.volume);
  }

  _applyGain(node, target) {
    if (!this.ctx || !node) return;
    const now = this.ctx.currentTime || 0;
    try {
      node.gain.setValueAtTime(target, now);
    } catch {
      node.gain.value = target;
    }
  }

  playBgm(bgmId) {
    if (this._disposed) return;
    if (!bgmId) {
      this.stopBgm();
      return;
    }
    if (!BGM_IDS.includes(bgmId) && !BGM_TRACKS[bgmId]) return;
    if (this.currentBgmId === bgmId && this._timer) return;

    this.currentBgmId = bgmId;
    this.tempo = 1;
    this.stepIndex = 0;
    this.loopIndex = 0;
    this._chord = null;

    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
      this._startSequencer();
    }
  }

  /** 보스의 국면이 바뀔 때 같은 곡을 조금씩 몰아친다. */
  setTempo(mul) {
    this.tempo = Math.max(0.5, Math.min(1.5, Number(mul) || 1));
  }

  setBgm(bgmId) {
    this.playBgm(bgmId);
  }

  stopBgm() {
    this.currentBgmId = null;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  _startSequencer() {
    if (this._timer) clearInterval(this._timer);
    if (!this.ctx || !this.currentBgmId) return;
    this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.02);
    this._timer = setInterval(() => this._scheduleAhead(), 45);
  }

  _scheduleAhead() {
    if (!this.ctx || !this.currentBgmId || this._disposed) return;
    if (this.ctx.state === 'suspended') return;
    const track = BGM_TRACKS[this.currentBgmId];
    if (!track) return;

    const stepSec = 60 / (track.bpm * this.tempo) / 2;
    const horizon = this.ctx.currentTime + 0.14;
    while (this.nextStepTime < horizon) {
      this._playTrackStep(track, this.stepIndex, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.stepIndex = (this.stepIndex + 1) % track.lead.length;
      if (this.stepIndex === 0) this.loopIndex = (this.loopIndex + 1) % ARRANGEMENT.length;
    }
  }

  _playTrackStep(track, step, t, stepSec) {
    const arr = ARRANGEMENT[this.loopIndex] || ARRANGEMENT[0];
    const leadNote = track.lead?.[step];
    if (Array.isArray(track.pad?.[step])) this._chord = track.pad[step];

    if (leadNote && arr.harmony > 0 && this._chord) {
      // 지금 화음의 구성음 가운데 멜로디 바로 아래 음으로 받쳐 준다
      let best = null;
      for (const tone of this._chord) {
        let m = tone;
        while (m + 12 <= leadNote - 3) m += 12;
        if (m <= leadNote - 3 && (best === null || m > best)) best = m;
      }
      if (best !== null) {
        this._tone({
          freq: midiToFreq(best),
          type: 'triangle',
          startTime: t,
          duration: stepSec * 1.2,
          gain: 0.075 * arr.harmony,
          target: this.bgmGain,
          attack: 0.02,
          release: 0.1,
        });
      }
    }

    if (arr.arp > 0 && this._chord) {
      const order = [0, 1, 2, 1];
      const inBar = step % (track.barLen || 8);
      const tone = this._chord[order[inBar % 4] % this._chord.length] + 12 + (inBar >= 4 ? 12 : 0);
      this._tone({
        freq: midiToFreq(tone),
        type: 'sine',
        startTime: t,
        duration: stepSec * 0.8,
        gain: 0.055 * arr.arp,
        target: this.bgmGain,
        fmRatio: 3,
        fmDepth: 40,
        attack: 0.004,
        release: 0.12,
      });
    }

    if (leadNote) {
      this._tone({
        freq: midiToFreq(leadNote),
        type: track.leadWave || 'triangle',
        startTime: t,
        duration: stepSec * 1.35,
        gain: 0.14 * arr.lead,
        target: this.bgmGain,
        fmRatio: track.fmRatio || 2,
        fmDepth: track.fmDepth || 70,
        attack: 0.012,
        release: 0.08,
      });
    }

    const padChord = track.pad?.[step];
    if (Array.isArray(padChord)) {
      padChord.forEach((midi) => {
        this._tone({
          freq: midiToFreq(midi),
          type: 'sine',
          startTime: t,
          duration: stepSec * 7.6,
          gain: 0.045,
          target: this.bgmGain,
          attack: 0.06,
          release: 0.18,
        });
      });
    }

    const bassNote = track.bass?.[step];
    if (bassNote) {
      this._tone({
        freq: midiToFreq(bassNote),
        type: 'triangle',
        startTime: t,
        duration: stepSec * 0.9,
        gain: 0.18,
        target: this.bgmGain,
        fmRatio: 1,
        fmDepth: 25,
        attack: 0.008,
        release: 0.05,
      });
    }

    const drum = track.drums?.[step];
    const fill = this.loopIndex === ARRANGEMENT.length - 1 && step >= track.lead.length - 4 && !track.calm && track.drums?.some(Boolean);
    if (fill && !drum) {
      this._playDrum('s', t);
    } else if (drum && (arr.drums >= 1 || drum !== 's')) {
      this._playDrum(drum, t);
    }
  }

  _playDrum(kind, t) {
    if (!this.ctx || !this.bgmGain) return;
    if (kind === 'k') {
      this._tone({
        freq: 135,
        slideToFreq: 42,
        type: 'sine',
        startTime: t,
        duration: 0.12,
        gain: 0.24,
        target: this.bgmGain,
        attack: 0.003,
        release: 0.08,
      });
    } else if (kind === 's') {
      this._noise({
        startTime: t,
        duration: 0.09,
        gain: 0.12,
        filterType: 'highpass',
        filterFreq: 1100,
        target: this.bgmGain,
      });
      this._tone({
        freq: 185,
        slideToFreq: 95,
        type: 'triangle',
        startTime: t,
        duration: 0.07,
        gain: 0.09,
        target: this.bgmGain,
        attack: 0.002,
        release: 0.05,
      });
    } else if (kind === 'h') {
      this._noise({
        startTime: t,
        duration: 0.04,
        gain: 0.055,
        filterType: 'highpass',
        filterFreq: 5200,
        target: this.bgmGain,
      });
    } else if (kind === 'c') {
      this._noise({
        startTime: t,
        duration: 0.28,
        gain: 0.13,
        filterType: 'highpass',
        filterFreq: 3400,
        target: this.bgmGain,
      });
    }
  }

  _tone({
    freq,
    slideToFreq = null,
    type = 'triangle',
    startTime,
    duration = 0.12,
    gain = 0.18,
    target = null,
    fmRatio = 0,
    fmDepth = 0,
    attack = 0.008,
    release = 0.05,
  }) {
    if (!this.ctx || !target) return;
    try {
      const t0 = startTime ?? this.ctx.currentTime;
      const tEnd = t0 + Math.max(0.02, duration);
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), tEnd);
      }

      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(Math.max(0.001, gain), t0 + Math.min(attack, duration * 0.4));
      const releaseStart = Math.max(t0 + attack, tEnd - release);
      amp.gain.setValueAtTime(Math.max(0.001, gain), releaseStart);
      amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      let modOsc = null;
      if (fmRatio > 0 && fmDepth > 0) {
        modOsc = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();
        modOsc.type = 'sine';
        modOsc.frequency.setValueAtTime(freq * fmRatio, t0);
        modGain.gain.setValueAtTime(fmDepth, t0);
        modGain.gain.exponentialRampToValueAtTime(1, tEnd);
        modOsc.connect(modGain);
        modGain.connect(osc.frequency);
        modOsc.start(t0);
        modOsc.stop(tEnd + 0.02);
      }

      osc.connect(amp);
      amp.connect(target);
      osc.start(t0);
      osc.stop(tEnd + 0.02);
    } catch {
      // Ignore audio scheduling errors in restricted states
    }
  }

  _noise({
    startTime,
    duration = 0.1,
    gain = 0.15,
    filterType = 'bandpass',
    filterFreq = 1200,
    slideFilterTo = null,
    target = null,
  }) {
    if (!this.ctx || !this.noiseBuffer || !target) return;
    try {
      const t0 = startTime ?? this.ctx.currentTime;
      const tEnd = t0 + Math.max(0.02, duration);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, t0);
      if (slideFilterTo) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideFilterTo), tEnd);
      }

      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(Math.max(0.001, gain), t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      src.connect(filter);
      filter.connect(amp);
      amp.connect(target);
      src.start(t0);
      src.stop(tEnd + 0.02);
    } catch {
      // Ignore
    }
  }

  playSfx(sfxId) {
    if (this._disposed || !SFX_IDS.includes(sfxId)) return;
    if (!this.ctx || !this.sfxGain || this._paused || this.sfxVolume <= 0) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const t = this.ctx.currentTime || 0;
    const out = this.sfxGain;

    switch (sfxId) {
      case 'cursor':
        this._tone({ freq: 680, slideToFreq: 880, type: 'triangle', startTime: t, duration: 0.045, gain: 0.16, target: out });
        break;
      case 'confirm':
        this._tone({ freq: 523.25, type: 'triangle', startTime: t, duration: 0.07, gain: 0.18, target: out });
        this._tone({ freq: 783.99, type: 'triangle', startTime: t + 0.055, duration: 0.12, gain: 0.2, target: out });
        break;
      case 'cancel':
        this._tone({ freq: 440, slideToFreq: 260, type: 'triangle', startTime: t, duration: 0.11, gain: 0.18, target: out });
        break;
      case 'step':
        this._noise({ startTime: t, duration: 0.055, gain: 0.09, filterType: 'lowpass', filterFreq: 420, target: out });
        break;
      case 'chest':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this._tone({ freq: f, type: 'triangle', startTime: t + idx * 0.065, duration: 0.16, gain: 0.2, fmRatio: 2, fmDepth: 60, target: out });
        });
        break;
      case 'switch':
        this._tone({ freq: 240, slideToFreq: 480, type: 'square', startTime: t, duration: 0.08, gain: 0.14, target: out });
        this._tone({ freq: 720, type: 'sine', startTime: t + 0.06, duration: 0.14, gain: 0.18, target: out });
        break;
      case 'slash':
        this._noise({ startTime: t, duration: 0.14, gain: 0.24, filterType: 'bandpass', filterFreq: 2400, slideFilterTo: 500, target: out });
        this._tone({ freq: 920, slideToFreq: 280, type: 'sawtooth', startTime: t, duration: 0.1, gain: 0.16, target: out });
        break;
      case 'crit':
        this._noise({ startTime: t, duration: 0.2, gain: 0.3, filterType: 'bandpass', filterFreq: 3200, slideFilterTo: 350, target: out });
        this._tone({ freq: 1180, slideToFreq: 210, type: 'sawtooth', startTime: t, duration: 0.16, gain: 0.24, fmRatio: 2, fmDepth: 190, target: out });
        this._tone({ freq: 150, slideToFreq: 45, type: 'sine', startTime: t + 0.02, duration: 0.18, gain: 0.3, target: out });
        break;
      case 'bow':
        this._tone({ freq: 520, slideToFreq: 220, type: 'triangle', startTime: t, duration: 0.08, gain: 0.2, target: out });
        this._noise({ startTime: t + 0.02, duration: 0.11, gain: 0.16, filterType: 'bandpass', filterFreq: 3600, slideFilterTo: 1200, target: out });
        break;
      case 'fire':
        this._noise({ startTime: t, duration: 0.28, gain: 0.28, filterType: 'bandpass', filterFreq: 900, slideFilterTo: 260, target: out });
        this._tone({ freq: 220, slideToFreq: 85, type: 'sawtooth', startTime: t, duration: 0.24, gain: 0.16, fmRatio: 1.5, fmDepth: 130, target: out });
        break;
      case 'ice':
        [1320, 1760, 2093, 2637].forEach((f, i) => {
          this._tone({ freq: f, type: 'sine', startTime: t + i * 0.035, duration: 0.18, gain: 0.14, fmRatio: 3, fmDepth: 160, target: out });
        });
        break;
      case 'thunder':
        this._noise({ startTime: t, duration: 0.28, gain: 0.32, filterType: 'highpass', filterFreq: 1600, slideFilterTo: 240, target: out });
        this._tone({ freq: 440, slideToFreq: 55, type: 'sawtooth', startTime: t, duration: 0.26, gain: 0.24, fmRatio: 2.3, fmDepth: 280, target: out });
        break;
      case 'heal':
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          this._tone({ freq: f, type: 'sine', startTime: t + i * 0.055, duration: 0.22, gain: 0.16, fmRatio: 2, fmDepth: 45, target: out });
        });
        break;
      case 'buff':
        this._tone({ freq: 392, slideToFreq: 784, type: 'triangle', startTime: t, duration: 0.22, gain: 0.18, fmRatio: 2, fmDepth: 90, target: out });
        this._tone({ freq: 587.33, type: 'sine', startTime: t + 0.1, duration: 0.2, gain: 0.14, target: out });
        break;
      case 'hit':
        this._tone({ freq: 165, slideToFreq: 42, type: 'sine', startTime: t, duration: 0.14, gain: 0.28, target: out });
        this._noise({ startTime: t, duration: 0.09, gain: 0.2, filterType: 'lowpass', filterFreq: 900, target: out });
        break;
      case 'levelup':
        [523.25, 659.25, 783.99, 880, 1046.5].forEach((f, i) => {
          this._tone({ freq: f, type: 'square', startTime: t + i * 0.075, duration: i === 4 ? 0.34 : 0.11, gain: 0.15, fmRatio: 1, fmDepth: 75, target: out });
        });
        break;
      case 'ultimate':
        this._tone({ freq: 220, slideToFreq: 880, type: 'sawtooth', startTime: t, duration: 0.22, gain: 0.22, fmRatio: 2, fmDepth: 220, target: out });
        this._noise({ startTime: t + 0.18, duration: 0.34, gain: 0.32, filterType: 'bandpass', filterFreq: 1800, slideFilterTo: 220, target: out });
        [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
          this._tone({ freq: f, type: 'sawtooth', startTime: t + 0.2, duration: 0.42, gain: 0.14, fmRatio: 1, fmDepth: 120, target: out });
        });
        break;
      case 'ult_charge':
        // 낮은 울림 위로 세 겹의 소리가 끓어오른다
        [55, 110.4, 165.8].forEach((f, i) => {
          this._tone({ freq: f, slideToFreq: f * 4, type: 'sawtooth', startTime: t, duration: 0.6, gain: 0.1 - i * 0.02, fmRatio: 1.5, fmDepth: 60, attack: 0.3, target: out });
        });
        this._noise({ startTime: t, duration: 0.6, gain: 0.1, filterType: 'bandpass', filterFreq: 300, slideFilterTo: 5200, target: out });
        break;
      case 'ult_focus':
        // 폭발 직전의 정적: 맑은 한 음과 거꾸로 빨려드는 바람
        this._tone({ freq: 2093, type: 'sine', startTime: t, duration: 0.5, gain: 0.16, fmRatio: 3.01, fmDepth: 180, release: 0.4, target: out });
        this._tone({ freq: 3136, type: 'sine', startTime: t + 0.04, duration: 0.42, gain: 0.07, release: 0.36, target: out });
        this._noise({ startTime: t + 0.1, duration: 0.36, gain: 0.07, filterType: 'highpass', filterFreq: 900, slideFilterTo: 7000, target: out });
        break;
      case 'ult_slash':
        this._noise({ startTime: t, duration: 0.2, gain: 0.42, filterType: 'bandpass', filterFreq: 6200, slideFilterTo: 700, target: out });
        this._tone({ freq: 1900, slideToFreq: 240, type: 'sawtooth', startTime: t, duration: 0.14, gain: 0.14, fmRatio: 2.3, fmDepth: 500, target: out });
        this._tone({ freq: 150, slideToFreq: 46, type: 'sine', startTime: t + 0.02, duration: 0.2, gain: 0.34, target: out });
        break;
      case 'ult_boom':
        // 몸으로 느껴지는 저음 + 긴 잔향
        this._tone({ freq: 120, slideToFreq: 26, type: 'sine', startTime: t, duration: 0.9, gain: 0.6, release: 0.5, target: out });
        this._tone({ freq: 62, slideToFreq: 30, type: 'triangle', startTime: t, duration: 1.1, gain: 0.34, release: 0.7, target: out });
        this._noise({ startTime: t, duration: 0.22, gain: 0.55, filterType: 'lowpass', filterFreq: 5200, slideFilterTo: 700, target: out });
        this._noise({ startTime: t + 0.05, duration: 1.2, gain: 0.3, filterType: 'lowpass', filterFreq: 1500, slideFilterTo: 90, target: out });
        [392, 523.25, 659.25].forEach((f) => this._tone({ freq: f, type: 'sawtooth', startTime: t + 0.03, duration: 0.7, gain: 0.06, release: 0.6, target: out }));
        break;
      case 'ult_choir':
        [261.63, 329.63, 392, 523.25].forEach((f, i) => {
          this._tone({ freq: f, type: 'triangle', startTime: t + i * 0.05, duration: 0.85, gain: 0.1, fmRatio: 2, fmDepth: 14, attack: 0.16, release: 0.5, target: out });
          this._tone({ freq: f * 1.004, type: 'sine', startTime: t + i * 0.05, duration: 0.85, gain: 0.07, attack: 0.16, release: 0.5, target: out });
        });
        break;
      case 'ult_bless':
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => {
          this._tone({ freq: f, type: 'sine', startTime: t + i * 0.055, duration: 0.8, gain: 0.13, fmRatio: 2, fmDepth: 40, release: 0.6, target: out });
        });
        this._tone({ freq: 130.8, type: 'triangle', startTime: t, duration: 1.1, gain: 0.2, attack: 0.05, release: 0.8, target: out });
        break;
      case 'ult_arrow':
        this._tone({ freq: 196, slideToFreq: 92, type: 'triangle', startTime: t, duration: 0.12, gain: 0.26, target: out });
        this._noise({ startTime: t + 0.02, duration: 0.42, gain: 0.26, filterType: 'bandpass', filterFreq: 900, slideFilterTo: 6800, target: out });
        break;
      case 'ult_rain':
        for (let i = 0; i < 9; i += 1) {
          this._noise({ startTime: t + i * 0.042, duration: 0.09, gain: 0.17, filterType: 'bandpass', filterFreq: 5200 - (i % 4) * 700, slideFilterTo: 900, target: out });
          if (i % 2 === 0) this._tone({ freq: 190 - i * 6, slideToFreq: 70, type: 'square', startTime: t + 0.03 + i * 0.042, duration: 0.05, gain: 0.08, target: out });
        }
        break;
      case 'ult_ice':
        [1568, 2093, 2637, 3136].forEach((f, i) => this._tone({ freq: f, slideToFreq: f * 1.06, type: 'triangle', startTime: t + i * 0.03, duration: 0.34, gain: 0.1, fmRatio: 4.1, fmDepth: 260, release: 0.26, target: out }));
        this._noise({ startTime: t, duration: 0.3, gain: 0.24, filterType: 'highpass', filterFreq: 3400, slideFilterTo: 8000, target: out });
        break;
      case 'ult_thunder':
        for (let i = 0; i < 3; i += 1) {
          this._noise({ startTime: t + i * 0.06, duration: 0.1, gain: 0.5, filterType: 'highpass', filterFreq: 2600, slideFilterTo: 700, target: out });
          this._tone({ freq: 900 - i * 180, slideToFreq: 60, type: 'sawtooth', startTime: t + i * 0.06, duration: 0.12, gain: 0.18, fmRatio: 5.3, fmDepth: 900, target: out });
        }
        this._noise({ startTime: t + 0.16, duration: 0.8, gain: 0.32, filterType: 'lowpass', filterFreq: 900, slideFilterTo: 70, target: out });
        break;
      case 'ult_meteor':
        this._tone({ freq: 1500, slideToFreq: 110, type: 'sawtooth', startTime: t, duration: 0.95, gain: 0.12, fmRatio: 0.5, fmDepth: 90, attack: 0.25, target: out });
        this._noise({ startTime: t, duration: 0.95, gain: 0.2, filterType: 'bandpass', filterFreq: 3800, slideFilterTo: 260, target: out });
        break;
      case 'ult_stone':
        this._tone({ freq: 96, slideToFreq: 32, type: 'sine', startTime: t, duration: 0.42, gain: 0.5, target: out });
        this._noise({ startTime: t, duration: 0.4, gain: 0.42, filterType: 'lowpass', filterFreq: 1300, slideFilterTo: 120, target: out });
        [0.05, 0.11, 0.18].forEach((d) => this._noise({ startTime: t + d, duration: 0.07, gain: 0.2, filterType: 'bandpass', filterFreq: 1900, slideFilterTo: 500, target: out }));
        break;
      case 'ult_lute':
        [293.66, 440, 587.33, 698.46, 880, 1174.7].forEach((f, i) => {
          this._tone({ freq: f, type: 'triangle', startTime: t + i * 0.07, duration: 0.5, gain: 0.17, fmRatio: 1, fmDepth: 130, attack: 0.004, release: 0.4, target: out });
        });
        break;
      case 'ult_shatter':
        this._noise({ startTime: t, duration: 0.5, gain: 0.46, filterType: 'highpass', filterFreq: 2200, slideFilterTo: 5200, target: out });
        for (let i = 0; i < 8; i += 1) {
          const f = 1300 + ((i * 677) % 2400);
          this._tone({ freq: f, slideToFreq: f * 0.7, type: 'square', startTime: t + i * 0.035, duration: 0.14, gain: 0.07, fmRatio: 2.7, fmDepth: 400, target: out });
        }
        this._tone({ freq: 110, slideToFreq: 28, type: 'sine', startTime: t, duration: 0.6, gain: 0.5, target: out });
        break;
      case 'ult_bounce':
        this._tone({ freq: 150, slideToFreq: 620, type: 'sine', startTime: t, duration: 0.16, gain: 0.34, target: out });
        this._tone({ freq: 560, slideToFreq: 190, type: 'sine', startTime: t + 0.16, duration: 0.22, gain: 0.28, target: out });
        this._tone({ freq: 220, slideToFreq: 520, type: 'triangle', startTime: t + 0.4, duration: 0.12, gain: 0.16, target: out });
        break;
      case 'break':
        // 유리가 깨지는 고음 + 낮은 충격
        this._noise({ startTime: t, duration: 0.26, gain: 0.34, filterType: 'highpass', filterFreq: 2600, slideFilterTo: 900, target: out });
        [2489, 1865, 1397, 1047].forEach((f, i) => {
          this._tone({ freq: f, slideToFreq: f * 0.6, type: 'square', startTime: t + i * 0.028, duration: 0.14, gain: 0.11, fmRatio: 2.7, fmDepth: 240, target: out });
        });
        this._tone({ freq: 130, slideToFreq: 38, type: 'sine', startTime: t, duration: 0.3, gain: 0.34, target: out });
        break;
      case 'guard':
        this._tone({ freq: 1480, slideToFreq: 1180, type: 'triangle', startTime: t, duration: 0.16, gain: 0.2, fmRatio: 3.4, fmDepth: 320, target: out });
        this._noise({ startTime: t, duration: 0.05, gain: 0.18, filterType: 'highpass', filterFreq: 3200, target: out });
        break;
      case 'charge':
        // 힘을 모으는 상승음
        this._tone({ freq: 70, slideToFreq: 260, type: 'sawtooth', startTime: t, duration: 0.7, gain: 0.2, fmRatio: 1.5, fmDepth: 120, attack: 0.2, target: out });
        this._tone({ freq: 440, slideToFreq: 1320, type: 'sine', startTime: t + 0.15, duration: 0.6, gain: 0.1, attack: 0.25, target: out });
        break;
      case 'defeat':
        this._tone({ freq: 420, slideToFreq: 60, type: 'triangle', startTime: t, duration: 0.32, gain: 0.22, fmRatio: 1.5, fmDepth: 90, target: out });
        this._noise({ startTime: t + 0.04, duration: 0.26, gain: 0.16, filterType: 'lowpass', filterFreq: 1400, slideFilterTo: 200, target: out });
        break;
      default:
        break;
    }
  }

  dispose() {
    this._disposed = true;
    this.stopBgm();
    if (this.ctx) {
      try {
        if (typeof this.ctx.close === 'function') {
          this.ctx.close().catch(() => {});
        }
      } catch {
        // Ignore
      }
      this.ctx = null;
    }
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
  }
}
