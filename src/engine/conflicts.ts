// Conflicts between answers. Policy: hard constraints (who may see data, what data exists, what patients were told)
// win over requirements (precision); nothing is silently resolved; each conflict stays open until an answer changes.
// Ported verbatim from legacy/index.html.
import type { Answers, AnswerView, QuestionId } from './types';
import { dpOn } from './rules';

/** Randomized-response 95% half-width on a yes/no rate, at epsilon e with n respondents. */
export const RRW=(e: number,n: number): number=>{const p=Math.exp(e)/(1+Math.exp(e));return 1.96*.5/(Math.sqrt(n)*(2*p-1))};
export const PTS=(x: number): string=>(x*100).toFixed(x<.1?1:0);

export interface Conflict {
  id: string;
  keys: readonly QuestionId[];
  test: (a: AnswerView) => boolean;
  /** Title. */
  t: string;
  /** Explanation; numbers computed from fixed formulas. */
  why: () => string;
  keep: string;
  /** Questions to revisit. */
  rv: readonly QuestionId[];
}

export const CONF: readonly Conflict[] = [
{id:'T1',keys:['curator','acc'],test:a=>a.curator==='no'&&a.goal!=='ops'&&a.acc==='high'&&['stats','model','share'].includes(a.goal),
 t:'Nobody may see raw records, yet results must be highly precise',
 why:()=>`With no trusted curator the tool recommends local DP, which adds noise to every person's answer before collection. At ε = 1 a yes/no rate from 1,000 people is accurate only to about ±${PTS(RRW(1,1000))} points, and from 100,000 people to about ±${PTS(RRW(1,1e5))}. High precision is out of reach unless the population is very large, or a secure computation is authorized so noise can be added inside it.`,
 keep:'The tool keeps Q14: who may see the data is a hard constraint, precision is a requirement. Local DP stays the recommendation, marked provisional.',rv:['acc','curator']},
{id:'T2',keys:['curator','small'],test:a=>a.curator==='no'&&a.goal!=='ops'&&a.small==='small',
 t:'Nobody may see raw records, yet groups under 100 must be reported',
 why:()=>`Local DP noise is per person, so small groups are swamped: on a group of 100 a rate is accurate only to about ±${PTS(RRW(1,100))} points at ε = 1.`,
 keep:'The tool keeps Q14. Small-group results under local DP should be treated as unreliable until Q7 or Q14 changes.',rv:['small','curator']},
{id:'T3',keys:['acc','small','recip','rel'],test:a=>a.curator!=='no'&&a.goal==='stats'&&a.small==='small'&&a.acc==='high'&&dpOn(a),
 t:'Released results need noise, but small groups must be highly precise',
 why:()=>`Central DP at the proposed ε = 1 adds about ±3 to each count (95% of the time). On a group of 30 patients that moves a rate by about ±10 points.`,
 keep:'The tool keeps the release protection (Q2, Q3). Options: report larger groups, accept moderate precision, or raise ε with the privacy officer’s sign-off.',rv:['acc','small']},
{id:'T4',keys:['form','goal'],test:a=>a.form==='agg'&&['model','share'].includes(a.goal),
 t:'The work needs patient-level records, but only aggregate tables are available',
 why:()=>`Training a model or sharing records works on rows for individual patients; Q5 says the work uses aggregate tables only.`,
 keep:'The tool keeps Q5 and does not assume record-level access that was not stated.',rv:['form','goal']},
{id:'T5',keys:['basis','form'],test:a=>a.basis==='deid'&&a.form==='ident',
 t:'The legal basis is de-identified data, but the work uses identified records',
 why:()=>`De-identified data carries no names or direct identifiers, so it cannot be the basis for work on identified records.`,
 keep:'The tool keeps Q5. Do not rely on the legal basis until Q19 is fixed.',rv:['basis','form']},
{id:'T6',keys:['basis','goal'],test:a=>a.basis==='deid'&&a.goal==='ops',
 t:'Care operations cannot run on de-identified data',
 why:()=>`Treatment and payment need to know who the patient is.`,
 keep:'The tool keeps Q1. Do not rely on the legal basis until Q19 is fixed.',rv:['basis']},
{id:'T7',keys:['basis','notice'],test:a=>a.basis==='consent'&&a.notice==='no',
 t:'The legal basis is patient consent, but patients have not been told about this use',
 why:()=>`Consent means patients agreed to this specific use, which needs them to have been told about it.`,
 keep:'The tool keeps Q20 and does not assume consent. Do not rely on the legal basis until Q19 or Q20 changes.',rv:['basis','notice']}];

/** Conflicts that apply to the answers, in CONF order. */
export const conflicts = (x: Answers): Conflict[] => CONF.filter(c=>c.test(x as AnswerView));
