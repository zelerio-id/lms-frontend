import type { Messages } from '../types';
import type { courses as idCourses } from '../id/courses';

export const courses: Messages<typeof idCourses> = {
  lessonTypes: { TEXT: 'Text', PDF: 'PDF', VIDEO: 'Video', YOUTUBE: 'YouTube link' },
  versionStatuses: { DRAFT: 'Draft', PUBLISHED: 'Published' },
  questionKinds: { SINGLE: 'Single choice', MULTIPLE: 'Multiple choice', TRUE_FALSE: 'True / false' },
  progress_one: '{{done}} of {{count}} lesson',
  progress_other: '{{done}} of {{count}} lessons',
  rules: { passMark: 'Pass mark {{mark}}%', unlimited: 'unlimited attempts', attempts_one: '{{count}} attempt', attempts_other: '{{count}} attempts', minutes_one: '{{count}} minute', minutes_other: '{{count}} minutes' },
};
