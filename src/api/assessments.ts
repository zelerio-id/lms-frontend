import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface ChecklistItem {
  text: string;
  critical: boolean;
}

export interface AssessmentTemplate {
  credentialTypeId: string;
  items: ChecklistItem[];
  passMark: number;
}

export interface Authorisation {
  id: string;
  assessor: { id: string; name: string };
  credentialType: { id: string; name: string };
  site: { id: string; name: string } | null;
}

export interface Assessment {
  id: string;
  person: { id: string; workerId: string; name: string };
  credentialType: { id: string; name: string };
  site: { id: string; name: string };
  assessor: { id: string; name: string };
  outcome: 'PASSED' | 'FAILED';
  passMark: number;
  items: (ChecklistItem & { passed: boolean; comment: string | null })[];
  toRedo: { text: string; critical: boolean; comment: string | null }[];
  credentialId: string | null;
  evidenceIds: string[];
  assessedAt: string;
}

export interface SignInput {
  workerId: string;
  credentialTypeId: string;
  siteId: string;
  results: { passed: boolean; comment?: string }[];
  workerSignatureId: string;
  assessorSignatureId: string;
  evidenceIds: string[];
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'assessments'] as const;
const base = (tenantId: string) => `/tenants/${tenantId}`;

export function useAuthorisations(tenantId: string) {
  return useQuery({ queryKey: [...root(tenantId), 'authorisations'], queryFn: async () => (await api<Authorisation[]>(`${base(tenantId)}/assessor-authorisations`)).data });
}

export function useAssessments(tenantId: string) {
  return useQuery({ queryKey: [...root(tenantId), 'list'], queryFn: async () => (await api<Assessment[]>(`${base(tenantId)}/assessments`)).data });
}

/** Null while the type has no checklist yet. */
export function useTemplate(tenantId: string, typeId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'template', typeId],
    enabled: Boolean(typeId),
    retry: false,
    queryFn: async () => {
      try {
        return (await api<AssessmentTemplate>(`${base(tenantId)}/credential-types/${typeId}/assessment-template`)).data;
      } catch {
        return null;
      }
    },
  });
}

function useChange<T, V>(tenantId: string, run: (v: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: run, onSuccess: () => client.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] }) });
}

export function useSetTemplate(tenantId: string) {
  return useChange(tenantId, async (v: { typeId: string } & Omit<AssessmentTemplate, 'credentialTypeId'>) =>
    (await api<AssessmentTemplate>(`${base(tenantId)}/credential-types/${v.typeId}/assessment-template`, { method: 'PUT', body: { items: v.items, passMark: v.passMark } })).data,
  );
}

export function useAuthorise(tenantId: string) {
  return useChange(tenantId, async (body: { userId: string; credentialTypeId: string; siteId?: string }) =>
    (await api<Authorisation>(`${base(tenantId)}/assessor-authorisations`, { method: 'POST', body })).data,
  );
}

export function useDeauthorise(tenantId: string) {
  return useChange(tenantId, async (id: string) => {
    await api<null>(`${base(tenantId)}/assessor-authorisations/${id}`, { method: 'DELETE' });
  });
}

export function useSignAssessment(tenantId: string) {
  return useChange(tenantId, async (body: SignInput) => (await api<Assessment>(`${base(tenantId)}/assessments`, { method: 'POST', body })).data);
}
