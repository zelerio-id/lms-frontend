import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Attachment } from './attachments';

export type LessonType = 'TEXT' | 'PDF' | 'VIDEO';
export type VersionStatus = 'DRAFT' | 'PUBLISHED';

export interface Lesson {
  id: string;
  position: number;
  title: string;
  type: LessonType;
  body: string | null;
  attachment: { id: string; name: string; contentType: string; sizeBytes: number } | null;
}

export interface CourseVersion {
  id: string;
  courseId: string;
  version: number;
  title: string;
  description: string | null;
  status: VersionStatus;
  publishedAt: string | null;
  createdAt: string;
  lessons: Lesson[];
}

export interface CourseSummary {
  id: string;
  active: boolean;
  title: string;
  latest: { id: string; version: number; status: VersionStatus };
  published: { id: string; version: number } | null;
  /** The Credential type finishing it earns, or null. */
  earns: { id: string; name: string } | null;
  lessonCount: number;
  enrolments: number;
  completed: number;
  createdAt: string;
}

export interface CourseDetail {
  id: string;
  active: boolean;
  createdAt: string;
  versions: {
    id: string;
    version: number;
    title: string;
    description: string | null;
    status: VersionStatus;
    publishedAt: string | null;
    createdAt: string;
    lessonCount: number;
    enrolments: number;
  }[];
}

export interface EnrolmentRow {
  id: string;
  person: { id: string; workerId: string; name: string };
  organisation: { id: string; name: string };
  version: number;
  assignedAt: string;
  lessonsDone: number;
  lessonsTotal: number;
  completedOn: string | null;
}

export interface LessonInput {
  title: string;
  type: LessonType;
  body?: string;
  attachmentId?: string;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'courses'] as const;
const base = (tenantId: string) => `/tenants/${tenantId}/courses`;

export function useCourses(tenantId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'list'],
    queryFn: async () => (await api<CourseSummary[]>(base(tenantId))).data,
  });
}

export function useCourse(tenantId: string, courseId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'one', courseId],
    queryFn: async () => (await api<CourseDetail>(`${base(tenantId)}/${courseId}`)).data,
  });
}

export function useCourseVersion(tenantId: string, courseId: string, versionId: string | null) {
  return useQuery({
    queryKey: [...root(tenantId), 'version', versionId],
    enabled: versionId !== null,
    queryFn: async () => (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}`)).data,
  });
}

export function useCourseEnrolments(tenantId: string, courseId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'enrolments', courseId],
    queryFn: async () => (await api<EnrolmentRow[]>(`${base(tenantId)}/${courseId}/enrolments`)).data,
  });
}

/** A change also adds audit events, so everything under the tenant refreshes. */
function useChange<T, V>(tenantId: string, run: (variables: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => client.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] }),
  });
}

export function useCreateCourse(tenantId: string) {
  return useChange(tenantId, async (input: { title: string; description?: string }) =>
    (await api<CourseVersion>(base(tenantId), { method: 'POST', body: input })).data,
  );
}

export function useSetCourseActive(tenantId: string, courseId: string) {
  return useChange(tenantId, async (active: boolean) =>
    (await api<CourseDetail>(`${base(tenantId)}/${courseId}`, { method: 'PATCH', body: { active } })).data,
  );
}

export function useStartVersion(tenantId: string, courseId: string) {
  return useChange(tenantId, async () => (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions`, { method: 'POST' })).data);
}

export function useUpdateVersion(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (input: { title?: string; description?: string | null }) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}`, { method: 'PATCH', body: input })).data,
  );
}

export function useAddLesson(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (input: LessonInput) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}/lessons`, { method: 'POST', body: input })).data,
  );
}

export function useUpdateLesson(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async ({ lessonId, ...input }: Partial<LessonInput> & { lessonId: string }) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}/lessons/${lessonId}`, { method: 'PATCH', body: input })).data,
  );
}

export function useRemoveLesson(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (lessonId: string) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}/lessons/${lessonId}`, { method: 'DELETE' })).data,
  );
}

export function useReorderLessons(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (lessonIds: string[]) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}/lessons-order`, { method: 'POST', body: { lessonIds } })).data,
  );
}

export function usePublishVersion(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async () =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}/publish`, { method: 'POST' })).data,
  );
}

export function useAssignCourse(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (personIds: string[]) =>
    (await api<{ created: number; alreadyAssigned: number }>(`${base(tenantId)}/${courseId}/versions/${versionId}/enrolments`, { method: 'POST', body: { personIds } })).data,
  );
}

/** Lesson files go through the same upload as Attachments; `purpose=lesson` also lets a video in. */
export function useUploadLessonFile(tenantId: string) {
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append('file', file);
      return (await api<Attachment>(`/tenants/${tenantId}/attachments?purpose=lesson`, { method: 'POST', body })).data;
    },
  });
}
