import { AudioEngine } from '../engine/audio';
import { createStore } from './store';
import { studio } from './studio';

export const playback = createStore({ beat: 0, playing: false, engaged: false });

export const audio = new AudioEngine({
  getArrangement: () => studio.get().arrangement,
  getBpm: () => studio.get().params.bpm,
  getMuted: () => studio.get().muted,
  getMood: () => studio.get().params.mood,
  getVolume: () => studio.get().volume,
  onBeat: (beat) => playback.set({ beat }),
  onPlayingChange: (playing) => playback.set(playing ? { playing, engaged: true } : { playing }),
});

export function togglePlay() {
  audio.toggle();
}

export function stopPlayback() {
  audio.stop();
  playback.set({ beat: 0, playing: false, engaged: false });
}
