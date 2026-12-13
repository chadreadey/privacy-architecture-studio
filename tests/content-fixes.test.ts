// Content fixes: six technically wrong statements were corrected (text only).
// 1. The logic snapshot proves no decision logic moved: fired rules, technology statuses, architecture and
//    tree path are identical to the values captured before the text edits.
// 2. The wording tests pin the corrected statements so they cannot drift back.
// Regenerate the snapshot only on purpose: UPDATE_LOGIC_SNAPSHOT=1 pnpm vitest run tests/content-fixes.test.ts
import { describe, expect, test } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as E from '../src/engine';
import type { Answers } from '../src/engine';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const SNAPSHOT = here('./fixtures/logic-snapshot.json');

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function answerSets(): Answers[] {
  const r = rng(20261213);
  const sets: Answers[] = E.PRESETS.map(p => ({ ...p[2] }));
  for (let i = 0; i < 500; i++) {
    const skip = i % 3 === 0 ? 0 : i % 3 === 1 ? 0.15 : 0.5;
    const a: Answers = {};
    for (const q of E.QUESTIONS) {
      if (q.id !== 'goal' && r() < skip) continue;
      a[q.id] = q.o[Math.floor(r() * q.o.length)][0];
    }
    sets.push(a);
  }
  return sets;
}

const TECH_IDS = E.TECH.map(t => t.id);
function logicOf(a: Answers) {
  const R = E.evalWith(a);
  return {
    fired: E.firedRules(a).map(x => x.id),
    st: TECH_IDS.map(id => R[id].st),
    arch: E.archName(a),
    path: E.treePath(a).p,
  };
}

describe('no logic change', () => {
  const sets = answerSets();
  const now = sets.map(a => ({ a, ...logicOf(a) }));
  if (process.env.UPDATE_LOGIC_SNAPSHOT) writeFileSync(SNAPSHOT, JSON.stringify(now));

  // Skipped while regenerating, so a rewritten snapshot can never "pass" by comparing the engine with itself.
  test.skipIf(!!process.env.UPDATE_LOGIC_SNAPSHOT)('fired rules, technology statuses, architecture and tree path equal the pre-edit snapshot', () => {
    const snap = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
    expect(snap.length).toBe(506);
    expect(now).toEqual(snap);
  });
});

// ---------- wording ----------
const CASE = { ...E.CASE } as Answers;
const paramsFor = (a: Answers) => E.params(a, E.evalWith(a));
const row = (a: Answers, section: string, param: string) => {
  const r = paramsFor(a).find(x => x[0] === section && x[1] === param);
  if (!r) throw new Error(`no params row ${section} / ${param}`);
  return r;
};
const allText = (a: Answers) => JSON.stringify(paramsFor(a));
const then = (id: string) => E.ruleById(id)!.then;
const caseSteps = () => JSON.stringify(E.CASE_STEPS);
const cardText = () => JSON.stringify(E.TECH.map(t => [t.id, E.guide(t.id, CASE)]));
const explainersSrc = readFileSync(here('../src/screens/result/Explainers.tsx'), 'utf8');


describe('1. matching does not use per-holder keyed tokens', () => {
  test('case-study match step is a PSI protocol; study tokens are not used for matching', () => {
    const m = E.CASE_STEPS.match[0];
    expect(m).not.toContain('keyed tokens');
    expect(m).toContain('private set intersection protocol on normalized name, date of birth and member ID');
    expect(m).toContain('Study tokens are assigned by each holder and are not used for matching');
  });
  test('params: tokens are per holder and local; linkage is PSI on normalized identifiers', () => {
    const p = row(CASE, 'Pseudonymization', 'Token scheme and key custody');
    expect(p[2]).toContain('per project and per data holder');
    expect(p[2]).toContain('local study IDs, never used to match across holders');
    expect(p[3]).toContain('matching across holders goes through PSI');
    const l = row(CASE, 'Linkage', 'Protocol');
    expect(l[2]).not.toContain('keyed tokens');
    expect(l[2]).toContain('PSI between each data holder and the other party on normalized name, date of birth and member ID');
  });
  test('rules X1 and P4', () => {
    expect(then('X1')).toContain('Match with a PSI protocol');
    expect(then('X1')).toContain('one shared key held by a party everyone trusts');
    expect(then('X1')).toContain('test guesses');
    expect(then('P4')).toContain('Tokens made with different keys do not match, so matching across holders goes through PSI');
  });
  test('pseudonymization card says different keys do not match', () => {
    expect(E.guide('pseudo', CASE).join(' ')).toContain('Tokens made with different keys do not match');
  });
});

