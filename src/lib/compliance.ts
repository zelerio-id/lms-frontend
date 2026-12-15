import { CircleCheck, CircleX, FileCheck2, Hourglass, type LucideIcon } from 'lucide-react';

export type ComplianceState = 'COMPLIANT' | 'EXPIRING' | 'DISPENSED' | 'NON_COMPLIANT';
export type ReasonKind = 'MISSING' | 'PENDING' | 'SUSPENDED' | 'EXPIRED' | 'EXPIRING' | 'DISPENSED';

export const COMPLIANCE_STATE_LABELS: Record<ComplianceState, string> = {
  COMPLIANT: 'Patuh',
  EXPIRING: 'Akan kedaluwarsa',
  DISPENSED: 'Dispensasi',
  NON_COMPLIANT: 'Tidak patuh',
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

/** An icon goes with every colour, so colour is never the only signal. */
export const COMPLIANCE_STATE_ICONS: Record<ComplianceState, LucideIcon> = {
  COMPLIANT: CircleCheck,
  EXPIRING: Hourglass,
  DISPENSED: FileCheck2,
  NON_COMPLIANT: CircleX,
};

const dayFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' });
const day = (value: string) => dayFormat.format(new Date(`${value}T00:00:00Z`));

/** One reason as a sentence: which Credential type and what is wrong with it. */
export function reasonText(reason: { kind: ReasonKind; credentialType: { name: string }; expiryDate: string | null }): string {
  const name = reason.credentialType.name;
  switch (reason.kind) {
    case 'MISSING':
      return `${name}: belum punya`;
    case 'PENDING':
      return `${name}: menunggu verifikasi atau pengesahan`;
    case 'SUSPENDED':
      return `${name}: ditangguhkan`;
    case 'EXPIRED':
      return reason.expiryDate ? `${name}: kedaluwarsa ${day(reason.expiryDate)}` : `${name}: kedaluwarsa`;
    case 'DISPENSED':
      return reason.expiryDate ? `${name}: dispensasi sampai ${day(reason.expiryDate)}` : `${name}: dispensasi`;
    case 'EXPIRING':
      return reason.expiryDate ? `${name}: berakhir ${day(reason.expiryDate)}` : `${name}: segera berakhir`;
  }
}
