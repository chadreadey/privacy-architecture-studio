// Rule evaluation, architecture name, candidate architectures, open questions, proposed parameters,
// and the result-map helpers. Logic ported verbatim from legacy/index.html; functions take answers
// explicitly instead of reading the legacy global `a`.
import type { Answers, AnswerView, Candidate, CandidateStatus, OpenQuestion, ParamRow, Rule, Status, TechId, TechResults } from './types';
import { Q, QN, SECS, isVisible, lab, visibleQuestions } from './questions';
import { RULES, firedRules } from './rules';
import { CSTL, LAYERS, PRI, STL, TECH, XING, shown, tname } from './tech';
import type { CrossingId } from './tech';
import { CAST, CASE, CASE_STEPS, PRESETS, RECIPL, RECIPS, presetOf } from './presets';
import type { Who } from './presets';
import { conflicts } from './conflicts';

/** Per-technology status and the fired rules behind it (legacy evalWith). */
export function evalWith(x: Answers): TechResults {
  const a=x as AnswerView;
  const fired=RULES.filter(r=>r.test(a)),res={} as TechResults;
  for(const t of TECH){const rs=fired.filter(r=>r.t===t.id);let st: Status='notrel';for(const r of rs)if(r.st!=='note'&&PRI[r.st]>PRI[st])st=r.st;res[t.id]={st,rs}}
  return res;
}

/** Recommended architecture name (without the provisional suffix). */
export function archName(x: Answers): string {
  const a=x as AnswerView;
  if(a.goal==='ops')return 'Identified operations with access and vendor controls';
  if(a.curator==='no')return 'Local collection: randomize at the source';
  if(a.goal==='dev')return 'Synthetic data for development, real records kept out';
  if(a.goal==='share')return 'De-identified or synthetic sharing under agreement';
  if(a.orgs==='multi'&&a.pool==='prohibited')return a.goal==='model'?'Federated training with protected updates':'Federated or secure computation, protected at release';
  if(a.orgs==='multi'&&a.pool==='unknown')return 'Undecided: depends on whether records may be pooled';
  return 'Central analysis in a trusted environment, protected at release';
}

