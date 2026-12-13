// Parity: the TypeScript engine must reproduce the legacy page exactly.
// Legacy is loaded whole (engine + UI) through node:vm with a stub DOM (tests/legacy.ts). Where legacy
// returns HTML around data, the port's data is rendered back into the same template here and the
// strings are compared, so copy, numbers and order are all checked.
import { describe, expect, test } from 'vitest';
import { loadLegacy } from './legacy';
import * as E from '../src/engine';
import type { Answers, QuestionId, TechId } from '../src/engine';

const L = loadLegacy();

// ---------- seeded answer sets ----------
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R0 = rng(20261212);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(R0() * xs.length)];
const GOALS = E.QUESTIONS[0].o.map(o => o[0]);
const N_RANDOM = 2400;

function randomAnswers(i: number): Answers {
  // Thirds: complete sets, sets with ~15% gaps, sets with ~50% gaps. Goal cycles so every goal is covered.
  const skip = i % 3 === 0 ? 0 : i % 3 === 1 ? 0.15 : 0.5;
  const a: Answers = {};
  for (const q of E.QUESTIONS) {
    if (q.id === 'goal') { if (i % 11 !== 10) a.goal = GOALS[i % GOALS.length]; continue; }
    if (R0() < skip) continue;
    a[q.id] = pick(q.o)[0];
  }
  // Bias toward the branches with most logic: multi-org and unknown-heavy cases.
  if (i % 7 === 0 && a.orgs) a.orgs = 'multi';
  return a;
}
const CASES: { name: string; a: Answers; cast: number }[] = [
  ...E.PRESETS.map((p, i) => ({ name: `preset ${i}: ${p[0]}`, a: { ...p[2] }, cast: i })),
  ...Array.from({ length: N_RANDOM }, (_, i) => {
    const a = randomAnswers(i);
    const c = R0();
    return { name: `random ${i}`, a, cast: c < 0.6 ? -1 : c < 0.8 ? E.presetOf(a) : Math.floor(R0() * 6) };
  }),
  { name: 'empty', a: {}, cast: -1 },
];

// Option coverage: every option of every question appears at least once.
test('random sets cover every option (including unknown) and every goal', () => {
  for (const q of E.QUESTIONS) for (const [v] of q.o) expect(CASES.some(c => c.a[q.id] === v), `${q.id}=${v}`).toBe(true);
  expect(CASES.length).toBeGreaterThanOrEqual(2000);
});

