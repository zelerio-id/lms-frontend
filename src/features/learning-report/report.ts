import type { LearningReport } from '@/api/learning-report';
import { intlLocale } from '@/i18n';

const number = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 });

export function scoreText(value: number | null): string {
  return value === null ? '–' : number.format(value);
}

/** Trainings (already newest first) grouped by the year of their date, order kept. */
export function byYear(trainings: LearningReport['trainings']): [string, LearningReport['trainings']][] {
  const years = new Map<string, LearningReport['trainings']>();
  for (const row of trainings) {
    const year = row.date.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), row]);
  }
  return [...years];
}
