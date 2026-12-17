import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { workerApi } from '@/lib/worker-api';

export interface Competency {
  id: string;
  code: string;
  name: string;
  group: string;
  level: string | null;
  active: boolean;
}

export interface CompetencyInput {
  code: string;
  name: string;
  group: string;
  level: string | null;
}

export const COMPETENCIES_PAGE_SIZE = 20;

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'competencies'] as const;

/** One page of the Tenant's Competencies; `q` matches code or name, `group` is exact. */
export function useCompetencies(tenantId: string, params: { page: number; q: string; group: string }) {
  const q = params.q.trim();
  return useQuery({
    queryKey: [...root(tenantId), 'list', params.page, q, params.group],
    queryFn: () =>
      api<Competency[]>(`/tenants/${tenantId}/competencies`, {
        query: { page: params.page, limit: COMPETENCIES_PAGE_SIZE, q, group: params.group },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useCompetencyGroups(tenantId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'groups'],
    queryFn: async () => (await api<string[]>(`/tenants/${tenantId}/competencies/groups`)).data,
  });
}

/** Changes also add audit events, so the tenant's other data refreshes too. */
function useInvalidate(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useCreateCompetency(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: CompetencyInput) =>
      (await api<Competency>(`/tenants/${tenantId}/competencies`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useUpdateCompetency(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async ({ id, ...input }: { id: string } & Partial<CompetencyInput & { active: boolean }>) =>
      (await api<Competency>(`/tenants/${tenantId}/competencies/${id}`, { method: 'PATCH', body: input })).data,
    onSuccess: invalidate,
  });
}

type TrainedCourse = { id: string; title: string };

/** A Competency a worker got from finishing a course. */
export interface TrainedCompetency {
  id: string;
  competencyId: string;
  code: string;
  name: string;
  group: string;
  status: 'TRAINED';
  completedOn: string;
  course: TrainedCourse;
}

export interface TrainedWorker {
  id: string;
  person: { id: string; workerId: string; name: string };
  status: 'TRAINED';
  completedOn: string;
  course: TrainedCourse;
}

export function usePersonCompetencies(tenantId: string, personId: string) {
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId, 'persons', personId, 'competencies'],
    queryFn: async () => (await api<TrainedCompetency[]>(`/tenants/${tenantId}/persons/${personId}/competencies`)).data,
  });
}

export function useCompetencyWorkers(tenantId: string, competencyId: string | undefined) {
  return useQuery({
    queryKey: [...root(tenantId), 'workers', competencyId],
    enabled: Boolean(competencyId),
    queryFn: async () => (await api<TrainedWorker[]>(`/tenants/${tenantId}/competencies/${competencyId}/workers`)).data,
  });
}

/** The signed-in worker's own trained Competencies. */
export function useWorkerCompetencies() {
  return useQuery({
    queryKey: ['worker', 'competencies'],
    queryFn: async () => (await workerApi<TrainedCompetency[]>('/worker/competencies')).data,
  });
}
