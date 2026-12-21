import type { Mood, MoodId } from './types';

export const MOODS: Record<MoodId, Mood> = {
  sad: {
    id: 'sad',
    name: 'Sad / Moody',
    tagline: 'Melancholic R&B & TrapSoul',
    accent: '#818cf8',
    accentSoft: 'rgba(129, 140, 248, 0.14)',
    accentBorder: 'rgba(129, 140, 248, 0.42)',
    defaultBpm: 88,
    bpmRange: [72, 106],
    preferredMode: 'minor',
    gmChords: 4, gmMelody: 11, gmBass: 33,
    voicingDefault: 'close',
    registerMin: 52, registerMax: 74,
    preferClusters: false, preferOpen: false, pedalDegree: null,
    weights: { move: 1.4, common: 2.2, contrary: 1.2, minor2: 1.8, rubBonus: 0 },
    passingDimChance: 0.48, passingSusChance: 0.28, modalChance: 0.28, secDomChance: 0.15, planeChance: 0,
    templatesMinor: [
      ['i', 'bVI', 'bIII', 'bVII'],
      ['i', 'iv', 'bVI', 'V'],
      ['i', 'v', 'bVI', 'iv'],
      ['i', 'bVII', 'bVI', 'V'],
      ['i', 'bIII', 'iv', 'bVI']
    ],
    templatesMajor: [
      ['vi', 'IV', 'I', 'V'],
      ['vi', 'ii', 'iv', 'I'],
      ['vi', 'bVI', 'IV', 'I'],
      ['I', 'iii', 'vi', 'iv']
    ],
    melody: { rest: 0.44, chordWeight: 0.72, grace: 0.24, outside: 0.04, maxLeap: 8, regMin: 64, regMax: 84, desc: true, repeat: 0.22 },
    bass: { regMin: 31, regMax: 48, fifth: 0.35, approach: 0.38, sustainRep: true, sync: 0.18 },
    humanize: { strumMs: 14, jitter: 10, velMin: 54, velMax: 88, softenBass: 14, legato: 1.04, pedal: true }
  },
  dark: {
    id: 'dark',
    name: 'Dark / Eerie',
    tagline: 'Ambient & Suspenseful',
    accent: '#c08497',
    accentSoft: 'rgba(192, 132, 151, 0.14)',
    accentBorder: 'rgba(192, 132, 151, 0.42)',
    defaultBpm: 76,
    bpmRange: [60, 122],
    preferredMode: 'minor',
    gmChords: 89, gmMelody: 14, gmBass: 38,
    voicingDefault: 'open',
    registerMin: 48, registerMax: 72,
    preferClusters: false, preferOpen: true, pedalDegree: 0, // root pedal
    weights: { move: 1.0, common: 3.0, contrary: 0.6, minor2: 0.4, rubBonus: 2.2 },
    passingDimChance: 0.22, passingSusChance: 0.45, modalChance: 0.45, secDomChance: 0.05, planeChance: 0.08,
    templatesMinor: [
      ['i', 'bII', 'i', 'bvii'],
      ['i', 'bVI', 'iv', 'bVII'],
      ['i', 'bvi', 'bII', 'i'],
      ['i', 'vii°', 'i', 'bII']
    ],
    templatesMajor: [
      ['i', 'bII', 'i', 'bVI'],
      ['i', 'iv', 'bII', 'i']
    ],
    melody: { rest: 0.58, chordWeight: 0.55, grace: 0.12, outside: 0.22, maxLeap: 6, regMin: 67, regMax: 88, desc: true, repeat: 0.45 },
    bass: { regMin: 28, regMax: 44, fifth: 0.15, approach: 0.12, sustainRep: true, sync: 0.08 },
    humanize: { strumMs: 22, jitter: 16, velMin: 42, velMax: 76, softenBass: 8, legato: 1.12, pedal: true }
  },
  nostalgic: {
    id: 'nostalgic',
    name: 'Nostalgic / Vintage',
    tagline: 'Classic TrapSoul & EP',
    accent: '#d4a373',
    accentSoft: 'rgba(212, 163, 115, 0.14)',
    accentBorder: 'rgba(212, 163, 115, 0.42)',
    defaultBpm: 92,
    bpmRange: [78, 112],
    preferredMode: 'minor',
    gmChords: 4, gmMelody: 11, gmBass: 33,
    voicingDefault: 'close',
    registerMin: 53, registerMax: 70, // tight F3-Bb4 Rhodes sweet spot
    preferClusters: true, preferOpen: false, pedalDegree: null,
    weights: { move: 2.0, common: 2.6, contrary: 0.9, minor2: 0.5, rubBonus: 1.0 },
    passingDimChance: 0.55, passingSusChance: 0.42, modalChance: 0.18, secDomChance: 0.18, planeChance: 0,
    templatesMinor: [
      ['i', 'iv', 'bVII', 'bIII'],
      ['i', 'bVI', 'bIII', 'bVII'],
      ['ii°', 'bVII', 'i', 'iv'],
      ['i', 'v', 'bVI', 'bVII']
    ],
    templatesMajor: [
      ['ii', 'V', 'I', 'vi'],
      ['vi', 'IV', 'I', 'V'],
      ['IV', 'I', 'ii', 'vi'],
      ['ii', 'vi', 'IV', 'I']
    ],
    melody: { rest: 0.38, chordWeight: 0.78, grace: 0.34, outside: 0.03, maxLeap: 7, regMin: 64, regMax: 83, desc: false, repeat: 0.30 },
    bass: { regMin: 31, regMax: 48, fifth: 0.52, approach: 0.32, sustainRep: true, sync: 0.34 },
    humanize: { strumMs: 18, jitter: 9, velMin: 58, velMax: 92, softenBass: 16, legato: 1.02, pedal: true }
  },
  soul: {
    id: 'soul',
    name: 'Soul / Warm',
    tagline: 'Lush Neo-Soul & Jazz R&B',
    accent: '#e07a5f',
    accentSoft: 'rgba(224, 122, 95, 0.14)',
    accentBorder: 'rgba(224, 122, 95, 0.42)',
    defaultBpm: 82,
    bpmRange: [68, 98],
    preferredMode: 'major',
    gmChords: 5, gmMelody: 11, gmBass: 33,
    voicingDefault: 'drop2',
    registerMin: 52, registerMax: 74,
    preferClusters: false, preferOpen: true, pedalDegree: null,
    weights: { move: 1.8, common: 2.5, contrary: 1.6, minor2: 3.2, rubBonus: 0 },
    passingDimChance: 0.25, passingSusChance: 0.36, modalChance: 0.22, secDomChance: 0.45, planeChance: 0,
    templatesMajor: [
      ['ii', 'V', 'I', 'vi'],
      ['IV', 'iii', 'ii', 'I'],
      ['I', 'I', 'IV', 'iv'],
      ['IV', 'V', 'iii', 'vi']
    ],
    templatesMinor: [
      ['i', 'IV', 'bIII', 'bVI'],
      ['ii°', 'V', 'i', 'bVI'],
      ['i', 'iv', 'bVII', 'bIII']
    ],
    melody: { rest: 0.36, chordWeight: 0.80, grace: 0.40, outside: 0.02, maxLeap: 7, regMin: 63, regMax: 84, desc: false, repeat: 0.24 },
    bass: { regMin: 32, regMax: 50, fifth: 0.45, approach: 0.48, sustainRep: false, sync: 0.28 },
    humanize: { strumMs: 20, jitter: 8, velMin: 56, velMax: 90, softenBass: 12, legato: 1.08, pedal: true }
  },
  chill: {
    id: 'chill',
    name: 'Chill / Dreamy',
    tagline: 'Atmospheric Open Voicings',
    accent: '#5eead4',
    accentSoft: 'rgba(94, 234, 212, 0.12)',
    accentBorder: 'rgba(94, 234, 212, 0.38)',
    defaultBpm: 78,
    bpmRange: [64, 96],
    preferredMode: 'major',
    gmChords: 91, gmMelody: 10, gmBass: 33,
    voicingDefault: 'open',
    registerMin: 55, registerMax: 79,
    preferClusters: false, preferOpen: true, pedalDegree: 4, // fifth anchor
    weights: { move: 1.2, common: 3.2, contrary: 1.0, minor2: 3.8, rubBonus: 0 },
    passingDimChance: 0.0, passingSusChance: 0.45, modalChance: 0.10, secDomChance: 0.0, planeChance: 0,
    templatesMajor: [
      ['I', 'IV', 'vi', 'IV'],
      ['IV', 'V', 'vi', 'I'],
      ['I', 'iii', 'IV', 'I'],
      ['ii', 'IV', 'I', 'V']
    ],
    templatesMinor: [
      ['i', 'bIII', 'bVI', 'bVII'],
      ['i', 'bVI', 'bIII', 'iv']
    ],
    melody: { rest: 0.60, chordWeight: 0.76, grace: 0.10, outside: 0.0, maxLeap: 7, regMin: 67, regMax: 88, desc: false, repeat: 0.50 },
    bass: { regMin: 31, regMax: 47, fifth: 0.20, approach: 0.10, sustainRep: true, sync: 0.10 },
    humanize: { strumMs: 24, jitter: 12, velMin: 46, velMax: 78, softenBass: 10, legato: 1.10, pedal: true }
  },
  tension: {
    id: 'tension',
    name: 'Tension / Groovy',
    tagline: 'Out-of-Key & Chromatic',
    accent: '#e3b341',
    accentSoft: 'rgba(227, 179, 65, 0.14)',
    accentBorder: 'rgba(227, 179, 65, 0.42)',
    defaultBpm: 104,
    bpmRange: [86, 128],
    preferredMode: 'minor',
    gmChords: 7, gmMelody: 81, gmBass: 38,
    voicingDefault: 'drop2',
    registerMin: 50, registerMax: 74,
    preferClusters: true, preferOpen: false, pedalDegree: null,
    weights: { move: 1.6, common: 1.2, contrary: 1.4, minor2: 0.8, rubBonus: 1.5 },
    passingDimChance: 0.58, passingSusChance: 0.15, modalChance: 0.62, secDomChance: 0.68, planeChance: 0.36,
    templatesMinor: [
      ['i', 'bII7', 'i', 'V'],
      ['i', 'VI', 'II', 'V'],
      ['i', 'IV', 'bVI', 'bII7'],
      ['i', '#i°', 'ii°', 'V']
    ],
    templatesMajor: [
      ['I', '#i°', 'ii', 'bII7'],
      ['I', 'III', 'vi', 'bII7'],
      ['I', 'bVII', 'bVI', 'V']
    ],
    melody: { rest: 0.32, chordWeight: 0.62, grace: 0.25, outside: 0.32, maxLeap: 9, regMin: 60, regMax: 84, desc: false, repeat: 0.35 },
    bass: { regMin: 28, regMax: 48, fifth: 0.48, approach: 0.68, sustainRep: false, sync: 0.68 },
    humanize: { strumMs: 6, jitter: 6, velMin: 72, velMax: 112, softenBass: 6, legato: 0.82, pedal: false }
  }
};
