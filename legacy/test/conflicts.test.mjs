// Conflicts between answers: the professor's case, the worked examples, and "unknown never conflicts".
// Run: node --test test/conflicts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = page.slice(page.indexOf('<script>') + 8, page.lastIndexOf('</script>'));
const ctx = {};
vm.runInNewContext(script.slice(0, script.indexOf('/*UI*/')) + `
globalThis.E={PRESETS,CONF,ids:x=>conflicts(x).map(c=>c.id)};}`, ctx);
const E = ctx.E;

test('professor case: no curator, high precision, small groups -> T1 and T2', () => {
  assert.deepEqual([...E.ids({ goal: 'stats', curator: 'no', acc: 'high', small: 'small', recip: 'public', orgs: 'one' })], ['T1', 'T2']);
});

test('worked examples: none has a conflict', () => {
  assert.deepEqual([...E.PRESETS].map(p => [...E.ids(p[2])].join(',')), ['', '', '', '', '', '']);
});

test('each conflict fires on its own minimal case', () => {
  const cases = {
    T1: { goal: 'stats', curator: 'no', acc: 'high' },
    T2: { goal: 'stats', curator: 'no', small: 'small' },
    T3: { goal: 'stats', curator: 'yes', small: 'small', acc: 'high', recip: 'public' },
    T4: { goal: 'model', form: 'agg' },
    T5: { basis: 'deid', form: 'ident' },
    T6: { goal: 'ops', basis: 'deid' },
    T7: { basis: 'consent', notice: 'no' },
  };
  for (const [id, x] of Object.entries(cases)) assert.ok(E.ids(x).includes(id), id);
  assert.equal(E.CONF.length, Object.keys(cases).length);
});

test('an unknown answer never creates a conflict', () => {
  const x = { goal: 'stats', curator: 'unknown', acc: 'high', small: 'unknown', basis: 'unknown', notice: 'unknown', form: 'unknown', recip: 'public' };
  assert.deepEqual([...E.ids(x)], []);
});

test('care operations are exempt from the local DP conflicts', () => {
  assert.deepEqual([...E.ids({ goal: 'ops', curator: 'no', acc: 'high', small: 'small' })], []);
});
