import { describe, expect, it } from 'vitest';
import { dispensationDays, dispensationStatusLabel } from './dispensations';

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
});
