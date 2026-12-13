import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ActionCredential } from '@/api/actions';
import type { ComplianceState, ReasonKind } from '@/lib/compliance';

export type StateCounts = Record<ComplianceState, number>;
export interface DashboardGroup {
  id: string;
  name: string;
  total: number;
  counts: StateCounts;
}

/** Backend `Dashboard`: the compliance picture of one Tenant for the caller's scope. */
export interface Dashboard {
  asOf: string;
  total: number;
  counts: StateCounts;
  bySite: DashboardGroup[];
  byOrganisation: DashboardGroup[];
  byPosition: DashboardGroup[];
  gaps: { credentialType: { id: string; name: string }; kind: ReasonKind; workers: number }[];
  expiring: { total: number; items: ActionCredential[] };
  verificationQueue: { total: number; awaitingVerification: number; awaitingEndorsement: number; items: ActionCredential[] };
  dispensations: {
    total: number;
    items: { id: string; person: { id: string; workerId: string; name: string }; site: { id: string; name: string }; credentialType: { id: string; name: string }; endDate: string }[];
  };
}

export interface DashboardFilters {
  siteId?: string;
  organisationId?: string;
  positionId?: string;
}

export function useDashboard(tenantId: string, filters: DashboardFilters) {
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId, 'dashboard', filters],
    queryFn: async () => (await api<Dashboard>(`/tenants/${tenantId}/dashboard`, { query: { ...filters } })).data,
    placeholderData: keepPreviousData,
  });
}
