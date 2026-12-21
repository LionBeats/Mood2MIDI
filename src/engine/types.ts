export type MoodId = 'sad' | 'dark' | 'nostalgic' | 'soul' | 'chill' | 'tension';
export type Mode = 'major' | 'minor';
export type DarkSubMode = 'ambient' | 'eerie';
export type VoicingStyle = 'auto' | 'close' | 'open' | 'drop2' | 'rootless';
export type InversionSetting = 'auto' | 'root' | 'first' | 'second';
export type TrackRole = 'chords' | 'melody' | 'bass';
export type ExportTrack = 'full' | TrackRole;

export interface Params {
  mood: MoodId;
  darkSubMode: DarkSubMode;
  key: string;
  mode: Mode;
  bpm: number;
  bars: number;
  complexity: number;
  voicingStyle: VoicingStyle;
  inversion: InversionSetting;
  includeMelody: boolean;
  includeBass: boolean;
  humanize: number;
  swing: number;
  usePedal: boolean;
  seed: number;
  seedLocked: boolean;
}

export interface Rng {
  next(): number;
  range(a: number, b: number): number;
  int(a: number, b: number): number;
  chance(p: number): boolean;
  pick<T>(arr: readonly T[]): T;
  weightedPick<T>(items: { v: T; w: number }[]): T;
}

export interface DegreeDef {
  semi: number;
  qual: string;
  role: string;
  tension: number;
  borrowed?: boolean;
  passing?: boolean;
}

export interface ChordExtras {
  role?: string;
  tensionScore?: number;
  isBorrowed?: boolean;
  isPassing?: boolean;
  hasPedal?: boolean;
}

export interface ChordEvent {
  id: string;
  bar: number;
  startTick: number;
  durationTicks: number;
  degToken: string;
  romanNumeral: string;
  symbol: string;
  root: string;
  rootPc: number;
  quality: string;
  bassNote: string;
  bassPc: number;
  voicedMidi: number[];
  role: string;
  tensionScore: number;
  isBorrowed: boolean;
  isPassing: boolean;
  hasPedal: boolean;
  section: string;
}

export interface NoteEvent {
  midi: number;
  startTick: number;
  durationTicks: number;
  velocity: number;
  track: TrackRole;
}

export interface ControlChange {
  controller: number;
  value: number;
  tick: number;
  track: TrackRole;
}

export interface Arrangement {
  params: Params;
  ppq: number;
  chords: ChordEvent[];
  notes: NoteEvent[];
  controlChanges: ControlChange[];
  romanSignature: string;
}

export type LockedSlots = Record<number, ChordEvent>;

export interface Mood {
  id: MoodId;
  name: string;
  tagline: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  defaultBpm: number;
  bpmRange: [number, number];
  preferredMode: Mode;
  gmChords: number;
  gmMelody: number;
  gmBass: number;
  voicingDefault: Exclude<VoicingStyle, 'auto'>;
  registerMin: number;
  registerMax: number;
  preferClusters: boolean;
  preferOpen: boolean;
  pedalDegree: number | null;
  weights: { move: number; common: number; contrary: number; minor2: number; rubBonus: number };
  passingDimChance: number;
  passingSusChance: number;
  modalChance: number;
  secDomChance: number;
  planeChance: number;
  templatesMinor: string[][];
  templatesMajor: string[][];
  melody: {
    rest: number;
    chordWeight: number;
    grace: number;
    outside: number;
    maxLeap: number;
    regMin: number;
    regMax: number;
    desc: boolean;
    repeat: number;
  };
  bass: {
    regMin: number;
    regMax: number;
    fifth: number;
    approach: number;
    sustainRep: boolean;
    sync: number;
  };
  humanize: {
    strumMs: number;
    jitter: number;
    velMin: number;
    velMax: number;
    softenBass: number;
    legato: number;
    pedal: boolean;
  };
}

export interface LibraryItem {
  id: number;
  name?: string;
  timestamp: string;
  params: Params;
  signature: string;
}
