// Regression tests: the rule engine must reproduce Appendix F of the handoff.
// Run: node --test test/regression.test.mjs            (PAGE=current.html to test the original)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const page = readFileSync(new URL('../' + (process.env.PAGE || 'index.html'), import.meta.url), 'utf8');
const script = page.slice(page.indexOf('<script>') + 8, page.lastIndexOf('</script>'));
const engine = script.slice(0, script.indexOf('/*UI*/'));
const ctx = {};
vm.runInNewContext(engine + `
globalThis.E={Q,PRESETS,TECH,RULES,STL,evalWith,
  run(x){a=x;const R=evalWith(x);return {R,arch:archName(),qs:questions(R).map(q=>q.q),fired:RULES.filter(r=>r.test(x)).map(r=>r.id)}}};
}`, ctx);
const E = ctx.E;
const S = Object.fromEntries(Object.entries(E.STL).map(([k, v]) => [v, k]));

// Appendix F regression table: tech -> statuses for the 6 presets, in preset order.
const F = {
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

const preset = i => ({ ...E.PRESETS[i][2] });
const hospital = () => preset(0);

test('engine has 22 questions, 17 technologies, 67 rules, 6 presets', () => {
  assert.equal(E.Q.length, 22);
  assert.equal(E.TECH.length, 17);
  assert.equal(E.RULES.length, 67);
  assert.equal(E.PRESETS.length, 6);
});

for (let i = 0; i < 6; i++) {
  test(`Appendix F statuses: ${E.PRESETS[i][0]}`, () => {
    const { R } = E.run(preset(i));
    for (const [t, col] of Object.entries(F)) assert.equal(R[t].st, S[col[i]], `${t}`);
  });
}

test('hospital case: fired rules, architecture, open questions', () => {
  const r = E.run(hospital());
  assert.deepEqual([...r.fired].sort(), ['G1', 'G2', 'G4', 'G5', 'G6', 'G7', 'G8', 'LW1', 'LW9', 'LW10', 'E2', 'P1', 'P2', 'P4', 'D2', 'S1', 'C4', 'L2', 'B1', 'X1', 'K1', 'K3', 'H1', 'F2', 'F5', 'Y3'].sort());
  assert.equal(r.arch, 'Federated or secure computation, protected at release');
  assert.equal(r.qs.length, 3);
});

test('case with pooling allowed: central analysis, MPC not recommended (K4)', () => {
  const r = E.run({ ...hospital(), pool: 'allowed' });
  assert.equal(r.arch, 'Central analysis in a trusted environment, protected at release');
  assert.equal(r.R.mpc.st, 'notrec');
  assert.ok(r.fired.includes('K4'));
});

test('case with public results: central DP becomes recommended (C2)', () => {
  const r = E.run({ ...hospital(), recip: 'public' });
  assert.equal(r.R.cdp.st, 'rec');
  assert.ok(r.fired.includes('C2'));
});

test('case with no curator: central DP excluded (C1), local DP recommended (L1)', () => {
  const r = E.run({ ...hospital(), curator: 'no' });
  assert.equal(r.R.cdp.st, 'excl');
  assert.equal(r.R.ldp.st, 'rec');
});

test('case with state law: LW4, LW11, LW12 fire', () => {
  const r = E.run({ ...hospital(), state: 'yes' });
  for (const id of ['LW4', 'LW11', 'LW12']) assert.ok(r.fired.includes(id), id);
});

test('determinism: same answers, same result', () => {
  assert.deepEqual(JSON.stringify(E.run(hospital())), JSON.stringify(E.run(hospital())));
});
