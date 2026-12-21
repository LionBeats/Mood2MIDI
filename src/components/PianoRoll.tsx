import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MOODS } from '../engine/moods';
import { PPQ, midiToName, prefersFlats } from '../engine/theory';
import type { NoteEvent, TrackRole } from '../engine/types';
import { auditionPitch, setTrackFilter, toggleZoom } from '../state/actions';
import { playback } from '../state/playback';
import { studio, type TrackFilter } from '../state/studio';
import { Segmented } from './ui/Segmented';

const KEY_W = 48;
const HEAD_H = 24;
const ROW_H = 13;
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';
const SANS = '"Inter Variable", ui-sans-serif, system-ui, sans-serif';

function pitchRange(notes: NoteEvent[]) {
  let min = 36;
  let max = 84;
  if (notes.length) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const n of notes) {
      lo = Math.min(lo, n.midi);
      hi = Math.max(hi, n.midi);
    }
    min = Math.max(24, lo - 3);
    max = Math.min(96, hi + 3);
  }
  if (max - min < 28) max = Math.min(96, min + 28);
  return { min, max };
}

const dot = (color: string) => <span className="size-1.5 rounded-full" style={{ background: color }} />;

export function PianoRoll() {
  const arrangement = studio.use((s) => s.arrangement);
  const filter = studio.use((s) => s.trackFilter);
  const zoomWide = studio.use((s) => s.zoomWide);
  const muted = studio.use((s) => s.muted);
  const { mood, key, mode, bars } = studio.use((s) => s.params);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const [wrapW, setWrapW] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWrapW(el.clientWidth);
    const ro = new ResizeObserver(() => setWrapW(el.clientWidth));
    ro.observe(el);
    void document.fonts.ready.then(() => setFontsReady(true));
    return () => ro.disconnect();
  }, []);

  const notes = useMemo(
    () => arrangement.notes.filter((n) => filter === 'all' || n.track === filter),
    [arrangement.notes, filter],
  );
  const range = useMemo(() => pitchRange(notes), [notes]);

  const totalBeats = bars * 4;
  const rows = range.max - range.min + 1;
  const beatW = zoomWide ? 56 : Math.max(28, (wrapW - KEY_W - 4) / totalBeats);
  const cssW = Math.max(wrapW, KEY_W + totalBeats * beatW);
  const cssH = HEAD_H + rows * ROW_H;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || wrapW === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const flats = prefersFlats(key, mode);
    const accent = MOODS[mood].accent;
    const trackColors: Record<TrackRole, string> = { chords: accent, melody: '#e2c290', bass: '#5eead4' };

    // Rows + piano keys
    for (let r = 0; r < rows; r++) {
      const midi = range.max - r;
      const y = HEAD_H + r * ROW_H;
      const black = BLACK_PCS.has(midi % 12);
      ctx.fillStyle = black ? '#0d0d11' : '#121216';
      ctx.fillRect(KEY_W, y, cssW - KEY_W, ROW_H);
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.beginPath();
      ctx.moveTo(KEY_W, y + ROW_H);
      ctx.lineTo(cssW, y + ROW_H);
      ctx.stroke();

      ctx.fillStyle = black ? '#18181c' : '#242429';
      ctx.fillRect(0, y, KEY_W - 1, ROW_H - 0.5);
      if (midi % 12 === 0 || rows <= 36) {
        ctx.fillStyle = midi % 12 === 0 ? '#f4f4f5' : '#8b8b94';
        ctx.font = `${midi % 12 === 0 ? 600 : 400} 9px ${MONO}`;
        ctx.fillText(midiToName(midi, flats), 7, y + 9.5);
      }
    }

    // Header + beat grid
    ctx.fillStyle = '#15151a';
    ctx.fillRect(0, 0, cssW, HEAD_H);
    for (let b = 0; b <= totalBeats; b++) {
      const x = KEY_W + b * beatW;
      const isBar = b % 4 === 0;
      ctx.strokeStyle = isBar ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.moveTo(x, HEAD_H);
      ctx.lineTo(x, cssH);
      ctx.stroke();
      if (isBar && b < totalBeats) {
        ctx.fillStyle = '#a1a1aa';
        ctx.font = `600 10px ${MONO}`;
        ctx.fillText(String(b / 4 + 1), x + 6, 15);
      }
    }

    // Notes
    for (const n of notes) {
      if (n.midi < range.min || n.midi > range.max) continue;
      const x = KEY_W + (n.startTick / PPQ) * beatW;
      const w = Math.max(4, (n.durationTicks / PPQ) * beatW - 1.5);
      const y = HEAD_H + (range.max - n.midi) * ROW_H + 1;
      ctx.globalAlpha = muted[n.track] ? 0.2 : Math.max(0.42, Math.min(1, n.velocity / 115));
      ctx.fillStyle = trackColors[n.track] ?? accent;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, ROW_H - 2, 3);
      else ctx.rect(x, y, w, ROW_H - 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [wrapW, cssW, cssH, rows, range, notes, beatW, totalBeats, key, mode, mood, muted, fontsReady]);

  // Playhead is moved directly in the DOM to avoid re-rendering while playing
  useEffect(() => {
    const move = () => {
      const el = playheadRef.current;
      if (el) el.style.transform = `translateX(${KEY_W + playback.get().beat * beatW}px)`;
    };
    move();
    return playback.subscribe(move);
  }, [beatW]);

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top - HEAD_H;
    if (y < 0) return;
    const midi = range.max - Math.floor(y / ROW_H);
    if (midi >= 24 && midi <= 96) auditionPitch(midi);
  };

  return (
    <section className="panel overflow-hidden" aria-labelledby="roll-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="roll-title" className="eyebrow !text-ink-2">Piano roll</h2>
          <Segmented<TrackFilter>
            label="Track filter"
            value={filter}
            onChange={setTrackFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'chords', label: <>{dot(MOODS[mood].accent)}Chords</> },
              { value: 'melody', label: <>{dot('#e2c290')}Melody</> },
              { value: 'bass', label: <>{dot('#5eead4')}Bass</> },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-ink-3">{notes.length} notes</span>
          <button type="button" className="btn btn-sm" onClick={toggleZoom}>
            Zoom: {zoomWide ? 'Wide' : 'Fit'}
          </button>
        </div>
      </div>
      <div ref={wrapRef} className="overflow-x-auto overflow-y-hidden bg-[#0b0b0e]">
        <div className="relative" style={{ width: cssW, height: cssH }}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Piano roll with ${notes.length} notes over ${bars} bars. Click a row to hear that pitch.`}
            style={{ width: cssW, height: cssH, fontFamily: SANS }}
            className="block cursor-pointer"
            onClick={onCanvasClick}
          />
          <div
            ref={playheadRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-ink shadow-[0_0_10px_var(--accent)]"
          />
        </div>
      </div>
    </section>
  );
}
