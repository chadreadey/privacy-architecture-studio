// Conflict tests ported from legacy/test/conflicts.test.mjs, run against the TypeScript engine:
// the professor's case, the worked examples, and "unknown never conflicts".
import { expect, test } from 'vitest';
import { CONF, PRESETS, conflicts } from '../src/engine';
import type { Answers } from '../src/engine';

const ids = (x: Answers) => conflicts(x).map(c => c.id);

test('professor case: no curator, high precision, small groups -> T1 and T2', () => {
  expect(ids({ goal: 'stats', curator: 'no', acc: 'high', small: 'small', recip: 'public', orgs: 'one' })).toEqual(['T1', 'T2']);
});

test('worked examples: none has a conflict', () => {
  expect(PRESETS.map(p => ids(p[2]).join(','))).toEqual(['', '', '', '', '', '']);
});

test('each conflict fires on its own minimal case', () => {
  const cases: Record<string, Answers> = {
    T1: { goal: 'stats', curator: 'no', acc: 'high' },
    T2: { goal: 'stats', curator: 'no', small: 'small' },
    T3: { goal: 'stats', curator: 'yes', small: 'small', acc: 'high', recip: 'public' },
    T4: { goal: 'model', form: 'agg' },
    T5: { basis: 'deid', form: 'ident' },
    T6: { goal: 'ops', basis: 'deid' },
    T7: { basis: 'consent', notice: 'no' },
  };
  for (const [id, x] of Object.entries(cases)) expect(ids(x), id).toContain(id);
  expect(CONF.length).toBe(Object.keys(cases).length);
});

test('an unknown answer never creates a conflict', () => {
  const x: Answers = { goal: 'stats', curator: 'unknown', acc: 'high', small: 'unknown', basis: 'unknown', notice: 'unknown', form: 'unknown', recip: 'public' };
  expect(ids(x)).toEqual([]);
});

test('care operations are exempt from the local DP conflicts', () => {
  expect(ids({ goal: 'ops', curator: 'no', acc: 'high', small: 'small' })).toEqual([]);
});
