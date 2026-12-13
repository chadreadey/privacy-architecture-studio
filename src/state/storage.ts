/**
 * localStorage persistence, compatible with the prototype's key and shape:
 *   pas5 = { a: answers, view: 'intro' | 'ask' | 'result', qi, cast, lp }
 * plus `la` (last-answered question id), which the prototype did not store and ignores.
 * Every read and write is inside try/catch: storage can be missing, full or blocked.
 *
 * The Laplace slider state (`lp`) belongs to the result screen. The store never edits it, but
 * carries it through its own writes; readLaplace / writeLaplace are here for the result screen.
 */
import { PRESETS, Q, sanitizeAnswers, type Answers, type LaplaceState, type QuestionId } from '../engine';

export const STORAGE_KEY = 'pas5';

export type View = 'landing' | 'questions' | 'result';
type LegacyView = 'intro' | 'ask' | 'result';

const toLegacy: Record<View, LegacyView> = { landing: 'intro', questions: 'ask', result: 'result' };
const fromLegacy: Record<LegacyView, View> = { intro: 'landing', ask: 'questions', result: 'result' };

export interface Saved {
  answers: Answers;
  view: View;
  qi: QuestionId | null;
  cast: number;
  lastAnswered: QuestionId | null;
}

const isQuestionId = (x: unknown): x is QuestionId => Q.some((q) => q.id === x);

function readRaw(): Record<string, unknown> | null {
  try {
    const s: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return s && typeof s === 'object' ? (s as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Saved session, validated the way the prototype validated it, or null. */
export function loadSaved(): Saved | null {
  const s = readRaw();
  if (!s || !s.a || typeof s.a !== 'object') return null;
  const v = s.view;
  const view: View = v === 'intro' || v === 'ask' || v === 'result' ? fromLegacy[v] : 'landing';
  const cast = Number.isInteger(s.cast) && (s.cast as number) >= -1 && (s.cast as number) < PRESETS.length ? (s.cast as number) : -1;
  return {
    answers: sanitizeAnswers(s.a),
    view,
    qi: isQuestionId(s.qi) ? s.qi : null,
    cast,
    lastAnswered: isQuestionId(s.la) ? s.la : null,
  };
}

/**
 * Write the session. `keepLaplace` carries over the slider state already stored; false drops it
 * (the prototype resets the slider on Start fresh and when a worked example opens).
 */
export function save(x: Saved, keepLaplace: boolean): void {
  try {
    const lp = keepLaplace ? readRaw()?.lp : undefined;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ a: x.answers, view: toLegacy[x.view], qi: x.qi, cast: x.cast, la: x.lastAnswered, ...(lp ? { lp } : {}) }),
    );
  } catch {
    /* storage unavailable: the session simply is not kept */
  }
}

/** Stored Laplace slider state, validated as the prototype did, or null. */
export function readLaplace(): LaplaceState | null {
  const lp = readRaw()?.lp;
  if (!lp || typeof lp !== 'object') return null;
  const o = lp as Record<string, unknown>;
  const v = Number(o.v), d = Number(o.d), n = Number(o.n);
  if (!(v >= 0 && v <= 100) || !(d > 0 && d < 1e7) || !(n >= 1 && n < 1e9)) return null;
  return { v, d, n, moved: o.moved === true };
}

/** Store the Laplace slider state next to the answers. */
export function writeLaplace(lp: LaplaceState): void {
  try {
    const s = readRaw() ?? {};
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...s, lp }));
  } catch {
    /* ignore */
  }
}
