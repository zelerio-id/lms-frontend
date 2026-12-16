import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { setSessionFeatureStage } from '@/lib/session';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  featureStage: number;
  createdAt: string;
}

export interface CreateTenantInput {
  name: string;
  slug: string;
}

/** One entry of a Tenant's audit log (backend `AuditEvent`). */
export interface AuditEvent {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  actor: { id: string; name: string | null; email: string } | null;
  /** A worker who acted on their own login (instead of a User). */
  actorPerson?: { id: string; name: string; workerId: string } | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  occurredAt: string;
}

const PAGE_SIZE = 20;

export function useTenants(page: number) {
  return useQuery({
    queryKey: ['tenants', page],
    queryFn: () => api<Tenant[]>(`/tenants?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
}

export function useTenant(id: string) {
  return useQuery({
    queryKey: ['tenants', 'detail', id],
    queryFn: async () => (await api<Tenant>(`/tenants/${id}`)).data,
  });
}

export function useTenantAuditEvents(id: string, page: number) {
  return useQuery({
    queryKey: ['tenants', 'detail', id, 'audit-events', page],
    queryFn: () => api<AuditEvent[]>(`/tenants/${id}/audit-events?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
}

export function useCreateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTenantInput) =>
      (await api<Tenant>('/tenants', { method: 'POST', body: input })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants'] }),
  });
}

export function useSetFeatureStage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (featureStage: number) =>
      (await api<Tenant>(`/tenants/${id}/feature-stage`, { method: 'PATCH', body: { featureStage } })).data,
    onSuccess: (tenant) => {
      setSessionFeatureStage(id, tenant.featureStage);
      return queryClient.invalidateQueries({ queryKey: ['tenants'] });
    },
  });
}

/** "PT Tambang Contoh" → "pt-tambang-contoh", within the API's 40 characters. */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
}
