import { t } from '@/i18n';
import type { ComplianceState, ReasonKind } from './compliance';

/** What a worker should do about one reason on their page. Kept plain: no jargon, one next step. */
export function nextStep(kind: ReasonKind, hasCourse = false): string {
  if (hasCourse && (kind === 'MISSING' || kind === 'EXPIRED' || kind === 'EXPIRING')) return t(`worker.guidance.nextWithCourse.${kind}`);
  switch (kind) {
    case 'MISSING':
      return t('worker.guidance.next.MISSING');
    case 'PENDING':
      return t('worker.guidance.next.PENDING');
    case 'SUSPENDED':
      return t('worker.guidance.next.SUSPENDED');
    case 'EXPIRED':
      return t('worker.guidance.next.EXPIRED');
    case 'EXPIRING':
      return t('worker.guidance.next.EXPIRING');
    case 'DISPENSED':
      return t('worker.guidance.next.DISPENSED');
  }
}

/** The one-line answer to "may I work today?" for the banner on a worker's page. */
export function bannerText(state: ComplianceState | null): { title: string; detail: string } {
  const key = state ?? 'NONE';
  return { title: t(`worker.guidance.banner.${key}.title`), detail: t(`worker.guidance.banner.${key}.detail`) };
}
