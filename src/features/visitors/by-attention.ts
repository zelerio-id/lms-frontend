import type { Visit } from '@/api/visitors';

type Sortable = Pick<Visit, 'visitDate' | 'briefedAt' | 'cancelledAt'>;

/** Coming and not briefed yet first (soonest first), then coming and briefed, then past (newest first), then cancelled. */
export function byAttention<T extends Sortable>(visits: readonly T[], today: string): T[] {
  const day = (v: T) => v.visitDate.slice(0, 10);
  const rank = (v: T) => (v.cancelledAt ? 3 : day(v) < today ? 2 : v.briefedAt ? 1 : 0);
  return [...visits].sort((a, b) => rank(a) - rank(b) || (rank(a) < 2 ? 1 : -1) * day(a).localeCompare(day(b)));
}
