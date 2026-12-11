import { describe, expect, it } from 'vitest';
import { auditActionLabel } from './audit-actions';

describe('auditActionLabel', () => {
  it('labels a known action in Indonesian', () => {
    expect(auditActionLabel('tenant.created')).toBe('Tenant dibuat');
  });

  it('falls back to the raw code for an unknown action', () => {
    expect(auditActionLabel('person.archived')).toBe('person.archived');
  });
});
