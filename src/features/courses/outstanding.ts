import type { CourseSummary, OverdueRow } from '@/api/courses';

type Counted = Pick<CourseSummary, 'id' | 'enrolments' | 'completed'>;
type Lacking = { person: { id: string }; course: { id: string }; enrolment: OverdueRow['enrolment'] };

/** Per course: unfinished enrolments plus the workers who must take it and were never assigned (each once). */
export function outstandingCounts(courses: readonly Counted[], overdue: readonly Lacking[]): Map<string, number> {
  const unassigned = new Map<string, Set<string>>();
  for (const row of overdue) {
    if (row.enrolment) continue;
    const people = unassigned.get(row.course.id) ?? new Set();
    unassigned.set(row.course.id, people.add(row.person.id));
  }
  return new Map(courses.map((c) => [c.id, c.enrolments - c.completed + (unassigned.get(c.id)?.size ?? 0)]));
}

/** Most outstanding first, then courses with participants, then courses nobody takes. */
export function worstFirst<T extends Counted>(courses: readonly T[], counts: ReadonlyMap<string, number>): T[] {
  return [...courses].sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || Number(b.enrolments > 0) - Number(a.enrolments > 0));
}