// ---------- intentional text divergences ----------
// The port corrects six technically wrong statements that legacy (frozen) still carries; see
// docs/superpowers/plans/2026-12-13-content-fixes.md. Only the values listed here are exempt: before a port
// result is compared, each listed port string is swapped back to the legacy string it replaced. Any other
// difference, and any change of logic, still fails. The last test in this file checks every entry is live.
interface Divergence { what: string; reason: string; legacy: string; port: string[] }
const M = 'matching used keyed tokens that different holders cannot compare';
const paramCell = (section: string, param: string, col: number): { legacy: string[]; port: string[] } => {
  const seen = { L: new Set<string>(), E: new Set<string>() };
  let skipped = 0;
  for (const { a } of CASES) {
    for (const side of ['L', 'E'] as const) {
      try {
        const rows: string[][] = side === 'L' ? L.params({ ...a }, L.evalWith({ ...a })) : E.params(a, E.evalWith(a));
        for (const r of rows) if (r[0] === section && r[1] === param) seen[side].add(r[col]);
      } catch { skipped++; }
    }
  }
  // Incomplete answer sets may throw in both engines; they must stay a minority or the cell sample is meaningless.
  if (skipped >= CASES.length) throw new Error(`params ${section} / ${param}: ${skipped} of ${2 * CASES.length} evaluations threw`);
  return { legacy: [...seen.L], port: [...seen.E].filter(x => !seen.L.has(x)) };
};
const rule = (id: string, field: 'if' | 'then', reason: string): Divergence => ({ what: `rule ${id}.${field}`, reason, legacy: L.RULES.find((r: E.Rule) => r.id === id)[field], port: [E.ruleById(id)![field]] });
const card = (id: TechId, line: number, reason: string): Divergence => ({ what: `tech card ${id} line ${line + 1}`, reason, legacy: L.guide(id, { ...E.CASE })[line], port: [E.guide(id, E.CASE)[line]] });
const param = (section: string, p: string, col: number, reason: string): Divergence => {
  const c = paramCell(section, p, col);
  if (c.legacy.length !== 1) throw new Error(`params ${section} / ${p} col ${col}: expected one legacy value, got ${c.legacy.length}`);
  return { what: `params ${section} / ${p} col ${col}`, reason, legacy: c.legacy[0], port: c.port };
};
const techField = (id: string, what: string, get: (t: E.Tech) => string, reason: string): Divergence => ({ what: `tech ${id} ${what}`, reason, legacy: get(L.TECH.find((t: E.Tech) => t.id === id)), port: [get(E.TECH.find(t => t.id === id)!)] });
const conflictWhy = (id: string, reason: string): Divergence => ({ what: `conflict ${id} why`, reason, legacy: L.CONF.find((c: E.Conflict) => c.id === id).why(), port: [E.CONF.find(c => c.id === id)!.why()] });
const step = (key: string, reason: string): Divergence => ({ what: `CASE_STEPS.${key}`, reason, legacy: L.CASE_STEPS[key][0], port: [E.CASE_STEPS[key][0]] });
const INTENTIONAL_DIVERGENCES: Divergence[] = [
  rule('X1', 'then', `${M}; recommend PSI and say what keyed-hash linkage needs`),
  rule('P4', 'then', 'tokens made with different keys do not match; matching goes through PSI'),
  rule('S1', 'then', 'suppressing on true counts after DP noise reveals them; use the noisy count'),
  rule('C1', 'then', 'with no curator, noise can also be added inside a secure computation; local DP is not the only option'),
  rule('L1', 'then', 'name the alternative (noise inside a secure computation) and its precondition'),
  card('pseudo', 2, 'tokens made with different keys do not match'),
  card('psi', 0, 'no Bloom-filter recommendation; they have published re-identification attacks'),
  card('sdc', 1, 'with DP noise, cells are withheld on the noisy count; complementary suppression applies without DP'),
  card('secagg', 1, 'with two sites each can subtract its own update; more sites help only without collusion'),
  param('Pseudonymization', 'Token scheme and key custody', 2, 'key is per project and per holder; tokens are local study IDs'),
  param('Pseudonymization', 'Token scheme and key custody', 3, 'cross-holder matching goes through PSI'),
  param('De-identification', 'k (minimum group size on quasi-identifiers)', 3, 'the CMS cell-size policy binds only CMS data files; k = 11 is a team choice'),
  param('Cell suppression', 'Minimum cell size', 2, 'with DP in the plan, threshold the noisy count (the true-count text is unchanged)'),
  param('Cell suppression', 'Minimum cell size', 3, 'the CMS policy binds only CMS data files; noisy-count thresholding cannot certify the true count'),
  param('Linkage', 'Protocol', 2, 'PSI runs on normalized identifiers, not on keyed tokens'),
  param('Secure aggregation', 'Threshold', 3, 'three sites is a minimum, not a guarantee'),
  techField('sdc', 'g', t => t.g, 'a published cell may still be a small true count under DP; say "small count"'),
  techField('pseudo', 'acc', t => t.acc[1], 'tokens join within one holder only; across holders needs PSI'),
  conflictWhy('T1', 'secure computation can add the noise too, so precision is not only a function of population size'),
  step('match', `${M}`),
  step('rel', 'no suppression check on true counts after DP noise'),
];
const jsonInner = (x: string) => JSON.stringify(x).slice(1, -1);
const SWAPS = INTENTIONAL_DIVERGENCES.flatMap(d => d.port.map(p => [jsonInner(p), jsonInner(d.legacy)] as const)).sort((x, y) => y[0].length - x[0].length);
/** Swap each listed port string back to its legacy string inside a JSON text. */
const unfix = (json: string) => SWAPS.reduce((s, [p, l]) => s.split(p).join(l), json);

