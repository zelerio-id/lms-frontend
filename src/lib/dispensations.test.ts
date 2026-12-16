import { describe, expect, it } from 'vitest';
import { dispensationDays, dispensationStatusLabel, liveDispensation, withdrawLabel } from './dispensations';

describe('dispensations', () => {
  it('counts both ends of the period', () => {
    expect(dispensationDays('2026-12-12', '2026-12-12')).toBe(1);
    expect(dispensationDays('2026-12-12', '2027-01-10')).toBe(30);
  });

  it('labels an approved one by whether it is in force', () => {
    expect(dispensationStatusLabel('APPROVED', true)).toBe('Berlaku');
    expect(dispensationStatusLabel('APPROVED', false)).toBe('Disetujui, belum mulai');
    expect(dispensationStatusLabel('PENDING', false)).toBe('Menunggu persetujuan');
  });

  it('finds the one that blocks a new request for the same Requirement', () => {
    const row = { status: 'PENDING' as const, endDate: '2026-12-20', requirement: { id: 'sio' } };
    expect(liveDispensation([row], 'sio', '2026-12-13')).toBe(row);
    expect(liveDispensation([row], 'induksi', '2026-12-13')).toBeUndefined();
    expect(liveDispensation([{ ...row, status: 'REJECTED' }], 'sio', '2026-12-13')).toBeUndefined();
    // The API still refuses a second request while one waits, even past its dates.
    expect(liveDispensation([row], 'sio', '2026-12-21')).toBe(row);
    expect(liveDispensation([{ ...row, status: 'APPROVED' }], 'sio', '2026-12-20')).toBeDefined();
    expect(liveDispensation([{ ...row, status: 'APPROVED' }], 'sio', '2026-12-21')).toBeUndefined();
  });

  it('offers "Cabut" only once approved, and "Tarik" only to those who ask', () => {
    const approver = { canDecide: true, canRequest: false, isAdmin: false, isOwn: true };
    const platform = { canDecide: true, canRequest: true, isAdmin: true, isOwn: false };
    const tenantAdmin = { canDecide: false, canRequest: true, isAdmin: true, isOwn: false };
    const contractor = { canDecide: false, canRequest: true, isAdmin: false, isOwn: true };
    const verifier = { canDecide: false, canRequest: false, isAdmin: false, isOwn: true };
    expect([approver, platform, tenantAdmin, contractor, verifier].map((who) => withdrawLabel('PENDING', who))).toEqual([null, 'Tarik', 'Tarik', 'Tarik', null]);
    expect([approver, platform, tenantAdmin, contractor, verifier].map((who) => withdrawLabel('APPROVED', who))).toEqual(['Cabut', 'Cabut', 'Cabut', null, null]);
    expect(withdrawLabel('WITHDRAWN', platform)).toBeNull();
    // A contractor admin takes back only their own request.
    expect(withdrawLabel('PENDING', { ...contractor, isOwn: false })).toBeNull();
  });
});
