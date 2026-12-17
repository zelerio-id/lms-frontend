import { describe, expect, it } from 'vitest';
import type { ReasonKind } from './compliance';
import { bannerText, nextStep } from './worker-guidance';

describe('nextStep', () => {
  it('gives every reason a next step that tells the worker what to do', () => {
    const kinds: ReasonKind[] = ['MISSING', 'PENDING', 'SUSPENDED', 'EXPIRED', 'EXPIRING', 'DISPENSED'];
    for (const kind of kinds) expect(nextStep(kind).length, kind).toBeGreaterThan(20);
    expect(nextStep('PENDING')).toContain('tidak perlu berbuat apa-apa');
    expect(nextStep('MISSING')).toContain('admin kontraktormu');
  });

  it('points to the course when the worker has one to finish', () => {
    for (const kind of ['MISSING', 'EXPIRED', 'EXPIRING'] as const) expect(nextStep(kind, true), kind).toContain('training di bawah');
    expect(nextStep('PENDING', true)).toBe(nextStep('PENDING'));
  });
});

describe('bannerText', () => {
  it('answers may-I-work for each state, red being the only no', () => {
    expect(bannerText('COMPLIANT').title).toBe('Kamu boleh bekerja');
    expect(bannerText('EXPIRING').title).toBe('Kamu boleh bekerja');
    expect(bannerText('DISPENSED').title).toContain('dispensasi');
    expect(bannerText('NON_COMPLIANT').title).toBe('Belum boleh bekerja');
    expect(bannerText(null).title).toBe('Belum ada penempatan');
  });
});
