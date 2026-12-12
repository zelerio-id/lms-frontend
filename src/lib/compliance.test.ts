import { describe, expect, it } from 'vitest';
import { COMPLIANCE_STATE_LABELS, COMPLIANCE_STATES, reasonText } from './compliance';

describe('reasonText', () => {
  const type = { name: 'SIO' };
  it('says what is wrong for each kind of reason', () => {
    expect(reasonText({ kind: 'MISSING', credentialType: type, expiryDate: null })).toBe('SIO: belum punya');
    expect(reasonText({ kind: 'PENDING', credentialType: type, expiryDate: null })).toBe('SIO: menunggu verifikasi atau pengesahan');
    expect(reasonText({ kind: 'SUSPENDED', credentialType: type, expiryDate: null })).toBe('SIO: ditangguhkan');
  });

  it('names the day for an expired or expiring Credential', () => {
    expect(reasonText({ kind: 'EXPIRED', credentialType: type, expiryDate: '2026-12-11' })).toBe('SIO: kedaluwarsa 11 Des 2026');
    expect(reasonText({ kind: 'EXPIRING', credentialType: type, expiryDate: '2027-01-11' })).toBe('SIO: berakhir 11 Jan 2027');
  });
});

describe('states', () => {
  it('lists the worst first and labels each', () => {
    expect(COMPLIANCE_STATES[0]).toBe('NON_COMPLIANT');
    expect(COMPLIANCE_STATE_LABELS.NON_COMPLIANT).toBe('Tidak patuh');
    expect(Object.keys(COMPLIANCE_STATE_LABELS)).toHaveLength(COMPLIANCE_STATES.length);
  });
});
