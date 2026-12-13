import { useId, type ReactNode } from 'react';
import styles from './Slider.module.css';

export interface SliderProps {
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  /** Step in value units (linear scale only). Log scale snaps to `precision` decimals. */
  step?: number;
  /** `log` spreads small values out, e.g. epsilon from 0.1 to 10. */
  scale?: 'linear' | 'log';
  /** Decimals kept on a log scale. Default 2. */
  precision?: number;
  /** Formats the live output and aria-valuetext, e.g. v => v.toFixed(2). */
  format?: (value: number) => string;
  /** Symbol before the value in the output, e.g. "ε =". */
  symbol?: string;
  /** Labels under the track's ends, e.g. ["More private", "More precise"]. */
  ends?: [ReactNode, ReactNode];
  /** One line of help under the slider. */
  hint?: ReactNode;
  className?: string;
}

const RES = 1000;

export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  scale = 'linear',
  precision = 2,
  format = (v) => String(v),
  symbol,
  ends,
  hint,
  className,
}: SliderProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const isLog = scale === 'log';
  const toPos = (v: number) =>
    isLog ? Math.round((RES * Math.log(v / min)) / Math.log(max / min)) : v;
  const fromPos = (p: number) => {
    if (!isLog) return p;
    const raw = min * Math.pow(max / min, p / RES);
    const f = 10 ** precision;
    return Math.min(max, Math.max(min, Math.round(raw * f) / f));
  };
  const pos = toPos(value);
  const fill = isLog ? pos / RES : (value - min) / (max - min);
  const text = format(value);

  return (
    <div className={[styles.slider, className].filter(Boolean).join(' ')}>
      <div className={styles.top}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        <output htmlFor={id} className={styles.output} aria-live="off">
          {symbol ? <span className={styles.symbol}>{symbol} </span> : null}
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className={styles.input}
        min={isLog ? 0 : min}
        max={isLog ? RES : max}
        step={isLog ? 1 : step}
        value={pos}
        aria-valuetext={symbol ? `${symbol} ${text}` : text}
        aria-describedby={hint ? hintId : undefined}
        onChange={(e) => onChange(fromPos(Number(e.target.value)))}
        style={{ ['--fill' as string]: `${Math.max(0, Math.min(1, fill)) * 100}%` }}
      />
      {ends ? (
        <div className={styles.ends} aria-hidden="true">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      ) : null}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
