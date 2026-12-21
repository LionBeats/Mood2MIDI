import { generateArrangement, buildChordEvent, pickQualityForChord, regenerateTrack } from '../engine/generator';
import { encodeMidiFile } from '../engine/midi';
import { MOODS } from '../engine/moods';
import { KEYS, createRng, midiToName, prefersFlats, randomSeed } from '../engine/theory';
import type {
  ChordEvent, DarkSubMode, ExportTrack, InversionSetting, LibraryItem, LockedSlots, Mode, MoodId, Params,
  TrackRole, VoicingStyle,
} from '../engine/types';
import { copyText, downloadBlob } from '../lib/download';
import { STORAGE_KEYS, safeSave } from '../lib/storage';
import { audio } from './playback';
import { studio, type DrawerTab, type Snapshot, type StudioState, type TrackFilter } from './studio';

const MAX_UNDO = 20;
const MAX_HISTORY = 20;

/* ------------------------------------------------------------------ helpers */

export function toast(message: string) {
  const id = Date.now() + Math.random();
  studio.set({ toasts: [...studio.get().toasts, { id, message }] });
  setTimeout(() => studio.set({ toasts: studio.get().toasts.filter((t) => t.id !== id) }), 2600);
}

const snapshot = (s: StudioState): Snapshot => ({
  params: s.params,
  arrangement: s.arrangement,
  lockedSlots: s.lockedSlots,
});

const makeItem = (params: Params, signature: string, name?: string): LibraryItem => ({
  id: Date.now(),
  name,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  params: { ...params },
  signature,
});

interface RebuildOptions {
  /** Record an undo step and a history entry. */
  push?: boolean;
  /** Avoid repeating recently generated progressions (only for freshly randomised seeds). */
  novelty?: boolean;
}

function rebuild(params: Params, locks: LockedSlots, opts: RebuildOptions = {}) {
  const s = studio.get();
  const avoid = opts.novelty && !params.seedLocked ? s.recentSignatures : [];
  const arrangement = generateArrangement(params, locks, avoid);
  const nextParams: Params = { ...params, seed: arrangement.params.seed };
  const patch: Partial<StudioState> = {
    params: nextParams,
    lockedSlots: locks,
    arrangement,
    recentSignatures: [arrangement.romanSignature, ...s.recentSignatures.filter((x) => x !== arrangement.romanSignature)].slice(0, 8),
  };
  if (opts.push) {
    patch.undoStack = [...s.undoStack, snapshot(s)].slice(-MAX_UNDO);
    patch.redoStack = [];
    patch.history = [makeItem(nextParams, arrangement.romanSignature), ...s.history].slice(0, MAX_HISTORY);
    safeSave(STORAGE_KEYS.history, patch.history);
  }
  studio.set(patch);
}

const freshSeed = (p: Params) => (p.seedLocked ? p.seed : randomSeed());

/* ----------------------------------------------------------- param changes */

export const setKey = (key: string) => {
  const s = studio.get();
  rebuild({ ...s.params, key }, {}, { push: true });
};
export const setMode = (mode: Mode) => {
  const s = studio.get();
  rebuild({ ...s.params, mode }, {}, { push: true });
};
export const setBars = (bars: number) => {
  const s = studio.get();
  rebuild({ ...s.params, bars }, {}, { push: true });
};
export const setDarkSubMode = (darkSubMode: DarkSubMode) => {
  const s = studio.get();
  rebuild({ ...s.params, darkSubMode }, {}, { push: true });
};
export const setVoicing = (voicingStyle: VoicingStyle) => {
  const s = studio.get();
  rebuild({ ...s.params, voicingStyle }, s.lockedSlots, { push: true });
};
export const setInversion = (inversion: InversionSetting) => {
  const s = studio.get();
  rebuild({ ...s.params, inversion }, s.lockedSlots, { push: true });
};
export const commitComplexity = (complexity: number) => {
  const s = studio.get();
  rebuild({ ...s.params, complexity }, s.lockedSlots, { push: true });
};
export const commitHumanize = (humanize: number) => {
  const s = studio.get();
  rebuild({ ...s.params, humanize }, s.lockedSlots);
};
export const commitSwing = (swing: number) => {
  const s = studio.get();
  rebuild({ ...s.params, swing }, s.lockedSlots);
};
export const setSeed = (value: number) => {
  const s = studio.get();
  rebuild({ ...s.params, seed: Number(value) >>> 0 }, s.lockedSlots, { push: true });
};
export const toggleSeedLock = () => {
  const s = studio.get();
  studio.set({ params: { ...s.params, seedLocked: !s.params.seedLocked } });
};
export const toggleMelody = () => {
  const s = studio.get();
  rebuild({ ...s.params, includeMelody: !s.params.includeMelody }, s.lockedSlots);
};
export const toggleBass = () => {
  const s = studio.get();
  rebuild({ ...s.params, includeBass: !s.params.includeBass }, s.lockedSlots);
};
export const togglePedal = () => {
  const s = studio.get();
  rebuild({ ...s.params, usePedal: !s.params.usePedal }, s.lockedSlots);
};

