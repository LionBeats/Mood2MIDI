import { MOODS } from '../engine/moods';
import { cx } from '../lib/cx';
import { selectMood } from '../state/actions';
import { studio } from '../state/studio';

export function MoodSelector() {
  const current = studio.use((s) => s.params.mood);
  return (
    <section aria-label="Musical moods" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
      {Object.values(MOODS).map((m) => {
        const active = m.id === current;
        return (
          <button
            key={m.id}
            type="button"
            aria-pressed={active}
            onClick={() => selectMood(m.id)}
            className={cx(
              'group relative flex flex-col gap-1 overflow-hidden rounded-xl border p-3.5 text-left transition-[background-color,border-color,box-shadow,transform] duration-200',
              active
                ? 'border-accent-line bg-gradient-to-b from-accent-soft to-panel shadow-[0_12px_32px_-18px_var(--accent)]'
                : 'border-line bg-panel hover:-translate-y-0.5 hover:border-line-strong hover:bg-elevated',
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: m.accent, boxShadow: active ? `0 0 10px ${m.accent}` : undefined }}
                />
                <span className="truncate text-[13px] font-semibold">{m.name}</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-ink-3">{m.defaultBpm}</span>
            </span>
            <span className="truncate text-[11.5px] text-ink-3">{m.tagline}</span>
          </button>
        );
      })}
    </section>
  );
}
