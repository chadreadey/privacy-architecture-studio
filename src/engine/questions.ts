// Questions, parts (chapters), sources and question-flow helpers. Ported verbatim from legacy/index.html.
import type { Answers, AnswerView, Option, PartId, Question, QuestionId } from './types';

/** Sources cited by rules: id -> [title, url] (url may be ''). */
export const SRC: Readonly<Record<string, readonly [string, string]>> = {C:['ORCS 4201 course material',''],
S1:['HHS, Guidance on de-identification of PHI under HIPAA','https://www.hhs.gov/hipaa/for-professionals/special-topics/de-identification/index.html'],
S2:['UK Government, PETs Adoption Guide','https://www.gov.uk/data-ethics-guidance/privacy-enhancing-technologies-adoption-guide'],
S3:['ICO, Privacy-enhancing technologies guidance','https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/privacy-enhancing-technologies'],
S4:['OpenDP, Typical workflow','https://docs.opendp.org/en/stable/getting-started/typical-workflow.html'],
S5:['LINDDUN privacy threat modeling','https://linddun.org/'],
S6:['NIST Privacy Framework','https://www.nist.gov/privacy-framework'],
S7:['HHS, Fact sheet: 42 CFR Part 2 final rule (compliance date Feb 16, 2026)','https://www.hhs.gov/hipaa/for-professionals/regulatory-initiatives/fact-sheet-42-cfr-part-2-final-rule/'],
S8:['ResDAC, CMS cell size suppression policy','https://resdac.org/articles/cms-cell-size-suppression-policy'],
S9:['TNO, PET decision tree','https://www.tno.nl/en/digital/data-sharing/privacy-enhancing-technologies/pet-decision-tree/'],
S12:['Dwork and Roth, The Algorithmic Foundations of Differential Privacy (2014)','https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf'],
S13:['HHS, Research and the HIPAA Privacy Rule','https://www.hhs.gov/hipaa/for-professionals/special-topics/research/index.html'],
S14:['FTC, Complying with the Health Breach Notification Rule (amended 2024)','https://www.ftc.gov/business-guidance/resources/complying-ftcs-health-breach-notification-rule-0'],
S15:['Future of Privacy Forum, consumer health data laws compared (WA, CT, NY)','https://fpf.org/wp-content/uploads/2025/02/FPF_Health-Comparison-Chart-NY_WA_CT.pdf'],
S16:['Nixon Peabody, The growing reach of state health privacy laws (Aug 2026)','https://www.nixonpeabody.com/insights/articles/2026/08/31/when-hipaa-compliance-isnt-enough-the-growing-reach-of-state-health-privacy-laws'],
S17:['HHS, HIPAA regulatory initiatives (Security Rule proposal, Jan 2025)','https://www.hhs.gov/hipaa/for-professionals/regulatory-initiatives'],
S18:['Holland & Knight, HIPAA reproductive health rule vacated nationally (June 2025)','https://www.hklaw.com/en/insights/publications/2025/06/hipaas-reproductive-health-rule-is-vacated-nationally'],
S19:['US Department of Justice, Data Security Program (28 CFR Part 202)','https://www.justice.gov/nsd/data-security'],
S20:['Hall Render, Texas law on EHR data localization (SB 1188)','https://hallrender.com/2025/08/19/new-texas-law-on-ehr-data-localization-and-ai/'],
S21:['California Civil Code 1798.146 to 1798.148 (de-identified patient information)','']};

