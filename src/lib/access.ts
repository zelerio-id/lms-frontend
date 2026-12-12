import type { Role, User } from './session';

export const ROLE_LABELS: Record<Role, string> = {
  PLATFORM_ADMIN: 'Admin platform',
  TENANT_ADMIN: 'Admin tenant',
  APPROVER: 'Penyetuju',
  CONTRACTOR_ADMIN: 'Admin kontraktor',
  VERIFIER: 'Verifikator',
  AUDITOR: 'Auditor',
};

/** An unknown role (from a newer backend) shows as its raw code. */
export function roleLabel(role: string): string {
  return ROLE_LABELS[role as Role] ?? role;
}

/** Whether the user holds any of `roles`, in any scope. */
export function hasRole(user: User | undefined, roles: readonly Role[]): boolean {
  return !!user?.roles.some((grant) => roles.includes(grant.role));
}

export function isPlatformAdmin(user: User | undefined): boolean {
  return hasRole(user, ['PLATFORM_ADMIN']);
}

/** Whether the user holds one of `roles` in the given Tenant (any scope in it). */
export function hasRoleIn(user: User | undefined, tenantId: string, roles: readonly Role[]): boolean {
  return !!user?.roles.some((grant) => grant.tenant?.id === tenantId && roles.includes(grant.role));
}

/** May open a tenant's page: the platform admin, or that tenant's admin. Mirrors the API. */
export function canViewTenant(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['TENANT_ADMIN']);
}

/**
 * May open a tenant's Organisation tree: the platform admin, the tenant's
 * admin (all of it) or a contractor admin there (their subtree). Mirrors the API.
 */
export function canViewOrganisations(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN']);
}

/** Sees and changes the whole tree, not just a subtree. */
export function canManageAllOrganisations(user: User | undefined, tenantId: string): boolean {
  return canViewTenant(user, tenantId);
}

/** The Tenants where the user holds one of `roles`, once each, in grant order. */
export function tenantsWhere(user: User | undefined, roles: readonly Role[]) {
  const seen = new Map<string, { id: string; name: string; slug: string }>();
  for (const grant of user?.roles ?? []) {
    if (grant.tenant && roles.includes(grant.role)) seen.set(grant.tenant.id, grant.tenant);
  }
  return [...seen.values()];
}
