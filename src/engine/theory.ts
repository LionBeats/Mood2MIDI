import type { DegreeDef, Mode, Rng } from './types';

export const PPQ = 480;
export const BAR_TICKS = PPQ * 4;

export const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export const KEY_TO_PC: Record<string, number> = {
  'C': 0, 'B#': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
  'E': 4, 'Fb': 4, 'F': 5, 'E#': 5, 'F#': 6, 'Gb': 6, 'G': 7,
  'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11
};

// True if key signature prefers flats
const KEY_USES_FLATS: Record<string, boolean> = {
  'C': false, 'Db': true, 'D': false, 'Eb': true, 'E': false, 'F': true,
  'F#': false, 'G': false, 'Ab': true, 'A': false, 'Bb': true, 'B': false
};
const MINOR_USES_FLATS: Record<string, boolean> = {
  'C': true, 'Db': true, 'D': true, 'Eb': true, 'E': false, 'F': true,
  'F#': false, 'G': true, 'Ab': true, 'A': false, 'Bb': true, 'B': false
};

export function prefersFlats(key: string, mode: Mode): boolean {
  return mode === 'minor' ? !!MINOR_USES_FLATS[key] : !!KEY_USES_FLATS[key];
}

export function pcToName(pc: number, flats: boolean): string {
  const idx = ((pc % 12) + 12) % 12;
  return flats ? NOTE_FLAT[idx] : NOTE_SHARP[idx];
}

export function midiToName(midi: number, flats = true): string {
  const oct = Math.floor(midi / 12) - 1;
  return pcToName(midi % 12, flats) + oct;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Exact semitone intervals for all 16 supported chord qualities
export const CHORD_INTERVALS: Record<string, number[]> = {
  'maj':    [0, 4, 7],
  'min':    [0, 3, 7],
  'maj7':   [0, 4, 7, 11],
  'min7':   [0, 3, 7, 10],
  'maj9':   [0, 4, 7, 11, 14],
  'min9':   [0, 3, 7, 10, 14],
  'min11':  [0, 3, 7, 10, 14, 17],
  'dom7':   [0, 4, 7, 10],
  'sus2':   [0, 2, 7],
  'sus4':   [0, 5, 7],
  'add9':   [0, 4, 7, 14],
  'dim':    [0, 3, 6],
  'dim7':   [0, 3, 6, 9],
  'm7b5':   [0, 3, 6, 10],
  'aug':    [0, 4, 8],
  'maj7#5': [0, 4, 8, 11]
};

export const QUALITY_SUFFIX: Record<string, string> = {
  'maj': '', 'min': 'm', 'maj7': 'maj7', 'min7': 'm7', 'maj9': 'maj9',
  'min9': 'm9', 'min11': 'm11', 'dom7': '7', 'sus2': 'sus2', 'sus4': 'sus4',
  'add9': 'add9', 'dim': 'dim', 'dim7': 'dim7', 'm7b5': 'm7b5',
  'aug': 'aug', 'maj7#5': 'maj7#5'
};

export const SCALE_INTERVALS: Record<string, number[]> = {
  major:         [0, 2, 4, 5, 7, 9, 11],
  minor:         [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  melodicMinor:  [0, 2, 3, 5, 7, 9, 11],
  dorian:        [0, 2, 3, 5, 7, 9, 10],
  phrygian:      [0, 1, 3, 5, 7, 8, 10]
};

// Diatonic Roman token definitions -> semitone offset from tonic + default quality + function
export const DEGREE_DEFS: Record<string, DegreeDef> = {
  'I':     { semi: 0,  qual: 'maj',  role: 'home',        tension: 0.08 },
  'i':     { semi: 0,  qual: 'min',  role: 'home',        tension: 0.12 },
  'bII':   { semi: 1,  qual: 'maj',  role: 'tension',     tension: 0.78, borrowed: true },
  'ii':    { semi: 2,  qual: 'min',  role: 'predominant', tension: 0.30 },
  'ii°':   { semi: 2,  qual: 'dim',  role: 'predominant', tension: 0.58 },
  'bIII':  { semi: 3,  qual: 'maj',  role: 'departure',   tension: 0.25 },
  'iii':   { semi: 4,  qual: 'min',  role: 'departure',   tension: 0.28 },
  'IV':    { semi: 5,  qual: 'maj',  role: 'predominant', tension: 0.32 },
  'iv':    { semi: 5,  qual: 'min',  role: 'predominant', tension: 0.44 },
  'V':     { semi: 7,  qual: 'maj',  role: 'tension',     tension: 0.68 },
  'v':     { semi: 7,  qual: 'min',  role: 'departure',   tension: 0.40 },
  'bVI':   { semi: 8,  qual: 'maj',  role: 'departure',   tension: 0.35 },
  'bvi':   { semi: 8,  qual: 'min',  role: 'tension',     tension: 0.72, borrowed: true },
  'vi':    { semi: 9,  qual: 'min',  role: 'departure',   tension: 0.24 },
  'VI':    { semi: 9,  qual: 'maj',  role: 'tension',     tension: 0.62, borrowed: true },
  'bVII':  { semi: 10, qual: 'maj',  role: 'tension',     tension: 0.48 },
  'bvii':  { semi: 10, qual: 'min',  role: 'departure',   tension: 0.45 },
  'vii°':  { semi: 11, qual: 'dim',  role: 'tension',     tension: 0.85 },
  'II':    { semi: 2,  qual: 'maj',  role: 'tension',     tension: 0.66, borrowed: true },
  'III':   { semi: 4,  qual: 'maj',  role: 'tension',     tension: 0.64, borrowed: true },
  '#i°':   { semi: 1,  qual: 'dim7', role: 'passing',     tension: 0.82, passing: true },
  '#iv°':  { semi: 6,  qual: 'dim7', role: 'passing',     tension: 0.85, passing: true },
  'bII7':  { semi: 1,  qual: 'dom7', role: 'tension',     tension: 0.88, borrowed: true }
};

export function createRng(seed: number): Rng {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    int: (a, b) => Math.floor(next() * (b - a + 1)) + a,
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    weightedPick: (items) => {
      const total = items.reduce((s, it) => s + Math.max(0, it.w), 0);
      if (total <= 0) return items[0].v;
      let c = next() * total;
      for (const it of items) {
        c -= Math.max(0, it.w);
        if (c <= 0) return it.v;
      }
      return items[items.length - 1].v;
    }
  };
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}