/** Parts (legacy SECS): [id, name], in order. */
export const SECS: readonly (readonly [PartId, string])[] = [['A','Purpose and output'],['B','The data'],['C','Parties and trust'],['D','Legal setting and vendors'],['E','Legal basis and social']];
const U: Option = ['unknown','Unknown'];
export const Q: readonly Question[] = [
{id:'goal',s:'A',q:'What will the data be used for?',hp:'The single biggest driver of which technologies apply.',o:[['stats','Statistics or research tables'],['model','Train a predictive model'],['share','Share records with another party'],['dev','Build or test software'],['ops','Patient care or payment operations']]},
{id:'recip',s:'A',q:'Who will see the results?',hp:'Outputs that leave the organization need output protection.',o:[['internal','Internal team only'],['partner','A named partner under agreement'],['public','The public'],U]},
{id:'rel',s:'A',q:'How often will results be released?',hp:'Repeated releases compound privacy loss.',o:[['once','Once'],['few','A few planned releases'],['ongoing','Ongoing or on demand'],U]},
{id:'acc',s:'A',q:'How precise must the results be?',hp:'Sets how much noise or coarsening the use case can afford.',o:[['high','High: decisions hinge on small differences'],['moderate','Moderate'],['explore','Exploratory']]},
{id:'form',s:'B',q:'What form of data does the work need?',hp:'Less identifiable inputs mean fewer controls later.',o:[['ident','Records with identifiers'],['record','Records without direct identifiers'],['agg','Aggregates only']]},
{id:'prot',s:'B',tag:'Legal',q:'Does it include specially protected records?',hp:'For example substance use disorder treatment, behavioral health, HIV, genetic or reproductive health.',o:[['yes','Yes'],['no','No'],U]},
{id:'small',s:'B',q:'How small is the smallest group you must report on?',hp:'Small groups are where re-identification and noise both bite.',o:[['large','Over 1,000 patients'],['medium','100 to 1,000'],['small','Under 100'],U]},
{id:'multi',s:'B',q:'Can one patient appear many times?',hp:'Multiple encounters or claims per patient change the privacy unit.',o:[['yes','Yes'],['no','No'],U]},
{id:'subgrp',s:'B',tag:'Social',q:'Are results needed for small or marginalized subgroups?',hp:'Rare diseases, racial and ethnic minorities, rural sites. Protection costs fall on them first.',o:[['yes','Yes'],['no','No']]},
{id:'orgs',s:'C',q:'How many organizations hold the data?',hp:'For example a hospital and an insurer, or several hospitals.',o:[['one','One'],['multi','Two or more']]},
{id:'pool',s:'C',q:'May raw records be pooled in one place?',hp:'Decides between central analysis and federated or secure computation.',o:[['allowed','Allowed under agreement'],['prohibited','Prohibited'],U],when:a=>a.orgs==='multi',whenKeys:['orgs']},
{id:'link',s:'C',q:'Must records about the same patient be matched across organizations?',hp:'Matching is a privacy risk in itself.',o:[['yes','Yes'],['no','No'],U],when:a=>a.orgs==='multi',whenKeys:['orgs']},
{id:'adv',s:'C',q:'How far do the parties trust each other to follow protocol?',hp:'The adversary model for any joint computation.',o:[['semi','Honest but curious'],['malicious','Possibly malicious'],U],when:a=>a.orgs==='multi',whenKeys:['orgs']},
{id:'curator',s:'C',q:'Is there a curator allowed to see the raw records?',hp:'A hospital analyzing its own records is one. An app collecting directly from patients who do not want it to see true answers is not.',o:[['yes','Yes'],['no','No'],U]},
{id:'entity',s:'D',tag:'Legal',q:'What kind of organization collects or holds the data?',hp:'Decides whether HIPAA, the FTC, or both set the rules. Many health apps are not HIPAA covered entities.',o:[['covered','HIPAA covered entity or its business associate'],['app','Health app or company outside HIPAA'],['mixed','Both kinds are involved'],U]},
{id:'state',s:'D',tag:'Legal',q:'Do patients live in states with their own health-data laws?',hp:'For example Washington, Nevada, Connecticut or California. State law can be stricter than HIPAA.',o:[['yes','Yes'],['no','No'],U]},
{id:'extp',s:'D',q:'Will a third-party service receive the data?',hp:'A cloud host, analytics vendor or contractor.',o:[['none','No'],['approved','Yes, approved under agreement'],['unknown','Yes, authorization unknown']]},
{id:'ret',s:'D',q:'Does that service retain inputs or reuse them?',hp:'Vendor terms decide what can be sent.',o:[['none','No retention or reuse'],['retains','Retains or reuses'],U],when:a=>a.extp!=='none',whenKeys:['extp']},
{id:'basis',s:'E',tag:'Legal',q:'What is the legal basis for this use?',hp:'Under HIPAA, research generally needs one of these four routes.',o:[['consent','Patient authorization'],['waiver','IRB or privacy board waiver'],['lds','Limited data set under a data use agreement'],['deid','De-identified data only'],U]},
{id:'notice',s:'E',tag:'Social',q:'Have patients been told about this use?',hp:'Transparency is a social obligation even where law allows the use.',o:[['yes','Yes'],['no','No'],U]},
{id:'reuse',s:'E',tag:'Social',q:'Could any party use the data or results to make decisions about individual patients?',hp:'For example coverage, pricing, marketing or law enforcement. Purpose limits protect patients beyond privacy.',o:[['yes','Yes, it is possible'],['no','No'],U]},
{id:'verify',s:'E',q:'Must outsiders verify results without seeing data?',hp:'Regulators, partners or the public checking claims.',o:[['yes','Yes'],['no','No']]}
];

