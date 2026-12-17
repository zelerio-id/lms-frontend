import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export type ClassOutcome = 'ENROLLED' | 'ATTENDED' | 'PASSED' | 'FAILED';

export interface ClassSummary {
  id: string;
  title: string;
  course: { id: string; title: string } | null;
  site: { id: string; name: string };
  instructor: { id: string; name: string };
  credentialType: { id: string; name: string } | null;
  startsAt: string;
  /** Last day of a session that runs several days. */
  endsOn: string | null;
  capacity: number;
  enrolled: number;
  attended: number;
  passed: number;
  cancelledAt: string | null;
}

export interface ClassDetail extends ClassSummary {
  /** A session of a course: tests and a practical result instead of pass or fail. */
  usesPractical: boolean;
  /** Null when the course has no such test. */
  preTest: { open: boolean } | null;
  postTest: { open: boolean } | null;
  roster: {
    person: { id: string; workerId: string; name: string };
    organisation: { id: string; name: string };
    outcome: ClassOutcome;
    attendedVia: string | null;
    attendedAt: string | null;
    credentialId: string | null;
    practical: 'C' | 'NC' | null;
    scores: { pre: number | null; post: number | null; effectiveness: number | null };
  }[];
}

export interface ClassInput {
  title: string;
  siteId: string;
  instructorId: string;
  startsAt: string;
  endsOn?: string;
  capacity: number;
  courseId?: string;
  credentialTypeId?: string;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'classes'] as const;
const base = (tenantId: string) => `/tenants/${tenantId}/classes`;

export function useClasses(tenantId: string) {
  return useQuery({ queryKey: [...root(tenantId), 'list'], queryFn: async () => (await api<ClassSummary[]>(base(tenantId))).data });
}

export function useClass(tenantId: string, classId: string | null) {
  return useQuery({
    queryKey: [...root(tenantId), 'one', classId],
    enabled: classId !== null,
    // Workers submit their tests from their phones while the instructor watches this page.
    refetchInterval: (query) => (query.state.data?.preTest?.open || query.state.data?.postTest?.open ? 10_000 : false),
    queryFn: async () => (await api<ClassDetail>(`${base(tenantId)}/${classId}`)).data,
  });
}

function useChange<T, V>(tenantId: string, run: (variables: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => client.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] }),
  });
}

export function useCreateClass(tenantId: string) {
  return useChange(tenantId, async (input: ClassInput) => (await api<ClassDetail>(base(tenantId), { method: 'POST', body: input })).data);
}

export function useCancelClass(tenantId: string) {
  return useChange(tenantId, async (classId: string) => (await api<ClassDetail>(`${base(tenantId)}/${classId}`, { method: 'DELETE' })).data);
}

export function useEnrolInClass(tenantId: string, classId: string) {
  return useChange(tenantId, async (personIds: string[]) =>
    (await api<ClassDetail>(`${base(tenantId)}/${classId}/enrolments`, { method: 'POST', body: { personIds } })).data,
  );
}

export function useEnrolGaps(tenantId: string, classId: string) {
  return useChange(tenantId, async () =>
    (await api<{ enrolled: number; skipped: number }>(`${base(tenantId)}/${classId}/enrol-gaps`, { method: 'POST' })).data,
  );
}

export function useAttend(tenantId: string, classId: string) {
  return useChange(tenantId, async (input: { qrToken?: string; workerId?: string }) =>
    (await api<ClassDetail>(`${base(tenantId)}/${classId}/attendance`, { method: 'POST', body: input })).data,
  );
}

export function useDecide(tenantId: string, classId: string) {
  return useChange(tenantId, async (input: { personId: string; outcome: 'PASSED' | 'FAILED' }) =>
    (await api<ClassDetail>(`${base(tenantId)}/${classId}/attendees/${input.personId}/outcome`, { method: 'POST', body: { outcome: input.outcome } })).data,
  );
}

export function useSetTests(tenantId: string, classId: string) {
  return useChange(tenantId, async (input: { pre?: boolean; post?: boolean }) =>
    (await api<ClassDetail>(`${base(tenantId)}/${classId}/tests`, { method: 'PATCH', body: input })).data,
  );
}

export function usePractical(tenantId: string, classId: string) {
  return useChange(tenantId, async (input: { personId: string; result: 'C' | 'NC' }) =>
    (await api<ClassDetail>(`${base(tenantId)}/${classId}/attendees/${input.personId}/practical`, { method: 'POST', body: { result: input.result } })).data,
  );
}

/** The attendance sheet (PDF) or the session report (Excel), as a file the browser saves. */
export function useDownloadClassFile(tenantId: string, kind: 'sheet' | 'report') {
  return useMutation({
    mutationFn: async (classId: string) => {
      const { data } = await api<{ filename: string; contentType: string; contentBase64: string }>(`${base(tenantId)}/${classId}/${kind}`);
      const bytes = Uint8Array.from(atob(data.contentBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: data.contentType }));
      const link = document.createElement('a');
      link.href = url;
      link.download = data.filename;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
