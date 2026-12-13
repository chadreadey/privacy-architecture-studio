/**
 * Opening screen: headline, lede, Start (or Continue / Start fresh), the four facts, and the six
 * worked examples. Copy is the prototype's introHTML, verbatim.
 */
import { useEffect, useRef, useState } from 'react';
import { Button, Headline, Kicker, PageFrame, Prose } from '../../components/ui';
import { CAST, PRESETS, isComplete } from '../../engine';
import { inProgress, useStudio } from '../../state';
import styles from './Landing.module.css';

const FACTS: [string, string][] = [
  ['5 to 10 minutes', 'Multiple choice only. “I don’t know yet” is always allowed.'],
  ['No AI', 'Every result comes from a written rulebook. The same answers always give the same result.'],
  ['Stays on this device', 'Answers are saved in this browser only.'],
  ['Advisory, not legal advice', 'The output is a draft for your privacy officer and counsel to review.'],
];

/** "Hospital A, Hospital B and Insurer; results go to Biotech partner" from the display-only cast. */
function castLine(i: number): string {
  const c = CAST[i];
  const names = c.h.map((w) => w[0]);
  const holders = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return `${holders}; results go to ${c.r[0]}`;
}

export function Landing() {
  const { state, actions } = useStudio();
  const going = inProgress(state.answers);
  const done = Object.keys(state.answers).length > 0 && isComplete(state.answers);
  const headRef = useRef<HTMLDivElement>(null);
  // Starting over discards a completed set, so it asks first (inline, not window.confirm).
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const box = confirming ? confirmRef.current : startRef.current;
    box?.querySelector<HTMLElement>('button')?.focus();
  }, [confirming]);

  useEffect(() => {
    headRef.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <PageFrame className={styles.opening}>
      <div className={styles.text} ref={headRef}>
        <Kicker>For hospitals, clinics, insurers, health apps and research teams in the United States</Kicker>
        <Headline level={1} size="display" focusable>
          Plan how to protect patient data before you share or analyze it.
        </Headline>
        <Prose size="lede">
          <p>
            Answer about 20 multiple-choice questions about your project: what the data is for, who holds it, who sees the
            results, and the legal setting. You get a map of who holds the data, where it changes hands, and which protection
            each hand-off needs, with the rule behind every recommendation and a decision record to give your privacy
            officer.
          </p>
        </Prose>
        <div className={styles.actions}>
          {done && confirming ? (
            <div className={styles.confirm} ref={confirmRef} role="group" aria-labelledby="confirm-new">
              <p id="confirm-new">Start a new plan? This clears the answers behind your last result.</p>
              <Button size="lg" onClick={actions.startFresh}>
                Yes, start a new plan
              </Button>
              <Button size="lg" variant="secondary" onClick={() => setConfirming(false)}>
                Keep my answers
              </Button>
            </div>
          ) : (
            <div className={styles.startSlot} ref={startRef}>
              <Button size="lg" onClick={done ? () => setConfirming(true) : actions.start}>
                {going ? 'Continue where you left off' : done ? 'Start a new plan' : 'Start'}
              </Button>
            </div>
          )}
          {going ? (
            <Button size="lg" variant="secondary" onClick={actions.startFresh}>
              Start fresh
            </Button>
          ) : null}
          {done ? (
            <Button size="lg" variant="secondary" onClick={actions.showResult}>
              See your last result
            </Button>
          ) : null}
        </div>
        <dl className={styles.facts}>
          {FACTS.map(([t, d]) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className={styles.examples} aria-labelledby="examples-h">
        <Headline level={2} size="h3" id="examples-h">
          Or open a worked example
        </Headline>
        <p className={styles.note}>Fictional scenarios, already answered. Useful to see what the result looks like.</p>
        <ul role="list" className={styles.list}>
          {PRESETS.map((p, i) => (
            <li key={p[0]}>
              <button type="button" className={styles.card} onClick={() => actions.loadPreset(i)}>
                <span className={styles.cardTitle}>{p[0]}</span>
                <span className={styles.cardText}>{p[1].replace(' This is the case study in the paper.', '')}</span>
                <span className={styles.cardCast}>{castLine(i)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </PageFrame>
  );
}
