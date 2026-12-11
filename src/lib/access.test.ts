import { describe, expect, it } from 'vitest';
import { canViewTenant, hasRole, isPlatformAdmin, roleLabel, tenantsWhere } from './access';
import type { User, UserRole } from './session';

const tenantA = { id: 'a', name: 'PT A', slug: 'pt-a' };
const tenantB = { id: 'b', name: 'PT B', slug: 'pt-b' };

const user = (...roles: Omit<UserRole, 'id' | 'scopeId'>[]): User => ({
  id: 'u',
  email: 'u@example.com',
  name: null,
  active: true,
  createdAt: '2026-12-11T00:00:00.000Z',
  roles: roles.map((role, index) => ({ id: String(index), scopeId: null, ...role })),
});

const platformAdmin = user({ role: 'PLATFORM_ADMIN', scopeType: 'PLATFORM', tenant: null });
const adminOfA = user(
  { role: 'TENANT_ADMIN', scopeType: 'TENANT', tenant: tenantA },
  { role: 'VERIFIER', scopeType: 'TENANT', tenant: tenantB },
);

describe('access checks', () => {
  it('recognises the platform admin', () => {
    expect(isPlatformAdmin(platformAdmin)).toBe(true);
    expect(isPlatformAdmin(adminOfA)).toBe(false);
    expect(isPlatformAdmin(undefined)).toBe(false);
  });

  it('checks a role in any scope', () => {
    expect(hasRole(adminOfA, ['VERIFIER'])).toBe(true);
    expect(hasRole(user(), ['VERIFIER'])).toBe(false);
  });

  it('lets the platform admin and that tenant admin view a tenant', () => {
    expect(canViewTenant(platformAdmin, 'b')).toBe(true);
    expect(canViewTenant(adminOfA, 'a')).toBe(true);
    expect(canViewTenant(adminOfA, 'b')).toBe(false);
  });

  it('lists the tenants where a role is held, once each', () => {
    const twice = user(
      { role: 'TENANT_ADMIN', scopeType: 'TENANT', tenant: tenantA },
      { role: 'APPROVER', scopeType: 'TENANT', tenant: tenantA },
    );
    expect(tenantsWhere(twice, ['TENANT_ADMIN', 'APPROVER'])).toEqual([tenantA]);
    expect(tenantsWhere(adminOfA, ['TENANT_ADMIN'])).toEqual([tenantA]);
  });

  it('labels roles in Indonesian, falling back to the code', () => {
    expect(roleLabel('TENANT_ADMIN')).toBe('Admin tenant');
    expect(roleLabel('SOMETHING_NEW')).toBe('SOMETHING_NEW');
  });
});