// ---------- comparison helpers ----------
const plain = (x: unknown) => JSON.parse(JSON.stringify(x ?? null));
type Outcome = { ok: true; v: unknown } | { ok: false; err: string };
const run = (f: () => unknown): Outcome => { try { return { ok: true, v: plain(f()) }; } catch (e) { return { ok: false, err: (e as Error).constructor.name }; } };

class Diffs {
  list: string[] = [];
  check(name: string, a: Answers, field: string, legacy: () => unknown, port: () => unknown) {
    const l = run(legacy), p = run(port);
    if (JSON.stringify(l) !== unfix(JSON.stringify(p))) {
      if (this.list.length < 10) this.list.push(`${name} ${field}\n  answers: ${JSON.stringify(a)}\n  legacy: ${JSON.stringify(l).slice(0, 900)}\n  port:   ${JSON.stringify(p).slice(0, 900)}`);
      else if (this.list.length === 10) this.list.push('... more differences omitted');
    }
  }
  assert() { expect(this.list, this.list.join('\n\n')).toEqual([]); }
}
let checks = 0;

// ---------- port -> legacy HTML renderers (templates copied from legacy) ----------
const QN = E.QN;
function confPanelHTML(cs: E.LedgerConflict[]): string {
  if (!cs.length) return '';
  return `<section class="confs panel" aria-label="Conflicts between answers"><p class="ck2">${cs.length} conflict${cs.length > 1 ? 's' : ''} between your answers</p>${cs.map(c => `<div class="cf${c.fresh ? ' fresh' : ''}"><p class="cft"><span class="rid">${c.id}</span>${c.t}</p><p class="cfw">${c.why}</p><p class="cfk">${c.keep}</p><div class="cfb">${c.rv.map(k => `<button type="button" data-edit="${k}">Revisit Q${QN[k]}</button>`).join('')}</div></div>`).join('')}</section>`;
}
function ledgerToHTML(l: E.Ledger): string {
  const T = l.tally, nc = T.conflicts;
  const tl = `<div class="tally"><span><b>${T.n}</b>rules apply</span>${nc ? `<span class="tc"><b>${nc}</b>conflict${nc > 1 ? 's' : ''}</span>` : ''}<span class="ta"><b>${T.ask}</b>open question${T.ask === 1 ? '' : 's'}</span><span class="te"><b>${T.ex}</b>excluded</span></div>`;
  const cf = confPanelHTML(l.conflicts);
  if (!l.last) return tl + cf + `<section class="just empty"><p class="jk">As you answer</p><p class="jnone" style="margin:0">Each answer appears here with the rules it brings in. The rules come from the team's written rulebook; nothing is generated.</p></section>`;
  const x = l.last, chips = (rs: E.Rule[]) => rs.map(r => `<span class="rid">${r.id}</span>`).join(' ');
  if (x.added.length && x.otherwise.length) throw new Error('ledger contract: otherwise must be empty when added is not');
  return tl + cf + `<section class="just"><p class="jk">Your last answer added</p><p class="jq"><span class="qnum">Q${x.n}</span> ${x.q} <b>${x.answer}</b></p>
${x.added.length ? `<ul class="jr">${x.added.map((r, i) => `<li style="--i:${i}"><span class="rid">${r.id}</span><span class="st s-${r.st}">${E.statusLabel(r.st)}</span><span class="rt" title="${r.then.replace(/"/g, '&quot;')}">${r.then}</span></li>`).join('')}</ul>` : `<p class="jnone" style="margin-top:0">No new rule from this answer${x.otherwise.length ? `. A different answer would bring in ${chips(x.otherwise)}` : ''}. It is still recorded in the decision record.</p>`}
${x.kept.length ? `<p class="jnone">Keeps in place: ${chips(x.kept)}</p>` : ''}${x.off.length ? `<p class="jnone">Turns off: ${chips(x.off)}</p>` : ''}
${x.archChanged ? `<p class="jarch">Architecture now: <b>${x.architecture}</b></p>` : ''}<p class="jwhy"><b>Why it is asked:</b> ${x.why}</p></section>`;
}
function earlierToHTML(xs: E.EarlierAnswer[]): string {
  if (!xs.length) return '';
  return `<details class="earlier"><summary>Earlier answers and the rules they added (${xs.length})</summary><ul>${xs.map(x => `<li><span class="eq"><span class="qnum">Q${x.n}</span> ${x.q}</span><span class="ea">${x.answer}</span>${x.rules.length ? x.rules.map(r => `<span class="rid">${r}</span>`).join('') : '<span class="nr">no rule on its own</span>'}</li>`).join('')}</ul></details>`;
}
const between = (s: string, start: string, end: string): string | null => {
  const i = s.indexOf(start); if (i < 0) return null; const j = s.indexOf(end, i + start.length); return s.slice(i + start.length, j);
};

