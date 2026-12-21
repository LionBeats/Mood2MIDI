import { useEffect } from 'react';
import { MOODS } from './engine/moods';
import { generateVariation } from './state/actions';
import { togglePlay } from './state/playback';
import { studio } from './state/studio';

/** Applies the active mood's accent colour to the whole UI. */
export function useMoodTheme() {
  const mood = studio.use((s) => s.params.mood);
  useEffect(() => {
    const m = MOODS[mood];
    const style = document.documentElement.style;
    style.setProperty('--accent', m.accent);
    style.setProperty('--accent-soft', m.accentSoft);
    style.setProperty('--accent-border', m.accentBorder);
  }, [mood]);
}

const isField = (t: EventTarget | null) =>
  t instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName);

/** Space = play / pause, R = generate a new variation. */
export function useHotkeys() {
  useEffect(() => {
    const blocked = (e: KeyboardEvent) => e.metaKey || e.ctrlKey || e.altKey || isField(e.target) || studio.get().drawerOpen;
    const down = (e: KeyboardEvent) => {
      if (blocked(e)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) togglePlay();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        if (!e.repeat) generateVariation();
      }
    };
    // Stops a focused button from also "clicking" when Space is released
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !blocked(e)) e.preventDefault();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
}
