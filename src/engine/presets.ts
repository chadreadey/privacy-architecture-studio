// Worked examples (presets) and their display-only cast. Ported verbatim from legacy/index.html.
import type { Answers } from './types';
import { Q } from './questions';

/** The paper's case study answers (preset 0). */
export const CASE: Readonly<Answers> = {goal:'stats',recip:'partner',rel:'few',acc:'moderate',form:'record',prot:'unknown',small:'medium',multi:'yes',subgrp:'yes',orgs:'multi',pool:'prohibited',link:'yes',adv:'unknown',curator:'yes',entity:'covered',state:'no',extp:'approved',ret:'none',basis:'unknown',notice:'no',reuse:'yes',verify:'no'};

/** [title, description, answers]. Copy the answers object before mutating it. */
export const PRESETS: readonly (readonly [string, string, Readonly<Answers>])[] = [
['Multi-site hospital study','Two hospitals and an insurer study whether medication adherence lowers readmissions and cost; aggregate results go to a biotech partner. This is the case study in the paper.',{...CASE}],
['Public quality dashboard','One hospital publishes readmission rates by unit and demographic group on its website, refreshed monthly.',{goal:'stats',recip:'public',rel:'ongoing',acc:'moderate',form:'agg',prot:'no',small:'small',multi:'yes',subgrp:'yes',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'yes',entity:'covered',state:'no',extp:'none',ret:'none',basis:'deid',notice:'yes',reuse:'no',verify:'yes'}],
['Cross-hospital risk model','Three hospitals train a 30-day readmission model together and share it with a partner, without pooling records.',{goal:'model',recip:'partner',rel:'once',acc:'high',form:'record',prot:'no',small:'large',multi:'yes',subgrp:'yes',orgs:'multi',pool:'prohibited',link:'no',adv:'unknown',curator:'yes',entity:'covered',state:'no',extp:'none',ret:'none',basis:'waiver',notice:'yes',reuse:'no',verify:'no'}],
['Claims data for a startup','An insurer wants a software startup to build a claims-review prototype using realistic data.',{goal:'dev',recip:'partner',rel:'once',acc:'explore',form:'record',prot:'unknown',small:'large',multi:'yes',subgrp:'no',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'yes',entity:'covered',state:'unknown',extp:'approved',ret:'retains',basis:'unknown',notice:'no',reuse:'no',verify:'no'}],
['Health app symptom survey','A consumer health app collects symptom reports directly from users in Washington and other states for population trends; users do not want the company to see true answers.',{goal:'stats',recip:'internal',rel:'ongoing',acc:'moderate',form:'agg',prot:'yes',small:'large',multi:'yes',subgrp:'no',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'no',entity:'app',state:'yes',extp:'none',ret:'none',basis:'consent',notice:'yes',reuse:'unknown',verify:'no'}],
['Transcription vendor','A clinic sends visit recordings to a cloud transcription service that drafts clinical notes for patient care.',{goal:'ops',recip:'internal',rel:'ongoing',acc:'high',form:'ident',prot:'yes',small:'large',multi:'yes',subgrp:'no',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'yes',entity:'covered',state:'unknown',extp:'approved',ret:'unknown',basis:'consent',notice:'yes',reuse:'no',verify:'no'}]
];

/** Index of the preset whose answers equal `x` on every question, or -1 (legacy presetOf). */
export const presetOf = (x: Answers): number => PRESETS.findIndex(p=>Q.every(q=>p[2][q.id]===x[q.id]));

/** [name, subtitle?] */
export type Who = readonly [string, string?];
export interface Cast {
  h: readonly Who[];
  r: Who;
  v?: string;
  hub?: string;
  q?: string;
  why?: string;
}
/** Display names for the worked examples (index matches PRESETS). Labels only; no rule reads them. */
export const CAST: readonly Cast[] = [
  {h:[['Hospital A','12,400 patients, may not pool'],['Hospital B','7,600 patients, data stays on site'],['Insurer','claims and cost, may not see hospital records']],r:['Biotech partner','funds the study, aggregates only'],v:'Cloud host for the compute nodes',
   q:'Do adults with a chronic condition who take their medication as prescribed have fewer 30-day readmissions and lower cost of care over 12 months?',why:'Readmissions live in hospital records, adherence in pharmacy fills, cost in insurance claims. The same patient appears in all three under different identifiers.'},
  {h:[['Hospital']],r:['The public','website, refreshed monthly']},
  {h:[['Hospital A'],['Hospital B'],['Hospital C']],r:['Partner','receives the trained model']},
  {h:[['Insurer','claims records']],r:['Software startup','builds a prototype'],v:'Startup’s cloud service'},
  {h:[['App users','report symptoms on their phones']],hub:'The app company',r:['App’s internal team','population trends']},
  {h:[['Clinic','visit recordings']],r:['Care team','clinical notes'],v:'Transcription service'}];
/** Case-study captions for the "Follow the data" steps: [text, rule ids separated by spaces]. */
export const CASE_STEPS: Readonly<Record<string, readonly [string, string]>> = {
  match:['Each hospital matches its patients with the insurer using a private set intersection protocol on normalized name, date of birth and member ID. Only the overlap is revealed. Study tokens are assigned by each holder and are not used for matching.','X1 P1 P4'],
  prep:['Queries run at each hospital, and adherence and readmission are computed locally on token-keyed rows. Any record-level extract that leaves is coarsened to k-anonymity first.','P2 D2 G1'],
  comp:['Different patients sit at each hospital and the cost column sits with the insurer, so federated analytics alone cannot join them. The three holders compute on secret shares: exact results, no one sees another’s rows.','K1 F2 F5'],
  rel:['Noise is added inside the computation before results are opened. Cells whose noisy count is under the pre-set minimum are withheld; no check uses true counts. Only reviewed aggregates reach the partner; the insurer gets aggregates only.','S1 C4 B1 G8 LW10']};
export const RECIPL: Readonly<Record<string, string>> = {internal:'Internal team',partner:'Named partner',public:'The public',unknown:'Audience not decided'};
export const RECIPS: Readonly<Record<string, string>> = {internal:'the internal team',partner:'a named partner',public:'the public',unknown:'an audience not yet decided'};
