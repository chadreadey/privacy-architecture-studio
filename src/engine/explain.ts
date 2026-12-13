// Explainer formulas: pure functions returning numbers and structured data (no HTML).
// Ported from legacy XS/XC/XOUT, the cdp noise calculator (calc) and the Laplace slider (EPS, VOF, lapNow, lapText, lapCurve).
// Every number shown next to these is a proposed default or an illustration, never a decision.
import { RRW, PTS } from './conflicts';

export { RRW, PTS };

/** Log-scale slider: maps v in [0,100] to [lo,hi]. */
export const LG = (lo: number, hi: number, v: number): number => lo*Math.pow(hi/lo,v/100);
/** Explainer number format (en-US grouping above 100). */
export const f2 = (x: number): string => x>=100?Math.round(x).toLocaleString('en-US'):x>=10?x.toFixed(1):x.toFixed(2);
/** Width (percent, 0..100) of an explainer bar for value x out of max. Legacy renders it with toFixed(1). */
export const barPct = (x: number, max: number): number => Math.min(100,x/max*100);

export type ExplainerId = 'ldp' | 'deid' | 'sdc' | 'budget' | 'dpsgd';
/** Initial slider positions per explainer (legacy XS). Copy before mutating. */
export const XS_DEFAULTS: Readonly<{ ldp: { e: number; n: number }; deid: { k: number }; sdc: { t: number }; budget: { e: number; r: number }; dpsgd: { e: number } }> = {ldp:{e:46,n:50},deid:{k:5},sdc:{t:11},budget:{e:52,r:12},dpsgd:{e:80}};
export type ExplainerSliders = { -readonly [K in keyof typeof XS_DEFAULTS]: { -readonly [P in keyof (typeof XS_DEFAULTS)[K]]: number } };
export const explainerSliders = (): ExplainerSliders => JSON.parse(JSON.stringify(XS_DEFAULTS));

export interface SliderDef {
  key: string;
  label: string;
  min: number;
  max: number;
  /** Text shown next to the slider for position v. */
  format: (v: number) => string;
}
/** Slider definitions per explainer (legacy XC). */
export const XC: Readonly<Record<ExplainerId, readonly SliderDef[]>> = {
  ldp:[{key:'e',label:'Epsilon per person',min:0,max:100,format:v=>'ε = '+f2(LG(.1,5,v))},{key:'n',label:'People who answer',min:0,max:100,format:v=>Math.round(LG(100,1e6,v)).toLocaleString('en-US')}],
  deid:[{key:'k',label:'k (smallest group on age, sex, ZIP, dates)',min:2,max:50,format:v=>'k = '+v}],
  sdc:[{key:'t',label:'Smallest count shown',min:1,max:30,format:v=>String(v)}],
  budget:[{key:'e',label:'Total privacy budget',min:0,max:100,format:v=>'ε = '+f2(LG(.1,10,v))},{key:'r',label:'Planned releases',min:1,max:24,format:v=>String(v)}],
  dpsgd:[{key:'e',label:'Training epsilon',min:0,max:100,format:v=>'ε = '+f2(LG(.5,16,v))}],
};

// ---------- Local DP: randomized response ----------

export interface RandomizedResponse {
  eps: number;
  n: number;
  /** Probability of reporting the true answer. Legacy shows (p*100).toFixed(0) + '%'. */
  p: number;
  /** Max odds that any one answer is true: e^ε. Legacy shows f2(odds) + ' to 1'. */
  odds: number;
  /** 95% half-width on a yes/no rate (fraction). Legacy shows ±PTS(halfWidth) points. */
  halfWidth: number;
  /** People needed for ±5 points and ±1 point (legacy formats with toLocaleString('en-US')). */
  need5: number;
  need1: number;
  /** Bar width percent for the accuracy bar (scale 0..25 points). */
  bar: number;
}
export function randomizedResponse(eps: number, n: number): RandomizedResponse {
  const p=Math.exp(eps)/(1+Math.exp(eps)),w=RRW(eps,n),need=(h: number)=>Math.ceil(Math.pow(1.96*.5/(h*(2*p-1)),2));
  return {eps,n,p,odds:Math.exp(eps),halfWidth:w,need5:need(.05),need1:need(.01),bar:barPct(w*100,25)};
}
/** The ldp explainer at slider positions (e, n in 0..100). */
export const explainLdp = (s: { e: number; n: number }): RandomizedResponse => randomizedResponse(LG(.1,5,s.e),Math.round(LG(100,1e6,s.n)));

