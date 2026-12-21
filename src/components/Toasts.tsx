import { studio } from '../state/studio';

export function Toasts() {
  const toasts = studio.use((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[88px] z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-toast-in max-w-full rounded-lg border border-accent-line bg-[#1f1f24] px-3.5 py-2 text-[13px] shadow-xl shadow-black/50"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
