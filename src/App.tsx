import { ChordProgression } from './components/ChordProgression';
import { ControlsPanel } from './components/ControlsPanel';
import { ExportBar } from './components/ExportBar';
import { Header } from './components/Header';
import { LibraryDrawer } from './components/LibraryDrawer';
import { MoodSelector } from './components/MoodSelector';
import { PianoRoll } from './components/PianoRoll';
import { Toasts } from './components/Toasts';
import { Transport } from './components/Transport';
import { useHotkeys, useMoodTheme } from './hooks';

export default function App() {
  useMoodTheme();
  useHotkeys();

  return (
    <div className="min-h-dvh pb-32">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,var(--accent-soft),transparent)] opacity-70 transition-[background] duration-500"
      />
      <Header />
      <main className="mx-auto flex w-full max-w-[1480px] flex-col gap-5 px-4 py-5 sm:px-6">
        <MoodSelector />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,340px)_minmax(0,1fr)]">
          <ControlsPanel />
          <div className="flex min-w-0 flex-col gap-5">
            <ChordProgression />
            <PianoRoll />
            <ExportBar />
          </div>
        </div>
      </main>
      <Transport />
      <LibraryDrawer />
      <Toasts />
    </div>
  );
}
