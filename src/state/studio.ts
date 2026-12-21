import { generateArrangement } from '../engine/generator';
import { STORAGE_KEYS, loadLibrary } from '../lib/storage';
import type { Arrangement, LibraryItem, LockedSlots, Params, TrackRole } from '../engine/types';
import { createStore } from './store';

export type DrawerTab = 'favorites' | 'projects' | 'history' | 'daily';
export type TrackFilter = 'all' | TrackRole;

export interface Snapshot {
  params: Params;
  arrangement: Arrangement;
  lockedSlots: LockedSlots;
}

export interface Toast {
  id: number;
  message: string;
}

export interface StudioState extends Snapshot {
  recentSignatures: string[];
  undoStack: Snapshot[];
  redoStack: Snapshot[];
  trackFilter: TrackFilter;
  zoomWide: boolean;
  drawerOpen: boolean;
  drawerTab: DrawerTab;
  muted: Record<TrackRole, boolean>;
  volume: number;
  favorites: LibraryItem[];
  projects: LibraryItem[];
  history: LibraryItem[];
  toasts: Toast[];
}

export const DEFAULT_PARAMS: Params = {
  mood: 'nostalgic',
  darkSubMode: 'ambient',
  key: 'C',
  mode: 'minor',
  bpm: 92,
  bars: 8,
  complexity: 62,
  voicingStyle: 'auto',
  inversion: 'auto',
  includeMelody: true,
  includeBass: true,
  humanize: 65,
  swing: 0,
  usePedal: true,
  seed: 20260420,
  seedLocked: false,
};

const initialArrangement = generateArrangement(DEFAULT_PARAMS, {}, []);

export const studio = createStore<StudioState>({
  params: { ...DEFAULT_PARAMS, seed: initialArrangement.params.seed },
  arrangement: initialArrangement,
  lockedSlots: {},
  recentSignatures: [initialArrangement.romanSignature],
  undoStack: [],
  redoStack: [],
  trackFilter: 'all',
  zoomWide: false,
  drawerOpen: false,
  drawerTab: 'favorites',
  muted: { chords: false, melody: false, bass: false },
  volume: 0.78,
  favorites: loadLibrary(STORAGE_KEYS.favorites),
  projects: loadLibrary(STORAGE_KEYS.projects),
  history: loadLibrary(STORAGE_KEYS.history),
  toasts: [],
});
