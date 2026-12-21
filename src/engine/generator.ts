import { BAR_TICKS, CHORD_INTERVALS, DEGREE_DEFS, KEY_TO_PC, PPQ, QUALITY_SUFFIX, SCALE_INTERVALS, createRng, pcToName, prefersFlats } from './theory';
import { MOODS } from './moods';
import type {
  Arrangement, ChordEvent, ChordExtras, ControlChange, DarkSubMode, InversionSetting, LockedSlots,
  Mode, Mood, NoteEvent, Params, Rng, VoicingStyle,
} from './types';

export function pickQualityForChord(
  mood: Mood,
  degToken: string,
  complexity: number,
  rng: Rng,
  darkSubMode: DarkSubMode,
): string {
  const def = DEGREE_DEFS[degToken] || DEGREE_DEFS['i'];
  if (degToken === '#i°' || degToken === '#iv°') return 'dim7';
  if (degToken === 'bII7') return 'dom7';

  const baseIsMin = def.qual === 'min';
  const baseIsDim = def.qual === 'dim' || def.qual === 'dim7';

  if (baseIsDim) {
    if (mood.id === 'tension' || complexity > 68) return rng.chance(0.55) ? 'dim7' : 'm7b5';
    return complexity > 35 ? 'm7b5' : 'dim';
  }

  if (mood.id === 'dark') {
    if (darkSubMode === 'eerie') {
      if (baseIsMin) return rng.pick(['min', 'min', 'sus2', 'min7', 'm7b5']);
      return rng.pick(['sus2', 'aug', 'dim', 'maj7#5']);
    } else {
      if (baseIsMin) return complexity > 65 ? rng.pick(['min11', 'min9', 'sus4', 'min7']) : rng.pick(['min7', 'min9', 'sus2']);
      return rng.pick(['maj7', 'add9', 'sus2', 'sus4']);
    }
  }

  if (mood.id === 'tension') {
    if (def.role === 'tension' || degToken === 'V' || degToken === 'II' || degToken === 'III' || degToken === 'VI') {
      return rng.pick(['dom7', 'dom7', 'aug', 'dim7']);
    }
    if (baseIsMin) return rng.pick(['min7', 'min9', 'm7b5', 'dom7']);
    return rng.pick(['dom7', 'maj7', 'maj7#5', 'add9']);
  }

  if (mood.id === 'chill') {
    if (baseIsMin) return complexity > 50 ? rng.pick(['min7', 'min9', 'sus2']) : rng.pick(['min7', 'min']);
    return complexity > 50 ? rng.pick(['maj7', 'maj9', 'add9', 'sus2']) : rng.pick(['maj7', 'add9', 'sus2']);
  }

  if (mood.id === 'soul') {
    if (baseIsMin) return complexity > 40 ? rng.pick(['min9', 'min7', 'min11']) : 'min7';
    if (def.role === 'tension' || degToken === 'V') return rng.pick(['dom7', 'sus4', 'maj9']);
    return complexity > 40 ? rng.pick(['maj9', 'maj7', 'add9']) : 'maj7';
  }

  if (mood.id === 'nostalgic') {
    if (baseIsMin) return complexity > 65 ? rng.pick(['min7', 'min9', 'min7']) : 'min7';
    return complexity > 55 ? rng.pick(['maj7', 'add9', 'sus2', 'maj9']) : rng.pick(['maj7', 'add9', 'sus2']);
  }

  // Sad / Moody
  if (baseIsMin) {
    if (complexity > 70) return rng.pick(['min11', 'min9', 'min7']);
    if (complexity > 32) return rng.pick(['min9', 'min7']);
    return rng.pick(['min7', 'min']);
  }
  return complexity > 50 ? rng.pick(['maj7', 'maj9', 'add9', 'sus2']) : rng.pick(['maj7', 'maj']);
}

