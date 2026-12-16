import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workerApi } from '@/lib/worker-api';
import type { LessonType } from './courses';

export interface WorkerCourseRow {
  coverUrl: string | null;
  enrolmentId: string;
  courseId: string;
  title: string;
  description: string | null;
  version: number;
  lessonsDone: number;
  lessonsTotal: number;
  assignedAt: string;
  completedOn: string | null;
  dueOn: string | null;
  /** Titles of earlier courses still to finish before this one opens. */
  waitingFor: string[];
}

export interface WorkerCourse {
  coverUrl: string | null;
  enrolmentId: string;
  title: string;
  description: string | null;
  version: number;
  completedOn: string | null;
  dueOn: string | null;
  waitingFor: string[];
  lessons: { id: string; position: number; title: string; type: LessonType; body: string | null; hasFile: boolean; completed: boolean }[];
  quiz: WorkerQuizSummary | null;
}

export interface WorkerQuizSummary {
  title: string;
  passMark: number;
  timeLimitMinutes: number | null;
  maxAttempts: number | null;
  attemptsLeft: number | null;
  passed: boolean;
  availableAt: string | null;
  open: { id: string; number: number; deadline: string | null } | null;
  attempts: { number: number; score: number; passed: boolean; timedOut: boolean; submittedAt: string }[];
}

/** An attempt as the worker gets it: no key anywhere. */
export interface WorkerAttempt {
  id: string;
  number: number;
  startedAt: string;
  deadline: string | null;
  questions: { id: string; kind: 'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE'; text: string; options: { id: string; text: string }[] }[];
}

export interface AttemptResult {
  number: number;
  score: number;
  passMark: number;
  passed: boolean;
  timedOut: boolean;
  attemptsLeft: number | null;
  completedOn: string | null;
  wrong: { questionId: string; text: string; correct: string[] }[] | null;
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
    // A finished course can issue a Credential, so the worker's status and Credentials change too.
    onSuccess: () => client.invalidateQueries({ queryKey: ['worker'] }),
  });
}

export function useStartAttempt(enrolmentId: string) {
  return useMutation({
    mutationFn: async () => (await workerApi<WorkerAttempt>(`/worker/courses/${enrolmentId}/quiz/attempts`, { method: 'POST' })).data,
  });
}

export function useSubmitAttempt(enrolmentId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ attemptId, answers }: { attemptId: string; answers: Record<string, string[]> }) =>
      (await workerApi<AttemptResult>(`/worker/courses/${enrolmentId}/quiz/attempts/${attemptId}/submit`, { method: 'POST', body: { answers } })).data,
    // A finished course can issue a Credential, so the worker's status and Credentials change too.
    onSuccess: () => client.invalidateQueries({ queryKey: ['worker'] }),
  });
}

export interface WorkerCatalogRow {
  coverUrl: string | null;
  courseId: string;
  title: string;
  description: string | null;
  lessonsTotal: number;
  hasQuiz: boolean;
  /** Titles of earlier courses; the worker may sign up, but lessons open after them. */
  prerequisites: string[];
}

/** Published courses the worker may sign up for themselves. */
export function useWorkerCatalog() {
  return useQuery({
    queryKey: ['worker', 'courses', 'available'],
    queryFn: async () => (await workerApi<WorkerCatalogRow[]>('/worker/courses/available')).data,
  });
}

export function useSignUpForCourse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (courseId: string) => (await workerApi<{ enrolmentId: string }>(`/worker/courses/available/${courseId}/enrol`, { method: 'POST' })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['worker', 'courses'] }),
  });
}
