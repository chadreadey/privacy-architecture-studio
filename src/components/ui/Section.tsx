import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { distance, transitions, usePrefersReducedMotion } from '../../design/motion';
import styles from './Section.module.css';

export interface SectionProps {
  children: ReactNode;
  id?: string;
  /** id of the section's headline. Gives the region an accessible name. */
  labelledBy?: string;
  /** Fade and rise into place the first time its top passes 85% of the viewport height. Default true. */
  reveal?: boolean;
  /** Vertical rhythm. `lg` for chapter openers, `md` for sections within a chapter. */
  spacing?: 'md' | 'lg';
  /** A hairline above the section. */
  divider?: boolean;
  /** Called when the section reaches the horizontal middle line of the viewport (drive the sticky graphic). */
  onEnter?: () => void;
  className?: string;
}

export function Section({
  children,
  id,
  labelledBy,
  reveal = true,
  spacing = 'md',
  divider,
  onEnter,
  className,
}: SectionProps) {
  const reduce = usePrefersReducedMotion();
  const cls = [styles.section, styles[spacing], divider ? styles.divider : '', className].filter(Boolean).join(' ');
  const animate = reveal && !reduce;
  return (
    <motion.section
      id={id}
      aria-labelledby={labelledBy}
      className={cls}
      initial={animate ? { opacity: 0, y: distance.reveal } : false}
      whileInView={animate ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once: true, amount: 'some', margin: '0px 0px -15% 0px' }}
      transition={transitions.reveal}
    >
      {onEnter ? <ScrollTrigger onEnter={onEnter} className={styles.trigger} /> : null}
      {children}
    </motion.section>
  );
}

/**
 * Fires `onEnter` when a marker crosses the vertical middle of the viewport.
 * Use inside a Section when the sticky graphic should change at a specific
 * paragraph rather than at the section's top.
 */
export function ScrollTrigger({ onEnter, className }: { onEnter: () => void; className?: string }) {
  return (
    <motion.div
      aria-hidden="true"
      className={[styles.marker, className].filter(Boolean).join(' ')}
      viewport={{ margin: '-50% 0px -50% 0px' }}
      onViewportEnter={() => onEnter()}
    />
  );
}
