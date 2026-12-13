import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Visit {
  id: string;
  site: { id: string; name: string };
  name: string;
  company: string;
  hostName: string;
  visitDate: string;
  briefedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface VisitInput {
  siteId: string;
  name: string;
  company: string;
  hostName: string;
  visitDate?: string;
}

export interface PublicVisit {
  name: string;
  company: string;
  hostName: string;
  siteName: string;
  visitDate: string;
  briefedAt: string | null;
  briefing: { title: string; lessons: { title: string; body: string }[] };
}

export interface VisitorPass {
  token: string;
  verifyUrl: string;
  qrSvg: string;
  expiresAt: string;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'visitors'] as const;
const base = (tenantId: string) => `/tenants/${tenantId}/visitors`;

export function useVisits(tenantId: string) {
  return useQuery({
    queryKey: root(tenantId),
    queryFn: async () => (await api<Visit[]>(base(tenantId))).data,
  });
}

function useChange<T, V>(tenantId: string, run: (variables: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => client.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] }),
  });
}

/** Registers a visit; the answer carries the link to send to the visitor. */
export function useCreateVisit(tenantId: string) {
  return useChange(tenantId, async (input: VisitInput) =>
    (await api<Visit & { link: string }>(base(tenantId), { method: 'POST', body: input })).data,
  );
}

export function useVisitLink(tenantId: string) {
  return useChange(tenantId, async (visitId: string) => (await api<{ link: string }>(`${base(tenantId)}/${visitId}/link`, { method: 'POST' })).data);
}

export function useCancelVisit(tenantId: string) {
  return useChange(tenantId, async (visitId: string) => (await api<Visit>(`${base(tenantId)}/${visitId}`, { method: 'DELETE' })).data);
}

/** What the visitor opens from the link: no sign-in. */
export function usePublicVisit(token: string) {
  return useQuery({
    queryKey: ['visit', token],
    retry: false,
    queryFn: async () => (await api<PublicVisit>(`/visitor/${encodeURIComponent(token)}`, { anonymous: true })).data,
  });
}

export function useAcknowledgeVisit(token: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api<VisitorPass>(`/visitor/${encodeURIComponent(token)}/acknowledge`, { method: 'POST', anonymous: true })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['visit', token] }),
  });
}