export function buildChordEvent(
  bar: number,
  section: string,
  startTick: number,
  durationTicks: number,
  degToken: string,
  quality: string,
  key: string,
  mode: Mode,
  idx: number,
  extras: ChordExtras = {},
): ChordEvent {
  const flats = prefersFlats(key, mode);
  const keyPc = KEY_TO_PC[key] ?? 0;
  const def = DEGREE_DEFS[degToken] || DEGREE_DEFS['i'];
  const rootPc = (keyPc + def.semi + 12) % 12;
  const rootName = pcToName(rootPc, flats);
  const symbol = rootName + (QUALITY_SUFFIX[quality] ?? '');

  return {
    id: `slot-${idx}-${bar}`,
    bar,
    startTick,
    durationTicks,
    degToken,
    romanNumeral: formatRoman(degToken, quality),
    symbol,
    root: rootName,
    rootPc,
    quality,
    bassNote: rootName,
    bassPc: rootPc,
    voicedMidi: [],
    role: extras.role || def.role,
    tensionScore: extras.tensionScore ?? def.tension,
    isBorrowed: !!(extras.isBorrowed || def.borrowed),
    isPassing: !!(extras.isPassing || def.passing),
    hasPedal: !!extras.hasPedal,
    section
  };
}

function formatRoman(degToken: string, quality: string): string {
  if (quality === 'dim' && !degToken.includes('°')) return degToken + '°';
  if (quality === 'dim7') return degToken.replace('°', '') + '°7';
  if (quality === 'm7b5') return degToken.replace('°', '') + 'ø7';
  if (quality === 'aug') return degToken + '+';
  if (quality === 'maj7#5') return degToken + 'maj7♯5';
  if (quality === 'maj7') return degToken + 'maj7';
  if (quality === 'maj9') return degToken + 'maj9';
  if (quality === 'min7') return degToken + '7';
  if (quality === 'min9') return degToken + '9';
  if (quality === 'min11') return degToken + '11';
  if (quality === 'dom7') return degToken + '7';
  if (quality === 'sus2') return degToken + 'sus2';
  if (quality === 'sus4') return degToken + 'sus4';
  if (quality === 'add9') return degToken + 'add9';
  return degToken;
}

