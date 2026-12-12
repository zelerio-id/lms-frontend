import { roleLabel } from './access';

/** Labels for the backend's audit actions (`src/audit/audit-actions.ts` there). */
const AUDIT_ACTION_LABELS: Record<string, string> = {
  'tenant.created': 'Tenant dibuat',
  'role.granted': 'Akses diberikan',
  'role.revoked': 'Akses dicabut',
  'invitation.sent': 'Undangan dikirim',
  'invitation.accepted': 'Undangan diterima',
  'invitation.cancelled': 'Undangan dibatalkan',
  'invitation.resent': 'Undangan dikirim ulang',
  'user.password_reset': 'Kata sandi diatur ulang',
  'organisation.created': 'Organisasi ditambahkan',
  'organisation.updated': 'Organisasi diubah',
};

/** An unknown action (from a newer backend) shows as its raw code. */
export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

interface RoleSnapshot {
  role?: string;
  email?: string;
  user?: { email?: string };
  organisation?: { name?: string } | null;
  accessFrom?: string | null;
  accessUntil?: string | null;
}

const periodFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' });

/** "12 Des 2026 – 12 Jan 2027" for an auditor's access period, else nothing. */
export function accessPeriodText(period: { accessFrom?: string | null; accessUntil?: string | null }): string {
  if (!period.accessFrom || !period.accessUntil) return '';
  return `${periodFormat.format(new Date(period.accessFrom))} – ${periodFormat.format(new Date(period.accessUntil))}`;
}

interface OrganisationSnapshot {
  name?: string;
  active?: boolean;
}

/**
 * One line on what changed, from the event's recorded values, e.g.
 * "Admin tenant · siti@example.com". Empty when there is nothing to add.
 */
export function auditEventDetail(event: { action: string; before: unknown; after: unknown }): string {
  if (event.action === 'role.granted' || event.action === 'role.revoked') {
    const snapshot = (event.action === 'role.granted' ? event.after : event.before) as RoleSnapshot | null;
    return [
      snapshot?.role && roleLabel(snapshot.role),
      snapshot?.organisation?.name,
      snapshot?.user?.email,
      snapshot && accessPeriodText(snapshot),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action.startsWith('invitation.')) {
    const snapshot = (event.action === 'invitation.cancelled' ? event.before : event.after) as RoleSnapshot | null;
    return [
      snapshot?.role && roleLabel(snapshot.role),
      snapshot?.organisation?.name,
      snapshot?.email,
      snapshot && accessPeriodText(snapshot),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (event.action === 'organisation.created') {
    return (event.after as OrganisationSnapshot | null)?.name ?? '';
  }
  if (event.action === 'organisation.updated') {
    const before = (event.before ?? {}) as OrganisationSnapshot;
    const after = (event.after ?? {}) as OrganisationSnapshot;
    const parts: string[] = [];
    if (after.name !== undefined) parts.push(`${before.name ?? '?'} → ${after.name}`);
    if (after.active !== undefined) parts.push(after.active ? 'Diaktifkan lagi' : 'Dinonaktifkan');
    return parts.join(' · ');
  }
  return '';
}
