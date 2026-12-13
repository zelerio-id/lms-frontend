import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface WorkerLoginState {
  exists: boolean;
  mustChangePin: boolean | null;
  locked: boolean;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  issuedAt: string | null;
}

/** Returned once, when a PIN is issued or reset. */
export interface IssuedPin {
  pin: string;
  reset: boolean;
}

const key = (tenantId: string, personId: string) => ['tenants', 'detail', tenantId, 'persons', personId, 'worker-login'] as const;
const path = (tenantId: string, personId: string) => `/tenants/${tenantId}/persons/${personId}/worker-login`;

export function useWorkerLogin(tenantId: string, personId: string, enabled: boolean) {
  return useQuery({
    queryKey: key(tenantId, personId),
    enabled,
    queryFn: async () => (await api<WorkerLoginState>(path(tenantId, personId))).data,
  });
}

function useAction<T>(tenantId: string, personId: string, run: () => Promise<T>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(tenantId, personId) }),
  });
}

export function useIssuePin(tenantId: string, personId: string) {
  return useAction(tenantId, personId, async () => (await api<IssuedPin>(path(tenantId, personId), { method: 'POST' })).data);
}

export function useUnlockWorker(tenantId: string, personId: string) {
  return useAction(
    tenantId,
    personId,
    async () => (await api<WorkerLoginState>(`${path(tenantId, personId)}/unlock`, { method: 'POST' })).data,
  );
}
