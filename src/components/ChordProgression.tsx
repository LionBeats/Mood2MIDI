import { midiToName, prefersFlats } from '../engine/theory';
import type { ChordEvent } from '../engine/types';
import { cx } from '../lib/cx';
import { auditionChord, copyProgression, regenerateChord, saveProject, toggleLock } from '../state/actions';
import { playback } from '../state/playback';
import { studio } from '../state/studio';
import { Icon } from './ui/Icon';

function Tag({ tone, children }: { tone: 'borrowed' | 'passing' | 'pedal'; children: string }) {
  const tones = {
    borrowed: 'border-amber-500/30 text-amber-400',
    passing: 'border-purple-400/30 text-purple-300',
    pedal: 'border-teal-300/30 text-teal-300',
  } as const;
  return (
    <span className={cx('rounded border bg-white/[0.03] px-1.5 py-px text-[9px] font-medium uppercase tracking-wider', tones[tone])}>{children}</span>
  );
}

function ChordCard({ chord, idx, locked, flats }: { chord: ChordEvent; idx: number; locked: boolean; flats: boolean }) {
  const playing = playback.use((p) => p.engaged && Math.floor(p.beat / 4) === idx);
  const noteNames = chord.voicedMidi.map((m) => midiToName(m, flats)).join(' · ');
  const tension = Math.round(chord.tensionScore * 100);

  return (
    <article
      className={cx(
        'group relative flex min-h-[132px] animate-fade-in flex-col justify-between gap-2.5 rounded-xl border p-3 transition-[border-color,background-color,box-shadow] duration-150',
        playing
          ? 'border-accent bg-gradient-to-b from-accent-soft to-elevated shadow-[0_0_0_1px_var(--accent-soft)]'
          : 'border-line bg-elevated hover:border-line-strong hover:bg-hover',
        locked && !playing && 'border-dashed border-accent-line',
      )}
    >
      {/* Whole-card audition target, keyboard accessible */}
      <button type="button" aria-label={`Preview bar ${chord.bar + 1}: ${chord.symbol}`} onClick={() => auditionChord(chord)} className="absolute inset-0 rounded-xl" />

      <div className="pointer-events-none relative flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-wide text-ink-3">BAR {chord.bar + 1}</span>
        <span className="rounded border border-line bg-canvas px-1.5 py-px text-[9px] font-bold text-ink-2">{chord.section}</span>
      </div>

      <div className="pointer-events-none relative">
        <div className="text-xl font-bold leading-tight tracking-tight">{chord.symbol}</div>
        <div className="mt-0.5 font-mono text-[11px] text-accent">{chord.romanNumeral}</div>
      </div>

      <div className="pointer-events-none relative flex flex-col gap-2">
        <div className="truncate font-mono text-[10px] text-ink-3" title={noteNames}>{noteNames}</div>
        {(chord.isBorrowed || chord.isPassing || chord.hasPedal) && (
          <div className="flex flex-wrap gap-1">
            {chord.isBorrowed && <Tag tone="borrowed">borrowed</Tag>}
            {chord.isPassing && <Tag tone="passing">passing</Tag>}
            {chord.hasPedal && <Tag tone="pedal">pedal</Tag>}
          </div>
        )}
        <div
          className="h-[3px] w-full overflow-hidden rounded-full bg-canvas"
          role="meter"
          aria-label="Harmonic tension"
          aria-valuenow={tension}
          aria-valuemin={0}
          aria-valuemax={100}
          title={`Harmonic tension: ${tension}%`}
        >
          <div className="h-full rounded-full bg-accent opacity-80" style={{ width: `${tension}%` }} />
        </div>
      </div>

      <div className="relative flex items-center justify-between">
        <button
          type="button"
          onClick={() => regenerateChord(idx)}
          title="Regenerate only this chord"
          aria-label={`Regenerate bar ${chord.bar + 1}`}
          className="inline-flex size-7 items-center justify-center rounded-md border border-transparent text-ink-3 transition-colors hover:border-line hover:bg-canvas hover:text-ink"
        >
          <Icon name="refresh" size={13} />
        </button>
        <button
          type="button"
          aria-pressed={locked}
          onClick={() => toggleLock(idx)}
          title={locked ? 'Unlock chord' : 'Lock chord'}
          className={cx(
            'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] transition-colors',
            locked ? 'border-accent-line bg-accent-soft text-accent' : 'border-transparent text-ink-3 hover:border-line hover:bg-canvas hover:text-ink',
          )}
        >
          <Icon name={locked ? 'lock' : 'unlock'} size={12} />
          {locked ? 'Locked' : 'Lock'}
        </button>
      </div>
    </article>
  );
}

export function ChordProgression() {
  const arrangement = studio.use((s) => s.arrangement);
  const locked = studio.use((s) => s.lockedSlots);
  const { key, mode } = studio.use((s) => s.params);
  const flats = prefersFlats(key, mode);

  return (
    <section className="panel" aria-labelledby="chords-title">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 id="chords-title" className="eyebrow !text-ink-2">Chord progression</h2>
          <p className="mt-1 break-words font-mono text-xs text-ink-3">
            {key} {mode} · {arrangement.romanSignature}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => void copyProgression()}>
            <Icon name="copy" size={13} />
            Copy
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={saveProject}>
            <Icon name="save" size={13} />
            Save project
          </button>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2.5 p-4 sm:p-5">
        {arrangement.chords.map((c, i) => (
          <ChordCard key={`${c.id}-${c.symbol}-${c.romanNumeral}`} chord={c} idx={i} locked={!!locked[i]} flats={flats} />
        ))}
      </div>
    </section>
  );
}
