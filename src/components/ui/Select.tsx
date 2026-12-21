import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Icon } from './Icon';

export function Select<T extends string>({
  value,
  onChange,
  label,
  children,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('relative', className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="field cursor-pointer appearance-none pr-8"
      >
        {children}
      </select>
      <Icon name="chevron" size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-3" />
    </div>
  );
}
