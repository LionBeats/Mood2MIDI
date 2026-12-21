import { useEffect, useRef } from 'react';
import { MOODS } from '../engine/moods';
import type { LibraryItem } from '../engine/types';
import { cx } from '../lib/cx';
import { closeDrawer, deleteItem, getDailyFeatured, loadDailyFeatured, loadItem, setDrawerTab } from '../state/actions';
import { studio, type DrawerTab } from '../state/studio';
import { Icon } from './ui/Icon';

const TABS: { id: DrawerTab; label: string }[] = [
  { id: 'favorites', label: 'Favorites' },
  { id: 'projects', label: 'Saved' },
  { id: 'history', label: 'History' },
  { id: 'daily', label: 'Daily' },
];

function ItemCard({ item, deletable, onDelete }: { item: LibraryItem; deletable: boolean; onDelete: () => void }) {
  return (
    <li className="flex flex-col gap-1.5 rounded-xl border border-line bg-elevated p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold">{item.name || MOODS[item.params.mood].name}</span>
        <span className="font-mono text-[10.5px] text-ink-3">{item.timestamp}</span>
      </div>
      <div className="text-[11px] text-ink-3">
        {item.params.key} {item.params.mode} · {item.params.bpm} BPM · {item.params.bars} bars
      </div>
      <div className="break-words font-mono text-[11px] text-accent">{item.signature}</div>
      <div className="mt-1 flex gap-2">
        <button type="button" className="btn btn-sm btn-accent" onClick={() => loadItem(item)}>Load</button>
        {deletable && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={onDelete}>Delete</button>
        )}
      </div>
    </li>
  );
}

function DailyCard() {
  const d = getDailyFeatured();
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-elevated p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold">Daily Featured Progression</span>
        <span className="rounded border border-line bg-white/[0.03] px-1.5 py-px font-mono text-[10px] text-ink-2">{d.label}</span>
      </div>
      <div className="text-[11px] text-ink-3">
        {d.mood.name} · {d.key} {d.mood.preferredMode} · {d.mood.defaultBpm} BPM
      </div>
      <div className="mt-1">
        <button
          type="button"
          className="btn btn-sm btn-accent"
          onClick={() => {
            loadDailyFeatured();
            closeDrawer();
          }}
        >
          Load today&apos;s progression
        </button>
      </div>
    </div>
  );
}

export function LibraryDrawer() {
  const open = studio.use((s) => s.drawerOpen);
  const tab = studio.use((s) => s.drawerTab);
  const favorites = studio.use((s) => s.favorites);
  const projects = studio.use((s) => s.projects);
  const history = studio.use((s) => s.history);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const list = tab === 'favorites' ? favorites : tab === 'projects' ? projects : history;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={closeDrawer}
        className={cx('fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200', open ? 'opacity-100' : 'pointer-events-none opacity-0')}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Studio library"
        inert={!open}
        className={cx(
          'fixed inset-y-0 right-0 z-[51] flex w-[min(420px,100vw)] flex-col border-l border-line bg-panel shadow-2xl shadow-black/60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-bold tracking-tight">Studio Library</h2>
          <button ref={closeRef} type="button" className="btn btn-icon btn-ghost" onClick={closeDrawer} aria-label="Close library">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div role="tablist" aria-label="Library sections" className="flex gap-1 border-b border-line px-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setDrawerTab(t.id)}
              className={cx(
                '-mb-px border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors',
                tab === t.id ? 'border-accent text-accent' : 'border-transparent text-ink-3 hover:text-ink-2',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="flex-1 overflow-y-auto p-4">
          {tab === 'daily' ? (
            <DailyCard />
          ) : list.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-ink-3">No {tab === 'projects' ? 'saved projects' : tab} yet.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {list.map((item, idx) => (
                <ItemCard
                  key={`${item.id}-${idx}`}
                  item={item}
                  deletable={tab !== 'history'}
                  onDelete={() => deleteItem(tab as 'favorites' | 'projects', idx)}
                />
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
