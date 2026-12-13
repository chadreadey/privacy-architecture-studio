import type { ReactNode } from 'react';
import { RuleIds, useRuleHighlight } from './RuleId';
import styles from './Provenance.module.css';

export interface ProvenanceProps {
  /** Rule IDs that justify this passage. */
  rules: readonly string[];
  children: ReactNode;
  /** Passed to each RuleId. */
  onSelectRule?: (id: string) => void;
  textOf?: (id: string) => string | undefined;
  className?: string;
}

/**
 * The signature detail: a passage with its rule IDs hung in the left margin,
 * joined to the text by a rule-line. Inside StickyLayout's article column
 * (which reserves the rail) on screens >= 1024px the IDs hang in the margin;
 * elsewhere they sit inline above the passage.
 */
export function Provenance({ rules, children, onSelectRule, textOf, className }: ProvenanceProps) {
  const { active } = useRuleHighlight();
  const lit = active !== null && rules.includes(active);
  return (
    <div className={[styles.provenance, lit ? styles.lit : '', className].filter(Boolean).join(' ')}>
      <div className={styles.rail}>
        <span className="visually-hidden">Traced to </span>
        <RuleIds ids={rules} onSelect={onSelectRule} textOf={textOf} vertical />
      </div>
      <div className={styles.body}>{children}</div>
    </div>
  );
}
