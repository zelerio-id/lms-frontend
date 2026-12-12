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
  user: PersonRef;
  grantedBy: PersonRef | null;
  createdAt: string;
}

/** Roles held across the whole tenant; invitations offer these. */
export const GRANTABLE_ROLES = ['TENANT_ADMIN', 'APPROVER', 'VERIFIER', 'AUDITOR'] as const satisfies Role[];
export type GrantableRole = (typeof GRANTABLE_ROLES)[number];

/** A tenant-wide role, or contractor admin of one Contractor or Subcontractor (and its subtree). */
export type GrantRoleInput =
  | { email: string; role: GrantableRole }
  | { email: string; role: 'CONTRACTOR_ADMIN'; organisationId: string };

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