/** Candidate architectures side by side. */
export function candidates(x: Answers, R: TechResults): Candidate[] {
  const a=x as AnswerView;
  const C: Candidate[]=[],an=['stats','model'].includes(a.goal),on=(ids: TechId[])=>ids.filter(id=>shown(R[id].st)).map(tname);
  if(an){let st: CandidateStatus='viable';const met: string[]=[],un: string[]=[];
    if(a.curator==='no'){st='excl';un.push('No curator may see the raw records (C1)')}
    else if(a.orgs==='multi'&&a.pool==='prohibited'){st='excl';un.push('Raw records may not be pooled')}
    else if(a.orgs==='multi'&&a.pool==='unknown'){st='needs';un.push('Whether records may be pooled (K2)')}
    else{met.push(a.orgs==='one'?'One organization holds the data':'Pooling is allowed under agreement');if(a.curator==='unknown'){st='needs';un.push('Whether a trusted curator exists (C8)')}else met.push('A trusted curator exists')}
    C.push({nm:'Central analysis in a trusted environment',what:'Records come into one secure environment, are analyzed exactly, and are protected where results leave.',st,met,un,tech:on(['pseudo','deid','psi','sdc','cdp','budget','dpsgd']),risk:'One environment holds everything, so insider access and breaches matter most here.'})}
  if(an&&a.orgs==='multi'){let st: CandidateStatus;const met=['Several organizations hold data'],un: string[]=[];
    if(a.pool==='allowed'){st='notneeded';met.push('Pooling is allowed, so central analysis is simpler (K4, F3)')}
    else if(a.pool==='unknown'){st='needs';un.push('Whether records may be pooled (K2, F4)')}
    else{met.push('Raw pooling is prohibited, so records stay where they are');if(a.adv==='unknown'){st='needs';un.push(a.goal==='model'?'Whether sites could poison updates (A2)':'The adversary model between parties (K3)')}else{st='viable';met.push('Adversary model: '+lab('adv',a.adv).toLowerCase())}}
    C.push({nm:a.goal==='model'?'Federated learning across sites':'Federated or secure computation across sites',what:a.goal==='model'?'Each site trains locally; only protected model updates leave.':'Each site computes locally; site results are combined directly or with MPC, and cross-organization joins run under PSI plus MPC.',st,met,un,tech:on(a.goal==='model'?['fl','secagg','dpsgd']:['fl','mpc','he','psi']),risk:a.goal==='model'?'Updates and the final model can leak without secure aggregation and DP.':'Joint results can still disclose, and it costs more to run.'})}
  if((a.goal==='stats'||a.curator!=='yes')&&a.goal!=='ops'){let st: CandidateStatus;const met: string[]=[],un: string[]=[];
    if(a.curator==='no'){st='viable';met.push('No collector can be trusted, so people randomize their own answers (L1)')}
    else if(a.curator==='unknown'){st='needs';un.push('Whether a trusted curator exists (C8)')}
    else{st='notneeded';met.push('A trusted curator exists; local noise would cost far more accuracy (L2)')}
    C.push({nm:'Local differential privacy at collection',what:'Each person\'s device adds noise before anything is sent.',st,met,un,tech:on(['ldp','budget']),risk:'Needs very large populations to be accurate.'})}
  if(a.goal==='share')C.push({nm:'De-identified or synthetic sharing',what:'Records are de-identified, or replaced by tested synthetic data, before they leave under an agreement.',st:a.recip==='unknown'?'needs':'viable',met:['Sharing records is the stated purpose'],un:a.recip==='unknown'?['Who receives the records']:[],tech:on(['deid','pseudo','synth','cdp']),risk:'Shared records leave your control; re-identification risk grows with outside data.'});
  if(a.goal==='dev')C.push({nm:'Synthetic development environment',what:'Developers work only on tested synthetic records.',st:'viable',met:['Building or testing software (Y1)'],un:[],tech:on(['synth','pseudo']),risk:'Generators can memorize rare patients, so test before use.'});
  if(a.goal==='ops')C.push({nm:'Identified operations with controls',what:'Care and payment need identities; protection comes from access and vendor controls.',st:'viable',met:['Operations need identified records (P3)'],un:[],tech:on(['gov','ext','pseudo']),risk:'Identified data in daily use, so access control carries the load.'});
  if(a.extp!=='none'){let st: CandidateStatus='viable';const met: string[]=[],un: string[]=[];
    if(R.ext.st==='excl'){st='excl';un.push('The vendor retains or reuses inputs (E3)')}
    else if(R.ext.st==='ask'){st='needs';R.ext.rs.filter(r=>r.st==='ask').forEach(r=>un.push(`${r.then} (${r.id})`))}
    else met.push('Vendor approved under agreement (E2)');
    C.push({nm:'Governed external processing',what:'An outside vendor receives only what its agreement allows, ideally aggregates or encrypted data.',st,met,un,tech:on(['ext','pseudo']),risk:'Relies on the vendor honoring its contract.'})}
  return C;
}

/**
 * Open questions: every visible question answered "unknown" (with the ask rules it blocks), then
 * every ask rule not already covered by an unknown visible question (legacy `questions`).
 */
export function openQuestions(x: Answers, R: TechResults): OpenQuestion[] {
  const a=x as AnswerView;const vis=(q: (typeof Q)[number])=>isVisible(q,x);
  const out: OpenQuestion[]=[];
  const asks=TECH.flatMap(t=>R[t.id].rs.filter(r=>r.st==='ask').map(r=>({r,t})));
  for(const q of Q)if(vis(q)&&a[q.id]==='unknown'){const by=asks.filter(x=>x.r.keys.includes(q.id));out.push({q:q.q,why:`Question ${QN[q.id]}, “${SECS.find(s=>s[0]===q.s)![1]}”${by.length?`. Blocks: ${by.map(x=>`${x.r.id} (${x.t.nm}) ${x.r.then}`).join(' ')}`:''}`,s:q.s})}
  for(const {r,t} of asks)if(!r.keys.some(k=>Q.find(q=>q.id===k&&vis(q)&&a[k]==='unknown')))out.push({q:r.then,why:`${r.id}, ${t.nm}`});
  return out;
}