// ---------- the main sweep ----------
describe(`legacy vs port on ${CASES.length} answer sets`, () => {
  const D = new Diffs();
  const TECHS = E.TECH.map(t => t.id);

  test('engine, tree, ledger, record, map', () => {
    CASES.forEach(({ name, a, cast }, idx) => {
      L.set({ ...a }, cast);
      const c = (f: string, l: () => unknown, p: () => unknown) => { checks++; D.check(name, a, f, l, p); };
      const lr = L.evalWith({ ...a }), pr = E.evalWith(a);

      c('fired', () => (L.RULES as { id: string; test: (x: Answers) => boolean }[]).filter(r => r.test({ ...a })).map(r => r.id), () => E.firedRules(a).map(r => r.id));
      c('tech', () => TECHS.map(t => [t, lr[t].st, lr[t].rs.map((r: E.Rule) => r.id)]), () => TECHS.map(t => [t, pr[t].st, pr[t].rs.map(r => r.id)]));
      c('arch', () => L.archName(), () => E.archName(a));
      c('candidates', () => L.candidates(lr), () => E.candidates(a, pr));
      c('openQuestions', () => L.questions(lr), () => E.openQuestions(a, pr));
      c('conflicts', () => L.conflicts().map((x: E.Conflict) => [x.id, x.t, x.why(), x.keep, x.rv]), () => E.conflicts(a).map(x => [x.id, x.t, x.why(), x.keep, x.rv]));
      c('evaluate', () => { let cs = null; try { cs = L.candidates(lr); } catch { /* legacy throws on some partial sets */ } return [L.conflicts().map((x: E.Conflict) => x.why()), cs, L.archName()]; }, () => { const r = E.evaluate(a); return [r.conflicts.map(x => x.why), r.candidates, r.architecture]; });
      c('params', () => L.params({ ...a }, lr), () => E.params(a, pr));
      c('guide', () => TECHS.map(t => L.guide(t, { ...a })), () => TECHS.map(t => E.guide(t as TechId, a)));
      c('dpOn', () => L.dpOn({ ...a }), () => E.dpOn(a));
      c('visibleQuestions', () => L.visQs().map((q: E.Question) => q.id), () => E.visibleQuestions(a).map(q => q.id));
      c('firstOpen', () => L.firstOpen()?.id, () => E.firstOpen(a)?.id);
      c('presetOf', () => L.presetOf({ ...a }), () => E.presetOf(a));

      // Tree
      c('treePath', () => L.treePath(), () => E.treePath(a));
      c('treeNote', () => L.treeNote(), () => E.noteHTML(E.treeNote(a)));
      const LL = L.livePath();
      c('livePath', () => ({ p: LL.p, dash: [...LL.dash], wait: [...LL.wait], stop: LL.stop }), () => { const x = E.livePath(a); return { p: x.p, dash: x.dash, wait: x.wait, stop: x.stop }; });
      c('liveNote', () => L.liveNote(LL), () => E.noteHTML(E.liveNote(a)));
      c('tqOf', () => E.QUESTIONS.map(q => L.tqOf(q.id)), () => E.QUESTIONS.map(q => E.tqOf(a, q.id)));
      c('visibleNodes', () => Object.keys(L.TN).filter(k => L.tVis(k)), () => E.visibleNodes(a));
      c('visibleEdges', () => L.TE.filter((e: E.TreeEdge) => L.eVis(e)).map((e: E.TreeEdge) => e[0] + '>' + e[1]), () => E.visibleEdges(a).map(e => e[0] + '>' + e[1]));

      // Ledger for a random last-answered question (sometimes unanswered or none)
      const qs = E.QUESTIONS.map(q => q.id);
      const last: QuestionId | null = idx % 13 === 0 ? null : qs[idx % qs.length];
      L.setLast(last);
      c('ledger', () => L.ledgerHTML(), () => ledgerToHTML(E.ledger(a, last)));
      c('earlier', () => L.earlierHTML(), () => earlierToHTML(E.earlierAnswers(a, last)));

      // Ask view: question position and tree role for the shown question
      const vq = E.visibleQuestions(a), q = vq[idx % vq.length];
      L.setQi(q.id);
      c('askPosition', () => { const h = L.askHTML(); return [h.match(/Part (\d) of 5: ([^<]*)<\/span><span>Question (\d+) of (\d+)</)!.slice(1), h.match(/aria-valuemax="(\d+)" aria-valuenow="(\d+)"/)!.slice(1)]; },
        () => { const p = E.questionPosition(a, q.id); return [[String(p.part), p.partName, String(p.index), String(p.total)], [String(p.visible), String(p.done)]]; });
      c('treeRole', () => between(L.treePanel(q), '<div class="lthd"><b>Your path through the decision tree</b><span>', '</span></div>'), () => E.treeRole(a, q.id).text);

      // Record (throws for incomplete sets in both)
      c('recordText', () => L.recordText(), () => E.recordText(E.recordData(a, cast)));
      c('copyText', () => L.recordText(), () => E.copyText(a, cast));

      // Map pieces (result view needs a complete set)
      c('hubName', () => L.hubName(), () => E.hubName(a, cast));
      c('holders', () => L.holders(), () => E.holders(a, cast));
      if (!E.firstOpen(a)) {
        c('journey', () => between(L.mapHTML(), '<ol class="journey">', '</ol>'),
          () => E.journey(a, pr, cast).steps.map(s => `<li class="jstep"><span class="xn">${s.n}</span><div><b>${s.title}</b><p>${s.text}</p>${s.ids.map(i => `<span class="rid">${i}</span>`).join('')}</div></li>`).join(''));
        c('mapLead', () => { const h = L.mapHTML(), w = h.includes('<p class="why">') ? between(h, '<p class="why">', '</p>')! : ''; return [between(h, '<p class="question">', '</p>'), w.startsWith('<b>You have changed') ? '' : w, h.includes('<b>You have changed the example’s answers</b>'), between(h, '<div class="role">Receives results</div><div class="pn">', '</div>')]; },
          () => { const m = E.mapLead(a, cast); return [m.lead, m.why, m.edited, `<b>${m.recipient[0]}</b>${m.recipient[1] ? `<small>${m.recipient[1]}</small>` : ''}`]; });
        c('calcDefaultN', () => between(L.calcDefault(), 'id="dpN" value="', '"'), () => String(E.calcDefaultN(a)));
      }
    });
    D.assert();
  });

  test('"What changed" after a what-if on complete sets', () => {
    let n = 0;
    CASES.forEach(({ name, a, cast }, idx) => {
      if (E.firstOpen(a) || n >= 400) return;
      const vq = E.visibleQuestions(a), q = vq[idx % vq.length], v = q.o[(q.o.findIndex(o => o[0] === a[q.id]) + 1) % q.o.length][0];
      const b = { ...a, [q.id]: v };
      if (E.firstOpen(b)) return;
      n++;
      L.set({ ...a }, cast); L.showResult(); L.whatIf(q.id, v);
      D.check(name, a, `whatIf ${q.id}=${v}`, () => {
        const h = L.elements.app.innerHTML as string;
        return between(h, `<div class="mchg" aria-live="polite"><b>What changed</b> after “${q.q}” set to “${E.lab(q.id, v)}”:<ul>`, '</ul>');
      }, () => { const ch = E.diffSnapshots(E.snapshot(a), E.snapshot(b)); return (ch.length ? ch.map(E.changeHTML) : ['No recommendation moved.']).map(x => `<li>${x}</li>`).join(''); });
      checks++;
    });
    expect(n).toBeGreaterThan(100);
    D.assert();
  });
});

