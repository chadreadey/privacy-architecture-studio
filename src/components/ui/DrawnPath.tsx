import { motion } from 'motion/react';
import { duration, ease, usePrefersReducedMotion } from '../../design/motion';

export interface DrawnPathProps {
  d: string;
  /** Style the stroke with a class (stroke, stroke-width, linecap) rather than props. */
  className?: string;
  /** Draw the path in (true) or leave it undrawn (false). */
  drawn: boolean;
  /** Seconds before drawing starts. Use for sequencing hand-offs. */
  delay?: number;
}

/**
 * An SVG path that draws itself when `drawn` becomes true (diagram edges,
 * the lit decision-tree path, hand-off arrows). Reduced motion: appears at once.
 */
export function DrawnPath({ d, drawn, delay = 0, className }: DrawnPathProps) {
  const reduce = usePrefersReducedMotion();
  return (
    <motion.path
      d={d}
      fill="none"
      initial={false}
      animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
      transition={
        reduce
          ? { duration: 0 }
          : { pathLength: { duration: duration.draw, ease: ease.inOut, delay }, opacity: { duration: 0.01, delay } }
      }
      className={className}
    />
  );
}
