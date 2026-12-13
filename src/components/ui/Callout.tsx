import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { distance, transitions, usePrefersReducedMotion } from '../../design/motion';
import { StatusGlyph } from './StatusTag';
import { RuleIds } from './RuleId';
import styles from './Callout.module.css';

export interface CalloutProps {
  /** `open`: an unknown answer blocks a decision (amber). `conflict`: two answers contradict (red). `note`: neutral aside. */
  variant: 'open' | 'conflict' | 'note';
  title: ReactNode;
  children?: ReactNode;
  /** Rule or conflict IDs, e.g. ["T1"] or ["K3"]. */
  rules?: readonly string[];
  /** Overrides the default label ("Open question", "Conflict", "Note"). */
  label?: string;
  /** Buttons such as "Answer it" or "Change answer". */
  actions?: ReactNode;
  /** Animate in when mounted (use when the callout appears in response to an answer). */
  animateIn?: boolean;
  onSelectRule?: (id: string) => void;
  className?: string;
}

const LABEL = { open: 'Open question', conflict: 'Conflict', note: 'Note' } as const;

export function Callout({
  variant,
  title,
  children,
  rules = [],
  label,
  actions,
  animateIn,
  onSelectRule,
  className,
}: CalloutProps) {
  const reduce = usePrefersReducedMotion();
  const name = label ?? LABEL[variant];
  return (
    <motion.aside
      aria-label={name}
      className={[styles.callout, styles[variant], className].filter(Boolean).join(' ')}
      initial={animateIn ? { opacity: 0, y: reduce ? 0 : distance.nudge } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? transitions.reduced : transitions.enter}
    >
      <div className={styles.head}>
        <span className={styles.label}>
          {variant !== 'note' ? <StatusGlyph status={variant === 'open' ? 'ask' : 'conflict'} /> : null}
          {name}
        </span>
        <RuleIds ids={rules} onSelect={onSelectRule} />
      </div>
      <p className={styles.title}>{title}</p>
      {children ? <div className={styles.body}>{children}</div> : null}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </motion.aside>
  );
}
