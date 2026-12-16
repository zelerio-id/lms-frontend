import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ComplianceState, ReasonKind } from '@/lib/compliance';

type Named = { id: string; name: string };

/** Backend `ComplianceStatus`: where one current Engagement stands. */
export interface ComplianceStatus {
  engagementId: string;
  person: { id: string; workerId: string; name: string };
  organisation: Named;
  site: Named;
  position: Named;
  state: ComplianceState;
  reasons: { requirementId: string; credentialType: Named; kind: ReasonKind; expiryDate: string | null }[];
  /** The Site's own day it was computed for. */
  evaluatedOn: string;
  computedAt: string;
}

export interface ComplianceJob {
  id: string;
  source: 'REQUIREMENT' | 'FULL';
  requirementId: string | null;
  status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
  total: number;
  processed: number;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface ComplianceFilters {
  state?: ComplianceState;
  siteId?: string;
  positionId?: string;
  organisationId?: string;
  personId?: string;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'compliance'] as const;

export function useComplianceList(tenantId: string, params: ComplianceFilters & { page: number }, enabled = true) {
  return useQuery({
    queryKey: [...root(tenantId), 'list', params],
    enabled,
    queryFn: () => api<ComplianceStatus[]>(`/tenants/${tenantId}/compliance`, { query: { limit: 20, ...params } }),
    placeholderData: keepPreviousData,
  });
}

/** Every status in scope, for views that need all the reasons at once (the Dispensations behind gap lines). */
export function useAllComplianceStatuses(tenantId: string, filters: ComplianceFilters) {
  return useQuery({
    queryKey: [...root(tenantId), 'list', 'all', filters],
    queryFn: async () => {
      const rows: ComplianceStatus[] = [];
      for (let page = 1, pages = 1; page <= pages; page++) {
        const result = await api<ComplianceStatus[]>(`/tenants/${tenantId}/compliance`, { query: { ...filters, page, limit: 100 } });
        rows.push(...result.data);
        pages = result.meta?.totalPages ?? 1;
      }
      return rows;
    },
  });
}

export function useComplianceSummary(tenantId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'summary'],
    queryFn: async () => (await api<{ counts: Record<ComplianceState, number> }>(`/tenants/${tenantId}/compliance/summary`)).data.counts,
  });
}

/** The latest batch recomputes; polls while one is unfinished. */
export function useComplianceJobs(tenantId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...root(tenantId), 'jobs'],
    enabled,
    queryFn: async () => (await api<ComplianceJob[]>(`/tenants/${tenantId}/compliance/jobs`)).data,
    refetchInterval: (query) => (query.state.data?.some((job) => job.status === 'QUEUED' || job.status === 'RUNNING') ? 1500 : false),
  });
}

export function useRecomputeCompliance(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api<ComplianceJob>(`/tenants/${tenantId}/compliance/recompute`, { method: 'POST' })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] }),
  });
}
