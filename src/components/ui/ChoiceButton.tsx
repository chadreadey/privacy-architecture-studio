import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { transitions, usePrefersReducedMotion } from '../../design/motion';
import styles from './ChoiceButton.module.css';

/* ---- ChoiceButton: one large multiple-choice option ---- */

export interface ChoiceButtonProps {
  /** 1-based position. Shown as the keyboard shortcut label. */
  index: number;
  label: ReactNode;
  /** One short line under the label. */
  hint?: ReactNode;
  selected: boolean;
  onSelect: () => void;
  /** `unknown` marks the "Unknown" option: amber key and an "open question" note when chosen. */
  tone?: 'default' | 'unknown';
  /** Shared layoutId for the sliding selection bar (set by ChoiceGroup). */
  indicatorId?: string;
  disabled?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  buttonRef?: (el: HTMLButtonElement | null) => void;
}

export function ChoiceButton({
  index,
  label,
  hint,
  selected,
  onSelect,
  tone = 'default',
  indicatorId,
  disabled,
  onKeyDown,
  buttonRef,
}: ChoiceButtonProps) {
  const reduce = usePrefersReducedMotion();
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={[styles.choice, selected ? styles.selected : '', tone === 'unknown' ? styles.unknown : '']
        .filter(Boolean)
        .join(' ')}
    >
      {selected ? (
        <motion.span
          className={styles.bar}
          layoutId={indicatorId}
          transition={reduce ? transitions.reduced : transitions.enter}
          aria-hidden="true"
        />
      ) : null}
      <kbd className={styles.key} aria-hidden="true">
        {index}
      </kbd>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint ? <span className={styles.hint}>{hint}</span> : null}
        {selected && tone === 'unknown' ? (
          <span className={styles.openNote}>Recorded as an open question</span>
        ) : null}
      </span>
      <svg className={styles.check} viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  );
}

/* ---- ChoiceGroup: a question's options, with number-key shortcuts ---- */

export interface ChoiceOption<V extends string> {
  value: V;
  label: ReactNode;
  hint?: ReactNode;
  tone?: 'default' | 'unknown';
}

export interface ChoiceGroupProps<V extends string> {
  /** id of the element that labels the group (the question headline). */
  labelledBy: string;
  options: readonly ChoiceOption<V>[];
  value: V | undefined;
  onChange: (value: V) => void;
  /**
   * Listen for number keys on the whole document (one question on screen).
   * Otherwise number keys work only while focus is inside the group.
   */
  globalShortcuts?: boolean;
  className?: string;
}

const isTypingTarget = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function ChoiceGroup<V extends string>({
  labelledBy,
  options,
  value,
  onChange,
  globalShortcuts,
  className,
}: ChoiceGroupProps<V>) {
  const indicatorId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const pick = (n: number) => {
    const opt = options[n - 1];
    if (!opt) return false;
    onChange(opt.value);
    refs.current[n - 1]?.focus();
    return true;
  };

  useEffect(() => {
    if (!globalShortcuts) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && pick(n)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!globalShortcuts) {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && pick(n)) {
        e.preventDefault();
        return;
      }
    }
    const move = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (move) {
      e.preventDefault();
      refs.current[(i + move + options.length) % options.length]?.focus();
    }
  };

  return (
    <div role="group" aria-labelledby={labelledBy} className={[styles.group, className].filter(Boolean).join(' ')}>
      {options.map((o, i) => (
        <ChoiceButton
          key={o.value}
          index={i + 1}
          label={o.label}
          hint={o.hint}
          tone={o.tone}
          selected={value === o.value}
          onSelect={() => onChange(o.value)}
          indicatorId={indicatorId}
          onKeyDown={onKeyDown(i)}
          buttonRef={(el) => {
            refs.current[i] = el;
          }}
        />
      ))}
      <p className={styles.help}>
        Press <kbd>1</kbd>–<kbd>{options.length}</kbd> to choose. Arrow keys move between options.
      </p>
    </div>
  );
}
