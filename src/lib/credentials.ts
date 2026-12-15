import { intlLocale, t } from '@/i18n';
const dayFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeZone: 'UTC' });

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

export type CredentialStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED' | 'REVOKED' | 'SUPERSEDED';

/** What a pending Credential waits for: the tenant admin's check, then an approver's endorsement. */
export type Awaiting = 'VERIFICATION' | 'ENDORSEMENT';

export const CREDENTIAL_STATUS_LABELS: Record<CredentialStatus, string> = {
  PENDING: t('credentials.statuses.PENDING'),
  ACTIVE: t('credentials.statuses.ACTIVE'),
  REJECTED: t('credentials.statuses.REJECTED'),
  SUSPENDED: t('credentials.statuses.SUSPENDED'),
  REVOKED: t('credentials.statuses.REVOKED'),
  SUPERSEDED: t('credentials.statuses.SUPERSEDED'),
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
  if (status === 'ACTIVE' && isExpired(expiryDate, today)) return { label: t('credentials.statuses.expired'), variant: 'destructive' };
  if (status === 'ACTIVE') return { label: CREDENTIAL_STATUS_LABELS.ACTIVE, variant: 'outline' };
  if (status === 'PENDING' && awaiting === 'ENDORSEMENT') return { label: t('credentials.statuses.awaitingEndorsement'), variant: 'secondary' };
  if (status === 'SUPERSEDED') return { label: CREDENTIAL_STATUS_LABELS.SUPERSEDED, variant: 'outline' };
  if (status === 'SUSPENDED') return { label: CREDENTIAL_STATUS_LABELS.SUSPENDED, variant: 'outline' };
  return { label: CREDENTIAL_STATUS_LABELS[status], variant: status === 'PENDING' ? 'secondary' : 'destructive' };
}

/**
 * A worker's Credentials grouped by type, each group newest first, so a
 * renewal sits above what it replaced. Groups keep the order of their newest
 * Credential.
 */
export function credentialChains<T extends { credentialType: { id: string }; issueDate: string }>(rows: T[]): T[][] {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(row.credentialType.id);
    if (group) group.push(row);
    else groups.set(row.credentialType.id, [row]);
  }
  return [...groups.values()].map((group) => [...group].sort((a, b) => b.issueDate.localeCompare(a.issueDate)));
}