describe('static data matches legacy', () => {
  test('questions, rules (with computed keys), tech, presets, conflicts, tree', () => {
    const strip = (x: unknown) => JSON.parse(JSON.stringify(x));
    expect(strip(E.QUESTIONS.map(({ whenKeys: _w, ...q }) => q))).toEqual(strip(L.Q));
    expect(E.QUESTIONS.map(q => !!q.when)).toEqual(L.Q.map((q: E.Question) => !!q.when));
    expect(JSON.parse(unfix(JSON.stringify(E.RULES)))).toEqual(strip(L.RULES));
    expect(E.RULES.map(r => r.keys)).toEqual(L.RULES.map((r: E.Rule) => [...r.keys]));
    expect(JSON.parse(unfix(JSON.stringify(E.TECH)))).toEqual(strip(L.TECH));
    expect(strip(E.PRESETS)).toEqual(strip(L.PRESETS));
    expect(strip(E.CONF)).toEqual(strip(L.CONF));
    expect(strip(E.TN)).toEqual(strip(L.TN));
    expect(strip(E.TE)).toEqual(strip(L.TE));
    expect(strip(E.TG)).toEqual(strip(L.TG));
    expect(E.STL).toEqual(strip(L.STL));
    // whenKeys hard-codes what legacy askHTML parsed out of when.toString()
    for (const q of L.Q) expect([...(E.QUESTIONS.find(x => x.id === q.id)!.whenKeys || [])]).toEqual(q.when ? (q.when.toString().match(/a\.(\w+)/g) || []).map((m: string) => m.slice(2)) : []);
  });
});