describe('2. the CMS cell-size policy is not presented as binding here', () => {
  test('cell-suppression and k rows call the threshold a proposed team choice that binds only CMS data files', () => {
    const R = E.evalWith(CASE);
    const off = { ...R, cdp: { ...R.cdp, st: 'notrel' as const }, budget: { ...R.budget, st: 'notrel' as const } };
    for (const rows of [E.params(CASE, R), E.params(CASE, off)]) {
      const s = rows.find(x => x[0] === 'Cell suppression')!;
      expect(s[3]).toContain('proposed team choice borrowed from the CMS cell-size policy, which itself binds only CMS data files');
      expect(JSON.stringify(rows)).not.toMatch(/matches the CMS/);
    }
    const k = row(CASE, 'De-identification', 'k (minimum group size on quasi-identifiers)');
    expect(k[3]).toContain('proposed team choice borrowed from the CMS cell-size policy, which itself binds only CMS data files');
  });
});

describe('3. suppression after DP noise uses the noisy count', () => {
  test('rule S1', () => {
    expect(then('S1')).toContain('Without DP, suppress small true counts, with complementary suppression. With DP noise');
    expect(then('S1')).toContain('apply a pre-declared minimum to the noisy counts instead, because a suppression decision based on true counts leaks information about them that DP does not cover');
    expect(then('S1')).toContain('Log every release.');
    expect(then('S1')).not.toContain('reveals them');
  });
  test('params: DP in the plan gives the noisy-count version, no DP gives the true-count version', () => {
    expect(E.dpOn(CASE)).toBe(true);
    const dp = row(CASE, 'Cell suppression', 'Minimum cell size');
    expect(dp[2]).toBe('Withhold any cell whose noisy count is under 11; threshold fixed before release');
    expect(dp[3]).toContain('keeps the DP guarantee but cannot certify the true count');
    expect(dp[3]).toContain('leaks information about them that DP does not cover');
    expect(dp[3]).not.toContain('reveal them');
    // Through the rules, sdc is only shown when DP is also on (S1 needs stats to a partner or the public, and
    // dpOn is true for those), so the no-DP branch is reached by handing params() results with DP switched off.
    const R = E.evalWith(CASE);
    expect(E.shown(R.sdc.st)).toBe(true);
    const off = { ...R, cdp: { ...R.cdp, st: 'notrel' as const }, budget: { ...R.budget, st: 'notrel' as const } };
    const plain = E.params(CASE, off).find(x => x[0] === 'Cell suppression')!;
    expect(plain[2]).toBe('Suppress counts of 1 to 10 (report 11 or more), plus complementary suppression');
    expect(plain[3]).not.toContain('noisy');
  });
  test('case-study release step', () => {
    const r = E.CASE_STEPS.rel;
    expect(r[0]).toContain('Noise is added inside the computation before results are opened.');
    expect(r[0]).toContain('Cells whose noisy count is under the pre-set minimum are withheld; no check uses true counts.');
    expect(r[0]).toContain('the insurer gets aggregates only');
    expect(r[1]).toBe('S1 C4 B1 G8 LW10');
  });
});

describe('4. no curator does not leave only local DP', () => {
  test('rules C1 and L1', () => {
    expect(then('C1')).not.toContain('use local DP instead');
    expect(then('C1')).toContain('Local DP needs no further trust');
    expect(then('C1')).toContain('If a secure computation or secure aggregation is authorized, noise can be added inside it instead, at better accuracy.');
    expect(then('L1')).toContain('Each person randomizes their own answer before it is sent.');
    expect(then('L1')).toContain('noise added inside a secure computation, needs an authorized protocol');
  });
});

