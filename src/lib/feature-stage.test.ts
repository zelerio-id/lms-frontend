import { describe, expect, it } from 'vitest';
import { tenantGroup } from '@/components/layout/nav-links';
import { pageInStage, stageOf } from './feature-stage';
import type { User } from './session';

const admin = (featureStage?: number): User => ({
  id: 'u',
  email: 'u@example.com',
  name: null,
  active: true,
  createdAt: '2026-12-11T00:00:00.000Z',
  roles: [{ id: 'r', role: 'TENANT_ADMIN', scopeType: 'TENANT', scopeId: null, tenant: { id: 'a', name: 'PT A', slug: 'pt-a', featureStage } }],
});
const pagesAt = (stage?: number) =>
  tenantGroup(admin(stage))[0]!.items[0]!.items!.map((item) => String(item.url).replace('/tenants/a', '').replace('/', ''));

describe('feature stage', () => {
  it('shows only what online learning needs at stage 1', () => {
    expect(pagesAt(1)).toEqual(['', 'organisations', 'persons', 'courses', 'credential-types', 'sites', 'positions']);
  });

  it('adds classroom pages at stage 2', () => {
    expect(pagesAt(2)).toEqual(expect.arrayContaining(['classes', 'assessments', 'sops']));
    expect(pagesAt(2)).not.toContain('compliance');
  });

  it('adds compliance at stage 3 but not the field pages', () => {
    expect(pagesAt(3)).toEqual(expect.arrayContaining(['compliance', 'evidence-export']));
    expect(pagesAt(3)).not.toContain('kiosks');
  });

  it('shows everything at stage 4 and for a session without a stage', () => {
    expect(pagesAt(4)).toEqual(pagesAt(undefined));
    expect(pagesAt(4)).toContain('visitors');
    expect(stageOf(admin(), 'a')).toBe(4);
  });

  it('never hides the endorsement queue or a page outside a tenant', () => {
    expect(pageInStage('/tenants/a/credential-endorsement', 1)).toBe(true);
    expect(pageInStage('/', 1)).toBe(true);
  });
});
