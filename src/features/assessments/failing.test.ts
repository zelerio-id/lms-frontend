import { expect, test } from 'vitest';
import { failingByType } from './failing';

test('counts a worker only while their newest assessment for the type is a fail', () => {
  const result = (person: string, outcome: 'PASSED' | 'FAILED', assessedAt: string) => ({ person: { id: person }, credentialType: { id: 'voc' }, outcome, assessedAt });
  const counts = failingByType([result('p1', 'PASSED', '2026-12-10'), result('p1', 'FAILED', '2026-12-01'), result('p2', 'FAILED', '2026-12-05')]);
  expect(counts.get('voc')).toBe(1);
});
