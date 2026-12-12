import { describe, expect, it } from 'vitest';
import { credentialBadge, credentialChains, formatDay, isExpired, todayInJakarta } from './credentials';

describe('todayInJakarta', () => {
  it('reads the calendar day in Jakarta, ahead of UTC late in the evening', () => {
    expect(todayInJakarta(new Date('2026-12-11T18:00:00Z'))).toBe('2026-12-12');
    expect(todayInJakarta(new Date('2026-12-11T16:59:00Z'))).toBe('2026-12-11');
  });
});

describe('isExpired', () => {
  it('is valid through the expiry day itself, and never expires without a date', () => {
    expect(isExpired('2026-12-12', '2026-12-12')).toBe(false);
    expect(isExpired('2026-12-11', '2026-12-12')).toBe(true);
    expect(isExpired(null, '2099-01-01')).toBe(false);
  });
});

describe('credentialBadge', () => {
  it('shows what the status and date say', () => {
    expect(credentialBadge('PENDING', '2020-01-01', 'VERIFICATION', '2026-12-12').label).toBe('Menunggu verifikasi');
    expect(credentialBadge('REJECTED', null, null, '2026-12-12').label).toBe('Ditolak');
    expect(credentialBadge('ACTIVE', '2027-01-01', null, '2026-12-12').label).toBe('Aktif');
    expect(credentialBadge('ACTIVE', null, null, '2026-12-12').label).toBe('Aktif');
    expect(credentialBadge('PENDING', null, 'ENDORSEMENT', '2026-12-12').label).toBe('Menunggu pengesahan');
    expect(credentialBadge('SUSPENDED', '2027-01-01', null, '2026-12-12')).toEqual({ label: 'Ditangguhkan', variant: 'outline' });
    expect(credentialBadge('SUPERSEDED', null, null, '2026-12-12')).toEqual({ label: 'Digantikan', variant: 'outline' });
    expect(credentialBadge('REVOKED', null, null, '2026-12-12')).toEqual({ label: 'Dicabut', variant: 'destructive' });
    // A held or revoked one past its date is not "expired": the hold is what matters.
    expect(credentialBadge('REVOKED', '2020-01-01', null, '2026-12-12').label).toBe('Dicabut');
    expect(credentialBadge('ACTIVE', '2026-12-11', null, '2026-12-12')).toEqual({ label: 'Kedaluwarsa', variant: 'destructive' });
  });
});

describe('formatDay', () => {
  it('formats a calendar date without moving it', () => {
    expect(formatDay('2026-01-01')).toContain('2026');
    expect(formatDay('2026-01-01')).toContain('1');
  });
});

describe('credentialChains', () => {
  const row = (id: string, type: string, issueDate: string) => ({ id, credentialType: { id: type }, issueDate });

  it('groups by type, newest first, in the order of each type\'s newest', () => {
    const chains = credentialChains([
      row('a-old', 'A', '2025-01-01'),
      row('b', 'B', '2026-05-01'),
      row('a-new', 'A', '2026-06-01'),
    ]);
    expect(chains.map((chain) => chain.map((r) => r.id))).toEqual([['a-new', 'a-old'], ['b']]);
  });

  it('is empty for no Credentials', () => {
    expect(credentialChains([])).toEqual([]);
  });
});
