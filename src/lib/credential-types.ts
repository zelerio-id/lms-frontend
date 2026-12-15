import { t } from '@/i18n';

/** Kinds of Credential type as the UI names them (backend `CredentialCategory`). */
export const CATEGORY_LABELS: Record<string, string> = {
  INTERNAL_TRAINING: t('credentials.categories.INTERNAL_TRAINING'),
  VOC: t('credentials.categories.VOC'),
  EXTERNAL_CERTIFICATE: t('credentials.categories.EXTERNAL_CERTIFICATE'),
  REGULATOR_CARD: t('credentials.categories.REGULATOR_CARD'),
  INTERNAL_PERMIT: t('credentials.categories.INTERNAL_PERMIT'),
  INDUCTION: t('credentials.categories.INDUCTION'),
  MEDICAL: t('credentials.categories.MEDICAL'),
};

/** An unknown category (from a newer backend) shows as its raw code. */
export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

/** "12 bulan", "2 tahun", "18 bulan" or "Tanpa kedaluwarsa" for a null duration. */
export function durationText(months: number | null): string {
  if (months === null) return t('credentials.duration.never');
  if (months % 12 === 0) return t('credentials.duration.years', { count: months / 12 });
  return t('credentials.duration.months', { count: months });
}

/** "30, 14, 7 hari sebelum" or "Tanpa pengingat". */
export function remindersText(days: readonly number[]): string {
  return days.length === 0 ? t('credentials.reminders.none') : t('credentials.reminders.before', { days: days.join(', ') });
}

/** Parses "30, 14 7" into each number once, largest first; null if anything is not a whole number from 1 to 365. */
export function parseReminderDays(text: string): number[] | null {
  const parts = text
    .split(/[\s,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const numbers = parts.map((part) => (/^\d+$/.test(part) ? Number(part) : NaN));
  if (numbers.some((value) => !Number.isInteger(value) || value < 1 || value > 365) || numbers.length > 10) return null;
  return [...new Set(numbers)].sort((a, b) => b - a);
}
