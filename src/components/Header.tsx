import { addFavorite, generateVariation, inspire, loadDailyFeatured, openDrawer, redo, undo } from '../state/actions';
import { studio } from '../state/studio';
import { Icon, type IconName } from './ui/Icon';

function Brand() {
  return (
    <div className="order-1 mr-auto flex min-w-0 items-center gap-3">
      <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-accent-line bg-accent-soft text-accent transition-colors duration-300">
        <Icon name="music" size={18} />
      </div>
      <div className="min-w-0 leading-tight">
        <h1 className="text-[15px] font-bold tracking-tight">Mood2MIDI</h1>
        <p className="truncate text-[11px] text-ink-3">Harmonic Composition &amp; SMF Studio</p>
      </div>
    </div>
  );
}

function ActionButton({ icon, label, onClick, disabled, hint }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean; hint?: string }) {
  return (
    <button type="button" className="btn btn-sm" onClick={onClick} disabled={disabled} title={hint ?? label} aria-label={label}>
      <Icon name={icon} size={14} />
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}

export function Header() {
  const canUndo = studio.use((s) => s.undoStack.length > 0);
  const canRedo = studio.use((s) => s.redoStack.length > 0);

  return (
    <header className="z-30 border-b border-line/70 bg-canvas/75 backdrop-blur-xl sm:sticky sm:top-0">
      <div className="mx-auto flex w-full max-w-[1480px] flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-6">
        <Brand />

        <div className="order-3 flex basis-full items-center justify-between gap-1.5 sm:order-2 sm:basis-auto sm:justify-end">
          <button
            type="button"
            onClick={loadDailyFeatured}
            title="Load today's deterministic Daily Featured Progression"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-white/[0.03] px-3 text-xs font-medium text-ink-2 transition-colors hover:border-accent-line hover:text-accent"
          >
            <Icon name="star" size={12} />
            Daily Featured
          </button>
          <div className="flex items-center gap-1.5">
            <button type="button" className="btn btn-sm btn-icon" onClick={undo} disabled={!canUndo} title="Undo (previous variation)" aria-label="Undo">
              <Icon name="undo" size={14} />
            </button>
            <button type="button" className="btn btn-sm btn-icon" onClick={redo} disabled={!canRedo} title="Redo" aria-label="Redo">
              <Icon name="redo" size={14} />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <ActionButton icon="star" label="Favorite" hint="Save to Favorites" onClick={addFavorite} />
            <ActionButton icon="library" label="Library" onClick={() => openDrawer('favorites')} />
            <ActionButton icon="dice" label="Inspire" hint="Random mood inspiration" onClick={inspire} />
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary order-2 sm:order-3"
          onClick={generateVariation}
          title="Generate Variation (shortcut: R)"
        >
          <Icon name="refresh" size={14} />
          <span>Generate</span>
          <span className="hidden md:inline">Variation</span>
        </button>
      </div>
    </header>
  );
}
