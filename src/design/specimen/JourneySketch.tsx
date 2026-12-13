/**
 * SAMPLE GRAPHIC for the design specimen. Shows how a sticky graphic should
 * look and move; the real journey diagram is built by the result screen.
 */
import { motion } from 'motion/react';
import { duration, ease, usePrefersReducedMotion } from '../motion';
import { StatusGlyph } from '../../components/ui';
import type { TechStatus } from '../status';
import styles from './JourneySketch.module.css';

export interface Stage {
  n: number;
  name: string;
  who: string;
  techs: { name: string; status: TechStatus }[];
}

export const STAGES: Stage[] = [
  {
    n: 1,
    name: 'Matching',
    who: 'Each hospital with the insurer',
    techs: [
      { name: 'Private set intersection', status: 'rec' },
      { name: 'Keyed tokens', status: 'rec' },
    ],
  },
  {
    n: 2,
    name: 'Local preparation',
    who: 'Inside each hospital',
    techs: [
      { name: 'k-anonymity', status: 'rec' },
      { name: 'Governance baseline', status: 'req' },
    ],
  },
  {
    n: 3,
    name: 'Joint computation',
    who: 'Hospital A, Hospital B, insurer',
    techs: [
      { name: 'Secure computation', status: 'cond' },
      { name: 'Federated analytics', status: 'cond' },
    ],
  },
  {
    n: 4,
    name: 'Release',
    who: 'Aggregates to the biotech partner',
    techs: [
      { name: 'Differential privacy', status: 'cond' },
      { name: 'Cell suppression', status: 'rec' },
    ],
  },
];

export function JourneySketch({ active, orientation }: { active: number; orientation: 'row' | 'column' }) {
  const reduce = usePrefersReducedMotion();
  const progress = active <= 0 ? 0 : (active - 0.5) / STAGES.length;
  return (
    <div className={[styles.journey, styles[orientation]].join(' ')}>
      <div className={styles.spine} aria-hidden="true">
        <motion.span
          className={styles.spineFill}
          initial={false}
          animate={{ ['--p' as string]: progress }}
          transition={reduce ? { duration: 0 } : { duration: duration.draw, ease: ease.inOut }}
        />
      </div>
      <ol role="list" className={styles.stages}>
        {STAGES.map((s) => {
          const state = s.n === active ? 'current' : s.n < active ? 'past' : 'future';
          return (
            <li key={s.n} className={[styles.stage, styles[state]].join(' ')} aria-current={state === 'current' ? 'step' : undefined}>
              <span className={styles.node} aria-hidden="true">
                {s.n}
              </span>
              <div className={styles.text}>
                <p className={styles.name}>
                  <span className="visually-hidden">Hand-off {s.n}: </span>
                  {s.name}
                </p>
                <p className={styles.who}>{s.who}</p>
                <ul role="list" className={styles.techs}>
                  {s.techs.map((t) => (
                    <li key={t.name} className={styles[`t_${t.status}`]}>
                      <StatusGlyph status={t.status} />
                      {t.name}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
