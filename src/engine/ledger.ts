// "Your plan so far" ledger beside each question: tally, conflicts, what the last answer added,
// and earlier answers with their rules. Logic ported from legacy ledgerHTML/earlierHTML/addsFor/withA.
import type { Answers, AnswerView, QuestionId, Rule } from './types';
import { Q, QN, lab, visibleQuestions } from './questions';
import { RULES, firedRules } from './rules';
import { archName } from './evaluate';
import { conflicts } from './conflicts';

/** Rules that read question `id`, split by whether they fire for the answers (legacy addsFor). */
export function addsFor(a: Answers, id: QuestionId): { on: Rule[]; off: Rule[] } {
  const k=RULES.filter(r=>r.keys.includes(id));return {on:k.filter(r=>r.test(a as AnswerView)),off:k.filter(r=>!r.test(a as AnswerView))};
}

export interface LedgerConflict {
  id: string;
  t: string;
  why: string;
  keep: string;
  rv: readonly QuestionId[];
  /** True when the conflict involves the last-answered question (legacy class "fresh"). */
  fresh: boolean;
}

export interface LastAnswer {
  id: QuestionId;
  /** Question number. */
  n: number;
  q: string;
  /** Label of the chosen option. */
  answer: string;
  /** Rules this answer newly brought in (fire now, did not fire without the answer). */
  added: Rule[];
  /** When nothing was added: rules a different answer would bring in (shown only if `added` is empty). */
  otherwise: Rule[];
  /** Rules that read this question, fire now and also fired without it. */
  kept: Rule[];
  /** Rules that read this question, fired without it and no longer fire. */
  off: Rule[];
  /** Architecture name now. */
  architecture: string;
  /** True when the architecture differs from the one without this answer (legacy shows "Architecture now"). */
  archChanged: boolean;
  /** Help text ("Why it is asked"). */
  why: string;
}

export interface Ledger {
  /** Rules that apply, ask rules ("open questions"), excluded rules, conflicts. */
  tally: { n: number; ask: number; ex: number; conflicts: number };
  conflicts: LedgerConflict[];
  /** Null when there is no last answer or it is unanswered (legacy shows the empty "As you answer" box). */
  last: LastAnswer | null;
}

/** The ledger for the answers and the question answered last (legacy ledgerHTML). */
export function ledger(a: Answers, lastAnswered: QuestionId | null | undefined): Ledger {
  const f=firedRules(a),cs=conflicts(a);
  const tally={n:f.length,ask:f.filter(r=>r.st==='ask').length,ex:f.filter(r=>r.st==='excl').length,conflicts:cs.length};
  const cl=cs.map(c=>({id:c.id,t:c.t,why:c.why(),keep:c.keep,rv:c.rv,fresh:!!lastAnswered&&c.keys.includes(lastAnswered)}));
  if(!lastAnswered||a[lastAnswered]===undefined)return {tally,conflicts:cl,last:null};
  const q=Q.find(x=>x.id===lastAnswered)!,{on,off}=addsFor(a,q.id),b={...a};delete b[q.id];
  const was=archName(b),now=archName(a),bf=firedRules(b).map(r=>r.id);
  const nw=on.filter(r=>!bf.includes(r.id)),kept=on.filter(r=>bf.includes(r.id)),gone=RULES.filter(r=>r.keys.includes(q.id)&&bf.includes(r.id)&&!r.test(a as AnswerView));
  return {tally,conflicts:cl,last:{id:q.id,n:QN[q.id],q:q.q,answer:lab(q.id,a[q.id]),added:nw,otherwise:nw.length?[]:off,kept,off:gone,architecture:now,archChanged:was!==now,why:q.hp}};
}

export interface EarlierAnswer {
  id: QuestionId;
  n: number;
  q: string;
  answer: string;
  /** Ids of rules reading this question that fire now; empty = "no rule on its own". */
  rules: string[];
}

/** Earlier answers (visible, answered, not the last one) and the rules they add (legacy earlierHTML). */
export function earlierAnswers(a: Answers, lastAnswered: QuestionId | null | undefined): EarlierAnswer[] {
  return visibleQuestions(a).filter(x=>a[x.id]!==undefined&&x.id!==lastAnswered).map(x=>({id:x.id,n:QN[x.id],q:x.q,answer:lab(x.id,a[x.id]),rules:addsFor(a,x.id).on.map(r=>r.id)}));
}