describe('explainers match legacy', () => {
  const bar = (pct: number, cls?: string) => `<span class="xbar"><i class="${cls || ''}" style="width:${pct.toFixed(1)}%"></i></span>`;
  const R: Record<string, (s: Record<string, number>) => string> = {
    ldp: s => { const r = E.explainLdp({ e: s.e, n: s.n }); return `<p>Each person reports their true answer with probability <b>${(r.p * 100).toFixed(0)}%</b> and the opposite otherwise, so no single answer proves anything: any one answer is at most <b>${E.f2(r.odds)} to 1</b> likely to be true.</p>
<p>With ${r.n.toLocaleString('en-US')} people, a yes/no rate is accurate to about <b>±${E.PTS(r.halfWidth)} points</b> (95%). ${bar(r.bar)}</p><p>People needed for ±5 points: <b>${r.need5.toLocaleString('en-US')}</b>. For ±1 point: <b>${r.need1.toLocaleString('en-US')}</b>.</p>`; },
    deid: s => { const k = E.kAnon(s.k); return `<p>Every released row matches at least <b>${k.k}</b> people on the quasi-identifiers. Someone who knows a target’s details narrows them to ${k.k} rows, so the chance of picking the right row is at most <b>1 in ${k.k} (${k.pct}%)</b>.</p><p class="dots">${Array.from({ length: k.dots }, (_, i) => `<i${i === 0 ? ' class="on"' : ''}></i>`).join('')}</p><p class="note">It does not protect a rare diagnosis inside the group (l-diversity, D4). Proposed default: k = 5 under an agreement, 11 for anything public.</p>`; },
    sdc: s => `<table class="xt"><thead><tr><th></th>${E.SDC_COLUMNS.map(x => `<th>${x}</th>`).join('')}<th>Total</th></tr></thead><tbody>${E.suppress(E.SDC_TABLE, s.t).map(r => `<tr><th>${r.name}</th>${r.cells.map(c => `<td class="${c.state === 'complementary' ? 'cs2' : c.state === 'hidden' ? 'sp' : ''}">${c.state !== 'shown' ? 'hidden' : c.value}</td>`).join('')}<td>${r.total}</td></tr>`).join('')}</tbody></table>
<p class="note">Counts under ${s.t} are hidden. When a row has only one hidden cell, a second cell is hidden too (amber), otherwise the total would give it away. Proposed default: show 11 or more, per the CMS policy.</p>`,
    budget: s => { const b = E.explainBudget({ e: s.e, r: s.r }); return `<p>A total budget of ε = <b>${E.f2(b.total)}</b> split over ${b.releases} release${b.releases > 1 ? 's' : ''} gives each release ε = <b>${E.f2(b.perRelease)}</b>. Each count then carries about <b>±${E.f2(b.noise)}</b> of noise (95%), against ±${E.f2(b.noiseOnce)} if everything were released once. ${bar(b.bar)}</p><p class="note">A patient’s privacy loss adds up across every release they appear in, so the total is fixed before the first release and never reset automatically (B1, B2).</p>`; },
    dpsgd: s => { const d = E.explainDpsgd({ e: s.e }); return `<p>At ε = <b>${E.f2(d.eps)}</b> (δ tiny), any membership-inference attack is bounded: its true-positive rate is at most e<sup>ε</sup> times its false-positive rate. At a 1% false-positive rate it can identify at most <b>${d.vacuous ? '100' : E.f2(d.tp)}%</b> of the patients the model was trained on. ${bar(d.bar, d.vacuous ? 'bad' : '')}</p><p class="note">${d.vacuous ? 'At this ε the formal bound says almost nothing, which is why the team also requires an empirical membership test (AUC at most 0.55, M1).' : 'Proposed default: ε up to 8 with a membership test (AUC at most 0.55, M1) as the practical check.'}</p>`; },
  };

  test('every slider position of every explainer, plus slider labels', () => {
    expect(JSON.parse(JSON.stringify(E.XS_DEFAULTS))).toEqual(JSON.parse(JSON.stringify(L.XS)));
    for (const id of Object.keys(R)) {
      const defs = E.XC[id as E.ExplainerId], ldefs = L.XC[id];
      expect(defs.map(d => [d.key, d.label, d.min, d.max])).toEqual(ldefs.map((d: unknown[]) => d.slice(0, 4)));
      const keys = defs.map(d => d.key);
      // Sweep each slider across its range with the others at a few positions.
      const grid = (k: number): number[][] => k === keys.length ? [[]] : grid(k + 1).flatMap(rest => {
        const d = defs[k], vs = [] as number[];
        for (let v = d.min; v <= d.max; v++) vs.push(v);
        return (k === 0 ? vs : [d.min, Math.round((d.min + d.max) / 2), d.max, ...vs.filter((_, i) => i % 7 === 3)]).map(v => [v, ...rest]);
      });
      for (const vals of grid(0)) {
        const s: Record<string, number> = {};
        keys.forEach((k, i) => { s[k] = vals[i]; L.XS[id][k] = vals[i]; });
        expect(R[id](s), `${id} ${JSON.stringify(s)}`).toBe(L.XOUT[id]());
        defs.forEach((d, i) => expect(d.format(vals[i])).toBe(String(ldefs[i][4](vals[i]))));
      }
    }
  });

  test('Laplace slider text and curve, the cdp calculator, scale helpers', () => {
    for (let v = 0; v <= 100; v += 0.5) {
      expect(E.EPS(v)).toBe(L.EPS(v));
      for (const d of [0.001, 0.5, 1, 3, 1000]) for (const n of [1, 30, 200, 2000, 123456]) {
        const lp = { v, d, n, moved: true };
        L.setLp({ ...lp });
        expect(E.lapText(lp)).toBe(L.lapText());
        const s = E.lapNow(lp), cv = E.lapCurve(s.b, d);
        const W = cv.width, H = cv.height;
        expect(`<svg viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="Laplace noise distribution: 95 percent of noise falls within plus or minus ${E.fmt(s.ci)}"><rect x="${cv.x0}" y="10" width="${cv.x1 - cv.x0}" height="${H - 18}" fill="var(--accbg)"/><path d="${cv.line}L${W} ${H - 8}L0 ${H - 8}Z" fill="var(--acc)" fill-opacity=".18"/><path d="${cv.line}" fill="none" stroke="var(--acc)" stroke-width="2"/><line x1="0" x2="${W}" y1="${H - 8}" y2="${H - 8}" stroke="var(--rule)"/><line x1="${W / 2}" x2="${W / 2}" y1="8" y2="${H - 8}" stroke="var(--ink)" stroke-dasharray="3 3"/><text x="0" y="${H + 8}" font-size="11" fill="var(--mut)">−${cv.label}</text><text x="${W / 2}" y="${H + 8}" font-size="11" text-anchor="middle" fill="var(--ink)">true value</text><text x="${W}" y="${H + 8}" font-size="11" text-anchor="end" fill="var(--mut)">+${cv.label}</text></svg>`).toBe(L.lapCurve(s.b, d));
      }
    }
    for (const e of [0.05, 0.1, 0.5, 1, 2, 5, 10]) expect(E.VOF(e)).toBe(L.VOF(e));
    for (const [e, n] of [[1, 1000], [1, 1e5], [1, 100], [0.1, 37], [5, 1e6]]) expect(E.RRW(e, n)).toBe(L.RRW(e, n));
    // cdp calculator: legacy reads #dpE/#dpN and writes #dpEo/#dpOut
    for (let v = 0; v <= 40; v++) for (const n of ['1', '30', '200', '2000', '', '0', 'abc', '12345']) {
      const el = L.elements; el.dpE = { value: String(v) }; el.dpN = { value: n }; el.dpEo = {}; el.dpOut = {};
      L.calc();
      const r = E.dpCalc(v, +n), f = E.calcFmt;
      expect(r.epsText).toBe(el.dpEo.textContent);
      expect(`Noise on a rate in that group<div class="big">about ±${f(r.rate)} percentage points</div><span class="note">Noise on a count: about ±${f(r.sd)} patients. Our calculation: the Laplace mechanism adds noise of scale sensitivity ÷ epsilon, whose standard deviation is √2 times that scale (Dwork and Roth, 2014, §3.3). One release, one standard deviation, group size taken as known. The same noise matters far more for small groups.</span>`).toBe(el.dpOut.innerHTML);
    }
  });
});

test('every intentional divergence is live: the port differs from legacy and the port text is in use', () => {
  expect(INTENTIONAL_DIVERGENCES.length).toBeGreaterThan(0);
  const used = JSON.stringify([E.RULES, E.TECH, E.CONF.map(c => c.why()), CASES.map(({ a }) => { try { return E.params(a, E.evalWith(a)); } catch { return null; } }), E.CASE_STEPS, E.TECH.map(t => E.guide(t.id, E.CASE))]);
  for (const d of INTENTIONAL_DIVERGENCES) {
    expect(d.port.length, d.what).toBeGreaterThan(0);
    for (const p of d.port) {
      expect(p, `${d.what} is identical to legacy`).not.toBe(d.legacy);
      expect(used, `${d.what} is not produced by the engine`).toContain(jsonInner(p));
    }
  }
});

test('parity check count', () => {
  // Reported so the run log shows how many legacy-vs-port comparisons were made.
  console.log(`parity: ${CASES.length} answer sets, ${checks} comparisons`);
  expect(checks).toBeGreaterThan(50000);
});
