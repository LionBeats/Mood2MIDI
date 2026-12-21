import { MOODS } from '../engine/moods';
import type { LibraryItem } from '../engine/types';

export const STORAGE_KEYS = {
  favorites: 'mood2midi_favorites_v1',
  projects: 'mood2midi_projects_v1',
  history: 'mood2midi_history_v1',
} as const;

export function safeSave(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / privacy-mode errors
  }
}

export function loadLibrary(key: string): LibraryItem[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is LibraryItem => !!i && typeof i === 'object' && !!i.params && i.params.mood in MOODS,
    );
  } catch {
    return [];
  }
}