// Generate candidate voicings for dynamic-programming voice leading
function getCandidateVoicings(
  chord: ChordEvent,
  mood: Mood,
  voicingStyle: VoicingStyle,
  inversionSetting: InversionSetting,
  params: Params,
): number[][] {
  const intervals = CHORD_INTERVALS[chord.quality] || [0, 3, 7, 10];
  const effectiveStyle = voicingStyle === 'auto' ? mood.voicingDefault : voicingStyle;
  const minNote = mood.registerMin;
  const maxNote = mood.registerMax;

  // Determine pitch classes to include
  let pcs = intervals.map(iv => (chord.rootPc + iv) % 12);
  // For rootless style, drop root when >= 4 notes
  if (effectiveStyle === 'rootless' && pcs.length >= 4) {
    pcs = pcs.slice(1);
  }
  // For open spread on 5+ notes, omit 5th (index 2) to keep air
  if (effectiveStyle === 'open' && pcs.length >= 5) {
    pcs = pcs.filter((_, idx) => idx !== 2);
  }

  const candidates: number[][] = [];
  const inversions = inversionSetting === 'auto'
    ? [0, 1, 2]
    : [inversionSetting === 'root' ? 0 : inversionSetting === 'first' ? 1 : 2];

  for (const inv of inversions) {
    const rot: number[] = [];
    for (let i = 0; i < pcs.length; i++) {
      rot.push(pcs[(i + inv) % pcs.length]);
    }

    // Build across two base octaves to find comfortable registers
    for (let baseOct = 2; baseOct <= 4; baseOct++) {
      let notes: number[] = [];
      let cursor = baseOct * 12 + rot[0];
      notes.push(cursor);
      for (let i = 1; i < rot.length; i++) {
        let n = Math.floor(cursor / 12) * 12 + rot[i];
        while (n <= cursor) n += 12;
        // Open / Drop-2 spreading
        if (effectiveStyle === 'open' && i % 2 === 1 && n - cursor < 5) n += 12;
        if (effectiveStyle === 'drop2' && i === rot.length - 2 && n > minNote + 12) n -= 12;
        notes.push(n);
        cursor = Math.max(cursor, n);
      }

      notes.sort((a, b) => a - b);
      // Optional pedal tone injection for Dark / Chill
      if (mood.pedalDegree !== null && chord.hasPedal) {
        const keyPc = KEY_TO_PC[params.key] ?? 0;
        const sc = SCALE_INTERVALS[params.mode] || SCALE_INTERVALS.minor;
        const pedalPc = (keyPc + sc[mood.pedalDegree % sc.length]) % 12;
        let pedalMidi = 60 + pedalPc;
        while (pedalMidi < maxNote - 10) pedalMidi += 12;
        if (pedalMidi > maxNote + 5) pedalMidi -= 12;
        if (!notes.some(n => n % 12 === pedalPc)) {
          notes.push(pedalMidi);
          notes.sort((a, b) => a - b);
        }
      }

      // Low-interval clarity floor: avoid tight thirds below E3 (52)
      const lowCheck = notes[0] >= 44 && notes[notes.length - 1] <= maxNote + 8;
      if (lowCheck && notes[0] >= minNote - 6 && notes[notes.length - 1] <= maxNote + 10) {
        candidates.push(notes);
      }
    }
  }

  // Fallback simple closed voicing if register filters pruned all
  if (candidates.length === 0) {
    let cursor = 52 + ((chord.rootPc - 4 + 12) % 12);
    const fallback = [cursor];
    for (let i = 1; i < intervals.length; i++) {
      fallback.push(cursor + intervals[i]);
    }
    candidates.push(fallback);
  }
  return candidates;
}

function scoreVoicingStep(prev: number[], curr: number[], mood: Mood): number {
  let score = 0;
  const minLen = Math.min(prev.length, curr.length);

  // 1. Minimal semitone movement
  let moveSum = 0;
  for (let i = 0; i < minLen; i++) {
    moveSum += Math.abs(curr[i] - prev[i]);
  }
  score += moveSum * mood.weights.move;

  // 2. Common tone bonus
  const prevSet = new Set(prev);
  let common = 0;
  for (const n of curr) {
    if (prevSet.has(n)) common++;
  }
  score -= common * mood.weights.common * 3;

  // 3. Contrary motion bonus between bass & soprano
  if (prev.length >= 2 && curr.length >= 2) {
    const dBass = curr[0] - prev[0];
    const dTop = curr[curr.length - 1] - prev[prev.length - 1];
    if ((dBass > 0 && dTop < 0) || (dBass < 0 && dTop > 0)) {
      score -= mood.weights.contrary * 4;
    }
  }

  // 4. Mood-specific interval color (clusters vs open vs semitone rub)
  for (let i = 0; i < curr.length - 1; i++) {
    const gap = curr[i + 1] - curr[i];
    if (gap === 1 || gap === 2) {
      if (mood.preferClusters || mood.weights.rubBonus > 0) {
        score -= mood.weights.rubBonus * 2.5;
      } else {
        score += mood.weights.minor2 * 3.5;
      }
    }
    if (gap >= 7 && mood.preferOpen) {
      score -= 1.8;
    }
  }

  // 5. Center gravity penalty to avoid drifting wildly
  const avg = curr.reduce((a, b) => a + b, 0) / curr.length;
  const target = (mood.registerMin + mood.registerMax) / 2;
  score += Math.abs(avg - target) * 0.45;

  return score;
}

