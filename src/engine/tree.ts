// The decision tree: layout data, visibility by goal, result path, live path and their notes.
// Ported verbatim from legacy/index.html. Notes are returned as NotePart[]: `b: true` marks text the
// legacy page wrapped in <b>; noteHTML() rebuilds the legacy string, noteText() drops the markers.
import type { Answers, AnswerView, NotePart, QuestionId } from './types';
import { QN } from './questions';
import { RULES } from './rules';

/** [x, y, width, height, isQuestion (1) or outcome (0), text lines]. Outcome line 0 is the bold title. */
export type TreeNode = readonly [number, number, number, number, 0 | 1, readonly string[]];
/** [from, to, SVG path, label?, labelX?, labelY?, labelAnchor?] */
export type TreeEdge = readonly [string, string, string, string?, number?, number?, ('start' | 'middle' | 'end')?];

export const TN: Readonly<Record<string, TreeNode>> = {q1:[270,70,220,56,1,['Is a curator allowed to','see the raw records?']],o1:[540,70,196,56,0,['Local DP at the source','central DP excluded (C1)']],q2:[280,160,200,40,1,['What is the data for?']],q3:[24,256,166,56,1,['One organization','or several?']],os:[206,256,166,72,0,['Share records','record-level data','leaves (LW10)']],od:[388,256,166,72,0,['Build or test software','synthetic data, real','records kept out (Y1)']],oo:[570,256,166,72,0,['Care operations','identified records;','pseudonymize copies (P3)']],qp:[790,264,200,56,1,['Specially protected','records included?']],opy:[612,360,150,72,0,['Protected records','consent and segment','them (G3, G4, D4)']],qv:[790,368,200,56,1,['Does an outside','service get the data?']],ok1:[612,470,150,72,0,['In-house only','role-based access','and audit logs (G1)']],qr:[790,480,200,56,1,['Does that service','keep or reuse inputs?']],ov1:[612,592,124,72,0,['Vendor approved','BAA, no reuse,','minimum data (E2)']],ov2:[744,592,124,72,0,['Vendor excluded','send aggregates','or switch (E3)']],ov3:[876,592,124,72,0,['Needs an answer','blocked until','known (E1, E4)']],qs:[790,368,200,56,1,['Who receives','the records?']],sp1:[612,470,150,72,0,['Internal use','keyed tokens and','access (P1, P4)']],sx:[790,470,200,72,0,['De-identify first','k-anonymity (D1), DP (C7)','or synthetic data (Y2)']],qb:[790,592,200,56,1,['What is the','legal basis?']],sl1:[752,700,128,72,0,['Basis on record','LW6 to LW8 set','the release terms']],sn:[884,700,118,72,0,['Needs an answer','recipient or','legal basis (G2)']],oc:[24,376,160,72,0,['Central analysis','in a trusted','environment']],q4:[230,376,160,56,1,['May raw records','be pooled?']],oa:[440,376,160,56,0,['Needs an answer','blocks the choice (K2)']],of:[150,484,180,72,0,['Federated or MPC','statistics across sites','(F2, K1)']],ol:[360,484,180,72,0,['Federated learning','secure aggregation,','DP-SGD (F1, A1, M1)']],q5:[167,604,220,40,1,['Who sees the results?']],r1:[24,700,166,72,0,['No output noise','governance controls','only (G1)']],r2:[206,700,166,72,0,['Cell suppression','(S1); DP if results','could be combined (C4)']],r3:[388,700,166,72,0,['Central DP','with a privacy budget','(C2, C3, B1)']],r4:[570,700,166,72,0,['DP-SGD','plus a membership','inference test (M1)']]};
export const TE: readonly TreeEdge[] = [['q1','o1','M490 98H540','no',515,90,'middle'],['q1','q2','M380 126V160','yes, or care operations',386,147,'start'],['q2','q3','M380 200V222H107V256','statistics or a model',113,243,'start'],['q2','os','M380 200V222H289V256','share records',295,243,'start'],['q2','od','M380 200V222H471V256','build software',477,243,'start'],['q2','oo','M380 200V222H653V256','operations',659,243,'start'],['oo','qp','M736 292H790'],['qp','opy','M830 320V340H687V360','yes or unknown',836,336,'start'],['qp','qv','M940 320V368','no',946,348,'start'],['opy','qv','M762 396H790'],['qv','ok1','M830 424V448H687V470','none',836,444,'start'],['qv','qr','M940 424V480','approved',934,456,'end'],['qv','ov3','M990 396H1008V628H1000','unknown',1004,456,'end'],['qr','ov1','M810 536V556H674V592','no',804,552,'end'],['qr','ov2','M870 536V572H806V592','retains',876,568,'start'],['qr','ov3','M950 536V592','unknown',956,582,'start'],['od','qv','M530 328V346H776V396H790'],['os','qs','M340 328V350H776V396H790'],['qs','sp1','M830 424V448H687V470','internal',760,442,'end'],['qs','sx','M940 424V470','partner or public',934,460,'end'],['qs','sn','M990 396H1010V736H1002','unknown',1004,446,'end'],['sp1','qb','M687 542V620H790'],['sx','qb','M890 542V592'],['qb','sl1','M816 648V700','known',822,680,'start'],['qb','sn','M948 648V700','unknown',954,680,'start'],['q3','oc','M107 312V376','one',101,364,'end'],['q3','q4','M107 312V340H310V376','several',208,356,'middle'],['q4','oc','M230 404H184','allowed',207,396,'middle'],['q4','oa','M390 404H440','unknown',415,396,'middle'],['q4','of','M310 432V458H240V484','statistics',234,476,'end'],['q4','ol','M310 432V458H450V484','model',456,476,'start'],['oc','q5','M104 448V580H277V604'],['of','q5','M240 556V580H277V604'],['ol','q5','M450 556V580H277V604'],['q5','r1','M277 644V666H107V700','internal',113,687,'start'],['q5','r2','M277 644V666H289V700','named partner',295,687,'start'],['q5','r3','M277 644V666H471V700','public or ongoing',477,687,'start'],['q5','r4','M277 644V666H653V700','model shared',659,687,'start']];
/** Goal visibility: node ids and 'from>to' edge keys shown only for these goals. */
export const TG: Readonly<Record<string, readonly string[]>> = {qp:['ops'],opy:['ops'],qv:['ops','dev'],ok1:['ops','dev'],qr:['ops','dev'],ov1:['ops','dev'],ov2:['ops','dev'],ov3:['ops','dev'],qs:['share'],sp1:['share'],sx:['share'],qb:['share'],sl1:['share'],sn:['share'],'od>qv':['dev'],'opy>qv':['ops'],'os>qs':['share']};

