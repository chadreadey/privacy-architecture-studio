import { useEffect, useRef, type ReactNode } from 'react';
import { animate } from 'motion/react';
import { duration, ease, usePrefersReducedMotion } from '../../design/motion';
import styles from './Stat.module.css';

export interface StatProps {
  value: number;
  /** Turns the number into text. Applied to every in-between frame too. */
  format?: (value: number) => string;
  label: ReactNode;
  /** Unit or qualifier after the number, set smaller, e.g. "patients", "pp". */
  unit?: ReactNode;
  /** One line under the label, e.g. the source or "Proposed default". */
  note?: ReactNode;
  /** `amber` for counts of open questions, `red` for conflicts. Only when the count means that. */
  tone?: 'ink' | 'accent' | 'amber' | 'red';
  /** Announce changes to screen readers (use for counts that change after an answer). */
  live?: boolean;
  className?: string;
}

/** A number that ticks to its new value when it changes. Reduced motion: jumps. */
export function Stat({ value, format = (v) => Math.round(v).toLocaleString('en-US'), label, unit, note, tone = 'ink', live, className }: StatProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const reduce = usePrefersReducedMotion();
  const fmt = useRef(format);
  fmt.current = format;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce || shown.current === value) {
      shown.current = value;
      el.textContent = fmt.current(value);
      return;
    }
    const controls = animate(shown.current, value, {
      duration: duration.tick,
      ease: ease.out,
      onUpdate: (v) => {
        shown.current = v;
        el.textContent = fmt.current(v);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);

  return (
    <div className={[styles.stat, styles[tone], className].filter(Boolean).join(' ')}>
      <p className={styles.figure}>
        <span ref={ref} className={styles.number} aria-hidden="true">
          {format(value)}
        </span>
        {unit ? <span className={styles.unit} aria-hidden="true">{unit}</span> : null}
        <span className="visually-hidden" aria-live={live ? 'polite' : undefined}>
          {format(value)}
          {typeof unit === 'string' ? ` ${unit}` : ''}
        </span>
      </p>
      <p className={styles.label}>{label}</p>
      {note ? <p className={styles.note}>{note}</p> : null}
    </div>
  );
}