/** Proposed parameter defaults for the technologies in the plan. Every row is a proposal for the team to confirm. */
export function params(x: Answers, R: TechResults): ParamRow[] {
  const a=x as AnswerView;
  const on=(id: TechId)=>shown(R[id].st),rows: ParamRow[]=[],n=({once:1,few:2,ongoing:'per year',unknown:2} as Record<string, number|string>)[a.rel];
  if(on('pseudo'))rows.push(['Pseudonymization','Token scheme and key custody','HMAC-SHA-256 with a 256-bit key per project and per data holder, held by that holder\'s honest broker and never given to the recipient. Tokens are local study IDs, never used to match across holders','Keyed, so tokens cannot be brute-forced; per project, so they cannot be joined across projects (P4). Tokens made with different keys do not match, so matching across holders goes through PSI (X1)']);
  if(on('deid')){rows.push(['De-identification','k (minimum group size on quasi-identifiers)',a.recip==='public'?'k = 11':'k = 5 inside the enclave or under an agreement; 11 for anything public','5 is common under a data use agreement; 11 is a proposed team choice borrowed from the CMS cell-size policy, which itself binds only CMS data files']);
    rows.push(['De-identification','l (distinct sensitive values per group)','l = 2 for yes/no attributes, l = 3 for multi-valued ones','Stops a whole group sharing one diagnosis'])}
  if(on('sdc')){const dp=on('cdp')||on('budget');
    rows.push(['Cell suppression','Minimum cell size',dp?'Withhold any cell whose noisy count is under 11; threshold fixed before release':'Suppress counts of 1 to 10 (report 11 or more), plus complementary suppression',dp?'The threshold is a proposed team choice borrowed from the CMS cell-size policy, which itself binds only CMS data files. Applying it to the noisy count keeps the DP guarantee but cannot certify the true count; a suppression decision based on true counts leaks information about them that DP does not cover':'The threshold is a proposed team choice borrowed from the CMS cell-size policy, which itself binds only CMS data files'])}
  if(on('cdp')||on('budget')){
    rows.push(['Differential privacy','Total epsilon',a.rel==='ongoing'?'ε = 1.0 per year, split across scheduled releases':`ε = 1.0 in total, ${n===1?'all on one release':'split 0.5 per release across 2 planned releases'}`,'Within the range of published deployments; gives about ±1.4 points on a rate for a group of 100 at ε = 1 (±2.8 at ε = 0.5)']);
    rows.push(['Differential privacy','Mechanism and δ',a.rel==='ongoing'?'Gaussian with a zCDP accountant, δ below 1 ÷ (10 × patients)':'Laplace, δ = 0 (pure DP)','Laplace is simplest for a few releases; Gaussian composes better over many']);
    rows.push(['Differential privacy','Contribution caps','Each patient contributes one row; 12-month cost clipped at a cap fixed in advance from public benchmarks (for example $50,000)','Bounds sensitivity; the cap must not be computed from the data']);
    rows.push(['Differential privacy','Precision floor','Do not report groups under about 100 patients; widen bands instead','At ε = 0.5, √2 ÷ (ε × 100) ≈ ±2.8 points on a rate; smaller groups exceed a ±3 point target'])}
  if(on('psi'))rows.push(['Linkage','Protocol','PSI between each data holder and the other party on normalized name, date of birth and member ID (labeled PSI if attributes must travel); only the overlap is revealed','Matched patients are found without revealing non-members']);
  if(on('mpc'))rows.push(['MPC','Parties and adversary model',a.adv==='malicious'?'Maliciously secure protocol (SPDZ family) across the data holders':'Three-party replicated secret sharing (for example the two hospitals and the insurer), honest majority, semi-honest, no two parties colluding; DP noise added inside the protocol before results are opened','Three holders allow an honest majority, the cheapest secure setting; move to malicious security if a partner could cheat']);
  if(on('secagg'))rows.push(['Secure aggregation','Threshold','At least 3 sites per round, tolerating 1 dropout','Two sites cannot hide each other; three is a minimum, not a guarantee, because colluding sites can still expose another site\'s update']);
  if(on('dpsgd'))rows.push(['DP-SGD','Training budget','ε ≤ 8, δ = 1 ÷ (10 × patients), per-patient clipping norm 1.0, noise multiplier near 1.0','Common published range for useful clinical models; lower if accuracy allows']);
  if(on('synth'))rows.push(['Synthetic data','Release tests','Distance to closest real record no smaller than a real holdout\'s; membership-inference AUC at most 0.55; key rates within 5 points of the real data','Disclosure and utility both tested before use']);
  return rows;
}