/** SVG viewBox of the tree. */
export const TREE_VIEWBOX = '0 0 1016 856';

/** Is the tree node (or 'from>to' edge key) visible for these answers? */
export const tVis = (a: Answers, k: string): boolean => !TG[k]||TG[k].includes(a.goal as string);
/** Is the edge visible for these answers? */
export const eVis = (a: Answers, e: TreeEdge): boolean => tVis(a,e[0])&&tVis(a,e[1])&&tVis(a,e[0]+'>'+e[1]);
export const visibleNodes = (a: Answers): string[] => Object.keys(TN).filter(id=>tVis(a,id));
export const visibleEdges = (a: Answers): TreeEdge[] => TE.filter(e=>eVis(a,e));

/** The tree node a question branches, for these answers, or null when it does not branch the tree. */
export function tqOf(x: Answers, id: QuestionId): string | null {
  const a=x as AnswerView;
  const g=a.goal,an=!['ops','dev','share'].includes(g);return ({curator:g==='ops'?null:'q1',goal:'q2',orgs:an?'q3':null,pool:an?'q4':null,recip:g==='share'?'qs':an?'q5':null,rel:an?'q5':null,prot:g==='ops'?'qp':null,extp:g==='ops'||g==='dev'?'qv':null,ret:g==='ops'||g==='dev'?'qr':null,basis:g==='share'?'qb':null} as Record<string, string | null>)[id]||null;
}
/** Alias of tqOf with (id, answers) argument order. */
export const nodeForQuestion = (id: QuestionId, a: Answers): string | null => tqOf(a,id);

