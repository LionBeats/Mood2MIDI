import { MOODS } from '../engine/moods';
import type { TrackRole } from '../engine/types';
import { cx } from '../lib/cx';
import { setVolume, toggleMute } from '../state/actions';
import { playback, stopPlayback, togglePlay } from '../state/playback';
import { studio } from '../state/studio';
import { Icon } from './ui/Icon';
import { Slider } from './ui/Slider';

function PositionReadout() {
  const beat = playback.use((p) => p.beat);
  const bar = Math.floor(beat / 4) + 1;
  const inBar = Math.floor(beat % 4) + 1;
  const sixteenth = Math.floor((beat % 1) * 4) + 1;
  return (
    <div
      className="min-w-[68px] rounded-lg border border-line bg-canvas px-2 py-1.5 sm:min-w-[84px] sm:px-3 text-center font-mono text-[13px] font-semibold tabular-nums"
      aria-label="Playback position"
    >
      {bar}.{inBar}.{sixteenth}
    </div>
  );
}

function MuteButton({ track, label, color }: { track: TrackRole; label: string; color: string }) {
  const muted = studio.use((s) => s.muted[track]);
  return (
    <button
      type="button"
      aria-pressed={!muted}
      onClick={() => toggleMute(track)}
      title={`${muted ? 'Unmute' : 'Mute'} ${track}`}
      className={cx(
        'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 text-[10.5px] font-semibold tracking-wide transition-colors',
        muted ? 'border-line bg-elevated text-danger line-through opacity-50' : 'border-line bg-elevated text-ink-2 hover:text-ink',
      )}
    >
      <span className="size-1.5 rounded-full" style={{ background: muted ? 'var(--color-ink-3)' : color }} />
      {label}
    </button>
  );
}

export function Transport() {
  const playing = playback.use((p) => p.playing);
  const volume = studio.use((s) => s.volume);
  const { key, mode, bpm, bars, mood } = studio.use((s) => s.params);

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="pointer-events-auto mx-auto flex max-w-[1480px] items-center justify-between gap-2 rounded-2xl border border-line bg-panel/85 px-3 py-2.5 shadow-2xl shadow-black/60 backdrop-blur-xl sm:px-4">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
            title="Play / Pause (Space)"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-canvas transition-[transform,filter] duration-150 hover:brightness-110 active:scale-95"
          >
            <Icon name={playing ? 'pause' : 'play'} size={18} />
          </button>
          <button type="button" className="btn btn-icon" onClick={stopPlayback} title="Stop & reset" aria-label="Stop">
            <Icon name="stop" size={13} />
          </button>
          <PositionReadout />
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <MuteButton track="chords" label="CHD" color="var(--accent)" />
          <MuteButton track="melody" label="MEL" color="var(--color-melody)" />
          <MuteButton track="bass" label="BAS" color="var(--color-bass)" />
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden font-mono text-[11px] text-ink-3 xl:inline">
            {MOODS[mood].name.split('/')[0].trim()} · {key} {mode} · {bpm} BPM · {bars} bars
          </span>
          <div className="hidden w-32 items-center gap-2 sm:flex">
            <Icon name="volume" size={14} className="shrink-0 text-ink-3" />
            <Slider label="Master volume" min={0} max={100} value={Math.round(volume * 100)} onLive={(v) => setVolume(v / 100)} />
          </div>
        </div>
      </div>
    </footer>
  );
}
