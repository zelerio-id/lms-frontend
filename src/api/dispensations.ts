import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { DispensationStatus } from '@/lib/dispensations';

type Named = { id: string; name: string };

/** Backend `Dispensation`. */
export interface Dispensation {
  id: string;
  person: { id: string; workerId: string; name: string };
  site: Named;
  requirement: { id: string; credentialType: Named; position: Named };
  reason: string;
  startDate: string;
  endDate: string;
  status: DispensationStatus;
  inForce: boolean;
  requestedBy: Named;
  requestedAt: string;
  decidedBy: Named | null;
  decidedAt: string | null;
  decisionReason: string | null;
  withdrawnBy: Named | null;
  withdrawnAt: string | null;
  withdrawnReason: string | null;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'dispensations'] as const;

/** A change here moves Compliance statuses too, so refresh everything under the Tenant. */
function useInvalidate(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useDispensationList(tenantId: string, params: { status?: DispensationStatus; page: number }) {
  return useQuery({
    queryKey: [...root(tenantId), 'list', params],
    queryFn: () => api<Dispensation[]>(`/tenants/${tenantId}/dispensations`, { query: { limit: 20, ...params } }),
    placeholderData: keepPreviousData,
  });
}

/** One Person's Dispensations, newest first, to see which Requirements already have a live one. */
export function usePersonDispensations(tenantId: string, personId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...root(tenantId), 'person', personId],
    queryFn: async () => (await api<Dispensation[]>(`/tenants/${tenantId}/dispensations`, { query: { personId, limit: 100 } })).data,
    enabled,
  });
}

export function useCreateDispensation(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: { personId: string; requirementId: string; reason: string; startDate?: string; endDate: string }) =>
      (await api<Dispensation>(`/tenants/${tenantId}/dispensations`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useApproveDispensation(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (id: string) => (await api<Dispensation>(`/tenants/${tenantId}/dispensations/${id}/approve`, { method: 'POST' })).data,
    onSuccess: invalidate,
  });
}

/** Rejecting a request or ending one early; both need a reason. */
export function useReasonedDispensation(tenantId: string, kind: 'reject' | 'withdraw') {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: { id: string; reason: string }) =>
      (await api<Dispensation>(`/tenants/${tenantId}/dispensations/${input.id}/${kind}`, { method: 'POST', body: { reason: input.reason } })).data,
    onSuccess: invalidate,
  });
}

export function useDispensationSettings(tenantId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'settings'],
    queryFn: async () => (await api<{ maxDays: number }>(`/tenants/${tenantId}/dispensation-settings`)).data,
  });
}

export function useUpdateDispensationSettings(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (maxDays: number) =>
      (await api<{ maxDays: number }>(`/tenants/${tenantId}/dispensation-settings`, { method: 'PATCH', body: { maxDays } })).data,
    onSuccess: invalidate,
  });
}
