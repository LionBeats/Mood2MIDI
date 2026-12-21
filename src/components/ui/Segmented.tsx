import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';

interface Option<T> {
  value: T;
  label: ReactNode;
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('inline-flex gap-0.5 rounded-lg border border-line bg-canvas p-0.5', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-[background-color,color,box-shadow] duration-150',
              active ? 'bg-elevated text-accent shadow-sm shadow-black/50' : 'text-ink-2 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
