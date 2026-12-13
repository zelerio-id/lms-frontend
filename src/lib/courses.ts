import type { LessonType, VersionStatus } from '@/api/courses';

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  TEXT: 'Teks',
  PDF: 'PDF',
  VIDEO: 'Video',
};

export const VERSION_STATUS_LABELS: Record<VersionStatus, string> = {
  DRAFT: 'Draf',
  PUBLISHED: 'Terbit',
};

/** What a lesson's file picker accepts; the backend checks the real bytes and the size cap again. */
export const LESSON_FILE_ACCEPT: Record<Exclude<LessonType, 'TEXT'>, string> = {
  PDF: 'application/pdf',
  VIDEO: 'video/mp4,video/webm',
};

/** `2 dari 5 pelajaran`. */
export function progressText(done: number, total: number): string {
  return `${done} dari ${total} pelajaran`;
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