function optimizeVoiceLeading(chords: ChordEvent[], mood: Mood, params: Params): void {
  if (chords.length === 0) return;
  const allCands = chords.map(c =>
    getCandidateVoicings(c, mood, params.voicingStyle, params.inversion, params)
  );

  const n = chords.length;
  const dp: number[][] = Array.from({ length: n }, () => []);
  const back: number[][] = Array.from({ length: n }, () => []);

  // Base cost for bar 0
  for (let j = 0; j < allCands[0].length; j++) {
    const cand = allCands[0][j];
    const avg = cand.reduce((a, b) => a + b, 0) / cand.length;
    const target = (mood.registerMin + mood.registerMax) / 2;
    dp[0][j] = Math.abs(avg - target) * 0.8;
    back[0][j] = -1;
  }

  // DP forward pass
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < allCands[i].length; j++) {
      let best = Infinity;
      let bestK = 0;
      for (let k = 0; k < allCands[i - 1].length; k++) {
        const cost = dp[i - 1][k] + scoreVoicingStep(allCands[i - 1][k], allCands[i][j], mood);
        if (cost < best) {
          best = cost;
          bestK = k;
        }
      }
      dp[i][j] = best;
      back[i][j] = bestK;
    }
  }

  // Backtrack shortest path
  let lastIdx = 0;
  let bestFinal = Infinity;
  for (let j = 0; j < dp[n - 1].length; j++) {
    if (dp[n - 1][j] < bestFinal) {
      bestFinal = dp[n - 1][j];
      lastIdx = j;
    }
  }

  const chosen: number[][] = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    chosen[i] = allCands[i][lastIdx];
    lastIdx = back[i][lastIdx];
  }

  const flats = prefersFlats(params.key, params.mode);
  for (let i = 0; i < n; i++) {
    chords[i].voicedMidi = chosen[i].slice();
    const bassPc = chosen[i][0] % 12;
    chords[i].bassPc = bassPc;
    chords[i].bassNote = pcToName(bassPc, flats);
    // Update chord symbol with slash if inverted and not rootless
    const effVoicing = params.voicingStyle === 'auto' ? mood.voicingDefault : params.voicingStyle;
    if (effVoicing !== 'rootless' && bassPc !== chords[i].rootPc) {
      const baseSym = chords[i].root + (QUALITY_SUFFIX[chords[i].quality] ?? '');
      chords[i].symbol = `${baseSym}/${chords[i].bassNote}`;
    }
  }
}

function buildProgressionChords(params: Params, mood: Mood, rng: Rng, lockedSlots: LockedSlots): ChordEvent[] {
  const bars = params.bars;
  const templates = params.mode === 'major' ? mood.templatesMajor : mood.templatesMinor;
  const baseTemplate = rng.pick(templates);
  const chords: ChordEvent[] = [];

  // Phrase plan: 4 = A, 8 = A -> A', 16 = A -> A' -> B -> A''
  for (let b = 0; b < bars; b++) {
    const section = b < 4 ? 'A' : b < 8 ? "A'" : b < 12 ? 'B' : "A''";
    const existingLock = lockedSlots && lockedSlots[b];

    if (existingLock) {
      const cloned = { ...existingLock, bar: b, startTick: b * BAR_TICKS, durationTicks: BAR_TICKS, section };
      chords.push(cloned);
      continue;
    }

    let degToken = baseTemplate[b % baseTemplate.length];
    // Contrasting B section on 16-bar loops
    if (section === 'B') {
      const alt = rng.pick(templates);
      degToken = alt[(b + 1) % alt.length];
    }
    // Subtle A' / A'' cadence twist on bar 7 or 15
    if ((b === 7 || b === 15) && mood.id !== 'chill') {
      if (mood.id === 'tension' && rng.chance(0.65)) degToken = 'bII7';
      else if (mood.id === 'sad' && rng.chance(0.5)) degToken = 'V';
      else if (mood.id === 'dark' && rng.chance(0.7)) degToken = 'bII';
    }

    // Controlled modal interchange / passing substitutions based on complexity
    const cx = params.complexity / 100;
    let isBorrowed = false;
    let isPassing = false;
    if (b > 0 && rng.chance(mood.modalChance * (0.4 + cx * 0.6))) {
      if (mood.id === 'sad' && params.mode === 'major') { degToken = 'iv'; isBorrowed = true; }
      else if (mood.id === 'tension') { degToken = rng.pick(['bII7', 'bVI', 'bVII', 'VI']); isBorrowed = true; }
      else if (mood.id === 'dark') { degToken = rng.pick(['bII', 'bvi']); isBorrowed = true; }
    }
    if (b === 3 && rng.chance(mood.passingDimChance * (0.3 + cx * 0.7))) {
      degToken = rng.pick(['#i°', '#iv°', 'vii°']);
      isPassing = true;
    }

    const qual = pickQualityForChord(mood, degToken, params.complexity, rng, params.darkSubMode);
    const hasPedal = mood.pedalDegree !== null && b % 4 !== 3;
    const evt = buildChordEvent(b, section, b * BAR_TICKS, BAR_TICKS, degToken, qual, params.key, params.mode, chords.length, {
      isBorrowed, isPassing, hasPedal
    });
    chords.push(evt);
  }

  optimizeVoiceLeading(chords, mood, params);
  return chords;
}

