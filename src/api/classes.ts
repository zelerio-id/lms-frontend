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
  capacity: number;
  enrolled: number;
  attended: number;
  passed: number;
  cancelledAt: string | null;
}

export interface ClassDetail extends ClassSummary {
  roster: {
    person: { id: string; workerId: string; name: string };
    organisation: { id: string; name: string };
    outcome: ClassOutcome;
    attendedVia: string | null;
    attendedAt: string | null;
    credentialId: string | null;
  }[];
}

export interface ClassInput {
  title: string;
  siteId: string;
  instructorId: string;
  startsAt: string;
  capacity: number;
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

/** The attendance sheet as a PDF the browser saves. */
export function useDownloadSheet(tenantId: string) {
  return useMutation({
    mutationFn: async (classId: string) => {
      const { data } = await api<{ filename: string; contentBase64: string }>(`${base(tenantId)}/${classId}/sheet`);
      const bytes = Uint8Array.from(atob(data.contentBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = data.filename;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
