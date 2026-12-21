/**
 * v9 새 지역과 보스의 음악. 모두 이 게임을 위해 새로 쓴 곡이다.
 * 한 마디를 문자열 하나로 적고, 화음 이름과 반주 무늬로 나머지 성부를 만든다.
 */
const PITCH = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], maj7: [0, 4, 11], m7: [0, 3, 10], 7: [0, 4, 10], sus: [0, 5, 7] };

function noteToMidi(name) {
  const m = /^([A-G][#b]?)(\d)$/.exec(name);
  return m ? PITCH[m[1]] + (Number(m[2]) + 1) * 12 : null;
}

function parseChord(name) {
  const m = /^([A-G][#b]?)(.*)$/.exec(name);
  return { root: PITCH[m[1]], tones: QUALITY[m[2]] || QUALITY[''] };
}

/** 저음 무늬: 숫자는 근음에서 몇 반음 위인지, 점은 쉼 */
const BASS = {
  drive: [0, 12, 0, 12, 0, 12, 0, 12],
  gallop: [0, 0, 12, 0, 0, 0, 12, 7],
  stroll: [0, null, 7, null, 12, null, 7, null],
  toll: [0, null, null, null, null, null, 7, null],
  long: [0, null, null, null, null, null, null, null],
  waltz: [0, null, null, 7, null, null],
};

function compose({ bars, chords, bass, drums, ...rest }) {
  const len = bars[0].trim().split(/\s+/).length;
  const lead = [];
  const pad = [];
  const low = [];
  const kit = [];
  bars.forEach((bar, i) => {
    const notes = bar.trim().split(/\s+/);
    const { root, tones } = parseChord(chords[i]);
    const base = 48 + root - (root > 7 ? 12 : 0);
    const beat = drums[i % drums.length];
    for (let s = 0; s < len; s += 1) {
      lead.push(noteToMidi(notes[s]));
      pad.push(s === 0 ? tones.map((t) => base + t) : null);
      const b = BASS[bass][s];
      low.push(b == null ? null : base - 12 + b);
      kit.push(beat[s] && beat[s] !== '.' ? beat[s] : null);
    }
  });
  return Object.freeze({ ...rest, barLen: len, lead, pad, bass: low, drums: kit });
}

export const AREA_TRACKS = Object.freeze({
  /** 항구: 여섯 박으로 흔들리는 뱃노래 */
  harbor: compose({
    calm: true, bpm: 128, leadWave: 'triangle', fmRatio: 2, fmDepth: 46, bass: 'waltz',
    chords: ['G', 'C', 'G', 'D', 'Em', 'C', 'D', 'G'],
    bars: ['G4 . B4 D5 . B4', 'C5 . E5 D5 . C5', 'B4 . G4 A4 B4 A4', 'A4 . . D4 . .', 'E4 . G4 B4 . G4', 'C5 . B4 A4 . G4', 'F#4 . A4 C5 . A4', 'G4 . . . . .'],
    drums: ['k.hh.h', 'k.hs.h'],
  }),
  /** 집과 여관: 난롯가 */
  hearth: compose({
    calm: true, bpm: 78, leadWave: 'triangle', fmRatio: 1, fmDepth: 24, bass: 'stroll',
    chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Gm', 'C7'],
    bars: ['A4 . C5 . F5 . E5 C5', 'D5 . . . A4 . . .', 'Bb4 . D5 . F5 . D5 .', 'C5 . . . G4 . . .', 'A4 . Bb4 . C5 . A4 .', 'F4 . G4 . A4 . . .', 'Bb4 . A4 . G4 . F4 .', 'E4 . G4 . F4 . . .'],
    drums: ['........', '......h.'],
  }),
  /** 은월 호수: 물결 사이가 긴 노래 */
  lake: compose({
    calm: true, bpm: 70, leadWave: 'sine', fmRatio: 3, fmDepth: 70, bass: 'long',
    chords: ['Dmaj7', 'Bm', 'Gmaj7', 'A', 'F#m', 'G', 'Em', 'Asus'],
    bars: ['F#5 . . . E5 . D5 .', 'B4 . . . . . A4 B4', 'D5 . . . C#5 . B4 .', 'A4 . . . . . . .', 'C#5 . . . E5 . F#5 .', 'G5 . F#5 . D5 . . .', 'E5 . . D5 . . B4 .', 'C#5 . . . . . E5 .'],
    drums: ['....h...', '........'],
  }),
  /** 폐광: 곡괭이 박자가 남아 있다 */
  mine: compose({
    bpm: 104, leadWave: 'triangle', fmRatio: 3.5, fmDepth: 120, bass: 'stroll',
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'],
    bars: ['A4 . E4 . A4 B4 C5 .', 'A4 . . . F4 . . .', 'G4 . E4 . G4 A4 B4 .', 'D4 . . . . . . .', 'E5 . C5 . D5 . B4 .', 'C5 . A4 . B4 . G4 .', 'A4 . F4 . E4 . D4 .', 'E4 . G#4 . B4 . . .'],
    drums: ['k..hs..h', 'k.h.s.hh'],
  }),
  /** 안개 늪: 한 걸음씩 비틀거리는 노래 */
  swamp: compose({
    bpm: 88, leadWave: 'sine', fmRatio: 1.5, fmDepth: 150, bass: 'toll',
    chords: ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Db', 'Ddim', 'G'],
    bars: ['C4 . . Eb4 . . D4 .', 'C4 . . . G3 . . .', 'F4 . . Ab4 . . G4 .', 'F#4 . G4 . . . . .', 'Eb4 . . G4 . . F#4 .', 'F4 . . . Db4 . . .', 'D4 . F4 . Ab4 . B4 .', 'G4 . . . . . . .'],
    drums: ['k..h..h.', '...h..k.'],
  }),
  /** 잿빛 묘역: 왕을 위한 느린 행진 */
  crypt: compose({
    bpm: 74, leadWave: 'sawtooth', fmRatio: 1, fmDepth: 40, bass: 'toll',
    chords: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Gm', 'A'],
    bars: ['D4 . . . F4 . A4 .', 'Bb4 . . . A4 . . .', 'G4 . . . Bb4 . D5 .', 'C#5 . . . . . . .', 'D5 . C#5 . D5 . F5 .', 'E5 . D5 . Bb4 . . .', 'G4 . A4 . Bb4 . G4 .', 'A4 . . . E4 . C#4 .'],
    drums: ['k.....k.', 'k...s...'],
  }),
  /** 시련의 탑: 쉬지 않고 오르는 계단 */
  tower: compose({
    bpm: 126, leadWave: 'triangle', fmRatio: 2, fmDepth: 100, bass: 'drive',
    chords: ['Em', 'C', 'D', 'B', 'Em', 'C', 'A', 'B7'],
    bars: ['E4 G4 B4 E5 . B4 D5 B4', 'C5 . G4 . E4 . G4 .', 'F#4 A4 D5 F#5 . D5 E5 D5', 'D#5 . B4 . F#4 . . .', 'G5 . F#5 E5 . D5 B4 .', 'C5 . E5 . G5 . E5 .', 'A4 C#5 E5 . A5 . G5 .', 'F#5 . . . D#5 . B4 .'],
    drums: ['k.h.s.h.', 'k.hks.hh'],
  }),
  /** 이름 있는 괴물들 */
  boss_wild: compose({
    bpm: 150, leadWave: 'square', fmRatio: 2, fmDepth: 170, bass: 'gallop',
    chords: ['Gm', 'Eb', 'F', 'D', 'Gm', 'Cm', 'Eb', 'D7'],
    bars: ['G4 . D5 G4 . D5 Eb5 D5', 'C5 Bb4 . G4 . Bb4 C5 .', 'A4 . C5 F5 . Eb5 D5 C5', 'D5 . . F#4 A4 . D5 .', 'G5 . F5 D5 . Bb4 D5 .', 'Eb5 . D5 C5 . G4 C5 .', 'Bb4 C5 D5 Eb5 . G5 F5 Eb5', 'D5 . F#5 . A5 . F#5 D5'],
    drums: ['khshkksh', 'khskkhsh', 'khshkksh', 'kskskssc'],
  }),
  /** 마지막 싸움 */
  boss_final: compose({
    bpm: 164, leadWave: 'sawtooth', fmRatio: 1, fmDepth: 230, bass: 'gallop',
    chords: ['Cm', 'Ab', 'Bb', 'G', 'Cm', 'Fm', 'Db', 'G7'],
    bars: ['C5 . G4 C5 Eb5 . D5 C5', 'Eb5 . C5 . Ab4 . C5 .', 'D5 . Bb4 D5 F5 . Eb5 D5', 'B4 . D5 . G5 . F5 .', 'Eb5 D5 C5 G4 . C5 D5 Eb5', 'F5 . Eb5 . C5 . Ab4 .', 'Ab4 Db5 F5 Ab5 . F5 Eb5 Db5', 'D5 . B4 . G4 . B4 D5'],
    drums: ['chshkksh', 'khskkhsh', 'kkshkksh', 'kskskssc'],
  }),
});