export function generateArrangement(
  params: Params,
  lockedSlots: LockedSlots = {},
  avoidSignatures: string[] = [],
): Arrangement {
  const mood = MOODS[params.mood] || MOODS.nostalgic;
  let seed = params.seed >>> 0;
  let chords: ChordEvent[] = [];
  let sig = '';

  // Novelty loop: avoid repeating last 8 signatures unless seed is locked
  const maxAttempts = params.seedLocked ? 1 : 8;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const rng = createRng(seed);
    chords = buildProgressionChords(params, mood, rng, lockedSlots);
    sig = chords.map(c => c.romanNumeral).join(' → ');
    if (!avoidSignatures.includes(sig) || attempt === maxAttempts - 1) {
      break;
    }
    seed = (seed + 0x9e3779b9) >>> 0;
  }

  const rng = createRng(seed + 777);
  const melodyRng = createRng(seed + 0x51ed);
  const bassRng = createRng(seed + 0xba55);
  const notes: NoteEvent[] = [];
  const controlChanges: ControlChange[] = [];

  const humScale = (params.humanize ?? 65) / 100;
  const strumTicks = Math.round(((mood.humanize.strumMs * humScale) / 1000) * (params.bpm / 60) * PPQ);
  const swingTicks = Math.round(((params.swing ?? 0) / 100) * (PPQ / 4));

  // CHORD TRACK
  for (let i = 0; i < chords.length; i++) {
    const c = chords[i];
    const baseVel = rng.int(mood.humanize.velMin, mood.humanize.velMax);

    // Tension/Groovy syncopated chord stabs
    const stabPattern = mood.id === 'tension'
      ? [
          { off: 0, len: PPQ * 1.5 },
          { off: PPQ * 1.75 + swingTicks, len: PPQ * 0.75 },
          { off: PPQ * 2.5, len: PPQ * 1.2 }
        ]
      : [{ off: 0, len: Math.round(c.durationTicks * mood.humanize.legato) }];

    for (const hit of stabPattern) {
      c.voicedMidi.forEach((midi, vIdx) => {
        const jitter = Math.round(rng.range(-mood.humanize.jitter, mood.humanize.jitter) * humScale);
        const startTick = Math.max(0, c.startTick + hit.off + vIdx * strumTicks + jitter);
        const velDrop = vIdx === 0 ? Math.round(mood.humanize.softenBass * humScale) : 0;
        const vel = Math.max(24, Math.min(122, baseVel - velDrop + rng.int(-6, 6)));
        notes.push({
          midi,
          startTick,
          durationTicks: Math.max(120, hit.len),
          velocity: vel,
          track: 'chords'
        });
      });
    }

    // Sustain Pedal CC64
    if (params.usePedal && mood.humanize.pedal) {
      controlChanges.push({ controller: 64, value: 0, tick: Math.max(0, c.startTick - 12), track: 'chords' });
      controlChanges.push({ controller: 64, value: 127, tick: c.startTick + 10, track: 'chords' });
    }
  }

  // MELODY TRACK
  if (params.includeMelody) {
    const mNotes = generateMelodyNotes(chords, mood, params, melodyRng, swingTicks, humScale);
    notes.push(...mNotes);
  }

  // BASS TRACK
  if (params.includeBass) {
    const bNotes = generateBassNotes(chords, mood, params, bassRng, swingTicks, humScale);
    notes.push(...bNotes);
  }

  notes.sort((a, b) => a.startTick - b.startTick || a.midi - b.midi);

  return {
    params: { ...params, seed },
    ppq: PPQ,
    chords,
    notes,
    controlChanges,
    romanSignature: sig
  };
}