export interface LayerRow {
  name: string;
  what: string;
  /** Technologies in the plan for this layer, in layer order. */
  techs: { id: TechId; nm: string; st: Status }[];
}
/** Architecture layers with the technologies in the plan (statuses req, rec, cond, alt, ask). */
export function layers(R: TechResults): LayerRow[] {
  return LAYERS.map(([name,what,ids])=>({name,what,techs:ids.filter(id=>shown(R[id].st)).map(id=>({id,nm:tname(id),st:R[id].st}))}));
}

export interface ConflictResult {
  id: string;
  /** Questions involved. */
  keys: readonly string[];
  /** Title. */
  t: string;
  /** Rendered explanation (numbers computed from fixed formulas). */
  why: string;
  /** What the tool keeps and why. */
  keep: string;
  /** Questions to revisit. */
  rv: readonly string[];
}

export interface Result {
  /** Fired rules in rulebook order. */
  fired: Rule[];
  firedIds: string[];
  tech: TechResults;
  architecture: string;
  /** True when any conflict is open: the architecture is provisional. */
  provisional: boolean;
  layers: LayerRow[];
  /**
   * Candidate architectures, or null when legacy candidates() would throw: it reads the label of
   * the adversary-model answer, so with several organizations and pool/adv unanswered it fails.
   * Never null for a complete answer set (the only case the legacy UI computed it).
   */
  candidates: Candidate[] | null;
  openQuestions: OpenQuestion[];
  conflicts: ConflictResult[];
  params: ParamRow[];
  /** Tally used by the ledger: rules that apply, open questions (ask rules), excluded rules, conflicts. */
  tally: { n: number; ask: number; ex: number; conflicts: number };
}

const safeCandidates=(a: Answers,R: TechResults): Candidate[] | null=>{try{return candidates(a,R)}catch{return null}};

/** Everything the result view needs, computed from the answers. */
export function evaluate(a: Answers): Result {
  const R=evalWith(a),fired=firedRules(a),cs=conflicts(a);
  return {
    fired,firedIds:fired.map(r=>r.id),tech:R,architecture:archName(a),provisional:cs.length>0,layers:layers(R),
    candidates:safeCandidates(a,R),openQuestions:openQuestions(a,R),
    conflicts:cs.map(c=>({id:c.id,keys:c.keys,t:c.t,why:c.why(),keep:c.keep,rv:c.rv})),
    params:params(a,R),
    tally:{n:fired.length,ask:fired.filter(r=>r.st==='ask').length,ex:fired.filter(r=>r.st==='excl').length,conflicts:cs.length},
  };
}

// ---------- Result map helpers (legacy mapHTML, holders, hubName) ----------

/** Data holders shown on the map. `cast` is the worked-example index, or -1 for custom answers. */
export function holders(x: Answers, cast: number): Who[] {
  const a=x as AnswerView;
  if(cast<0)return a.orgs==='one'?[['Your organization']]:[['Organization 1'],['Organization 2','and any others']];
  const h=CAST[cast].h;if(a.orgs==='one')return [h[0]];return h.length>1?[...h]:[h[0],['Other data holder']];
}

/** Name of the place where the analysis runs. */
export function hubName(x: Answers, cast: number): string {
  const a=x as AnswerView;
  if(a.curator==='no')return (cast>=0&&CAST[cast].hub)||'Collector, sees only noisy answers';
  if(a.goal==='dev')return 'Development environment';
  if(a.goal==='ops')return 'Care and payment operations';
  if(a.goal==='share')return 'Sharing step, under agreement';
  if(a.orgs==='multi'&&a.pool==='prohibited')return a.goal==='model'?'Federated training, no pooling':'Joint computation, no pooling';
  if(a.orgs==='multi'&&a.pool==='unknown')return 'Pooled or joint? Undecided';
  if(a.curator==='unknown')return 'Analysis environment, trust unknown';
  return 'Trusted analysis environment';
}

