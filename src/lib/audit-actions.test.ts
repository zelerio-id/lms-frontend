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

  it('names the role and the invited email for invitations', () => {
    const invitation = { role: 'VERIFIER', email: 'budi@example.com' };
    expect(auditActionLabel('invitation.sent')).toBe('Undangan dikirim');
    expect(auditEventDetail({ action: 'invitation.sent', before: null, after: invitation })).toBe(
      'Verifikator · budi@example.com',
    );
    expect(auditEventDetail({ action: 'invitation.cancelled', before: invitation, after: null })).toBe(
      'Verifikator · budi@example.com',
    );
  });

  it('adds the organisation and the access period of a scoped auditor invitation', () => {
    const invitation = {
      role: 'AUDITOR',
      email: 'aud@example.com',
      organisation: { name: 'PT Bumi' },
      accessFrom: '2026-12-15T00:00:00.000Z',
      accessUntil: '2027-01-15T16:59:59.000Z',
    };
    expect(auditActionLabel('invitation.resent')).toBe('Undangan dikirim ulang');
    const detail = auditEventDetail({ action: 'invitation.resent', before: invitation, after: invitation });
    expect(detail).toMatch(/^Auditor · PT Bumi · aud@example\.com · .+ – .+$/);
  });

  it('adds nothing for other actions', () => {
    expect(auditEventDetail({ action: 'tenant.created', before: null, after: { id: 'x' } })).toBe('');
  });

  it('names the organisation of a contractor admin grant', () => {
    const grant = { role: 'CONTRACTOR_ADMIN', organisation: { name: 'PT Bumi' }, user: { email: 'b@example.com' } };
    expect(auditEventDetail({ action: 'role.granted', before: null, after: grant })).toBe(
      'Admin kontraktor · PT Bumi · b@example.com',
    );
  });

  it('describes organisation changes', () => {
    expect(auditEventDetail({ action: 'organisation.created', before: null, after: { name: 'PT Bumi' } })).toBe(
      'PT Bumi',
    );
    expect(
      auditEventDetail({
        action: 'organisation.updated',
        before: { name: 'PT Bumi', active: true },
        after: { name: 'PT Bumi Jaya', active: false },
      }),
    ).toBe('PT Bumi → PT Bumi Jaya · Dinonaktifkan');
  });
});
