import { cx } from '../../lib/cx';

export function TrackToggle({
  active,
  onClick,
  color,
  children,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  color: string;
  children: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-150',
        active ? 'border-line-strong bg-hover text-ink' : 'border-line bg-elevated text-ink-3 hover:text-ink-2',
      )}
    >
      <span
        className="size-1.5 rounded-full transition-colors"
        style={{ background: active ? color : 'var(--color-ink-3)' }}
      />
      {children}
    </button>
  );
}
