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
  user: PersonRef;
  grantedBy: PersonRef | null;
  createdAt: string;
}

/** Roles the platform admin can grant tenant-wide until invitations arrive. */
export const GRANTABLE_ROLES = ['TENANT_ADMIN', 'APPROVER', 'VERIFIER', 'AUDITOR'] as const satisfies Role[];
export type GrantableRole = (typeof GRANTABLE_ROLES)[number];

export interface GrantRoleInput {
  email: string;
  role: GrantableRole;
}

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
