import { PPQ, midiToFreq } from './theory';
import type { Arrangement, ChordEvent, MoodId, TrackRole } from './types';

export interface AudioHost {
  getArrangement(): Arrangement;
  getBpm(): number;
  getMuted(): Record<TrackRole, boolean>;
  getMood(): MoodId;
  getVolume(): number;
  onBeat(beat: number): void;
  onPlayingChange(playing: boolean): void;
}

const LOOKAHEAD_SEC = 0.14;
const TICK_MS = 25;

/** Pure Web Audio synthesis plus a look-ahead scheduler that loops the arrangement. */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private startTime = 0;
  private lastScheduledBeat = -0.001;
  private host: AudioHost;

  currentBeat = 0;
  isPlaying = false;

  constructor(host: AudioHost) {
    this.host = host;
  }

  private ensure(): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = this.host.getVolume() * 0.7;

    // Soft procedural hall reverb
    const convolver = ctx.createConvolver();
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.9);
    const impulse = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    convolver.buffer = impulse;
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.28;

    master.connect(ctx.destination);
    master.connect(convolver);
    convolver.connect(reverbGain);
    reverbGain.connect(ctx.destination);

    this.ctx = ctx;
    this.master = master;
    return ctx;
  }

  setVolume(volume: number) {
    if (this.master) this.master.gain.value = volume * 0.7;
  }

  private voice(midi: number, time: number, durSec: number, vel: number, track: TrackRole, moodId: MoodId) {
    const ctx = this.ensure();
    const freq = midiToFreq(midi);
    const vNorm = Math.max(0.05, Math.min(1, vel / 127));

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    const osc = ctx.createOscillator();

    if (track === 'bass') {
      osc.type = moodId === 'tension' ? 'sawtooth' : 'triangle';
      filter.frequency.setValueAtTime(moodId === 'tension' ? 420 : 210, time);
      osc.frequency.setValueAtTime(freq, time);
      env.gain.linearRampToValueAtTime(vNorm * 0.42, time + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.12, durSec));
    } else if (track === 'melody') {
      osc.type = moodId === 'dark' || moodId === 'tension' ? 'triangle' : 'sine';
      filter.frequency.setValueAtTime(moodId === 'chill' ? 2800 : 2200, time);
      osc.frequency.setValueAtTime(freq, time);
      env.gain.linearRampToValueAtTime(vNorm * 0.22, time + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.16, durSec * 1.15));
    } else {
      osc.type = moodId === 'dark' || moodId === 'chill' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, time);
      filter.frequency.setValueAtTime(
        moodId === 'dark' ? 950 : moodId === 'nostalgic' ? 1650 : moodId === 'tension' ? 2400 : 1900,
        time,
      );

      // Warm electric-piano harmonic layer
      if (moodId === 'nostalgic' || moodId === 'soul' || moodId === 'sad' || moodId === 'tension') {
        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 2, time);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(vNorm * (moodId === 'nostalgic' ? 0.05 : 0.03), time);
        g2.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.45, durSec));
        osc2.connect(g2);
        g2.connect(filter);
        osc2.start(time);
        osc2.stop(time + durSec + 0.05);
      }

      const attack = moodId === 'dark' || moodId === 'chill' ? 0.08 : 0.016;
      env.gain.linearRampToValueAtTime(vNorm * 0.14, time + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.22, durSec * 1.1));
    }

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.master!);
    osc.start(time);
    osc.stop(time + durSec + 0.15);
  }

  auditionChord(chord: ChordEvent) {
    const ctx = this.ensure();
    const now = ctx.currentTime;
    const mood = this.host.getMood();
    chord.voicedMidi.forEach((midi, idx) => this.voice(midi, now + idx * 0.022, 1.35, 84, 'chords', mood));
  }

  auditionPitch(midi: number, track: TrackRole = 'melody') {
    const ctx = this.ensure();
    this.voice(midi, ctx.currentTime, 0.55, 92, track, this.host.getMood());
  }

  /** Keeps the playhead position when the tempo changes mid-playback. */
  retime() {
    if (this.isPlaying && this.ctx) {
      this.startTime = this.ctx.currentTime - this.currentBeat * (60 / this.host.getBpm());
    }
  }

  toggle() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  play() {
    const ctx = this.ensure();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.startTime = ctx.currentTime - this.currentBeat * (60 / this.host.getBpm());
    this.lastScheduledBeat = this.currentBeat - 0.001;
    this.host.onPlayingChange(true);
    this.timer = window.setInterval(this.tick, TICK_MS);
  }

  pause() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.host.onPlayingChange(false);
  }

  stop() {
    this.pause();
    this.currentBeat = 0;
    this.lastScheduledBeat = -0.001;
    this.host.onBeat(0);
  }

  private tick = () => {
    const ctx = this.ctx;
    if (!ctx || !this.isPlaying) return;
    const arrangement = this.host.getArrangement();
    const totalBeats = arrangement.params.bars * 4;
    const spb = 60 / this.host.getBpm();
    const now = ctx.currentTime;
    const elapsed = (now - this.startTime) / spb;

    if (elapsed >= totalBeats) {
      this.startTime = now;
      this.lastScheduledBeat = -0.001;
      this.currentBeat = 0;
    } else {
      this.currentBeat = elapsed;
    }

    const schedEnd = Math.min(totalBeats, this.currentBeat + LOOKAHEAD_SEC / spb);
    const muted = this.host.getMuted();
    const mood = this.host.getMood();
    for (const n of arrangement.notes) {
      if (muted[n.track]) continue;
      const nb = n.startTick / PPQ;
      if (nb > this.lastScheduledBeat && nb <= schedEnd) {
        this.voice(n.midi, Math.max(now, this.startTime + nb * spb), (n.durationTicks / PPQ) * spb, n.velocity, n.track, mood);
      }
    }
    this.lastScheduledBeat = schedEnd;
    this.host.onBeat(this.currentBeat);
  };
}