export function generateMelodyNotes(
  chords: ChordEvent[],
  mood: Mood,
  params: Params,
  rng: Rng,
  swingTicks: number,
  humScale: number,
): NoteEvent[] {
  const out: NoteEvent[] = [];
  const keyPc = KEY_TO_PC[params.key] ?? 0;
  const scale = SCALE_INTERVALS[params.mode] || SCALE_INTERVALS.minor;
  const m = mood.melody;
  let lastMidi = Math.round((m.regMin + m.regMax) / 2);

  // Build a 1-bar rhythmic motif template to repeat across bars
  const motifSteps: number[] = [];
  for (let s = 0; s < 8; s++) {
    if (!rng.chance(m.rest)) motifSteps.push(s);
  }
  if (motifSteps.length === 0) motifSteps.push(0, 4);

  for (let i = 0; i < chords.length; i++) {
    const c = chords[i];
    const chordPcs = (CHORD_INTERVALS[c.quality] || [0, 3, 7]).map(iv => (c.rootPc + iv) % 12);

    for (const step of motifSteps) {
      if (rng.chance(0.18)) continue; // slight bar-to-bar variation
      const isStrong = step % 2 === 0;
      const off = step * (PPQ / 2) + (step % 2 === 1 ? swingTicks : 0);

      let targetPc: number;
      if (rng.chance(m.repeat) && lastMidi) {
        targetPc = lastMidi % 12;
      } else if (isStrong && rng.chance(m.chordWeight)) {
        targetPc = rng.pick(chordPcs);
      } else if (rng.chance(m.outside)) {
        // Controlled blue/outside chromatic tone (b2 or #4)
        targetPc = (keyPc + rng.pick([1, 6, 8])) % 12;
      } else {
        targetPc = (keyPc + rng.pick(scale)) % 12;
      }

      // Fit nearest octave to lastMidi within melody register
      let bestMidi = m.regMin + ((targetPc - (m.regMin % 12) + 12) % 12);
      let bestDist = Infinity;
      for (let cand = bestMidi; cand <= m.regMax; cand += 12) {
        const dist = Math.abs(cand - lastMidi);
        if (dist < bestDist) {
          bestDist = dist;
          bestMidi = cand;
        }
      }

      if (m.desc && bestMidi > lastMidi + 2 && bestMidi - 12 >= m.regMin) {
        bestMidi -= 12;
      }

      // Optional grace note lead-in
      if (rng.chance(m.grace) && off > 40) {
        const graceMidi = bestMidi - rng.pick([1, 2]);
        out.push({
          midi: Math.max(m.regMin - 2, graceMidi),
          startTick: Math.max(0, c.startTick + off - 55),
          durationTicks: 50,
          velocity: rng.int(44, 62),
          track: 'melody'
        });
      }

      const dur = rng.pick([PPQ / 2, PPQ, PPQ * 0.75, PPQ * 1.5]);
      const jitter = Math.round(rng.range(-8, 8) * humScale);
      out.push({
        midi: bestMidi,
        startTick: Math.max(0, c.startTick + off + jitter),
        durationTicks: Math.round(dur),
        velocity: rng.int(58, mood.id === 'tension' ? 105 : 88),
        track: 'melody'
      });

      lastMidi = bestMidi;
    }
  }
  return out;
}

