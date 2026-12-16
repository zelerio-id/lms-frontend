import type { ClassSummary } from '@/api/classes';

type Sortable = Pick<ClassSummary, 'startsAt' | 'cancelledAt'>;

/** Upcoming sessions soonest first, then past ones newest first, then cancelled ones. */
export function byRelevance<T extends Sortable>(classes: readonly T[], now: number): T[] {
  const rank = (c: T) => (c.cancelledAt ? 2 : Date.parse(c.startsAt) >= now ? 0 : 1);
  return [...classes].sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? 1 : -1) * (Date.parse(a.startsAt) - Date.parse(b.startsAt)));
}