export interface TreePath {
  /** Node ids from the root. */
  p: string[];
  /** Question node where the path stops because its answer is unknown. */
  stop?: string;
}

/** The result path through the tree (legacy treePath). */
export function treePath(x: Answers): TreePath {
  const a=x as AnswerView;
  const p=['q1'];
  const ops=a.goal==='ops';
  if(!ops&&a.curator==='unknown')return {p,stop:'q1'};
  if(!ops&&a.curator==='no'){p.push('o1');return {p}}
  p.push('q2');
  if(a.goal==='share'){p.push('os','qs');if(a.recip===undefined)return {p,stop:'qs'};if(a.recip==='unknown'){p.push('sn');return {p}}p.push(a.recip==='internal'?'sp1':'sx','qb');if(a.basis!==undefined)p.push(a.basis==='unknown'?'sn':'sl1');return {p}}
  if(a.goal==='dev'){p.push('od','qv');if(a.extp==='none')p.push('ok1');else if(a.extp==='unknown')p.push('ov3');else if(a.extp==='approved'){p.push('qr');if(a.ret!==undefined)p.push(a.ret==='none'?'ov1':a.ret==='retains'?'ov2':'ov3')}return {p}}
  if(ops){p.push('oo','qp');if(a.prot===undefined)return {p,stop:'qp'};if(a.prot!=='no')p.push('opy');p.push('qv');
    if(a.extp==='none')p.push('ok1');else if(a.extp==='unknown')p.push('ov3');else if(a.extp==='approved'){p.push('qr');if(a.ret!==undefined)p.push(a.ret==='none'?'ov1':a.ret==='retains'?'ov2':'ov3')}
    return {p}}
  p.push('q3');
  if(a.orgs==='one')p.push('oc');
  else{p.push('q4');if(a.pool==='allowed')p.push('oc');else if(a.pool==='unknown'){p.push('oa');return {p}}else p.push(a.goal==='model'?'ol':'of')}
  p.push('q5');
  if(a.recip==='unknown')return {p,stop:'q5'};
  p.push(a.goal==='model'&&a.recip!=='internal'?'r4':a.recip==='internal'?'r1':(a.recip==='public'||a.rel==='ongoing')?'r3':'r2');
  return {p};
}

/** 'from>to' keys of consecutive nodes on a path (legacy pathKeys). */
export const pathKeys = (p: readonly string[]): string[] => p.slice(1).map((x,i)=>p[i]+'>'+x);

export interface LivePath extends TreePath {
  /** Edge keys that depend on a later answer (drawn dashed). */
  dash: string[];
  /** Question nodes waiting for an answer. */
  wait: string[];
}