export interface JourneyStep {
  key: 'match' | 'prep' | 'comp' | 'rel';
  /** Step number, 1-based. */
  n: number;
  title: string;
  /** Caption text. */
  text: string;
  /** Rule ids behind the caption (may be empty). */
  ids: string[];
}

/**
 * "Follow the data" steps and their captions, plus the empty-state text per crossing.
 * `cast` is the worked-example index or -1. Legacy mapHTML.
 */
export function journey(x: Answers, R: TechResults, cast: number): { steps: JourneyStep[]; empty: Record<'match' | 'prep' | 'comp' | 'rel', string>; isCase: boolean } {
  const a=x as AnswerView;
  const multi=a.orgs==='multi',isCase=cast===0&&Q.every(q=>a[q.id]===CASE[q.id]);
  const steps: [JourneyStep['key'], string][]=[];
  if(multi&&a.link!=='no')steps.push(['match','Matching across holders']);
  steps.push(['prep',a.curator==='no'?'At the source, before sending':'Prepared locally, before anything leaves']);
  steps.push(['comp',multi&&a.pool==='prohibited'?'Joint computation':a.curator==='no'?'Noisy answers sent':'Into the analysis']);
  steps.push(['rel','Release of results']);
  const EMPTY={match:'No protected matching needed',prep:'Nothing extra before data leaves',comp:a.curator==='no'?'Only randomized answers are sent':a.orgs==='one'?'Stays inside one organization':'Records move under agreement',rel:'No output protection needed'};
  const cap=(k: JourneyStep['key']): readonly [string, string]=>{if(isCase&&CASE_STEPS[k])return CASE_STEPS[k];const on=XING[k].filter(id=>shown(R[id].st)||R[id].st==='excl');
    return [on.length?on.map(id=>`${tname(id)} (${STL[R[id].st].toLowerCase()})`).join(', ')+'.':EMPTY[k]+'.',on.flatMap(id=>R[id].rs.filter(r=>r.st!=='note').map(r=>r.id)).join(' ')]};
  return {steps:steps.map(([k,title],i)=>{const [text,ids]=cap(k);return {key:k,n:i+1,title,text,ids:ids?ids.split(' '):[]}}),empty:EMPTY,isCase};
}

/** Technologies to show as chips on a crossing: in the plan or excluded (legacy mchips). */
export function crossingTechs(R: TechResults, k: CrossingId): { id: TechId; st: Status; ruleIds: string[] }[] {
  return XING[k].filter(id=>shown(R[id].st)||R[id].st==='excl').map(id=>({id,st:R[id].st,ruleIds:R[id].rs.filter(r=>r.st!=='note').map(r=>r.id)}));
}

/** Map headline: lead sentence and "why" line (legacy mapHTML `lead`/`why`). Throws like legacy if goal is unanswered and cast < 0. */
/** `edited`: the user opened a worked example and has since changed its answers (legacy shows "You have changed the example’s answers"). */
export function mapLead(x: Answers, cast: number): { lead: string; why: string; recipient: Who; edited: boolean } {
  const a=x as AnswerView;
  const ex=cast>=0,c=ex?CAST[cast]:undefined,orig=ex?PRESETS[cast][2]:{} as Answers,multi=a.orgs==='multi';
  const unk=visibleQuestions(x).filter(q=>a[q.id]==='unknown').length;
  const recipient: Who=ex&&a.recip===orig.recip&&c!.r?c!.r:[RECIPL[a.recip]];
  const lead=ex?(c!.q||PRESETS[cast][1].replace(' This is the case study in the paper.','')):`${lab('goal',a.goal)}, ${multi?'with data held by several organizations':'within one organization'}, with results for ${RECIPS[a.recip]}.`;
  const why=ex?(c!.why||''):`Built from your ${visibleQuestions(x).length} answers${unk?`, ${unk} of them still unknown`:''}.`;
  return {lead,why,recipient,edited:ex&&presetOf(x)!==cast};
}

