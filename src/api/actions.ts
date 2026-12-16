import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

type Named = { id: string; name: string };

/** Backend `ActionCredentialItem`. */
export interface ActionCredential {
  credentialId: string;
  person: { id: string; workerId: string; name: string };
  organisation: Named;
  credentialType: Named;
  /** The course that earns this type, so retraining is one assignment away. */
  course: { id: string; title: string } | null;
  expiryDate: string | null;
  /** Negative once expired. */
  daysLeft: number | null;
  awaiting: 'VERIFICATION' | 'ENDORSEMENT' | null;
}

export interface ActionDispensation {
  id: string;
  person: { id: string; workerId: string; name: string };
  site: Named;
  credentialType: Named;
  startDate: string;
  endDate: string;
}

export interface ActionList<T> {
  total: number;
  items: T[];
}

export interface ActionSop {
  sopId: string;
  title: string;
  version: number;
  dueDate: string;
  person: { id: string; workerId: string; name: string };
  organisation: Named;
}

export interface ActionCourse {
  enrolmentId: string;
  course: { id: string; title: string };
  dueOn: string;
  person: { id: string; workerId: string; name: string };
  organisation: Named;
}

/** Backend `Actions`: the lists behind the daily digest, for the caller's own scope. */
export interface Actions {
  asOf: string;
  expiring: ActionList<ActionCredential>;
  expired: ActionList<ActionCredential>;
  pending: ActionList<ActionCredential>;
  dispensations: ActionList<ActionDispensation>;
  sops: ActionList<ActionSop>;
  courses: ActionList<ActionCourse>;
  byOrganisation: { organisation: Named; expiring: number; expired: number; pending: number }[] | null;
}

export function useActions(tenantId: string) {
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId, 'actions'],
    queryFn: async () => (await api<Actions>(`/tenants/${tenantId}/actions`)).data,
  });
}
