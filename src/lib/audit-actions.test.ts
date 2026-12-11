import { describe, expect, it } from 'vitest';
import { auditActionLabel, auditEventDetail } from './audit-actions';

describe('auditActionLabel', () => {
  it('labels a known action in Indonesian', () => {
    expect(auditActionLabel('tenant.created')).toBe('Tenant dibuat');
    expect(auditActionLabel('role.granted')).toBe('Akses diberikan');
  });

  it('falls back to the raw code for an unknown action', () => {
    expect(auditActionLabel('person.archived')).toBe('person.archived');
  });
});

describe('auditEventDetail', () => {
  const role = { role: 'TENANT_ADMIN', user: { email: 'siti@example.com' } };

  it('names the role and the user for grants and revocations', () => {
    expect(auditEventDetail({ action: 'role.granted', before: null, after: role })).toBe(
      'Admin tenant · siti@example.com',
    );
    expect(auditEventDetail({ action: 'role.revoked', before: role, after: null })).toBe(
      'Admin tenant · siti@example.com',
    );
  });

  it('adds nothing for other actions', () => {
    expect(auditEventDetail({ action: 'tenant.created', before: null, after: { id: 'x' } })).toBe('');
  });
});
