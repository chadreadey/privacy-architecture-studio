import { useId } from 'react';
import { ACCL, TECH, guide, shown, type Answers, type Result, type TechId } from '../../engine';
import { Provenance, RuleIds, StatusTag } from '../../components/ui';
import { Explainer } from './Explainers';
import { ruleText, statusRuleIds } from './model';
import styles from './TechEntry.module.css';

export interface TechEntryProps {
  id: TechId;
  R: Result;
  answers: Answers;
  /** Heading level for the technology name. */
  level: 3 | 4;
  /** Hide the explainer (when it is rendered elsewhere, e.g. central DP in the Release section). */
  explainer?: boolean;
  /** Text after the explainer, e.g. a pointer to the Laplace slider. */
  extraNote?: string;
}

/**
 * One technology, in the order the legacy card used: why (rules, hung in the provenance rail),
 * explainer, implementation decisions, guarantees and accuracy cost.
 */
export function TechEntry({ id, R, answers, level, explainer = true, extraNote }: TechEntryProps) {
  const t = TECH.find((x) => x.id === id)!;
  const r = R.tech[id];
  const g = guide(id, answers);
  const H = `h${level}` as const;
  const headId = useId();
  return (
    <article className={styles.entry} aria-labelledby={headId}>
      <header className={styles.head}>
        <H id={headId} className={styles.name}>
          {t.nm}
        </H>
        <StatusTag status={r.st} />
        <span className={styles.fam}>{t.fam}</span>
      </header>
      {r.rs.length ? (
        <div className={styles.why}>
          {r.rs.map((x) => (
            <Provenance key={x.id} rules={[x.id]} textOf={ruleText}>
              <p className={styles.ruleLine}>
                {x.st === 'note' ? <span className={styles.noteLabel}>Note: </span> : null}
                {x.then}
              </p>
            </Provenance>
          ))}
        </div>
      ) : (
        <p className={styles.muted}>No rule fired for these answers.</p>
      )}
      {explainer ? <Explainer id={id} /> : null}
      {extraNote ? <p className={styles.muted}>{extraNote}</p> : null}
      {shown(r.st) && g.length ? (
        <details className={styles.more}>
          <summary>Implementation decisions ({g.length})</summary>
          <ul className={styles.list}>
            {g.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </details>
      ) : null}
      <dl className={styles.facts}>
        <div>
          <dt>What it does and does not guarantee</dt>
          <dd>
            {t.g} {t.ng}
          </dd>
        </div>
        <div>
          <dt>Accuracy cost</dt>
          <dd>
            <span className={styles.acc}>{ACCL[t.acc[0]]}.</span> {t.acc[1]}
          </dd>
        </div>
      </dl>
    </article>
  );
}

/** A collapsed line for a technology assessed here but not in the plan, with its reason. */
export function TechCollapsed({ id, R, answers, level = 4 }: { id: TechId; R: Result; answers: Answers; level?: 3 | 4 }) {
  const t = TECH.find((x) => x.id === id)!;
  const r = R.tech[id];
  const ids = statusRuleIds(R, id);
  return (
    <details className={styles.collapsed}>
      <summary>
        <span className={styles.collapsedName}>{t.nm}</span>
        <StatusTag status={r.st} />
        <RuleIds ids={ids} textOf={ruleText} />
      </summary>
      <div className={styles.collapsedBody}>
        <TechEntry id={id} R={R} answers={answers} level={level} />
      </div>
    </details>
  );
}
