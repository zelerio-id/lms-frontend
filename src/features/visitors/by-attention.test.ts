import { expect, test } from 'vitest';
import { byAttention } from './by-attention';

test('not briefed and coming first, then briefed, then past, then cancelled', () => {
  const visit = (visitDate: string, briefedAt: string | null = null, cancelledAt: string | null = null) => ({ visitDate, briefedAt, cancelledAt });
  const sorted = byAttention(
    [visit('2026-12-10'), visit('2026-12-17', null, 'x'), visit('2026-12-18', 'x'), visit('2026-12-20'), visit('2026-12-16'), visit('2026-12-14')],
    '2026-12-16',
  );
  expect(sorted.map((v) => v.visitDate)).toEqual(['2026-12-16', '2026-12-20', '2026-12-18', '2026-12-14', '2026-12-10', '2026-12-17']);
});
