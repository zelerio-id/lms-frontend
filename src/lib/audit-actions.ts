/** Labels for the backend's audit actions (`src/audit/audit-actions.ts` there). */
const AUDIT_ACTION_LABELS: Record<string, string> = {
  'tenant.created': 'Tenant dibuat',
};

/** An unknown action (from a newer backend) shows as its raw code. */
export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}
