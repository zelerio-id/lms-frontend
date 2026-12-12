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

/** Green, green with a warning, yellow, red (PRD R8). */
export const COMPLIANCE_STATE_CLASSES: Record<ComplianceState, string> = {
  COMPLIANT: 'border-transparent bg-emerald-600 text-white',
  EXPIRING: 'border-transparent bg-emerald-600/20 text-emerald-700 ring-1 ring-amber-500 dark:text-emerald-300',
  DISPENSED: 'border-transparent bg-amber-500 text-black',
  NON_COMPLIANT: 'border-transparent bg-destructive text-white',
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