/** Tempo is applied live; the exported MIDI tempo follows it. */
export const setBpm = (value: number) => {
  const s = studio.get();
  const bpm = Math.max(40, Math.min(200, Math.round(Number(value)) || 92));
  studio.set({
    params: { ...s.params, bpm },
    arrangement: { ...s.arrangement, params: { ...s.arrangement.params, bpm } },
  });
  audio.retime();
};

/* ------------------------------------------------------------- generation */

export function generateVariation() {
  const s = studio.get();
  if (s.params.seedLocked) toast('Seed is locked — unlock it for a new variation');
  rebuild({ ...s.params, seed: freshSeed(s.params) }, s.lockedSlots, { push: true, novelty: true });
}

export function selectMood(id: MoodId) {
  const s = studio.get();
  const mood = MOODS[id];
  rebuild(
    { ...s.params, mood: id, bpm: mood.defaultBpm, mode: mood.preferredMode, seed: freshSeed(s.params) },
    {},
    { push: true, novelty: true },
  );
}

export function inspire() {
  const s = studio.get();
  const rng = createRng(randomSeed());
  const id = rng.pick(Object.keys(MOODS) as MoodId[]);
  const mood = MOODS[id];
  const key = rng.pick(KEYS);
  const params: Params = {
    ...s.params,
    mood: id,
    key,
    mode: mood.preferredMode,
    bpm: mood.defaultBpm,
    complexity: rng.int(38, 88),
    seed: freshSeed(s.params),
  };
  rebuild(params, {}, { push: true, novelty: true });
  toast(`Inspired: ${mood.name} · ${key} ${mood.preferredMode}`);
}

/* ---------------------------------------------------------- daily featured */

