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

  it('shows the name and time zone of master data, and what changed', () => {
    expect(auditActionLabel('unit_class.created')).toBe('Kelas unit ditambahkan');
    expect(
      auditEventDetail({ action: 'site.created', before: null, after: { name: 'Site Utara', timeZone: 'Asia/Makassar', active: true } }),
    ).toBe('Site Utara · WITA');
    expect(auditEventDetail({ action: 'position.created', before: null, after: { name: 'Operator', active: true } })).toBe(
      'Operator',
    );
    expect(
      auditEventDetail({
        action: 'site.updated',
        before: { name: 'Site Utara', timeZone: 'Asia/Makassar' },
        after: { name: 'Site Timur', timeZone: 'Asia/Jayapura' },
      }),
    ).toBe('Site Utara → Site Timur · Zona waktu WITA → WIT');
    expect(auditEventDetail({ action: 'area.updated', before: { active: true }, after: { active: false } })).toBe(
      'Dinonaktifkan',
    );
  });

  it('shows the name and size of an attachment', () => {
    expect(auditActionLabel('attachment.downloaded')).toBe('Lampiran dibuka');
    expect(
      auditEventDetail({ action: 'attachment.uploaded', before: null, after: { name: 'SIM.pdf', sizeBytes: 1536 } }),
    ).toBe('SIM.pdf · 1,5 KB');
    expect(auditEventDetail({ action: 'attachment.downloaded', before: null, after: { name: 'SIM.pdf' } })).toBe('SIM.pdf');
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

  it('describes a status change the daily check made', () => {
    expect(auditActionLabel('compliance.status_changed')).toBe('Status kepatuhan berubah');
    expect(
      auditEventDetail({
        action: 'compliance.status_changed',
        before: { state: 'COMPLIANT' },
        after: { person: 'BK-0001', state: 'NON_COMPLIANT', checkedOn: '2026-12-13' },
      }),
    ).toBe('BK-0001 · Patuh → Tidak patuh');
    expect(auditEventDetail({ action: 'compliance.status_changed', before: { state: 'COMPLIANT' }, after: { person: 'BK-0001', state: null } })).toBe(
      'BK-0001 · Patuh → tanpa status',
    );
  });

  it('describes card steps', () => {
    expect(auditActionLabel('card.replaced')).toBe('Kartu QR diganti');
    expect(auditEventDetail({ action: 'card.revoked', before: { status: 'ACTIVE' }, after: { person: 'BK-0001', status: 'REVOKED', reason: 'Hilang' } })).toBe('BK-0001 · Hilang');
  });

  it('describes dispensation steps and the Tenant limit', () => {
    expect(auditActionLabel('dispensation.approved')).toBe('Dispensasi disetujui');
    expect(
      auditEventDetail({
        action: 'dispensation.requested',
        before: null,
        after: { person: 'BK-0001', credentialType: 'SIO', startDate: '2026-12-12', endDate: '2026-12-20', reason: 'Diperpanjang' },
      }),
    ).toBe('BK-0001 · SIO · 2026-12-12 – 2026-12-20 · Diperpanjang');
    expect(auditEventDetail({ action: 'dispensation.settings_updated', before: { maxDays: 30 }, after: { maxDays: 14 } })).toBe('Paling lama 14 hari');
  });

  it('describes workers and their placements', () => {
    expect(auditActionLabel('person.created')).toBe('Pekerja didaftarkan');
    expect(
      auditEventDetail({
        action: 'person.created',
        before: null,
        after: { workerId: 'BK-0001', name: 'Budi', organisation: 'PT Bumi', nik: 'set' },
      }),
    ).toBe('BK-0001 · Budi · PT Bumi');
    expect(
      auditEventDetail({
        action: 'person.updated',
        before: { name: 'Awal', nik: 'set' },
        after: { name: 'Akhir', nik: null },
      }),
    ).toBe('Nama: Awal → Akhir · NIK dihapus');
    expect(
      auditEventDetail({
        action: 'engagement.created',
        before: null,
        after: { person: 'BK-0001', organisation: 'PT Bumi', site: 'Utara', position: 'Operator', startDate: '2026-01-01', endDate: null },
      }),
    ).toBe('BK-0001 · PT Bumi · Utara · Operator · mulai 2026-01-01');
    expect(
      auditEventDetail({
        action: 'engagement.updated',
        before: { person: 'BK-0001', endDate: null },
        after: { person: 'BK-0001', endDate: '2026-12-31' },
      }),
    ).toBe('BK-0001 · Selesai terbuka → 2026-12-31');
  });

  it('describes credential types and their policy versions', () => {
    expect(auditActionLabel('validity_policy.created')).toBe('Aturan masa berlaku ditambahkan');
    expect(
      auditEventDetail({ action: 'credential_type.created', before: null, after: { name: 'SIO', category: 'REGULATOR_CARD' } }),
    ).toBe('SIO · Kartu regulator');
    expect(
      auditEventDetail({
        action: 'credential_type.updated',
        before: { name: 'SIO', needsEndorsement: false, active: true },
        after: { name: 'SIO Crane', needsEndorsement: true, active: false },
      }),
    ).toBe('SIO → SIO Crane · Butuh pengesahan: tidak → ya · Dinonaktifkan');
    expect(
      auditEventDetail({
        action: 'validity_policy.created',
        before: null,
        after: { credentialType: 'SIO', version: 2, durationMonths: 24, effectiveDate: '2026-06-01' },
      }),
    ).toBe('SIO · versi 2 · 2 tahun · berlaku 2026-06-01');
    expect(
      auditEventDetail({
        action: 'validity_policy.created',
        before: null,
        after: { credentialType: 'SIO', version: 1, durationMonths: null, effectiveDate: '2026-01-01' },
      }),
    ).toBe('SIO · versi 1 · Tanpa kedaluwarsa · berlaku 2026-01-01');
  });

  it('describes credential entry and decisions', () => {
    expect(auditActionLabel('credential.rejected')).toBe('Kredensial ditolak');
    expect(
      auditEventDetail({
        action: 'credential.created',
        before: null,
        after: { person: 'BK-1', credentialType: 'SIO', expiryDate: '2027-03-10' },
      }),
    ).toBe('BK-1 · SIO · kedaluwarsa 2027-03-10');
    expect(
      auditEventDetail({
        action: 'credential.created',
        before: null,
        after: { person: 'BK-1', credentialType: 'Induksi', expiryDate: null },
      }),
    ).toBe('BK-1 · Induksi · tanpa kedaluwarsa');
    expect(
      auditEventDetail({
        action: 'credential.rejected',
        before: { status: 'PENDING' },
        after: { person: 'BK-1', credentialType: 'SIO', reason: 'Nomor salah' },
      }),
    ).toBe('BK-1 · SIO · alasan: Nomor salah');
    expect(auditEventDetail({ action: 'credential.verified', before: null, after: { person: 'BK-1', credentialType: 'SIO' } })).toBe('BK-1 · SIO');
    expect(auditActionLabel('credential.endorsed')).toBe('Kredensial disahkan');
    expect(auditActionLabel('credential.revoked')).toBe('Kredensial dicabut');
    expect(auditActionLabel('credential.superseded')).toBe('Kredensial digantikan perpanjangan');
    expect(
      auditEventDetail({
        action: 'credential.suspended',
        before: { status: 'ACTIVE' },
        after: { person: 'BK-1', credentialType: 'SIO', status: 'SUSPENDED', reason: 'Pelanggaran' },
      }),
    ).toBe('BK-1 · SIO · alasan: Pelanggaran');
  });

  it('describes an ended Engagement', () => {
    expect(auditActionLabel('engagement.ended')).toBe('Penempatan diakhiri');
    expect(
      auditEventDetail({
        action: 'engagement.ended',
        before: null,
        after: { person: 'BK-1', revokedCredentials: 2, cardRevoked: true },
      }),
    ).toBe('BK-1 · 2 kredensial dicabut · kartu QR dinonaktifkan');
  });
});
