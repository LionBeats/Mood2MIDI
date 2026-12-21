import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cx';

/** Local draft that follows an external value (for sliders that commit on release). */
export function useDraft(value: number) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return [draft, setDraft] as const;
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onLive,
  onCommit,
  label,
  className,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onLive: (value: number) => void;
  /** Fired once when the user releases the handle (native `change`). */
  onCommit?: (value: number) => void;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handler = () => commitRef.current?.(Number(el.value));
    el.addEventListener('change', handler);
    return () => el.removeEventListener('change', handler);
  }, []);

  const fill = ((value - min) / (max - min)) * 100;
  return (
    <input
      ref={ref}
      type="range"
      className={cx('range', className)}
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={label}
      style={{ '--fill': `${fill}%` } as CSSProperties}
      onChange={(e) => onLive(Number(e.target.value))}
    />
  );
}
