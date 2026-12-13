import type { Role, User } from './session';

export const ROLE_LABELS: Record<Role, string> = {
  PLATFORM_ADMIN: 'Admin platform',
  TENANT_ADMIN: 'Admin tenant',
  APPROVER: 'Penyetuju',
  CONTRACTOR_ADMIN: 'Admin kontraktor',
  VERIFIER: 'Verifikator',
  AUDITOR: 'Auditor',
  INSTRUCTOR: 'Instruktur',
  ASSESSOR: 'Asesor',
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

/**
 * May open a tenant's Persons: the platform admin, the tenant's admin, a
 * contractor admin there (their subtree), a verifier or an approver (read only). Mirrors the API.
 */
export function canViewPersons(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN', 'VERIFIER', 'APPROVER']);
}

/** Exports the evidence package: the platform admin, the tenant's admin, or an Auditor there (the API narrows them to their scope and period). */
export function canExportEvidence(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['TENANT_ADMIN', 'AUDITOR']);
}

/** Endorses verified Credentials: an approver, or the platform admin. */
export function canEndorse(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['APPROVER']);
}

/** Decides Dispensations: approvers, or the platform admin. */
export function canDecideDispensations(user: User | undefined, tenantId: string): boolean {
  return canEndorse(user, tenantId);
}

/** Asks for a Dispensation: the tenant's admins and contractor admins. */
export function canRequestDispensations(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN']);
}

/** Suspends, reinstates and revokes Credentials: approvers and tenant admins. */
export function canHoldCredentials(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['TENANT_ADMIN', 'APPROVER']);
}

/** Registers and changes Persons and their Engagements; a verifier only reads. */
export function canManagePersons(user: User | undefined, tenantId: string): boolean {
  return canViewOrganisations(user, tenantId);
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

/** Roles an invitation or a grant can offer. PLATFORM_ADMIN never is. */
export type OfferRole = 'TENANT_ADMIN' | 'APPROVER' | 'VERIFIER' | 'CONTRACTOR_ADMIN' | 'AUDITOR' | 'INSTRUCTOR' | 'ASSESSOR';

const ALL_OFFER_ROLES: readonly OfferRole[] = ['TENANT_ADMIN', 'APPROVER', 'VERIFIER', 'CONTRACTOR_ADMIN', 'AUDITOR', 'INSTRUCTOR', 'ASSESSOR'];

/**
 * The roles the user may invite in a tenant (PRD section 3, mirrored by the
 * API): the platform admin any; a tenant admin all but tenant admin; a
 * contractor admin only contractor admins of Subcontractors below them.
 */
export function invitableRoles(user: User | undefined, tenantId: string): readonly OfferRole[] {
  if (isPlatformAdmin(user)) return ALL_OFFER_ROLES;
  if (hasRoleIn(user, tenantId, ['TENANT_ADMIN'])) return ALL_OFFER_ROLES.filter((role) => role !== 'TENANT_ADMIN');
  if (hasRoleIn(user, tenantId, ['CONTRACTOR_ADMIN'])) return ['CONTRACTOR_ADMIN'];
  return [];
}

/** The Organisations the user is contractor admin of in a tenant (their subtree roots). */
export function ownOrganisationIds(user: User | undefined, tenantId: string): string[] {
  return (user?.roles ?? [])
    .filter((grant) => grant.tenant?.id === tenantId && grant.role === 'CONTRACTOR_ADMIN' && grant.scopeId)
    .map((grant) => grant.scopeId!);
}

/** Writes courses and publishes them: the platform admin or the tenant's admin. Mirrors the API. */
export function canManageCourses(user: User | undefined, tenantId: string): boolean {
  return canViewTenant(user, tenantId);
}

/** Opens the course list and hands courses to workers: the admins above, and contractor admins for their own workers. */
export function canAssignCourses(user: User | undefined, tenantId: string): boolean {
  return isPlatformAdmin(user) || hasRoleIn(user, tenantId, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN']);
}
