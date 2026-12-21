import { useState, type ReactNode } from 'react';
import { KEYS } from '../engine/theory';
import type { DarkSubMode, InversionSetting, Mode, VoicingStyle } from '../engine/types';
import { cx } from '../lib/cx';
import {
  commitComplexity, commitHumanize, commitSwing, lockAll, regenerateSlice, setBars, setBpm, setDarkSubMode, setInversion,
  setKey, setMode, setSeed, setVoicing, toggleBass, toggleMelody, togglePedal, toggleSeedLock, unlockAll,
} from '../state/actions';
import { studio } from '../state/studio';
import { Icon } from './ui/Icon';
import { Segmented } from './ui/Segmented';
import { Select } from './ui/Select';
import { Slider, useDraft } from './ui/Slider';
import { TrackToggle } from './ui/TrackToggle';

function Field({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow">{label}</span>
        {value !== undefined && <span className="font-mono text-xs text-ink-2">{value}</span>}
      </div>
      {children}
    </div>
  );
}

const complexityLabel = (c: number) => (c < 35 ? 'Simple' : c < 70 ? 'Extended' : 'Lush');
const DARK_HINTS: Record<DarkSubMode, string> = {
  ambient: 'Spacious quartal/open harmonies, locked pedal tone, unresolved fades.',
  eerie: 'Minimal suspense, minor-2nd semitone rubs, tritone tension, sparse swells.',
};

function DarkSubModeCard() {
  const sub = studio.use((s) => s.params.darkSubMode);
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-accent-line bg-accent-soft p-3">
      <span className="eyebrow !text-accent">Dark sub-mode</span>
      <Segmented<DarkSubMode>
        label="Dark sub-mode"
        value={sub}
        onChange={setDarkSubMode}
        options={[
          { value: 'ambient', label: 'Dark Ambient' },
          { value: 'eerie', label: 'Dark Eerie' },
        ]}
      />
      <p className="text-xs leading-relaxed text-ink-2">{DARK_HINTS[sub]}</p>
    </div>
  );
}

