// The decision record: sections as data (legacy recordData/RSEC) and the copied text (legacy recordText).
import type { Answers, AnswerView, Status, Tech } from './types';
import { Q, QN, isVisible, lab } from './questions';
import { RULES } from './rules';
import { LAYERS, STL, TECH, CSTL, shown, tname, guide } from './tech';
import { PRESETS, presetOf } from './presets';
import { archName, candidates, evalWith, openQuestions, params } from './evaluate';
import { conflicts } from './conflicts';

export interface RecordData {
  /** Use case line. */
  uc: string;
  /** Architecture, with the provisional suffix when conflicts are open. */
  arch: string;
  /** [layer name, technologies or 'none'] */
  layers: [string, string][];
  cands: string[];
  rec: string[];
  legal: string[];
  no: string[];
  impl: string[];
  params: string[];
  social: string[];
  trade: string[];
  guar: string[];
  qs: string[];
  conf: string[];
  ans: string[];
}
export type RecordKey = Exclude<keyof RecordData, 'uc' | 'arch'>;

/** Record sections in order: [heading, key]. */
export const RSEC: readonly (readonly [string, RecordKey])[] = [['Conflicts between answers (resolve before relying on this)','conf'],['Recommended architecture','layers'],['Candidate architectures','cands'],['Technologies recommended or conditional','rec'],['Legal pathway issues for counsel','legal'],['Excluded or not recommended','no'],['Implementation decisions still required','impl'],['Proposed parameter defaults (not yet decided)','params'],['Social considerations','social'],['Tradeoffs','trade'],['Guarantees and non-guarantees','guar'],['Open questions','qs'],['Answers','ans']];

/**
 * Decision record data. `cast` is the worked example the user opened (-1 for custom answers); the use
 * case names it only while the answers still equal that example (legacy `preset===cast`, where
 * preset always equals presetOf(a)). Like legacy, throws when a visible question is unanswered.
 */
export function recordData(x: Answers, cast = -1): RecordData {
  const a=x as AnswerView,R=evalWith(x),preset=presetOf(x);
  const L=(sts: Status[]): Tech[]=>TECH.filter(t=>sts.includes(R[t.id].st)),C=candidates(x,R),fired=RULES.filter(r=>r.test(a));
  const nC=conflicts(x).length;
  return {uc:cast>=0&&preset===cast?`Worked example: ${PRESETS[preset][0]}. ${PRESETS[preset][1]}`:'Custom answers.',arch:archName(x)+(nC?` (provisional: ${nC} conflict${nC>1?'s':''} between answers to resolve)`:''),
    layers:LAYERS.map(([nm,,ids])=>[nm,ids.filter(id=>shown(R[id].st)).map(id=>tname(id)+(['cond','alt','ask'].includes(R[id].st)?` (${STL[R[id].st].toLowerCase()})`:'')).join(', ')||'none']),
    cands:C.map(c=>`${c.nm}: ${CSTL[c.st].toLowerCase()}${c.un.length?` (${c.un.join('; ')})`:''}`),
    rec:L(['req','rec','cond','alt']).filter(t=>t.id!=='law').map(t=>`${t.nm} (${STL[R[t.id].st].toLowerCase()}): ${R[t.id].rs.filter(r=>r.st!=='note').map(r=>`${r.id} ${r.then}`).join(' ')}`),
    legal:R.law.rs.map(r=>`${r.id}: ${r.then}`),
    no:L(['excl','notrec']).map(t=>`${t.nm} (${STL[R[t.id].st].toLowerCase()}): ${R[t.id].rs.filter(r=>r.st!=='note').map(r=>`${r.id} ${r.then}`).join(' ')}`),
    impl:L(['req','rec','cond']).map(t=>`${t.nm}: ${guide(t.id,x).join(' ')}`),
    params:params(x,R).map(p=>`${p[0]}, ${p[1]}: ${p[2]} [proposed default, team to confirm]`),
    social:fired.filter(r=>/^Social/.test(r.then)).map(r=>`${r.id}: ${r.then}`),
    trade:[...TECH.flatMap(t=>R[t.id].rs.filter(r=>r.st==='note'&&t.id!=='law'&&!/^Social/.test(r.then)).map(r=>`${r.id}: ${r.then}`)),...L(['req','rec','cond']).filter(t=>t.acc[0]!=='none').map(t=>`Accuracy, ${t.nm}: ${t.acc[1]}`)],
    guar:L(['req','rec','cond']).map(t=>`${t.nm}: ${t.g} ${t.ng}`),
    qs:openQuestions(x,R).map(x=>x.q),
    conf:conflicts(x).map(c=>`${c.id} ${c.t}. ${c.why()} ${c.keep} Revisit ${c.rv.map(k=>'Q'+QN[k]).join(' or ')}.`),
    ans:Q.filter(q=>isVisible(q,x)).map(q=>`${QN[q.id]}. ${q.q} ${lab(q.id,a[q.id])}${a[q.id]==='unknown'?' [unknown]':''}`)};
}

/** The plain-text decision record exactly as the legacy "Copy decision record" button produced it (before the optional slider line). */
export function recordText(d: RecordData): string {return `PRIVACY ARCHITECTURE DECISION RECORD\nDraft for expert review. Produced by the written decision tree and rulebook; no AI made or worded any recommendation.\nUse case: ${d.uc}\nArchitecture: ${d.arch}\n`+RSEC.map(([t,k])=>`\n${t}\n`+((k==='layers'?d.layers.map(l=>`- ${l[0]}: ${l[1]}`):d[k].map(x=>`- ${x}`)).join('\n')||'- None')).join('\n')+'\n\nReviewers: privacy officer, security architect, legal counsel, domain specialist.'}

/** Sections in RSEC order with their items (layers rendered as "Name: techs"), for display. */
export function record(a: Answers, cast = -1): { uc: string; arch: string; sections: { title: string; key: RecordKey; items: string[] }[]; data: RecordData } {
  const d=recordData(a,cast);
  return {uc:d.uc,arch:d.arch,data:d,sections:RSEC.map(([title,key])=>({title,key,items:key==='layers'?d.layers.map(l=>`${l[0]}: ${l[1]}`):d[key] as string[]}))};
}

