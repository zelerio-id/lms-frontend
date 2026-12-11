import { roleLabel } from './access';

/** Labels for the backend's audit actions (`src/audit/audit-actions.ts` there). */
const AUDIT_ACTION_LABELS: Record<string, string> = {
  'tenant.created': 'Tenant dibuat',
  'role.granted': 'Akses diberikan',
  'role.revoked': 'Akses dicabut',
  'invitation.sent': 'Undangan dikirim',
  'invitation.accepted': 'Undangan diterima',
  'invitation.cancelled': 'Undangan dibatalkan',
  'user.password_reset': 'Kata sandi diatur ulang',
};

/** An unknown action (from a newer backend) shows as its raw code. */
export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

interface RoleSnapshot {
  role?: string;
  email?: string;
  user?: { email?: string };
}

/**
 * One line on what changed, from the event's recorded values, e.g.
 * "Admin tenant · siti@example.com". Empty when there is nothing to add.
 */
export function auditEventDetail(event: { action: string; before: unknown; after: unknown }): string {
  if (event.action === 'role.granted' || event.action === 'role.revoked') {
    const snapshot = (event.action === 'role.granted' ? event.after : event.before) as RoleSnapshot | null;
    return [snapshot?.role && roleLabel(snapshot.role), snapshot?.user?.email].filter(Boolean).join(' · ');
  }
  if (event.action.startsWith('invitation.')) {
    const snapshot = (event.action === 'invitation.cancelled' ? event.before : event.after) as RoleSnapshot | null;
    return [snapshot?.role && roleLabel(snapshot.role), snapshot?.email].filter(Boolean).join(' · ');
  }
  return '';
}
