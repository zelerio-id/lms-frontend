import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Attachment } from './attachments';

export type LessonType = 'TEXT' | 'PDF' | 'VIDEO' | 'YOUTUBE';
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
  quiz: Quiz | null;
  /** Asked before the lessons; null without one. */
  preQuiz: Quiz | null;
  competencies: CourseCompetency[];
}

/** A Competency the course version teaches. `level` overrides `competencyLevel` in this course. */
export interface CourseCompetency {
  competencyId: string;
  code: string;
  name: string;
  group: string;
  active: boolean;
  competencyLevel: string | null;
  level: string | null;
  units: string[];
  targetGrades: string[];
}

export type QuestionKind = 'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE';

export interface QuizQuestion {
  id: string;
  position: number;
  kind: QuestionKind;
  text: string;
  options: { id: string; text: string; correct: boolean; imageId: string | null; imageUrl: string | null }[];
}

export interface Quiz {
  id: string;
  title: string;
  passMark: number;
  timeLimitMinutes: number | null;
  maxAttempts: number | null;
  cooldownMinutes: number;
  drawCount: number | null;
  showWrongAnswers: boolean;
  questions: QuizQuestion[];
}

export type QuizSettings = Omit<Quiz, 'id' | 'questions'>;

export type QuizKind = 'PRE' | 'POST';

export interface QuestionInput {
  kind: QuestionKind;
  text: string;
  options?: { text: string; imageId?: string | null; correct: boolean }[];
  answer?: boolean;
}

export interface QuizReport {
  attempts: number;
  workers: number;
  passedWorkers: number;
  passRate: number | null;
  averageScore: number | null;
  hardest: { questionId: string; text: string; asked: number; right: number; rightRate: number }[];
}

export interface CourseSummary {
  id: string;
  active: boolean;
  title: string;
  latest: { id: string; version: number; status: VersionStatus };
  published: { id: string; version: number } | null;
  /** The Credential type finishing it earns, or null. */
  earns: { id: string; name: string } | null;
  code: string | null;
  lessonCount: number;
  competencyCount: number;
  enrolments: number;
  completed: number;
  createdAt: string;
}

export interface CourseDetail {
  id: string;
  active: boolean;
  code: string | null;
  hours: number | null;
  category: string | null;
  track: string | null;
  visitorBriefing: boolean;
  selfEnrolment: boolean;
  /** The day everyone on the course should have finished by. */
  dueOn: string | null;
  /** A short-lived link to the picture on the course's card. */
  coverUrl: string | null;
  prerequisites: { id: string; title: string }[];
  targets: { site: { id: string; name: string } | null; position: { id: string; name: string } | null }[];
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
  /** A classroom attendee: the class completes it, not the lessons. */
  classroom: boolean;
  completedOn: string | null;
  preScore: number | null;
  /** The best submitted post-test. */
  postScore: number | null;
  /** `(post - pre) / pre` in percent; null without both scores or with a pre-test of 0. */
  effectiveness: number | null;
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

export function useSetCourseDueOn(tenantId: string, courseId: string) {
  return useChange(tenantId, async (dueOn: string | null) =>
    (await api<CourseDetail>(`${base(tenantId)}/${courseId}`, { method: 'PATCH', body: { dueOn } })).data,
  );
}

export function useSetCourseCover(tenantId: string, courseId: string) {
  return useChange(tenantId, async (coverId: string | null) =>
    (await api<CourseDetail>(`${base(tenantId)}/${courseId}`, { method: 'PATCH', body: { coverId } })).data,
  );
}

export function useSetCourseInfo(tenantId: string, courseId: string) {
  return useChange(tenantId, async (input: Pick<CourseDetail, 'code' | 'hours' | 'category' | 'track'>) =>
    (await api<CourseDetail>(`${base(tenantId)}/${courseId}`, { method: 'PATCH', body: input })).data,
  );
}

export function useSaveCourseCompetency(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async ({ competencyId, add, ...input }: { competencyId: string; add: boolean; units: string[]; targetGrades: string[]; level: string | null }) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}/competencies/${competencyId}`, { method: add ? 'POST' : 'PATCH', body: input })).data,
  );
}

export function useRemoveCourseCompetency(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (competencyId: string) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions/${versionId}/competencies/${competencyId}`, { method: 'DELETE' })).data,
  );
}

export function useStartVersion(tenantId: string, courseId: string) {
  return useChange(tenantId, async () => (await api<CourseVersion>(`${base(tenantId)}/${courseId}/versions`, { method: 'POST' })).data);
}

/** Throws away the unsaved edits of a published course. */
export function useDiscardDraft(tenantId: string, courseId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (versionId: string) => (await api<CourseDetail>(`${base(tenantId)}/${courseId}/versions/${versionId}`, { method: 'DELETE' })).data,
    onSuccess: (detail, versionId) => {
      client.setQueryData([...root(tenantId), 'one', courseId], detail);
      client.removeQueries({ queryKey: [...root(tenantId), 'version', versionId] });
      return client.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId], predicate: (query) => !query.queryKey.includes(versionId) });
    },
  });
}