function AdvancedSection() {
  const [open, setOpen] = useState(false);
  const { seed, seedLocked, humanize, swing, usePedal, includeMelody, includeBass } = studio.use((s) => s.params);
  const [humDraft, setHumDraft] = useDraft(humanize);
  const [swingDraft, setSwingDraft] = useDraft(swing);
  const [seedDraft, setSeedDraft] = useState(String(seed));
  const [prevSeed, setPrevSeed] = useState(seed);
  if (seed !== prevSeed) {
    setPrevSeed(seed);
    setSeedDraft(String(seed));
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="advanced-panel"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between rounded-lg py-1 text-ink-2 transition-colors hover:text-ink"
      >
        <span className="eyebrow !text-inherit">Advanced</span>
        <Icon name="chevron" size={14} className={cx('transition-transform duration-300', open && 'rotate-180')} />
      </button>

      <div
        id="advanced-panel"
        inert={!open}
        className={cx('grid transition-[grid-template-rows,opacity] duration-300 ease-out', open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-5 pt-4">
            <Field label="Seed">
              <div className="flex gap-2">
                <input
                  type="number"
                  className="field font-mono"
                  aria-label="Seed"
                  value={seedDraft}
                  onChange={(e) => setSeedDraft(e.target.value)}
                  onBlur={() => Number(seedDraft) !== seed && setSeed(Number(seedDraft))}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                />
                <button
                  type="button"
                  aria-pressed={seedLocked}
                  onClick={toggleSeedLock}
                  title="Lock seed for reproducible tweaks"
                  className={cx('btn gap-1.5', seedLocked && 'btn-accent')}
                >
                  <Icon name={seedLocked ? 'lock' : 'unlock'} size={13} />
                  {seedLocked ? 'Locked' : 'Unlock'}
                </button>
              </div>
            </Field>
            <Field label="Humanize" value={`${humDraft}%`}>
              <Slider label="Humanize" min={0} max={100} value={humDraft} onLive={setHumDraft} onCommit={commitHumanize} />
            </Field>
            <Field label="Swing" value={`${swingDraft}%`}>
              <Slider label="Swing" min={0} max={60} value={swingDraft} onLive={setSwingDraft} onCommit={commitSwing} />
            </Field>
            <Field label="Pedal CC64">
              <div>
                <TrackToggle active={usePedal} onClick={togglePedal} color="var(--accent)">
                  Sustain
                </TrackToggle>
              </div>
            </Field>
            <Field label="Chord locks">
              <div className="flex gap-2">
                <button type="button" className="btn btn-sm flex-1" onClick={lockAll}>Lock all</button>
                <button type="button" className="btn btn-sm flex-1" onClick={unlockAll}>Unlock all</button>
              </div>
            </Field>
            <Field label="Slice regen">
              <div className="flex gap-2">
                <button type="button" className="btn btn-sm flex-1" disabled={!includeMelody} onClick={() => regenerateSlice('melody')}>New melody</button>
                <button type="button" className="btn btn-sm flex-1" disabled={!includeBass} onClick={() => regenerateSlice('bass')}>New bass</button>
              </div>
            </Field>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ControlsPanel() {
  const { mood, key, mode, bpm, bars, complexity, voicingStyle, inversion, includeMelody, includeBass } = studio.use((s) => s.params);
  const [cxDraft, setCxDraft] = useDraft(complexity);

  return (
    <aside aria-label="Generation controls" className="panel flex flex-col gap-5 p-5 lg:sticky lg:top-[88px] lg:max-h-[calc(100dvh-180px)] lg:self-start lg:overflow-y-auto">
      <Field label="Key & scale">
        <div className="flex items-center gap-2">
          <Select<string> label="Musical key" value={key} onChange={setKey} className="w-24 shrink-0">
            {KEYS.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </Select>
          <Segmented<Mode>
            label="Scale mode"
            value={mode}
            onChange={setMode}
            className="flex-1 [&>button]:flex-1"
            options={[
              { value: 'minor', label: 'Minor' },
              { value: 'major', label: 'Major' },
            ]}
          />
        </div>
      </Field>

      <Field label="Tempo" value={`${bpm} BPM`}>
        <div className="flex items-center gap-3">
          <Slider label="BPM" min={40} max={200} value={bpm} onLive={setBpm} />
          <input
            type="number"
            aria-label="BPM value"
            className="field w-16 shrink-0 px-1 text-center font-mono"
            min={40}
            max={200}
            value={bpm}
            onChange={(e) => e.target.value !== '' && setBpm(Number(e.target.value))}
          />
        </div>
      </Field>

      <Field label="Length">
        <Segmented<number>
          label="Length in bars"
          value={bars}
          onChange={setBars}
          className="[&>button]:flex-1"
          options={[
            { value: 4, label: '4 bars' },
            { value: 8, label: '8 bars' },
            { value: 16, label: '16 bars' },
          ]}
        />
      </Field>

      <Field label="Complexity" value={`${cxDraft}% · ${complexityLabel(cxDraft)}`}>
        <Slider label="Complexity" min={0} max={100} value={cxDraft} onLive={setCxDraft} onCommit={commitComplexity} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Voicing">
          <Select<VoicingStyle> label="Voicing" value={voicingStyle} onChange={setVoicing}>
            <option value="auto">Auto (mood)</option>
            <option value="close">Close</option>
            <option value="open">Open spread</option>
            <option value="drop2">Drop-2</option>
            <option value="rootless">Rootless</option>
          </Select>
        </Field>
        <Field label="Inversion">
          <Select<InversionSetting> label="Inversion" value={inversion} onChange={setInversion}>
            <option value="auto">Auto</option>
            <option value="root">Root</option>
            <option value="first">1st inv</option>
            <option value="second">2nd inv</option>
          </Select>
        </Field>
      </div>

      <Field label="Tracks">
        <div className="flex flex-wrap gap-2">
          <TrackToggle active={includeMelody} onClick={toggleMelody} color="var(--color-melody)">Melody</TrackToggle>
          <TrackToggle active={includeBass} onClick={toggleBass} color="var(--color-bass)">Bass</TrackToggle>
        </div>
      </Field>

      {mood === 'dark' && <DarkSubModeCard />}

      <div className="border-t border-line pt-4">
        <AdvancedSection />
      </div>
    </aside>
  );
}