/** Question number (1-based) by id. */
export const QN = Object.fromEntries(Q.map((q,i)=>[q.id,i+1])) as Record<QuestionId, number>;

/** Steps of the questionnaire: the five parts plus Review. */
export const STEPS: readonly { s: PartId | 'R'; nm: string }[] = [...SECS.map(([s,nm])=>({s,nm})),{s:'R',nm:'Review'}];

const view = (a: Answers) => a as AnswerView;

export const questionById = (id: QuestionId): Question => Q.find(x=>x.id===id)!;

/**
 * Option label for an answer value. Faithful to legacy `lab`: throws a TypeError when the value is
 * not one of the question's options (including undefined).
 */
export const lab = (id: QuestionId, v: string | undefined): string => Q.find(x=>x.id===id)!.o.find(o=>o[0]===v)![1];

/** Button label for an option: "Unknown" is shown as "I don’t know yet". */
export const optLabel = (o: Option): string => o[0]==='unknown'&&o[1]==='Unknown'?'I don’t know yet':o[1];

/** Skip logic: is the question shown for these answers? (legacy visW) */
export const isVisible = (q: Question, a: Answers): boolean => !q.when||q.when(view(a));

/** Visible questions in order (legacy visQs). */
export const visibleQuestions = (a: Answers): Question[] => Q.filter(q=>isVisible(q,a));

/** First visible unanswered question, or undefined when the questionnaire is complete (legacy firstOpen). */
export const firstOpen = (a: Answers): Question | undefined => visibleQuestions(a).find(q=>a[q.id]===undefined);

/** True when every visible question has an answer (the result view is available). */
export const isComplete = (a: Answers): boolean => !firstOpen(a);

/**
 * The question to show after answering `id` outside edit mode (legacy `advance`, non-editing branch):
 * the next visible question, else the first open one, else undefined (go to the result).
 * In edit mode legacy goes to firstOpen(a) instead.
 */
export function nextQuestion(a: Answers, id: QuestionId): Question | undefined {
  const vq=visibleQuestions(a),i=vq.findIndex(q=>q.id===id),f=firstOpen(a);
  const nx=vq[i+1];if(nx)return nx;return f;
}

/** The visible question before `id`, or undefined at the first one (legacy 'back' action). */
export function previousQuestion(a: Answers, id: QuestionId): Question | undefined {
  const vq=visibleQuestions(a),i=vq.findIndex(q=>q.id===id);
  return i>0?vq[i-1]:undefined;
}

/** The question the ask view shows for a requested id (legacy askHTML first line). */
export function currentQuestion(a: Answers, qi: QuestionId | null | undefined): Question {
  const vq=visibleQuestions(a);return vq.find(x=>x.id===qi)||firstOpen(a)||vq[0];
}

/**
 * "Question i of n" numbering in the ask view. Counts visible questions plus questions whose
 * skip condition reads an unanswered question (they may still appear). Legacy askHTML `gate`/`all`.
 */
export function questionPosition(a: Answers, id: QuestionId): { index: number; total: number; part: number; partName: string; done: number; visible: number } {
  const vq=visibleQuestions(a),q=Q.find(x=>x.id===id)!;
  const gate=(x: Question)=>!!x.when&&(x.whenKeys||[]).some(k=>a[k]===undefined),all=Q.filter(x=>isVisible(x,a)||gate(x)),i=all.indexOf(q),done=vq.filter(x=>a[x.id]!==undefined).length,si=SECS.findIndex(s=>s[0]===q.s);
  return {index:i+1,total:all.length,part:si+1,partName:SECS[si][1],done,visible:vq.length};
}

/** Keep only answers whose value is a valid option (legacy localStorage restore). */
export function sanitizeAnswers(x: unknown): Answers {
  const ok: Answers={};if(!x||typeof x!=='object')return ok;const s=x as Record<string,unknown>;
  for(const q of Q)if(q.o.some(o=>o[0]===s[q.id]))ok[q.id]=s[q.id] as string;
  return ok;
}
