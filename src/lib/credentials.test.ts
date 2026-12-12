import { describe, expect, it } from 'vitest';
import { credentialBadge, formatDay, isExpired, todayInJakarta } from './credentials';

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
    expect(credentialBadge('PENDING', '2020-01-01', '2026-12-12').label).toBe('Menunggu verifikasi');
    expect(credentialBadge('REJECTED', null, '2026-12-12').label).toBe('Ditolak');
    expect(credentialBadge('ACTIVE', '2027-01-01', '2026-12-12').label).toBe('Aktif');
    expect(credentialBadge('ACTIVE', null, '2026-12-12').label).toBe('Aktif');
    expect(credentialBadge('ACTIVE', '2026-12-11', '2026-12-12')).toEqual({ label: 'Kedaluwarsa', variant: 'destructive' });
  });
});

describe('formatDay', () => {
  it('formats a calendar date without moving it', () => {
    expect(formatDay('2026-01-01')).toContain('2026');
    expect(formatDay('2026-01-01')).toContain('1');
  });
});
