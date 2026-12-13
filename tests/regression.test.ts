// Regression tests ported from legacy/test/regression.test.mjs, run against the TypeScript engine.
// The rule engine must reproduce Appendix F of the handoff.
import { expect, test } from 'vitest';
import { PRESETS, QUESTIONS, RULES, STL, TECH, archName, evalWith, firedRules, openQuestions } from '../src/engine';
import type { Answers, Status } from '../src/engine';

const S = Object.fromEntries(Object.entries(STL).map(([k, v]) => [v, k])) as Record<string, Status>;
const run = (x: Answers) => { const R = evalWith(x); return { R, arch: archName(x), qs: openQuestions(x, R).map(q => q.q), fired: firedRules(x).map(r => r.id) }; };

// Appendix F regression table: tech -> statuses for the 6 presets, in preset order.
const F: Record<string, string[]> = {
  gov: ['Required', 'Required', 'Required', 'Required', 'Needs an answer', 'Required'],
  law: ['Needs an answer', 'Required', 'Required', 'Needs an answer', 'Required', 'Needs an answer'],
  ext: ['Required', 'Not relevant here', 'Not relevant here', 'Excluded', 'Not relevant here', 'Needs an answer'],
  pseudo: ['Recommended', 'Not relevant here', 'Recommended', 'Recommended', 'Not relevant here', 'Conditional'],
  deid: ['Recommended', 'Not relevant here', 'Recommended', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  sdc: ['Recommended', 'Recommended', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  cdp: ['Conditional', 'Recommended', 'Not relevant here', 'Not relevant here', 'Excluded', 'Not relevant here'],
  ldp: ['Not recommended', 'Not recommended', 'Not recommended', 'Not recommended', 'Recommended', 'Not recommended'],
  budget: ['Recommended', 'Recommended', 'Recommended', 'Not relevant here', 'Recommended', 'Not relevant here'],
  dpsgd: ['Not relevant here', 'Not relevant here', 'Recommended', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  psi: ['Recommended', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  mpc: ['Needs an answer', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  he: ['Alternative', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  zkp: ['Not relevant here', 'Conditional', 'Not relevant here', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  fl: ['Conditional', 'Not relevant here', 'Recommended', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  secagg: ['Not relevant here', 'Not relevant here', 'Needs an answer', 'Not relevant here', 'Not relevant here', 'Not relevant here'],
  synth: ['Not recommended', 'Not recommended', 'Not relevant here', 'Recommended', 'Not recommended', 'Not relevant here'],
};

const preset = (i: number): Answers => ({ ...PRESETS[i][2] });
const hospital = () => preset(0);

test('engine has 22 questions, 17 technologies, 67 rules, 6 presets', () => {
  expect(QUESTIONS.length).toBe(22);
  expect(TECH.length).toBe(17);
  expect(RULES.length).toBe(67);
  expect(PRESETS.length).toBe(6);
});

for (let i = 0; i < 6; i++) {
  test(`Appendix F statuses: ${PRESETS[i][0]}`, () => {
    const { R } = run(preset(i));
    for (const [t, col] of Object.entries(F)) expect(R[t as keyof typeof R].st, t).toBe(S[col[i]]);
  });
}

test('hospital case: fired rules, architecture, open questions', () => {
  const r = run(hospital());
  expect([...r.fired].sort()).toEqual(['G1', 'G2', 'G4', 'G5', 'G6', 'G7', 'G8', 'LW1', 'LW9', 'LW10', 'E2', 'P1', 'P2', 'P4', 'D2', 'S1', 'C4', 'L2', 'B1', 'X1', 'K1', 'K3', 'H1', 'F2', 'F5', 'Y3'].sort());
  expect(r.arch).toBe('Federated or secure computation, protected at release');
  expect(r.qs.length).toBe(3);
});

test('case with pooling allowed: central analysis, MPC not recommended (K4)', () => {
  const r = run({ ...hospital(), pool: 'allowed' });
  expect(r.arch).toBe('Central analysis in a trusted environment, protected at release');
  expect(r.R.mpc.st).toBe('notrec');
  expect(r.fired).toContain('K4');
});

test('case with public results: central DP becomes recommended (C2)', () => {
  const r = run({ ...hospital(), recip: 'public' });
  expect(r.R.cdp.st).toBe('rec');
  expect(r.fired).toContain('C2');
});

test('case with no curator: central DP excluded (C1), local DP recommended (L1)', () => {
  const r = run({ ...hospital(), curator: 'no' });
  expect(r.R.cdp.st).toBe('excl');
  expect(r.R.ldp.st).toBe('rec');
});

test('case with state law: LW4, LW11, LW12 fire', () => {
  const r = run({ ...hospital(), state: 'yes' });
  for (const id of ['LW4', 'LW11', 'LW12']) expect(r.fired, id).toContain(id);
});

test('determinism: same answers, same result', () => {
  expect(JSON.stringify(run(hospital()))).toBe(JSON.stringify(run(hospital())));
});
