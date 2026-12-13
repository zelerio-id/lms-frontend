import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { workerApi } from '@/lib/worker-api';

interface Named {
  id: string;
  name: string;
}

export interface SopSummary {
  id: string;
  active: boolean;
  title: string;
  version: number;
  dueDate: string;
  site: Named | null;
  position: Named | null;
  organisation: Named | null;
  earns: Named | null;
  audience: number;
  acknowledged: number;
}

export interface SopDetail extends SopSummary {
  versions: { id: string; version: number; title: string; dueDate: string; publishedAt: string }[];
}

export interface SopReport {
  sop: { id: string; title: string; version: number; dueDate: string };
  byOrganisation: { organisation: Named; total: number; acknowledged: number }[];
  rows: { person: { id: string; workerId: string; name: string }; organisation: Named; acknowledgedAt: string | null; overdue: boolean }[];
}

export interface SopInput {
  title: string;
  attachmentId: string;
  dueDate: string;
  earnsCredentialTypeId?: string | null;
  siteId?: string | null;
  positionId?: string | null;
  organisationId?: string | null;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'sops'] as const;
const base = (tenantId: string) => `/tenants/${tenantId}/sops`;

export function useSops(tenantId: string) {
  return useQuery({ queryKey: [...root(tenantId), 'list'], queryFn: async () => (await api<SopSummary[]>(base(tenantId))).data });
}

export function useSopReport(tenantId: string, sopId: string | null) {
  return useQuery({
    queryKey: [...root(tenantId), 'report', sopId],
    enabled: sopId !== null,
    queryFn: async () => (await api<SopReport>(`${base(tenantId)}/${sopId}/report`)).data,
  });
}

function useChange<T, V>(tenantId: string, run: (variables: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => client.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] }),
  });
}

export function useCreateSop(tenantId: string) {
  return useChange(tenantId, async (input: SopInput) => (await api<SopDetail>(base(tenantId), { method: 'POST', body: input })).data);
}

export function usePublishSopVersion(tenantId: string, sopId: string) {
  return useChange(tenantId, async (input: { attachmentId: string; dueDate: string; title?: string }) =>
    (await api<SopDetail>(`${base(tenantId)}/${sopId}/versions`, { method: 'POST', body: input })).data,
  );
}

export function useSetSopActive(tenantId: string) {
  return useChange(tenantId, async (input: { sopId: string; active: boolean }) =>
    (await api<SopDetail>(`${base(tenantId)}/${input.sopId}`, { method: 'PATCH', body: { active: input.active } })).data,
  );
}

// ---- the worker's side -----------------------------------------------------

export interface WorkerSop {
  id: string;
  title: string;
  version: number;
  dueDate: string;
  acknowledgedAt: string | null;
  overdue: boolean;
}

export function useWorkerSops() {
  return useQuery({ queryKey: ['worker', 'sops'], queryFn: async () => (await workerApi<WorkerSop[]>('/worker/sops')).data });
}

export function useSopFile() {
  return useMutation({ mutationFn: async (sopId: string) => (await workerApi<{ url: string }>(`/worker/sops/${sopId}/file`)).data });
}

export function useAcknowledgeSop() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (sopId: string) => (await workerApi<{ acknowledgedAt: string }>(`/worker/sops/${sopId}/acknowledge`, { method: 'POST', body: { confirmed: true } })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['worker'] }),
  });
}