/** A new, unpublished course with this one's lessons and quiz; answers with its draft. */
export function useDuplicateCourse(tenantId: string, courseId: string) {
  return useChange(tenantId, async (title: string) =>
    (await api<CourseVersion>(`${base(tenantId)}/${courseId}/duplicate`, { method: 'POST', body: { title } })).data,
  );
}

/** Deletes a course that was never published. The list is read again; the course's own queries are dropped. */
export function useDeleteCourse(tenantId: string, courseId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api<{ id: string }>(`${base(tenantId)}/${courseId}`, { method: 'DELETE' })).data,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId], predicate: (query) => !query.queryKey.includes(courseId) }),
  });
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

const quizBase = (tenantId: string, courseId: string, versionId: string, kind: QuizKind = 'POST') =>
  `${base(tenantId)}/${courseId}/versions/${versionId}/${kind === 'PRE' ? 'pre-quiz' : 'quiz'}`;

export function useSetPreQuiz(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (title: string) =>
    (await api<CourseVersion>(quizBase(tenantId, courseId, versionId, 'PRE'), { method: 'POST', body: { title } })).data,
  );
}

/** Fills an empty pre-test (made if needed) with the post-test's questions. */
export function useCopyPreQuiz(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async () => (await api<CourseVersion>(`${quizBase(tenantId, courseId, versionId, 'PRE')}/copy`, { method: 'POST' })).data);
}

export function useSetQuiz(tenantId: string, courseId: string, versionId: string) {
  return useChange(tenantId, async (input: QuizSettings) =>
    (await api<CourseVersion>(quizBase(tenantId, courseId, versionId), { method: 'POST', body: input })).data,
  );
}

export function useRemoveQuiz(tenantId: string, courseId: string, versionId: string, kind: QuizKind = 'POST') {
  return useChange(tenantId, async () => (await api<CourseVersion>(quizBase(tenantId, courseId, versionId, kind), { method: 'DELETE' })).data);
}

export function useAddQuestion(tenantId: string, courseId: string, versionId: string, kind: QuizKind = 'POST') {
  return useChange(tenantId, async (input: QuestionInput) =>
    (await api<CourseVersion>(`${quizBase(tenantId, courseId, versionId, kind)}/questions`, { method: 'POST', body: input })).data,
  );
}

export function useUpdateQuestion(tenantId: string, courseId: string, versionId: string, kind: QuizKind = 'POST') {
  return useChange(tenantId, async ({ questionId, ...input }: QuestionInput & { questionId: string }) =>
    (await api<CourseVersion>(`${quizBase(tenantId, courseId, versionId, kind)}/questions/${questionId}`, { method: 'PATCH', body: input })).data,
  );
}

export function useRemoveQuestion(tenantId: string, courseId: string, versionId: string, kind: QuizKind = 'POST') {
  return useChange(tenantId, async (questionId: string) =>
    (await api<CourseVersion>(`${quizBase(tenantId, courseId, versionId, kind)}/questions/${questionId}`, { method: 'DELETE' })).data,
  );
}

export function useQuizReport(tenantId: string, courseId: string, versionId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...root(tenantId), 'quiz-report', versionId],
    enabled,
    queryFn: async () => (await api<QuizReport>(`${quizBase(tenantId, courseId, versionId)}/report`)).data,
  });
}

export interface CourseRulesInput {
  prerequisiteIds: string[];
  targets: { siteId?: string; positionId?: string }[];
  visitorBriefing: boolean;
  selfEnrolment: boolean;
}

/** Replaces the course's prerequisites, auto-enrolment targets and visitor-briefing flag. */
export function useSetCourseRules(tenantId: string, courseId: string) {
  return useChange(tenantId, async (input: CourseRulesInput) =>
    (await api<CourseDetail>(`${base(tenantId)}/${courseId}/rules`, { method: 'POST', body: input })).data,
  );
}

export interface OverdueRow {
  person: { id: string; workerId: string; name: string };
  organisation: { id: string; name: string };
  site: { id: string; name: string };
  course: { id: string; title: string };
  credentialType: { id: string; name: string };
  reason: 'MISSING' | 'EXPIRED';
  enrolment: { id: string; assignedAt: string; lessonsDone: number; lessonsTotal: number } | null;
}

/** Workers still lacking a Credential that a course earns. */
export function useOverdue(tenantId: string, filters: { siteId?: string; organisationId?: string }) {
  const params = new URLSearchParams();
  if (filters.siteId) params.set('siteId', filters.siteId);
  if (filters.organisationId) params.set('organisationId', filters.organisationId);
  const query = params.toString();
  return useQuery({
    queryKey: [...root(tenantId), 'overdue', query],
    queryFn: async () => (await api<OverdueRow[]>(`${base(tenantId)}/overdue${query ? `?${query}` : ''}`)).data,
  });
}
