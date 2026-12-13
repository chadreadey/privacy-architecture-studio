import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { distance, transitions, usePrefersReducedMotion } from '../../design/motion';

export interface StepTransitionProps {
  /** Changes when the step changes (e.g. the question id). */
  stepKey: string;
  /** 1 = forward (enters from the right), -1 = back (enters from the left). */
  direction: 1 | -1;
  children: ReactNode;
  className?: string;
}

/**
 * Question-to-question transition: the old step leaves quickly, the new one
 * slides in 24px from the side it came from. Reduced motion: crossfade only.
 * Move focus to the new step's headline yourself (Headline `focusable`).
 */
export function StepTransition({ stepKey, direction, children, className }: StepTransitionProps) {
  const reduce = usePrefersReducedMotion();
  const dx = reduce ? 0 : distance.step * direction;
  return (
    <AnimatePresence mode="wait" initial={false} custom={dx}>
      <motion.div
        key={stepKey}
        className={className}
        custom={dx}
        variants={{
          enter: (x: number) => ({ opacity: 0, x }),
          center: { opacity: 1, x: 0, transition: reduce ? { duration: 0.12 } : transitions.enter },
          exit: (x: number) => ({ opacity: 0, x: -x / 2, transition: reduce ? { duration: 0.08 } : transitions.exit }),
        }}
        initial="enter"
        animate="center"
        exit="exit"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