export function generateBassNotes(
  chords: ChordEvent[],
  mood: Mood,
  _params: Params,
  rng: Rng,
  swingTicks: number,
  humScale: number,
): NoteEvent[] {
  const out: NoteEvent[] = [];
  const b = mood.bass;

  for (let i = 0; i < chords.length; i++) {
    const c = chords[i];
    const next = chords[(i + 1) % chords.length];
    let rootMidi = b.regMin + ((c.bassPc - (b.regMin % 12) + 12) % 12);
    if (rootMidi > b.regMax) rootMidi -= 12;

    const fifthMidi = rootMidi + 7 <= b.regMax + 5 ? rootMidi + 7 : rootMidi - 5;

    // Sustain repeated root
    if (b.sustainRep && i > 0 && chords[i - 1].bassPc === c.bassPc && rng.chance(0.5)) {
      const prevNote = out[out.length - 1];
      if (prevNote && prevNote.track === 'bass') {
        prevNote.durationTicks += c.durationTicks;
        continue;
      }
    }

    const mainDur = mood.id === 'tension' ? PPQ * 1.25 : Math.round(c.durationTicks * 0.88);
    out.push({
      midi: rootMidi,
      startTick: Math.max(0, c.startTick + Math.round(rng.range(-5, 5) * humScale)),
      durationTicks: mainDur,
      velocity: rng.int(mood.id === 'tension' ? 88 : 72, 108),
      track: 'bass'
    });

    // Fifth turnaround or syncopated pocket hit
    if (rng.chance(b.sync)) {
      out.push({
        midi: rng.chance(0.4) ? rootMidi + 12 : fifthMidi,
        startTick: c.startTick + Math.round(PPQ * 1.75) + swingTicks,
        durationTicks: Math.round(PPQ * 0.5),
        velocity: rng.int(60, 86),
        track: 'bass'
      });
    }

    // Approach note leading to next bar's root
    if (rng.chance(b.approach)) {
      let nextRoot = b.regMin + ((next.bassPc - (b.regMin % 12) + 12) % 12);
      const appMidi = rng.chance(0.5) ? nextRoot - 1 : fifthMidi;
      if (appMidi >= 28 && appMidi <= 52) {
        out.push({
          midi: appMidi,
          startTick: c.startTick + Math.round(PPQ * 3.5) + swingTicks,
          durationTicks: Math.round(PPQ * 0.45),
          velocity: rng.int(58, 78),
          track: 'bass'
        });
      }
    }
  }
  return out;
}

/** Regenerates a single track (melody or bass) over the existing chords, leaving everything else untouched. */
export function regenerateTrack(
  arrangement: Arrangement,
  track: 'melody' | 'bass',
  params: Params,
  seed: number,
): Arrangement {
  const mood = MOODS[params.mood] || MOODS.nostalgic;
  const humScale = (params.humanize ?? 65) / 100;
  const swingTicks = Math.round(((params.swing ?? 0) / 100) * (PPQ / 4));
  const rng = createRng(seed);
  const fresh =
    track === 'melody'
      ? generateMelodyNotes(arrangement.chords, mood, params, rng, swingTicks, humScale)
      : generateBassNotes(arrangement.chords, mood, params, rng, swingTicks, humScale);
  const notes = [...arrangement.notes.filter((n) => n.track !== track), ...fresh].sort(
    (a, b) => a.startTick - b.startTick || a.midi - b.midi,
  );
  return { ...arrangement, notes };
}
