import { expect, test } from 'vitest';
import { outstandingCounts, worstFirst } from './outstanding';

const course = (id: string, enrolments: number, completed: number) => ({ id, enrolments, completed });
const lacking = (person: string, courseId: string, assigned = false) => ({
  person: { id: person },
  course: { id: courseId },
  enrolment: assigned ? { id: 'e', assignedAt: '', lessonsDone: 0, lessonsTotal: 1 } : null,
});

test('counts unfinished enrolments plus each unassigned worker once', () => {
  const counts = outstandingCounts([course('a', 3, 1)], [lacking('p1', 'a'), lacking('p1', 'a'), lacking('p2', 'a', true)]);
  expect(counts.get('a')).toBe(3);
});

test('sorts most outstanding first and courses without participants last', () => {
  const courses = [course('empty', 0, 0), course('done', 2, 2), course('bad', 3, 0)];
  expect(worstFirst(courses, outstandingCounts(courses, [])).map((c) => c.id)).toEqual(['bad', 'done', 'empty']);
});