// ---------- k-anonymity ----------

export interface KAnon {
  k: number;
  /** Chance of picking the right row if the attacker knows only these attributes and treats the k rows as equally likely: 1/k. Outside knowledge can do better, and a group that shares one diagnosis leaks it regardless. */
  uniformGuess: number;
  /** Percent text as legacy shows it: (100/k).toFixed(k>20?1:0). */
  pct: string;
  /** Dots to draw (first one highlighted): min(k, 50). */
  dots: number;
}
export const kAnon = (k: number): KAnon => ({k,uniformGuess:1/k,pct:(100/k).toFixed(k>20?1:0),dots:Math.min(k,50)});

// ---------- Cell suppression ----------

export type CellState = 'shown' | 'hidden' | 'complementary';
export interface SuppressedRow {
  name: string;
  cells: { value: number; state: CellState }[];
  total: number;
}
/** Example table used by the explainer: [row name, counts per column]. */
export const SDC_TABLE: readonly (readonly [string, readonly number[]])[] = [['Clinic A',[4,23,57]],['Clinic B',[12,9,140]]];
export const SDC_COLUMNS: readonly string[] = ['Under 40','40 to 64','65 and over'];
/**
 * Hide counts under `threshold`; when a row has exactly one hidden cell, also hide its smallest shown
 * cell (complementary suppression). Totals are the unsuppressed sums, as legacy shows them.
 */
export function suppress(table: readonly (readonly [string, readonly number[]])[] = SDC_TABLE, threshold: number): SuppressedRow[] {
  const t=threshold;
  return table.map(([nm,c])=>{const hid: (boolean|'c')[]=c.map(x=>x<t);if(hid.filter(Boolean).length===1){let j=-1;c.forEach((x,i)=>{if(!hid[i]&&(j<0||x<c[j]))j=i});if(j>=0)hid[j]='c'}
    return {name:nm,cells:c.map((value,i)=>({value,state:hid[i]==='c'?'complementary':hid[i]?'hidden':'shown'})),total:c.reduce((s,x)=>s+x,0)}});
}

// ---------- Privacy budget ----------

export interface Budget {
  total: number;
  releases: number;
  perRelease: number;
  /** 95% noise on each count at the per-release ε: ln(20)/ε. */
  noise: number;
  /** 95% noise if everything were released once: ln(20)/total. */
  noiseOnce: number;
  /** Bar width percent (scale 0..60). */
  bar: number;
}
export function budget(total: number, releases: number): Budget {
  const pe=total/releases,nz=Math.log(20)/pe;
  return {total,releases,perRelease:pe,noise:nz,noiseOnce:Math.log(20)/total,bar:barPct(nz,60)};
}
export const explainBudget = (s: { e: number; r: number }): Budget => budget(LG(.1,10,s.e),s.r);

// ---------- DP-SGD ----------

export interface DpSgd {
  eps: number;
  /** Bound on membership-inference true-positive rate (percent) at a 1% false-positive rate: min(100, e^ε). */
  tp: number;
  /** True when the bound is vacuous (tp >= 100): legacy shows '100' and the "says almost nothing" note. */
  vacuous: boolean;
  bar: number;
}
export function dpsgd(eps: number): DpSgd {
  const tp=Math.min(100,Math.exp(eps)*1);return {eps,tp,vacuous:tp>=100,bar:barPct(tp,100)};
}
export const explainDpsgd = (s: { e: number }): DpSgd => dpsgd(LG(.5,16,s.e));

// ---------- Central DP noise calculator inside the cdp card (legacy calc) ----------

/** Epsilon for the calculator slider position v in 0..40 (20 = ε 1). */
export const calcEps = (v: number): number => Math.pow(10,(v-20)/20);
/** Calculator number format (default locale grouping, as legacy). */
export const calcFmt = (x: number): string => x<10?x.toFixed(1):Math.round(x).toLocaleString();
export function dpCalc(sliderValue: number, patients: number): { eps: number; epsText: string; n: number; sd: number; rate: number } {
  const eps=calcEps(sliderValue),n=Math.max(1,+patients||1),sd=Math.SQRT2/eps;
  return {eps,epsText:eps<1?eps.toFixed(2):eps.toFixed(1),n,sd,rate:100*sd/n};
}