// ---------- "What changed" after a what-if (legacy snap + render) ----------

export interface Snapshot {
  r: string[];
  t: Record<TechId, Status>;
  c: Record<string, CandidateStatus>;
  arch: string;
}
export function snapshot(a: Answers): Snapshot {
  const R=evalWith(a);
  return {r:firedRules(a).map(x=>x.id),t:Object.fromEntries(TECH.map(t=>[t.id,R[t.id].st])) as Record<TechId, Status>,c:Object.fromEntries(candidates(a,R).map(c=>[c.nm,c.st])),arch:archName(a)};
}

/** One "What changed" line; `b` is the part legacy shows in bold. */
export type Change =
  | { kind: 'arch'; text: string; b: string }
  | { kind: 'candidate'; text: string; b: string; name: string; from: CandidateStatus; to: CandidateStatus }
  | { kind: 'tech'; text: string; b: string; id: TechId; from: Status; to: Status }
  | { kind: 'rules-on'; text: string; b: string; ids: string[] }
  | { kind: 'rules-off'; text: string; ids: string[] };

/**
 * Differences between two snapshots, in legacy order. `text` is the plain line; `b` the bold tail.
 * Legacy HTML: arch `Architecture: <b>…</b>`; candidate/tech `… → <b>…</b>`; rules-on `Rules now firing: <b>…</b>`.
 * The technologies in `tech` changes are the ones legacy flashes.
 */
export function diffSnapshots(prev: Snapshot, now: Snapshot): Change[] {
  const ch: Change[]=[];
  if(prev.arch!==now.arch)ch.push({kind:'arch',text:'Architecture: ',b:now.arch});
  for(const k in now.c)if(prev.c[k]&&prev.c[k]!==now.c[k])ch.push({kind:'candidate',text:`${k}: ${CSTL[prev.c[k]]} → `,b:CSTL[now.c[k]],name:k,from:prev.c[k],to:now.c[k]});
  for(const t of TECH)if(prev.t[t.id]!==now.t[t.id])ch.push({kind:'tech',text:`${t.nm}: ${STL[prev.t[t.id]]} → `,b:STL[now.t[t.id]],id:t.id,from:prev.t[t.id],to:now.t[t.id]});
  const add=now.r.filter(x=>!prev.r.includes(x)),drop=prev.r.filter(x=>!now.r.includes(x));
  if(add.length)ch.push({kind:'rules-on',text:'Rules now firing: ',b:add.join(', '),ids:add});if(drop.length)ch.push({kind:'rules-off',text:`Rules no longer firing: ${drop.join(', ')}`,ids:drop});
  return ch;
}
/** Legacy HTML for a change line (for display with innerHTML-free renderers use `text` + `b`). */
export const changeHTML = (c: Change): string => 'b' in c ? `${c.text}<b>${c.b}</b>` : c.text;

// ---------- Case file (worked example 0) ----------

/** The case-file walk: every visible question under CASE, its answer and the fired rules it feeds. */
export function caseFile(): { walk: { n: number; q: string; answer: string; rules: string[] }[]; params: ParamRow[] } {
  const R=evalWith(CASE),fired=firedRules(CASE),P=params(CASE,R);
  return {walk:Q.filter(q=>isVisible(q,CASE)).map(q=>({n:QN[q.id],q:q.q,answer:lab(q.id,CASE[q.id]),rules:fired.filter(r=>r.keys.includes(q.id)).map(r=>r.id)})),params:P};
}

/** Default "patients in the smallest group" for the cdp calculator (legacy calcHTML). */
export const calcDefaultN = (a: Answers): number | undefined => ({large:2000,medium:200,small:30,unknown:200} as Record<string, number>)[a.small as string];
/** Default group size for the Laplace privacy-level slider (legacy lapHTML). */
export const laplaceDefaultN = (a: Answers): number => ({large:2000,medium:200,small:30} as Record<string, number>)[a.small as string]||200;
/** Whether the answers call for differential privacy (legacy lapHTML `on`). */
export const dpCalledFor = (R: TechResults): boolean => (['cdp','ldp','dpsgd','budget'] as TechId[]).some(id=>shown(R[id].st));

