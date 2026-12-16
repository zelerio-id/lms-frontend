import { CircleCheck, CircleX, FileCheck2, Hourglass, type LucideIcon } from 'lucide-react';
import { intlLocale, t } from '@/i18n';

export type ComplianceState = 'COMPLIANT' | 'EXPIRING' | 'DISPENSED' | 'NON_COMPLIANT';
export type ReasonKind = 'MISSING' | 'PENDING' | 'SUSPENDED' | 'EXPIRED' | 'EXPIRING' | 'DISPENSED';

export const COMPLIANCE_STATE_LABELS: Record<ComplianceState, string> = {
  COMPLIANT: t('compliance.states.COMPLIANT'),
  EXPIRING: t('compliance.states.EXPIRING'),
  DISPENSED: t('compliance.states.DISPENSED'),
  NON_COMPLIANT: t('compliance.states.NON_COMPLIANT'),
};

/** Worst first, the order the lists use. */
export const COMPLIANCE_STATES: ComplianceState[] = ['NON_COMPLIANT', 'DISPENSED', 'EXPIRING', 'COMPLIANT'];

/**
 * One palette for every status: colour directs the eye. Red is the only loud
 * colour and means "may not work"; the two ambers warn; compliant is a calm
 * pale green. The text colour is the one that reads on its own fill.
 */
export const COMPLIANCE_STATE_CLASSES: Record<ComplianceState, string> = {
  COMPLIANT: 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-50',
  EXPIRING: 'bg-amber-300 text-amber-950 dark:bg-amber-400',
  DISPENSED: 'bg-orange-400 text-black',
  NON_COMPLIANT: 'bg-destructive text-white dark:text-black',
};

/** The same palette for SVG strokes (the dashboard's donut). */
export const COMPLIANCE_STATE_STROKES: Record<ComplianceState, string> = {
  COMPLIANT: 'stroke-emerald-200 dark:stroke-emerald-900',
  EXPIRING: 'stroke-amber-300 dark:stroke-amber-400',
  DISPENSED: 'stroke-orange-400',
  NON_COMPLIANT: 'stroke-destructive',
};

/** An icon goes with every colour, so colour is never the only signal. */
export const COMPLIANCE_STATE_ICONS: Record<ComplianceState, LucideIcon> = {
  COMPLIANT: CircleCheck,
  EXPIRING: Hourglass,
  DISPENSED: FileCheck2,
  NON_COMPLIANT: CircleX,
};

const dayFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeZone: 'UTC' });
const day = (value: string) => dayFormat.format(new Date(`${value}T00:00:00Z`));

/** One reason as a sentence: which Credential type and what is wrong with it. */
export function reasonText(reason: { kind: ReasonKind; credentialType: { name: string }; expiryDate: string | null }): string {
  const name = reason.credentialType.name;
  const dated = { MISSING: false, PENDING: false, SUSPENDED: false, EXPIRED: true, DISPENSED: true, EXPIRING: true }[reason.kind];
  if (dated && reason.expiryDate) return t(`compliance.reasons.${reason.kind}_${reason.kind === 'DISPENSED' ? 'UNTIL' : 'ON'}`, { name, date: day(reason.expiryDate) });
  return t(`compliance.reasons.${reason.kind}`, { name });
}
