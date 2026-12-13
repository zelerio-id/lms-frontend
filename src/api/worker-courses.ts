import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workerApi } from '@/lib/worker-api';
import type { LessonType } from './courses';

export interface WorkerCourseRow {
  enrolmentId: string;
  title: string;
  description: string | null;
  version: number;
  lessonsDone: number;
  lessonsTotal: number;
  assignedAt: string;
  completedOn: string | null;
}

export interface WorkerCourse {
  enrolmentId: string;
  title: string;
  description: string | null;
  version: number;
  completedOn: string | null;
  lessons: { id: string; position: number; title: string; type: LessonType; body: string | null; hasFile: boolean; completed: boolean }[];
}

export function useWorkerCourses() {
  return useQuery({
    queryKey: ['worker', 'courses'],
    queryFn: async () => (await workerApi<WorkerCourseRow[]>('/worker/courses')).data,
  });
}

export function useWorkerCourse(enrolmentId: string) {
  return useQuery({
    queryKey: ['worker', 'courses', enrolmentId],
    queryFn: async () => (await workerApi<WorkerCourse>(`/worker/courses/${enrolmentId}`)).data,
  });
}

/** A short-lived link to the lesson's PDF or video; asked for each time it is needed. */
export function useLessonFile(enrolmentId: string) {
  return useMutation({
    mutationFn: async (lessonId: string) =>
      (await workerApi<{ url: string; contentType: string; expiresAt: string }>(`/worker/courses/${enrolmentId}/lessons/${lessonId}/file`)).data,
  });
}

export function useCompleteLesson(enrolmentId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (lessonId: string) =>
      (await workerApi<{ lessonId: string; lessonsDone: number; lessonsTotal: number; completedOn: string | null }>(
        `/worker/courses/${enrolmentId}/lessons/${lessonId}/complete`,
        { method: 'POST' },
      )).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['worker', 'courses'] }),
  });
}
