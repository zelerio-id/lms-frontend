import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { GapReason, RequirementState } from '@/lib/requirements';

type Named = { id: string; name: string };

/** Backend `Requirement`: one line of the Competency matrix. */
export interface Requirement {
  id: string;
  position: Named;
  site: Named;
  area: Named | null;
  unitClass: Named | null;
  credentialType: Named;
  /** `YYYY-MM-DD`. */
  effectiveDate: string;
  active: boolean;
  state: RequirementState;
  /** False when narrowed to an Area or Unit class: the gap report cannot check those yet. */
  evaluated: boolean;
  createdBy: Named;
  createdAt: string;
}

export interface CreateRequirementInput {
  positionId: string;
  siteId: string;
  areaId?: string;
  unitClassId?: string;
  credentialTypeId: string;
  /** Defaults to today on the server. */
  effectiveDate?: string;
}

/** Backend `GapLine`: one Credential a current Engagement lacks. */
export interface GapLine {
  engagementId: string;
  person: { id: string; workerId: string; name: string };
  organisation: Named;
  site: Named;
  position: Named;
  credentialType: Named;
  requirementId: string;
  requirementEffectiveDate: string;
  /** UNMET counts against the worker today; UPCOMING ("akan wajib") only from its date. */
  kind: 'UNMET' | 'UPCOMING';
  reason: GapReason;
}

export interface GapFilters {
  siteId?: string;
  positionId?: string;
  organisationId?: string;
  personId?: string;
  credentialTypeId?: string;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'requirements'] as const;

export function useRequirements(
  tenantId: string,
  params: { siteId?: string; positionId?: string; credentialTypeId?: string; state?: RequirementState; page: number },
) {
  return useQuery({
    queryKey: [...root(tenantId), 'list', params],
    queryFn: () => api<Requirement[]>(`/tenants/${tenantId}/requirements`, { query: { ...params, limit: 20 } }),
    placeholderData: keepPreviousData,
  });
}

/** Every Requirement of the Tenant, for the grid: it needs all rows at once. */
export function useAllRequirements(tenantId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...root(tenantId), 'all'],
    enabled,
    queryFn: async () => {
      const rows: Requirement[] = [];
      for (let page = 1, pages = 1; page <= pages; page++) {
        const result = await api<Requirement[]>(`/tenants/${tenantId}/requirements`, { query: { page, limit: 100 } });
        rows.push(...result.data);
        pages = result.meta?.totalPages ?? 1;
      }
      return rows;
    },
  });
}

/** A change to the matrix also changes every gap, and adds audit events. */
function useInvalidate(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useCreateRequirement(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: CreateRequirementInput) =>
      (await api<Requirement>(`/tenants/${tenantId}/requirements`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useUpdateRequirement(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: { id: string; active?: boolean; effectiveDate?: string }) =>
      (
        await api<Requirement>(`/tenants/${tenantId}/requirements/${input.id}`, {
          method: 'PATCH',
          body: { active: input.active, effectiveDate: input.effectiveDate },
        })
      ).data,
    onSuccess: invalidate,
  });
}

/** One line per missing Credential of each current Engagement. */
export function useGapLines(tenantId: string, params: GapFilters & { page: number; limit?: number }, enabled = true) {
  return useQuery({
    queryKey: [...root(tenantId), 'gaps', params],
    enabled,
    queryFn: () => api<GapLine[]>(`/tenants/${tenantId}/gaps`, { query: { limit: 20, ...params } }),
    placeholderData: keepPreviousData,
  });
}

/**
 * Every gap line in scope, for the view by Credential type: the API groups by
 * Person, Position, Contractor or Site only, so the grouping is done here. If
 * Tenants grow to thousands of gaps, add that grouping to the API instead.
 */
export function useAllGapLines(tenantId: string, filters: GapFilters) {
  return useQuery({
    queryKey: [...root(tenantId), 'gaps', 'all', filters],
    queryFn: async () => {
      const lines: GapLine[] = [];
      for (let page = 1, pages = 1; page <= pages; page++) {
        const result = await api<GapLine[]>(`/tenants/${tenantId}/gaps`, { query: { ...filters, page, limit: 100 } });
        lines.push(...result.data);
        pages = result.meta?.totalPages ?? 1;
      }
      return lines;
    },
  });
}
