/**
 * One question at a time, chapters A–E, with the live decision tree and the ledger beside it.
 * Port of legacy askHTML + treePanel. On phones the aside stacks below the question (no toggle):
 * the ledger is what the last answer changed, so it should be one scroll away, not hidden.
 */
import { useEffect, useRef } from 'react';
import { useIsPresent } from 'motion/react';
import { Button, ChoiceGroup, Headline, Kicker, PageFrame, Prose, StepTransition, Stepper, StickyLayout, type Chapter, type ChoiceOption } from '../../components/ui';
import {
  PARTS,
  QN,
  STEPS,
  conflicts,
  currentQuestion,
  firstOpen,
  isComplete,
  ledger,
  nextQuestion,
  optLabel,
  questionPosition,
  treeRole,
  visibleQuestions,
  type Answers,
  type Question,
  type QuestionId,
} from '../../engine';
import { useStudio } from '../../state';
import { DecisionTree } from '../tree/DecisionTree';
import { Conflicts, Earlier, LastAnswer, Tally } from './Ledger';
import styles from './Questionnaire.module.css';

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function chaptersFor(a: Answers): Chapter[] {
  const vq = visibleQuestions(a);
  const cs = conflicts(a);
  const parts: Chapter[] = PARTS.map(([id, label]) => {
    const qs = vq.filter((q) => q.s === id);
    const qids = new Set<QuestionId>(qs.map((q) => q.id));
    return {
      id,
      marker: id,
      label,
      answered: qs.filter((q) => a[q.id] !== undefined).length,
      total: qs.length,
      open: qs.filter((q) => a[q.id] === 'unknown').length,
      conflicts: cs.filter((c) => c.keys.some((k) => qids.has(k))).length,
    };
  });
  const review = STEPS.find((s) => s.s === 'R')!;
  return [...parts, { id: 'R', marker: 'R', label: review.nm }];
}

export function Questionnaire() {
  const { state, actions } = useStudio();
  const a = state.answers;
  const q = currentQuestion(a, state.qi);
  const answered = a[q.id] !== undefined;
  const complete = isComplete(a);
  // At the last question Next shows the result, unless an edit left questions open (Next goes there).
  const lastStep = answered && !nextQuestion(a, q.id) && (!state.editing || complete);
  const data = ledger(a, state.lastAnswered);
  const role = treeRole(a, q.id);

  const onChapter = (id: string) => {
    if (id === 'R') {
      const f = firstOpen(a);
      if (f) actions.goTo(f.id);
      else actions.showResult();
      return;
    }
    const qs = visibleQuestions(a).filter((x) => x.s === id);
    const target = qs.find((x) => a[x.id] === undefined) ?? qs[0];
    if (target) actions.goTo(target.id);
  };

  // Enter moves on (design-system rule: choosing never auto-advances). On a choice that is not yet
  // selected, Enter selects it as usual; on the selected one, or outside any control, it advances.
  const primaryRef = useRef(actions.next);
  primaryRef.current = actions.next;
  const canAdvance = answered;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || isTyping(e.target) || !canAdvance) return;
      const t = e.target instanceof HTMLElement ? e.target : null;
      const control = t?.closest('button, a, summary, [role="button"]');
      if (control) {
        const isChoice = control.matches('button[aria-pressed]') && !!control.closest('[data-choices]');
        if (!isChoice || control.getAttribute('aria-pressed') !== 'true') return;
      }
      e.preventDefault();
      primaryRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canAdvance]);

  const aside = (
    <div className={styles.panel}>
      <p className={styles.panelTitle}>Your plan so far</p>
      <Tally data={data} />
      <Conflicts data={data} onRevisit={actions.goTo} />
      <section className={styles.block} aria-label="Your path through the decision tree">
        <p className={styles.blockHead}>Your path through the decision tree</p>
        <p className={styles.quiet}>{role.text}</p>
        <DecisionTree answers={a} mode="live" focusQuestion={q.id} />
      </section>
      <LastAnswer data={data} />
      <Earlier answers={a} lastAnswered={state.lastAnswered} />
    </div>
  );

  return (
    <PageFrame className={styles.page}>
      <h1 className="visually-hidden" tabIndex={-1}>
        Questionnaire
      </h1>
      <StickyLayout asideLabel="Your plan so far" aside={aside} asideWidth="wide">
        <Stepper chapters={chaptersFor(a)} currentId={q.s} onSelect={onChapter} />
        <div className={styles.question}>
          <StepTransition stepKey={q.id} direction={state.dir}>
            <QuestionStep q={q} answers={a} onAnswer={actions.answer} />
          </StepTransition>
        </div>
        <div className={styles.nav}>
          <Button variant="quiet" onClick={actions.back}>
            {visibleQuestions(a)[0]?.id === q.id ? 'Back to the start' : 'Previous question'}
          </Button>
          <div className={styles.navEnd}>
            {complete && !lastStep ? (
              <Button variant="secondary" onClick={actions.showResult}>
                {state.editing ? 'Back to the result' : 'See your result'}
              </Button>
            ) : null}
            <Button shortcut="Enter" disabled={!canAdvance} onClick={actions.next}>
              {lastStep ? (state.editing ? 'Back to the result' : 'See your result') : 'Next question'}
            </Button>
          </div>
        </div>
      </StickyLayout>
    </PageFrame>
  );
}

function QuestionStep({ q, answers, onAnswer }: { q: Question; answers: Answers; onAnswer: (id: QuestionId, v: string) => void }) {
  const pos = questionPosition(answers, q.id);
  const headId = `q-${q.id}`;
  const hasUnknown = q.o.some((o) => o[0] === 'unknown');
  // An exiting step (still mounted during the exit animation) must not take number-key shortcuts.
  const isPresent = useIsPresent();
  const options: ChoiceOption<string>[] = q.o.map((o) => ({ value: o[0], label: optLabel(o), tone: o[0] === 'unknown' ? 'unknown' : 'default' }));

  // Focus the headline after each step; bring the question into view if the page was scrolled past it.
  useEffect(() => {
    const h = document.getElementById(headId);
    if (!h) return;
    h.focus({ preventScroll: true });
    const top = h.closest('[data-rail]')?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: Math.max(0, window.scrollY + top - 16) });
  }, [headId]);

  return (
    <div className={styles.qBody}>
      <Kicker marker={q.s}>
        {pos.partName}, question {pos.index} of {pos.total}
      </Kicker>
      <p className={styles.meta}>
        <span className={styles.qnum}>Q{QN[q.id]}</span>
        {q.tag ? <span className={styles.tag}>{q.tag}</span> : null}
      </p>
      <Headline level={2} id={headId} focusable>
        {q.q}
      </Headline>
      <Prose muted>
        <p>{q.hp}</p>
      </Prose>
      <div data-choices="">
        <ChoiceGroup labelledBy={headId} options={options} value={answers[q.id]} onChange={(v) => onAnswer(q.id, v)} globalShortcuts={isPresent} />
      </div>
      {hasUnknown ? (
        <p className={styles.askNote}>
          Not sure? Choose “I don’t know yet”. The tool lists it as an open question and never assumes an answer.
        </p>
      ) : null}
    </div>
  );
}
