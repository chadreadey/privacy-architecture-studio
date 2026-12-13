/**
 * "Your plan so far": tally, conflicts, what the last answer added, earlier answers.
 * Port of legacy ledgerHTML / confHTML('panel') / earlierHTML; data from engine ledger() and earlierAnswers().
 */
import { useState } from 'react';
import { Button, Callout, RuleIds, Stat, StatusTag } from '../../components/ui';
import { QN, earlierAnswers, ruleById, type Answers, type Ledger as LedgerData, type QuestionId, type Rule } from '../../engine';
import styles from './Questionnaire.module.css';

export const ruleText = (id: string): string | undefined => ruleById(id)?.then;
const ids = (rs: readonly Rule[]) => rs.map((r) => r.id);

export function Tally({ data }: { data: LedgerData }) {
  const t = data.tally;
  return (
    <div className={styles.tally}>
      <Stat value={t.n} label="rules apply" live />
      <Stat value={t.ask} label={t.ask === 1 ? 'open question' : 'open questions'} tone={t.ask ? 'amber' : 'ink'} live />
      <Stat value={t.ex} label="excluded" live />
      <Stat value={t.conflicts} label={t.conflicts === 1 ? 'conflict' : 'conflicts'} tone={t.conflicts ? 'red' : 'ink'} live />
    </div>
  );
}

export function Conflicts({ data, onRevisit }: { data: LedgerData; onRevisit: (id: QuestionId) => void }) {
  const cs = data.conflicts;
  if (!cs.length) return null;
  return (
    <section className={styles.block} aria-label="Conflicts between answers">
      <p className={styles.blockHead}>
        {cs.length} conflict{cs.length > 1 ? 's' : ''} between your answers
      </p>
      {cs.map((c) => (
        <Callout
          key={c.id}
          variant="conflict"
          rules={[c.id]}
          title={c.t}
          animateIn={c.fresh}
          actions={c.rv.map((k) => (
            <Button key={k} variant="secondary" onClick={() => onRevisit(k)}>
              Revisit Q{QN[k]}
            </Button>
          ))}
        >
          <p>{c.why}</p>
          <p>{c.keep}</p>
        </Callout>
      ))}
    </section>
  );
}

export function LastAnswer({ data }: { data: LedgerData }) {
  const l = data.last;
  if (!l) {
    return (
      <section className={styles.block} aria-label="As you answer">
        <p className={styles.blockHead}>As you answer</p>
        <p className={styles.quiet}>
          Each answer appears here with the rules it brings in. The rules come from the team's written rulebook; nothing is
          generated.
        </p>
      </section>
    );
  }
  return (
    <section className={styles.block} aria-label="Your last answer added">
      <p className={styles.blockHead}>Your last answer added</p>
      <p className={styles.lastQ}>
        <span className={styles.qnum}>Q{l.n}</span> {l.q} <b>{l.answer}</b>
      </p>
      {l.added.length ? (
        <ul role="list" className={styles.rules}>
          {l.added.map((r) => (
            <li key={r.id}>
              <span className={styles.ruleHead}>
                <RuleIds ids={[r.id]} textOf={ruleText} />
                {r.st === 'note' ? <span className={styles.guidance}>Guidance only</span> : <StatusTag status={r.st} size="sm" />}
              </span>
              <span className={styles.ruleText}>{r.then}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.quiet}>
          No new rule from this answer
          {l.otherwise.length ? (
            <>
              . A different answer would bring in <RuleIds ids={ids(l.otherwise)} textOf={ruleText} className={styles.inlineIds} />
            </>
          ) : null}
          . It is still recorded in the decision record.
        </p>
      )}
      {l.kept.length ? (
        <p className={styles.quiet}>
          Keeps in place: <RuleIds ids={ids(l.kept)} textOf={ruleText} className={styles.inlineIds} />
        </p>
      ) : null}
      {l.off.length ? (
        <p className={styles.quiet}>
          Turns off: <RuleIds ids={ids(l.off)} textOf={ruleText} className={styles.inlineIds} />
        </p>
      ) : null}
      {l.archChanged ? (
        <p className={styles.arch}>
          Architecture now: <b>{l.architecture}</b>
        </p>
      ) : null}
      <p className={styles.why}>
        <b>Why it is asked:</b> {l.why}
      </p>
    </section>
  );
}

export function Earlier({ answers, lastAnswered }: { answers: Answers; lastAnswered: QuestionId | null }) {
  const [open, setOpen] = useState(false);
  const xs = earlierAnswers(answers, lastAnswered);
  if (!xs.length) return null;
  return (
    <details className={styles.earlier} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Earlier answers and the rules they added ({xs.length})</summary>
      <ul role="list">
        {xs.map((x) => (
          <li key={x.id}>
            <span className={styles.eq}>
              <span className={styles.qnum}>Q{x.n}</span> {x.q}
            </span>
            <span className={styles.ea}>{x.answer}</span>
            {x.rules.length ? <RuleIds ids={x.rules} textOf={ruleText} /> : <span className={styles.nr}>no rule on its own</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}