/** The live path drawn beside each question (legacy livePath). Sets are returned as arrays in insertion order. */
export function livePath(x: Answers): LivePath {
  const a=x as AnswerView;
  const p=['q1'],dash=new Set<string>(),wait=new Set<string>();let open=false;
  const go=(to: string)=>{if(open)dash.add(p.at(-1)+'>'+to);p.push(to)},done=()=>({p,dash:[...dash],wait:[...wait]});
  const ops=a.goal==='ops';
  if(!ops&&a.curator==='unknown')return {p,dash:[...dash],wait:[...wait],stop:'q1'};
  if(!ops&&a.curator==='no'){go('o1');return done()}
  if(!ops&&a.curator===undefined){wait.add('q1');open=true}
  go('q2');
  if(a.goal===undefined){wait.add('q2');return done()}
  if(a.goal==='share'){go('os');go('qs');if(a.recip===undefined){wait.add('qs');return done()}if(a.recip==='unknown'){go('sn');return done()}go(a.recip==='internal'?'sp1':'sx');go('qb');if(a.basis===undefined){wait.add('qb');return done()}go(a.basis==='unknown'?'sn':'sl1');return done()}
  if(a.goal==='dev'){go('od');go('qv');if(a.extp===undefined){wait.add('qv');return done()}if(a.extp==='none')go('ok1');else if(a.extp==='unknown')go('ov3');else{go('qr');if(a.ret===undefined){wait.add('qr');return done()}go(a.ret==='none'?'ov1':a.ret==='retains'?'ov2':'ov3')}return done()}
  if(ops){go('oo');go('qp');if(a.prot===undefined){wait.add('qp');return done()}if(a.prot!=='no')go('opy');go('qv');
    if(a.extp===undefined){wait.add('qv');return done()}
    if(a.extp==='none')go('ok1');else if(a.extp==='unknown')go('ov3');else{go('qr');if(a.ret===undefined){wait.add('qr');return done()}go(a.ret==='none'?'ov1':a.ret==='retains'?'ov2':'ov3')}
    return done()}
  go('q3');
  if(a.orgs===undefined){wait.add('q3');return done()}
  if(a.orgs==='one')go('oc');
  else{go('q4');if(a.pool===undefined){wait.add('q4');return done()}
    if(a.pool==='allowed')go('oc');else if(a.pool==='unknown'){go('oa');return done()}else go(a.goal==='model'?'ol':'of')}
  go('q5');
  if(a.recip===undefined){wait.add('q5');return done()}
  if(a.recip==='unknown')return {p,dash:[...dash],wait:[...wait],stop:'q5'};
  const needRel=!(a.goal==='model'&&a.recip!=='internal')&&a.recip==='partner';
  if(needRel&&a.rel===undefined){wait.add('q5');return done()}
  go(a.goal==='model'&&a.recip!=='internal'?'r4':a.recip==='internal'?'r1':(a.recip==='public'||a.rel==='ongoing')?'r3':'r2');
  return done();
}

const nodeTitle = (id: string): string => TN[id][4]?TN[id][5].join(' '):TN[id][5][0];

/** Note under the result tree (legacy treeNote). */
export function treeNote(x: Answers): NotePart[] {
  const a=x as AnswerView;
  const {p,stop}=treePath(x),bits: string[]=[];
  for(let i=1;i<p.length;i++){const e=TE.find(x=>x[0]===p.at(i-1)&&x[1]===p.at(i));if(e&&e[3])bits.push(e[3])}
  if(bits[0]&&bits[0].startsWith('yes, or')){if(a.goal==='ops')bits.shift();else bits[0]='yes'}
  if(p.includes('of')||p.includes('ol'))bits.splice(bits.indexOf(p.includes('of')?'statistics':'model'),0,'prohibited');
  const end=nodeTitle(p.at(-1)!);
  return stop?[{t:`Your answers follow: ${bits.join(' → ')||'start'}. The path stops at “${TN[stop][5].join(' ')}”: answer it to continue.`}]:[{t:`Your answers follow: ${bits.join(' → ')}, ending at `},{t:end,b:true},{t:'. The full recommendation adds the technologies from every other rule that fires.'}];
}

const WAITQ: Readonly<Record<string, QuestionId>> = {q1:'curator',q2:'goal',q3:'orgs',q4:'pool',q5:'recip',qp:'prot',qv:'extp',qr:'ret',qs:'recip',qb:'basis'};

