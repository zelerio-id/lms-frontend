import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { workerApi } from '@/lib/worker-api';

/** Backend `LearningReport`: a worker's trainings and what is left for their grade. */
export interface LearningReport {
  grade: string | null;
  position: string | null;
  site: string | null;
  trainings: {
    id: string;
    source: 'ELEARNING' | 'CLASSROOM' | 'IMPORTED';
    title: string;
    date: string;
    pre: number | null;
    post: number | null;
    effectiveness: number | null;
    practical: 'C' | 'NC' | null;
    passed: boolean;
  }[];
  target: {
    trainings: { courseId: string; title: string; done: boolean }[];
    competencies: { id: string; code: string; name: string; done: boolean }[];
  } | null;
}

export function usePersonLearningReport(tenantId: string, personId: string) {
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId, 'persons', personId, 'learning-report'],
    queryFn: async () => (await api<LearningReport>(`/tenants/${tenantId}/persons/${personId}/learning-report`)).data,
  });
}

/** The signed-in worker's own report. */
export function useWorkerLearningReport() {
  return useQuery({
    queryKey: ['worker', 'learning-report'],
    queryFn: async () => (await workerApi<LearningReport>('/worker/learning-report')).data,
  });
}
