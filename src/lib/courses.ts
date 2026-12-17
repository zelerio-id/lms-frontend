import { intlLocale } from '@/i18n';
import type { LessonType, VersionStatus } from '@/api/courses';
import { t } from '@/i18n';

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  TEXT: t('courses.lessonTypes.TEXT'),
  PDF: t('courses.lessonTypes.PDF'),
  VIDEO: t('courses.lessonTypes.VIDEO'),
  YOUTUBE: t('courses.lessonTypes.YOUTUBE'),
};

export const VERSION_STATUS_LABELS: Record<VersionStatus, string> = {
  DRAFT: t('courses.versionStatuses.DRAFT'),
  PUBLISHED: t('courses.versionStatuses.PUBLISHED'),
};

/** What a lesson's file picker accepts; the backend checks the real bytes and the size cap again. */
export const LESSON_FILE_ACCEPT: Record<'PDF' | 'VIDEO', string> = {
  PDF: 'application/pdf',
  VIDEO: 'video/mp4,video/webm',
};

/** `2 dari 5 pelajaran`. */
export function progressText(done: number, total: number): string {
  return t('courses.progress', { done, count: total });
}

/** Moves the item at `index` by `by` places; the list unchanged when it would fall off either end. */
export function moved<T>(items: readonly T[], index: number, by: -1 | 1): T[] {
  const target = index + by;
  if (target < 0 || target >= items.length) return [...items];
  const copy = [...items];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item as T);
  return copy;
}

export const QUESTION_KIND_LABELS = { SINGLE: t('courses.questionKinds.SINGLE'), MULTIPLE: t('courses.questionKinds.MULTIPLE'), TRUE_FALSE: t('courses.questionKinds.TRUE_FALSE') } as const;

/** `Lulus minimal 60%, 3 kesempatan, 10 menit`: the rules a worker reads before starting. */
export function quizRulesText(quiz: { passMark: number; maxAttempts: number | null; timeLimitMinutes: number | null }): string {
  const parts = [t('courses.rules.passMark', { mark: quiz.passMark })];
  parts.push(quiz.maxAttempts === null ? t('courses.rules.unlimited') : t('courses.rules.attempts', { count: quiz.maxAttempts }));
  if (quiz.timeLimitMinutes !== null) parts.push(t('courses.rules.minutes', { count: quiz.timeLimitMinutes }));
  return parts.join(', ');
}

/** `04:09` left until `deadline`; `00:00` once past. */
export function countdown(deadline: string, now: number): string {
  const seconds = Math.max(0, Math.ceil((new Date(deadline).getTime() - now) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** A lesson's YouTube video id as the link an admin would paste back, for editing. */
export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/** The privacy-enhanced embed address; the backend stored only the 11-character id. */
export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}

const percent = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** How much a training raised the score, as the client reports it: `61,36%`. */
export function effectivenessText(value: number | null): string {
  return value === null ? '–' : `${percent.format(value)}%`;
}
