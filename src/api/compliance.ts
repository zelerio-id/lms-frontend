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

/** Backend `ExpiryRun`: one day's expiry check for one time zone. */
export interface ExpiryRun {
  id: string;
  timeZone: string;
  /** The local day it is for, `YYYY-MM-DD`. */
  runOn: string;
  startedAt: string;
  finishedAt: string | null;
  engagements: number;
  changed: number;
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

export function useExpiryRuns(tenantId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...root(tenantId), 'expiry-runs'],
    enabled,
    queryFn: async () => (await api<ExpiryRun[]>(`/tenants/${tenantId}/compliance/expiry-runs`)).data,
  });
}

export function useRecomputeCompliance(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api<ComplianceJob>(`/tenants/${tenantId}/compliance/recompute`, { method: 'POST' })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] }),
  });
}
