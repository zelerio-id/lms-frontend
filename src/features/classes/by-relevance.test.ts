import { expect, test } from 'vitest';
import { byRelevance } from './by-relevance';

test('upcoming soonest first, then past newest first, then cancelled', () => {
  const at = (startsAt: string, cancelledAt: string | null = null) => ({ startsAt, cancelledAt });
  const sorted = byRelevance(
    [at('2026-01-01'), at('2026-12-30'), at('2026-12-20', 'x'), at('2026-06-01'), at('2026-12-18')],
    Date.parse('2026-12-16'),
  );
  expect(sorted.map((c) => c.startsAt)).toEqual(['2026-12-18', '2026-12-30', '2026-06-01', '2026-01-01', '2026-12-20']);
});