describe('5. k-anonymity: 1 in k is a uniform guess, not a ceiling', () => {
  test('explainer copy', () => {
    const deid = explainersSrc.slice(explainersSrc.indexOf('function Deid()'), explainersSrc.indexOf('function Sdc()'));
    expect(deid.length).toBeGreaterThan(200);
    expect(deid).not.toContain('at most');
    expect(deid).toContain('treats every row in the target’s group as equally likely');
    expect(deid).toContain('when the group has exactly {k} rows, and less often in larger groups');
    expect(deid).toContain('Outside knowledge can do better');
    expect(deid).toContain('share a diagnosis, the attacker learns it without picking a row');
  });
  test('engine field is uniformGuess', () => {
    expect(E.kAnon(5)).toHaveProperty('uniformGuess', 0.2);
    expect(E.kAnon(5)).not.toHaveProperty('maxChance');
  });
});

describe('7. cell-suppression surfaces carry the DP and CMS corrections', () => {
  test('sdc card', () => {
    const t = E.guide('sdc', CASE).join(' ');
    expect(t).toContain('Without DP noise, add complementary suppression so hidden cells cannot be rebuilt from totals. With DP noise, withhold cells on the noisy count only; no check uses true counts.');
    expect(E.TECH.find(x => x.id === 'sdc')!.g).toBe('No published cell shows a small count.');
    expect(JSON.stringify(E.TECH)).not.toContain('handful of people');
  });
  test('Sdc explainer and specimen page', () => {
    const sdc = explainersSrc.slice(explainersSrc.indexOf('function Sdc()'));
    expect(sdc).toContain('This is the method without DP; with DP noise, cells are withheld on the noisy count instead.');
    expect(sdc).toContain('a team choice borrowed from the CMS cell-size policy, which binds only CMS data files');
    expect(sdc).not.toContain('per the CMS policy');
    const spec = readFileSync(here('../src/screens/landing/SpecimenPage.tsx'), 'utf8');
    expect(spec).toContain('Noise goes in before results are opened; cells with small noisy counts are withheld');
    expect(spec).toContain('with cells whose noisy count is small withheld.');
    expect(spec).not.toContain('small cells are suppressed');
    expect(spec).not.toContain('small cells suppressed');
    expect(spec).not.toContain('use local DP instead');
  });
});

describe('8. pseudonymization card and the no-curator conflict', () => {
  test('pseudo card says joins work within one holder', () => {
    expect(E.TECH.find(x => x.id === 'pseudo')!.acc[1]).toBe('Joins within one holder\'s data and analysis work unchanged.');
  });
  test('T1 conflict allows a secure computation', () => {
    const why = E.CONF.find(c => c.id === 'T1')!.why();
    expect(why).toContain('unless the population is very large, or a secure computation is authorized so noise can be added inside it.');
  });
});

describe('6. card overstatements', () => {
  test('secure aggregation card and parameter', () => {
    const lines = E.guide('secagg', CASE);
    expect(lines.join(' ')).not.toContain('Needs three or more');
    expect(lines.join(' ')).toContain('each can subtract its own update from the sum; more sites help only if they do not collude');
    const s = row({ ...E.PRESETS[2][2] }, 'Secure aggregation', 'Threshold');
    expect(s[3]).toContain('three is a minimum, not a guarantee');
  });
  test('PSI card does not recommend Bloom filters', () => {
    const t = E.guide('psi', CASE).join(' ');
    expect(t).not.toContain('with Bloom filters for typos');
    expect(t).toContain('Bloom-filter linkage has published re-identification attacks');
  });
});

test('no stale wording remains in rendered engine text', () => {
  const all = [caseSteps(), cardText(), allText(CASE), JSON.stringify(E.RULES.map(r => [r.id, r.if, r.then]))].join('\n');
  for (const bad of ['keyed tokens of name', 'use local DP instead', 'matches the CMS', 'Needs three or more', 'maxChance']) expect(all).not.toContain(bad);
});