// ---------- Laplace privacy-level slider ----------

/** Slider position (0..100) -> epsilon, log scale from 0.05 to 10. */
export const EPS = (v: number): number => 0.05*Math.pow(200,v/100);
/** Epsilon -> slider position. */
export const VOF = (e: number): number => 100*Math.log(e/0.05)/Math.log(200);
/** Slider number format (default locale grouping, as legacy). */
export const fmt = (x: number): string => x>=100?Math.round(x).toLocaleString():x>=10?x.toFixed(1):x>=1?x.toFixed(2):x.toFixed(3);

/** Slider state: position v, sensitivity d, group size n, and whether the user moved it. */
export interface LaplaceState { v: number; d: number; n: number; moved: boolean }
/** Fresh slider state at the proposed default ε = 1 (n filled from the answers by the caller; see laplaceDefaultN). */
export const laplaceInitial = (n: number): LaplaceState => ({v:VOF(1),d:1,n,moved:false});
/** Slider ticks: [epsilon, label, isProposedDefault]. Legacy draws the default tick as '1', line break, 'proposed'. */
export const LAPLACE_TICKS: readonly (readonly [number, string, boolean])[] = [[0.05,'0.05',false],[0.1,'0.1',false],[0.5,'0.5',false],[1,'1',true],[2,'2',false],[5,'5',false],[10,'10',false]];

export interface Laplace {
  eps: number;
  /** Laplace scale b = sensitivity / ε. */
  b: number;
  /** 95% interval half-width: b·ln 20. */
  ci: number;
  /** Typical noise on a rate in percentage points for a group of n: 100·√2·b/n. */
  rate: number;
  /** Max change in odds of any output from one patient: e^ε. */
  odds: number;
}
export function laplace(eps: number, sensitivity: number, n: number): Laplace {
  const b=sensitivity/eps;return {eps,b,ci:b*Math.log(20),rate:100*Math.SQRT2*b/n,odds:Math.exp(eps)};
}
export const lapNow = (lp: Pick<LaplaceState, 'v' | 'd' | 'n'>): Laplace => laplace(EPS(lp.v),lp.d,lp.n);
/** The line appended to the copied record when the slider was moved (legacy lapText). */
export function lapText(lp: Pick<LaplaceState, 'v' | 'd' | 'n'>): string {const s=lapNow(lp);return `Privacy level chosen with the slider: ε = ${fmt(s.eps)} per release, sensitivity ${lp.d}, Laplace scale b = ${fmt(s.b)}. 95% of released values fall within ±${fmt(s.ci)} of the truth; about ±${fmt(s.rate)} percentage points on a rate for a group of ${lp.n.toLocaleString()}. Any one patient changes the odds of any output by at most ×${fmt(s.odds)}. Recorded team choice, not a recommendation.`}

/** Sanitize sensitivity and group-size inputs as legacy lapCalc does. */
export const laplaceInputs = (d: number, n: number): { d: number; n: number } => ({d:Math.max(0.001,+d||1),n:Math.max(1,Math.round(+n||1))});

export interface LaplaceCurve {
  width: number;
  height: number;
  /** Half-range of the x axis: 20·sensitivity. */
  X: number;
  /** SVG path of the density, "M… L…" with 1-decimal coordinates. */
  line: string;
  /** Shaded 95% band from x0 to x1 (SVG units). */
  x0: number;
  x1: number;
  /** Axis end labels (without sign). */
  label: string;
}
/** Laplace density curve geometry for scale b and sensitivity D (legacy lapCurve). */
export function lapCurve(b: number, D: number): LaplaceCurve {
  const W=340,H=130,X=20*D,ref=1/D,pts: [number, number][]=[];
  for(let i=0;i<=160;i++){const x=-X+2*X*i/160,y=Math.exp(-Math.abs(x)/b)/(2*b)/ref;pts.push([W*i/160,H-8-Math.min(1,y)*(H-26)])}
  const t=Math.min(X,b*Math.log(20)),x0=W/2-t/X*W/2,x1=W/2+t/X*W/2,line=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
  const lab=(v: number)=>Number.isInteger(v)?String(v):v.toFixed(1);
  return {width:W,height:H,X,line,x0,x1,label:lab(X)};
}