export function getDailySeed(date = new Date()): number {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyFeatured() {
  const seed = getDailySeed();
  const rng = createRng(seed);
  const moodId = rng.pick(Object.keys(MOODS) as MoodId[]);
  const key = rng.pick(KEYS);
  const complexity = rng.int(48, 82);
  const d = new Date();
  const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { seed, mood: MOODS[moodId], key, complexity, label };
}

export function loadDailyFeatured() {
  const s = studio.get();
  const { seed, mood, key, complexity } = getDailyFeatured();
  rebuild(
    { ...s.params, mood: mood.id, key, mode: mood.preferredMode, bpm: mood.defaultBpm, bars: 8, complexity, seed },
    {},
    { push: true },
  );
  toast(`Daily Featured: ${mood.name} in ${key} ${mood.preferredMode}`);
}

/* ---------------------------------------------------------- chord editing */

export function toggleLock(idx: number) {
  const s = studio.get();
  const locks = { ...s.lockedSlots };
  if (locks[idx]) delete locks[idx];
  else locks[idx] = { ...s.arrangement.chords[idx] };
  studio.set({ lockedSlots: locks });
}

export function lockAll() {
  const s = studio.get();
  const locks: LockedSlots = {};
  s.arrangement.chords.forEach((c, i) => (locks[i] = { ...c }));
  studio.set({ lockedSlots: locks });
  toast('All chords locked');
}

export function unlockAll() {
  studio.set({ lockedSlots: {} });
  toast('All chords unlocked');
}

export function regenerateChord(idx: number) {
  const s = studio.get();
  const { params, arrangement } = s;
  const mood = MOODS[params.mood];
  const rng = createRng(randomSeed());
  const templates = params.mode === 'major' ? mood.templatesMajor : mood.templatesMinor;
  const pool = Array.from(new Set(templates.flat()));
  const curr = arrangement.chords[idx];
  const candidates = pool.filter((t) => t !== curr.degToken);
  const token = rng.pick(candidates.length ? candidates : pool);
  const quality = pickQualityForChord(mood, token, params.complexity, rng, params.darkSubMode);
  const updated = buildChordEvent(curr.bar, curr.section, curr.startTick, curr.durationTicks, token, quality, params.key, params.mode, idx, {
    hasPedal: mood.pedalDegree !== null && idx % 4 !== 3,
  });

  // Freeze every other chord so only this slot changes
  const frozen: LockedSlots = {};
  arrangement.chords.forEach((c, i) => (frozen[i] = i === idx ? updated : c));
  const next = generateArrangement(params, frozen, []);
  studio.set({
    arrangement: next,
    lockedSlots: { ...s.lockedSlots, [idx]: updated },
    undoStack: [...s.undoStack, snapshot(s)].slice(-MAX_UNDO),
    redoStack: [],
  });
  audio.auditionChord(next.chords[idx]);
  toast(`Bar ${idx + 1} → ${next.chords[idx].symbol}`);
}

export function regenerateSlice(track: Extract<TrackRole, 'melody' | 'bass'>) {
  const s = studio.get();
  const next = regenerateTrack(s.arrangement, track, s.params, randomSeed());
  studio.set({
    arrangement: next,
    undoStack: [...s.undoStack, snapshot(s)].slice(-MAX_UNDO),
    redoStack: [],
  });
  toast(track === 'melody' ? 'Regenerated melody' : 'Regenerated bassline');
}

/* ----------------------------------------------------------- undo / redo */

export function undo() {
  const s = studio.get();
  const prev = s.undoStack[s.undoStack.length - 1];
  if (!prev) return;
  studio.set({
    ...prev,
    undoStack: s.undoStack.slice(0, -1),
    redoStack: [...s.redoStack, snapshot(s)],
  });
}

export function redo() {
  const s = studio.get();
  const next = s.redoStack[s.redoStack.length - 1];
  if (!next) return;
  studio.set({
    ...next,
    redoStack: s.redoStack.slice(0, -1),
    undoStack: [...s.undoStack, snapshot(s)],
  });
}

/* ---------------------------------------------------------------- library */

export function addFavorite() {
  const s = studio.get();
  const item: LibraryItem = {
    id: Date.now(),
    timestamp: new Date().toLocaleDateString(),
    params: { ...s.params },
    signature: s.arrangement.romanSignature,
  };
  const favorites = [item, ...s.favorites];
  safeSave(STORAGE_KEYS.favorites, favorites);
  studio.set({ favorites });
  toast('Added to Favorites');
}

export function saveProject() {
  const s = studio.get();
  const name = `${MOODS[s.params.mood].name} ${s.params.key}${s.params.mode === 'minor' ? 'm' : ''}`;
  const projects = [makeItem(s.params, s.arrangement.romanSignature, name), ...s.projects];
  safeSave(STORAGE_KEYS.projects, projects);
  studio.set({ projects });
  toast(`Saved project: ${name}`);
}

export function deleteItem(list: 'favorites' | 'projects', idx: number) {
  const items = studio.get()[list].filter((_, i) => i !== idx);
  safeSave(STORAGE_KEYS[list], items);
  studio.set({ [list]: items });
}

export function loadItem(item: LibraryItem) {
  const s = studio.get();
  rebuild({ ...s.params, ...item.params }, {});
  closeDrawer();
  toast('Loaded progression');
}

export const openDrawer = (tab: DrawerTab = 'favorites') => studio.set({ drawerOpen: true, drawerTab: tab });
export const closeDrawer = () => studio.set({ drawerOpen: false });
export const setDrawerTab = (drawerTab: DrawerTab) => studio.set({ drawerTab });

/* ------------------------------------------------------------ view / mix */

export const setTrackFilter = (trackFilter: TrackFilter) => studio.set({ trackFilter });
export const toggleZoom = () => studio.set({ zoomWide: !studio.get().zoomWide });

export function toggleMute(track: TrackRole) {
  const { muted } = studio.get();
  studio.set({ muted: { ...muted, [track]: !muted[track] } });
}

export function setVolume(volume: number) {
  studio.set({ volume });
  audio.setVolume(volume);
}

export const auditionChord = (chord: ChordEvent) => audio.auditionChord(chord);
export const auditionPitch = (midi: number) => audio.auditionPitch(midi, 'melody');

/* ----------------------------------------------------------- export / copy */

export function midiFilename(params: Params, track: ExportTrack): string {
  const moodSlug = MOODS[params.mood].name.split('/')[0].trim().replace(/\s+/g, '');
  const modeSlug = params.mode === 'minor' ? 'm' : '';
  return `Mood2MIDI_${moodSlug}_${params.key}${modeSlug}_${params.bpm}bpm_${params.bars}bars_${track}.mid`;
}

export function buildMidi(track: ExportTrack) {
  const { arrangement, params } = studio.get();
  return { blob: encodeMidiFile(arrangement, track), filename: midiFilename(params, track) };
}

export function downloadMidi(track: ExportTrack) {
  const { blob, filename } = buildMidi(track);
  downloadBlob(blob, filename);
  toast(`Exported ${filename}`);
}

export async function copyProgression() {
  const { arrangement, params } = studio.get();
  const flats = prefersFlats(params.key, params.mode);
  const lines = arrangement.chords.map(
    (c) => `Bar ${c.bar + 1}: ${c.symbol} (${c.romanNumeral}) — ${c.voicedMidi.map((m) => midiToName(m, flats)).join(', ')}`,
  );
  const text = `Mood2MIDI · ${MOODS[params.mood].name} · ${params.key} ${params.mode} · ${params.bpm} BPM\n${lines.join('\n')}`;
  toast((await copyText(text)) ? 'Copied chord progression' : 'Copy failed');
}
