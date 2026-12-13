/**
 * App state: answers, the open worked example, the current question and view.
 * Flow rules follow legacy/index.html (advance, back, startFresh, the example click, edit), but
 * every question-order decision comes from the engine (nextQuestion, previousQuestion, firstOpen).
 * One difference from the prototype, set by docs/design-system.md: choosing an option does not
 * advance; Next (or Enter) does.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import {
  PRESETS,
  QN,
  Q,
  currentQuestion,
  firstOpen,
  isComplete,
  nextQuestion,
  previousQuestion,
  snapshot,
  visibleQuestions,
  type Answers,
  type LaplaceState,
  type QuestionId,
  type Snapshot,
} from '../engine';
import { loadSaved, readLaplace, save, type View } from './storage';

export type { View } from './storage';

export interface StudioState {
  answers: Answers;
  /** Index of the worked example opened (PRESETS / CAST), or -1 for the user's own answers. */
  cast: number;
  /** The question answered most recently (drives the ledger). */
  lastAnswered: QuestionId | null;
  /** The question on screen in the questions view. */
  qi: QuestionId | null;
  view: View;
  /** True when the user came from the result to change an answer (legacy `editing`). */
  editing: boolean;
  /** Direction of the last step, for the question transition. */
  dir: 1 | -1;
  /** Laplace slider state, or null for the default. Dropped on Start fresh and a worked example (legacy lpNew). */
  lp: LaplaceState | null;
  /** Result snapshot taken when the user left the result to change answers, for "What changed". */
  before: Snapshot | null;
}

export type StudioAction =
  | { type: 'answer'; id: QuestionId; value: string }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'goTo'; id: QuestionId }
  | { type: 'loadPreset'; i: number }
  | { type: 'startFresh' }
  | { type: 'start' }
  | { type: 'showResult' }
  | { type: 'edit'; id: QuestionId }
  | { type: 'home' }
  | { type: 'setLaplace'; lp: LaplaceState };

const blank: StudioState = { answers: {}, cast: -1, lastAnswered: null, qi: null, view: 'landing', editing: false, dir: 1, lp: null, before: null };

/** Keep the state consistent: the result needs every visible question answered (legacy render()). */
function normalize(s: StudioState): StudioState {
  if (s.view === 'result' && !isComplete(s.answers)) {
    return { ...s, view: 'questions', editing: true, qi: firstOpen(s.answers)!.id };
  }
  if (s.view === 'questions') {
    const q = currentQuestion(s.answers, s.qi);
    if (q.id !== s.qi) return { ...s, qi: q.id };
  }
  return s;
}

function reduce(s: StudioState, x: StudioAction): StudioState {
  const a = s.answers;
  switch (x.type) {
    case 'answer':
      if (a[x.id] === x.value) return { ...s, lastAnswered: x.id };
      return { ...s, answers: { ...a, [x.id]: x.value }, lastAnswered: x.id };
    case 'next': {
      const q = currentQuestion(a, s.qi);
      if (a[q.id] === undefined) return s;
      // Editing with questions still open (an edit revealed a new one): go answer it.
      if (s.editing && !isComplete(a)) {
        const f = firstOpen(a);
        return f ? { ...s, qi: f.id, dir: 1 } : { ...s, editing: false, view: 'result' };
      }
      const nx = nextQuestion(a, q.id);
      return nx ? { ...s, qi: nx.id, dir: 1 } : { ...s, editing: false, view: 'result' };
    }
    case 'back': {
      const q = currentQuestion(a, s.qi);
      const pv = previousQuestion(a, q.id);
      return pv ? { ...s, qi: pv.id, dir: -1 } : { ...s, view: 'landing' };
    }
    case 'goTo': {
      const from = s.qi ? QN[s.qi] : 0;
      return { ...s, view: 'questions', qi: x.id, dir: QN[x.id] >= from ? 1 : -1 };
    }
    case 'edit': {
      let before: Snapshot | null = null;
      try {
        before = snapshot(a);
      } catch {
        /* no diff if the snapshot cannot be taken */
      }
      return { ...s, view: 'questions', qi: x.id, editing: true, dir: 1, before };
    }
    case 'loadPreset': {
      const p = PRESETS[x.i];
      if (!p) return s;
      return { ...blank, answers: { ...p[2] }, cast: x.i, view: 'result' };
    }
    case 'startFresh':
      return { ...blank, view: 'questions', qi: Q[0].id };
    case 'start': {
      const f = firstOpen(a);
      if (Object.keys(a).length && f) return { ...s, view: 'questions', qi: f.id, dir: 1 };
      return reduce(s, { type: 'startFresh' });
    }
    case 'showResult':
      return { ...s, view: 'result', editing: false };
    case 'home':
      return { ...s, view: 'landing', editing: false };
    case 'setLaplace':
      return { ...s, lp: x.lp };
  }
}

const reducer = (s: StudioState, x: StudioAction) => normalize(reduce(s, x));

function init(): StudioState {
  const saved = loadSaved();
  if (!saved) return blank;
  return normalize({ ...blank, ...saved, lp: readLaplace() });
}

export interface StudioActions {
  answer: (id: QuestionId, value: string) => void;
  next: () => void;
  back: () => void;
  goTo: (id: QuestionId) => void;
  loadPreset: (i: number) => void;
  startFresh: () => void;
  /** Start, or continue where the user left off (legacy 'start'). */
  start: () => void;
  showResult: () => void;
  /** From the result: open a question to change it, then return to the result. */
  edit: (id: QuestionId) => void;
  home: () => void;
  setLaplace: (lp: LaplaceState) => void;
}

interface StudioValue {
  state: StudioState;
  actions: StudioActions;
}

const StudioContext = createContext<StudioValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, init);

  const actions = useMemo<StudioActions>(
    () => ({
      answer: (id, value) => dispatch({ type: 'answer', id, value }),
      next: () => dispatch({ type: 'next' }),
      back: () => dispatch({ type: 'back' }),
      goTo: (id) => dispatch({ type: 'goTo', id }),
      loadPreset: (i) => dispatch({ type: 'loadPreset', i }),
      startFresh: () => dispatch({ type: 'startFresh' }),
      start: () => dispatch({ type: 'start' }),
      showResult: () => dispatch({ type: 'showResult' }),
      edit: (id) => dispatch({ type: 'edit', id }),
      home: () => dispatch({ type: 'home' }),
      setLaplace: (lp) => dispatch({ type: 'setLaplace', lp }),
    }),
    [],
  );

  // Persist after every change, the slider state included.
  useEffect(() => {
    save({ answers: state.answers, view: state.view, qi: state.qi, cast: state.cast, lastAnswered: state.lastAnswered }, state.lp);
  }, [state]);

  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioValue {
  const v = useContext(StudioContext);
  if (!v) throw new Error('useStudio must be used inside <StudioProvider>');
  return v;
}

/** True when there are saved answers and the questionnaire is not finished. */
export const inProgress = (a: Answers): boolean => Object.keys(a).length > 0 && !isComplete(a);
/** Visible questions answered so far. */
export const answeredCount = (a: Answers): number => visibleQuestions(a).filter((q) => a[q.id] !== undefined).length;
