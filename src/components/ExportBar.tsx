import { buildMidi, downloadMidi, midiFilename } from '../state/actions';
import { studio } from '../state/studio';
import { Icon } from './ui/Icon';

export function ExportBar() {
  const params = studio.use((s) => s.params);
  const filename = midiFilename(params, 'full');

  const onDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    const { blob, filename: name } = buildMidi('full');
    const url = URL.createObjectURL(blob);
    e.dataTransfer.setData('DownloadURL', `audio/midi:${name}:${url}`);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <section className="panel flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 py-4" aria-label="MIDI export">
      <div className="flex flex-wrap items-center gap-2">
        <span className="eyebrow mr-1">Export .mid</span>
        <button type="button" className="btn btn-accent" onClick={() => downloadMidi('full')}>
          <Icon name="download" size={14} />
          Download full arrangement
        </button>
        <button type="button" className="btn btn-sm" onClick={() => downloadMidi('chords')}>Chords</button>
        <button type="button" className="btn btn-sm" onClick={() => downloadMidi('melody')}>Melody</button>
        <button type="button" className="btn btn-sm" onClick={() => downloadMidi('bass')}>Bass</button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div
          draggable
          onDragStart={onDragStart}
          onClick={() => downloadMidi('full')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && downloadMidi('full')}
          title="Drag directly into your DAW (Chromium desktop) or click to download"
          className="inline-flex max-w-full cursor-grab items-center gap-2 rounded-lg border border-line bg-elevated px-3 py-1.5 text-[11px] font-medium text-ink-2 transition-colors hover:border-accent-line hover:bg-hover hover:text-ink active:cursor-grabbing"
        >
          <Icon name="download" size={12} className="shrink-0" />
          <span className="truncate font-mono">{filename}</span>
        </div>
        <span
          className="text-[11px] text-ink-3"
          title="Chromium browsers support direct desktop DAW drag-and-drop. Firefox & Safari users can click the download buttons."
        >
          SMF Format 1 · 480 PPQ
        </span>
      </div>
    </section>
  );
}
