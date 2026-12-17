import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { workerApi } from '@/lib/worker-api';

export type Feedback = { rating: number; comment: string | null };

const key = (enrolmentId: string) => ['worker', 'courses', enrolmentId, 'feedback'] as const;

/** The signed-in worker's rating of a course they finished; null until they give one. */
export function useWorkerFeedback(enrolmentId: string) {
  return useQuery({
    queryKey: key(enrolmentId),
    queryFn: async () => (await workerApi<{ feedback: Feedback | null }>(`/worker/courses/${enrolmentId}/feedback`)).data.feedback,
  });
}

export function useSaveFeedback(enrolmentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: Feedback) =>
      (await workerApi<{ feedback: Feedback }>(`/worker/courses/${enrolmentId}/feedback`, { method: 'PUT', body })).data.feedback,
    onSuccess: (saved) => queryClient.setQueryData(key(enrolmentId), saved),
  });
}

/** Backend `CourseFeedbackSummary`, for tenant admins. */
export interface FeedbackSummary {
  count: number;
  average: number | null;
  comments: { id: string; rating: number; comment: string; date: string; person: { workerId: string; name: string } }[];
}

export function useCourseFeedback(tenantId: string, courseId: string) {
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId, 'courses', courseId, 'feedback'],
    queryFn: async () => (await api<FeedbackSummary>(`/tenants/${tenantId}/courses/${courseId}/feedback`)).data,
  });
}
