// Loads the whole legacy page script (engine and UI) in a node:vm sandbox with a stub DOM, and exposes
// its internals, including the block-scoped UI state (a, cast, preset, lastAns, lp, ...) through setters.
// The script is one block `{ ... }`; the hook is spliced in just before the closing brace so it can
// see block-scoped declarations, the same trick legacy/test/*.mjs use at the /*UI*/ marker.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Legacy = Record<string, any> & { elements: Record<string, any> };

const HOOK = `
globalThis.__L={
  Q,RULES,TECH,PRESETS,CASE_STEPS,CONF,STL,TN,TE,TG,XS,XC,XOUT,LG,f2,RRW,PTS,EPS,VOF,fmt,lapCurve,lapText,calc,
  set(x,c){a=x;cast=c===undefined?-1:c;preset=presetOf(a);lastAns=null;tallyPrev=null;litPrev=new Set();prev=null;last=null;view='intro';editing=false;hist=[]},
  setLast(id){lastAns=id;tallyPrev=null},
  setLp(o){lp=o},
  setQi(id){qi=id},
  evalWith,dpOn,guide,params,
  archName:()=>archName(),candidates:R=>candidates(R),questions:R=>questions(R),conflicts:()=>conflicts(),
  treePath:()=>treePath(),treeNote:()=>treeNote(),livePath:()=>livePath(),liveNote:L=>liveNote(L),tqOf:id=>tqOf(id),tVis:k=>tVis(k),eVis:e=>eVis(e),
  ledgerHTML:()=>ledgerHTML(),earlierHTML:()=>earlierHTML(),treePanel:q=>treePanel(q),askHTML:()=>askHTML(),
  recordData:()=>recordData(evaluate()),recordText:()=>recordText(recordData(evaluate())),
  hubName:()=>hubName(),holders:()=>holders(),mapHTML:()=>mapHTML(evaluate(),[]),
  visQs:()=>visQs(),firstOpen:()=>firstOpen(),presetOf,
  showResult(){view='result';prev=null;last=null;render()},
  whatIf:(id,v)=>whatIf(id,v),
  calcDefault:()=>calcHTML(),
};
`;

export function loadLegacy(): Legacy {
  const page = readFileSync(new URL('../legacy/index.html', import.meta.url), 'utf8');
  const script = page.slice(page.indexOf('<script>') + 8, page.lastIndexOf('</script>'));
  const close = script.lastIndexOf('}');
  const elements: Record<string, any> = { app: {}, srcs: {} };
  const document = {
    addEventListener() {},
    getElementById: (id: string) => elements[id] ?? null,
    querySelector: () => null,
    querySelectorAll: () => [],
    documentElement: { dataset: {} },
    hidden: true,
  };
  const ctx: Record<string, any> = {
    document,
    localStorage: { getItem: () => null, setItem() {} },
    window: { scrollTo() {} },
    navigator: {},
    matchMedia: () => ({ matches: true }),
  };
  vm.runInNewContext(script.slice(0, close) + HOOK + script.slice(close), ctx);
  const L = ctx.__L as Legacy;
  L.elements = elements;
  return L;
}
