import { BGM_IDS, SFX_IDS } from '../core/constants.mjs';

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
});

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.volume = 0.45;
    this.currentBgmId = null;
    this.stepIndex = 0;
    this.nextStepTime = 0;
    this._timer = null;
    this._disposed = false;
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
        this.bgmGain.gain.value = 0.34;
        this.sfxGain.gain.value = 0.68;

        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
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

    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }

    if (this.currentBgmId && !this._timer) {
      this._startSequencer();
    }
    return true;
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

  _applyMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    const now = this.ctx.currentTime || 0;
    try {
      this.masterGain.gain.setValueAtTime(target, now);
    } catch {
      this.masterGain.gain.value = target;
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
    this.stepIndex = 0;

    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
      this._startSequencer();
    }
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

    const stepSec = 60 / track.bpm / 2;
    const horizon = this.ctx.currentTime + 0.14;
    while (this.nextStepTime < horizon) {
      this._playTrackStep(track, this.stepIndex, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  _playTrackStep(track, step, t, stepSec) {
    const leadNote = track.lead?.[step];
    if (leadNote) {
      this._tone({
        freq: midiToFreq(leadNote),
        type: track.leadWave || 'triangle',
        startTime: t,
        duration: stepSec * 1.35,
        gain: 0.14,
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
    if (drum) {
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
    if (!this.ctx || !this.sfxGain) return;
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
      case 'scraft':
        this._tone({ freq: 220, slideToFreq: 880, type: 'sawtooth', startTime: t, duration: 0.22, gain: 0.22, fmRatio: 2, fmDepth: 220, target: out });
        this._noise({ startTime: t + 0.18, duration: 0.34, gain: 0.32, filterType: 'bandpass', filterFreq: 1800, slideFilterTo: 220, target: out });
        [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
          this._tone({ freq: f, type: 'sawtooth', startTime: t + 0.2, duration: 0.42, gain: 0.14, fmRatio: 1, fmDepth: 120, target: out });
        });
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
