import { PPQ, KEY_TO_PC, prefersFlats } from './theory';
import { MOODS } from './moods';
import type { Arrangement, ExportTrack, Mode } from './types';

interface MidiEvent {
  tick: number;
  order: number;
  bytes: number[];
}

// Number of sharps (+) / flats (-) of the major key, indexed by pitch class
const MAJOR_SIGNATURE = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];

/** SMF key signature "sf" value (sharps > 0, flats < 0) for a tonic and mode. */
function keySignature(key: string, mode: Mode): number {
  const pc = KEY_TO_PC[key] ?? 0;
  if (mode === 'major') return MAJOR_SIGNATURE[pc];
  const sf = MAJOR_SIGNATURE[(pc + 3) % 12];
  return Math.abs(sf) === 6 && prefersFlats(key, mode) ? -6 : sf;
}

function writeVLQ(value: number): number[] {
  let v = Math.max(0, Math.round(value));
  const bytes = [v & 0x7f];
  while ((v >>= 7) > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
  }
  return bytes;
}

function strBytes(str: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i) & 0x7f);
  return out;
}

function uint32BE(v: number): number[] {
  return [(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff];
}

function uint16BE(v: number): number[] {
  return [(v >>> 8) & 0xff, v & 0xff];
}

function buildTrackChunk(events: MidiEvent[]): number[] {
  // Sort stably: by tick asc, Note Off (0x80) before Note On (0x90) at identical tick
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const data: number[] = [];
  let lastTick = 0;
  for (const ev of events) {
    const delta = Math.max(0, Math.round(ev.tick - lastTick));
    lastTick = Math.round(ev.tick);
    data.push(...writeVLQ(delta), ...ev.bytes);
  }
  // End of Track meta event
  data.push(0x00, 0xff, 0x2f, 0x00);
  return [...strBytes('MTrk'), ...uint32BE(data.length), ...data];
}

export function encodeMidiFile(arrangement: Arrangement, targetTrack: ExportTrack = 'full'): Blob {
  const { params, notes, controlChanges } = arrangement;
  const mood = MOODS[params.mood] || MOODS.nostalgic;
  const usPerBeat = Math.round(60000000 / Math.max(40, Math.min(200, params.bpm)));

  // Track 0: Tempo & Time/Key Signature meta map
  const metaEvents = [
    { tick: 0, order: 0, bytes: [0xff, 0x03, ...writeVLQ(9), ...strBytes('Mood2MIDI')] },
    { tick: 0, order: 1, bytes: [0xff, 0x51, 0x03, (usPerBeat >>> 16) & 0xff, (usPerBeat >>> 8) & 0xff, usPerBeat & 0xff] },
    { tick: 0, order: 2, bytes: [0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08] }, // 4/4
    { tick: 0, order: 3, bytes: [0xff, 0x59, 0x02, keySignature(params.key, params.mode) & 0xff, params.mode === 'minor' ? 0x01 : 0x00] }
  ];

  const trackChunks = [buildTrackChunk(metaEvents)];

  const trackDefs = [
    { role: 'chords', name: 'Mood2MIDI Chords', ch: 0, prog: mood.gmChords },
    { role: 'melody', name: 'Mood2MIDI Melody', ch: 1, prog: mood.gmMelody },
    { role: 'bass',   name: 'Mood2MIDI Bass',   ch: 2, prog: mood.gmBass }
  ].filter(t => targetTrack === 'full' || targetTrack === t.role);

  for (const def of trackDefs) {
    const evs = [
      { tick: 0, order: 0, bytes: [0xff, 0x03, ...writeVLQ(def.name.length), ...strBytes(def.name)] },
      { tick: 0, order: 1, bytes: [0xc0 | def.ch, def.prog & 0x7f] }
    ];

    // CC events
    for (const cc of controlChanges) {
      if (cc.track === def.role) {
        evs.push({ tick: cc.tick, order: 2, bytes: [0xb0 | def.ch, cc.controller & 0x7f, cc.value & 0x7f] });
      }
    }

    // Note events
    for (const n of notes) {
      if (n.track !== def.role) continue;
      const pitch = Math.max(0, Math.min(127, Math.round(n.midi)));
      const vel = Math.max(1, Math.min(127, Math.round(n.velocity)));
      evs.push({ tick: n.startTick, order: 4, bytes: [0x90 | def.ch, pitch, vel] });
      evs.push({ tick: n.startTick + Math.max(10, n.durationTicks), order: 3, bytes: [0x80 | def.ch, pitch, 0] });
    }

    trackChunks.push(buildTrackChunk(evs));
  }

  const header = [
    ...strBytes('MThd'),
    ...uint32BE(6),
    ...uint16BE(1), // SMF Format 1
    ...uint16BE(trackChunks.length),
    ...uint16BE(PPQ)
  ];

  const fullBytes = new Uint8Array([...header, ...trackChunks.flat()]);
  return new Blob([fullBytes], { type: 'audio/midi' });
}