/** Note under the live tree (legacy liveNote). */
export function liveNote(x: Answers, L: LivePath = livePath(x)): NotePart[] {
  const a=x as AnswerView;
  if(L.stop)return [{t:`The path stops at “${TN[L.stop][5].join(' ')}” because that answer is unknown.`}];
  const end=L.p.at(-1)!,w=L.wait.map(n=>{const id: QuestionId=n==='q5'&&a.recip!==undefined?'rel':WAITQ[n];return QN[id]}).sort((x,y)=>x-y).map(n=>`Q${n}`);const nm=nodeTitle;
  if(!w.length&&!TN[end][4])return /^Needs an answer/.test(TN[end][5][0])?[{t:'The path ends at '},{t:'Needs an answer',b:true},{t:`: ${TN[end][5].slice(1).join(' ')}. Settle it before relying on the result.`}]:[{t:'The path ends at '},{t:TN[end][5][0],b:true},{t:'. Your other answers still add the legal, vendor, consent and output rules to the result.'}];
  return L.p.length>1?[{t:'So far the path reaches '},{t:nm(end),b:true},{t:`${/\?$/.test(nm(end))?'':'.'} Still waiting on ${w.join(' and ')}.`}]:[{t:`Still waiting on ${w.join(' and ')}.`}];
}

/** Rebuild the legacy HTML string of a note (`<b>` around bold parts). */
export const noteHTML = (parts: readonly NotePart[]): string => parts.map(x=>x.b?`<b>${x.t}</b>`:x.t).join('');
/** Plain text of a note. */
export const noteText = (parts: readonly NotePart[]): string => parts.map(x=>x.t).join('');

/** How a question relates to the tree, shown above the live tree (legacy treePanel `what`). */
export function treeRole(x: Answers, qid: QuestionId, L: LivePath = livePath(x)): { kind: 'ops-skip' | 'past' | 'branch' | 'none'; node: string | null; feeds: string[]; text: string } {
  const a=x as AnswerView;
  const rs=RULES.filter(r=>r.keys.includes(qid)).map(r=>r.id),node=tqOf(x,qid);
  const feeds=`It feeds rule${rs.length>1?'s':''} ${rs.length?rs.slice(0,8).join(', ')+(rs.length>8?` and ${rs.length-8} more`:''):'none directly'}.`,endL=L.p.at(-1)!,past=!!node&&!L.p.includes(node)&&!TN[endL][4]&&!L.wait.length;
  if(qid==='curator'&&a.goal==='ops')return {kind:'ops-skip',node,feeds:rs,text:`Care operations skip this branch: clinicians must see identified records. ${feeds}`};
  if(past)return {kind:'past',node,feeds:rs,text:`Your path already ended at “${TN[endL][5][0]}”, so this question no longer moves the tree. ${feeds}`};
  if(node)return {kind:'branch',node,feeds:rs,text:'This question is a branch point in the tree (pulsing box).'};
  return {kind:'none',node,feeds:rs,text:`This question does not branch the tree. ${feeds}`};
}

/** Fixed text drawn on the tree besides nodes and edge labels (legacy treeSVG). */
export const TREE_TEXT = {
  /** Shown only while the goal is not share, dev or ops (see showPendingBranches). */
  pendingBranches: [{x:812,y:440,t:'Sharing, software and care operations'},{x:812,y:458,t:'each continue here once chosen'}],
  footer: [{x:380,y:806,t:'Every path also gets the governance baseline (G1) and legal pathway review (G2 to G4, LW1 to LW12);'},{x:380,y:824,t:'a vendor adds E1 to E4'}],
  /** Label on the q4 -> of/ol branch; highlighted when either edge is on the path. */
  prohibited: {x:316,y:449,t:'prohibited'},
} as const;
export const showPendingBranches = (a: Answers): boolean => !['ops','dev','share'].includes(a.goal as string);
/** Whether the 'prohibited' label is on the highlighted path. */
export const prohibitedOnPath = (p: readonly string[]): boolean => { const k=pathKeys(p); return k.includes('q4>of')||k.includes('q4>ol'); };
