import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Role, ScopeType } from '@/lib/session';

interface PersonRef {
  id: string;
  email: string;
  name: string | null;
}

/** One row of a Tenant's access list (backend `RoleAssignment`). */
export interface RoleAssignment {
  id: string;
  role: Role;
  scopeType: ScopeType;
  scopeId: string | null;
  /** At ORGANISATION scope, the Organisation scopeId names. */
  organisation: { id: string; name: string } | null;
  /** An Auditor's access period; null for other roles. */
  accessFrom: string | null;
  accessUntil: string | null;
  user: PersonRef;
  grantedBy: PersonRef | null;
  createdAt: string;
}

/** Roles held across the whole tenant, with no scope to pick. */
export const TENANT_WIDE_ROLES = ['TENANT_ADMIN', 'APPROVER', 'VERIFIER', 'INSTRUCTOR', 'ASSESSOR'] as const satisfies Role[];
export type TenantWideRole = (typeof TENANT_WIDE_ROLES)[number];

/**
 * What a grant or an invitation offers (backend `roleOfferSchema`): a
 * tenant-wide role; contractor admin of one Contractor or Subcontractor (and
 * its subtree); or an auditor for a period, over the tenant or one Organisation.
 */
export type RoleOffer =
  | { email: string; role: TenantWideRole }
  | { email: string; role: 'CONTRACTOR_ADMIN'; organisationId: string }
  | { email: string; role: 'AUDITOR'; organisationId?: string; accessFrom?: string; accessUntil: string };
export type GrantRoleInput = RoleOffer;

const PAGE_SIZE = 20;
const key = (tenantId: string) => ['tenants', 'detail', tenantId] as const;

export function useRoleAssignments(tenantId: string, page: number) {
  return useQuery({
    queryKey: [...key(tenantId), 'role-assignments', page],
    queryFn: () =>
      api<RoleAssignment[]>(`/tenants/${tenantId}/role-assignments?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
}

/** Granting or revoking also adds an audit event, so both lists refresh. */
export function useGrantRole(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: GrantRoleInput) =>
      (await api<RoleAssignment>(`/tenants/${tenantId}/role-assignments`, { method: 'POST', body: input })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(tenantId) }),
  });
}

export function useRevokeRole(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (assignmentId: string) => {
      await api(`/tenants/${tenantId}/role-assignments/${assignmentId}`, { method: 'DELETE' });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(tenantId) }),
  });
}
