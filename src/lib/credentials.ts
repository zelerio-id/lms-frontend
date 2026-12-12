const dayFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' });

/** `YYYY-MM-DD` as a calendar date, without the viewer's time zone moving it. */
export function formatDay(value: string): string {
  return dayFormat.format(new Date(`${value}T00:00:00Z`));
}

/** Today's calendar date in Jakarta (`YYYY-MM-DD`), the reference the backend uses for policies. */
export function todayInJakarta(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
}

/** Whether an expiry date (`YYYY-MM-DD`, null = never) has passed: the last valid day is the expiry date itself. */
export function isExpired(expiryDate: string | null, today = todayInJakarta()): boolean {
  return expiryDate !== null && expiryDate < today;
}

export type CredentialStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED' | 'REVOKED';

/** What a pending Credential waits for: the tenant admin's check, then an approver's endorsement. */
export type Awaiting = 'VERIFICATION' | 'ENDORSEMENT';

export const CREDENTIAL_STATUS_LABELS: Record<CredentialStatus, string> = {
  PENDING: 'Menunggu verifikasi',
  ACTIVE: 'Aktif',
  REJECTED: 'Ditolak',
  SUSPENDED: 'Ditangguhkan',
  REVOKED: 'Dicabut',
};

export interface BadgeInfo {
  label: string;
  variant: 'default' | 'secondary' | 'outline' | 'destructive';
}

/** What to show for a Credential: an active one past its date is shown as expired. */
export function credentialBadge(
  status: CredentialStatus,
  expiryDate: string | null,
  awaiting: Awaiting | null = null,
  today = todayInJakarta(),
): BadgeInfo {
  if (status === 'ACTIVE' && isExpired(expiryDate, today)) return { label: 'Kedaluwarsa', variant: 'destructive' };
  if (status === 'ACTIVE') return { label: CREDENTIAL_STATUS_LABELS.ACTIVE, variant: 'default' };
  if (status === 'PENDING' && awaiting === 'ENDORSEMENT') return { label: 'Menunggu pengesahan', variant: 'secondary' };
  if (status === 'SUSPENDED') return { label: CREDENTIAL_STATUS_LABELS.SUSPENDED, variant: 'outline' };
  return { label: CREDENTIAL_STATUS_LABELS[status], variant: status === 'PENDING' ? 'secondary' : 'destructive' };
}
