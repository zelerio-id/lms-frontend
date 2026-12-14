import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Kiosk {
  id: string;
  name: string;
  active: boolean;
  site: { id: string; name: string };
  lastSeenAt: string | null;
  createdAt: string;
}

/** Returned once, when a kiosk is registered or its key is reset. */
export interface IssuedKioskKey {
  kiosk: Kiosk;
  key: string;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'kiosks'] as const;
const base = (tenantId: string) => `/tenants/${tenantId}/kiosks`;

export function useKiosks(tenantId: string) {
  return useQuery({
    queryKey: root(tenantId),
    queryFn: async () => (await api<Kiosk[]>(base(tenantId))).data,
  });
}

function useChange<T, V>(tenantId: string, run: (variables: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: run, onSuccess: () => client.invalidateQueries({ queryKey: root(tenantId) }) });
}

export function useCreateKiosk(tenantId: string) {
  return useChange(tenantId, async (input: { siteId: string; name: string }) =>
    (await api<IssuedKioskKey>(base(tenantId), { method: 'POST', body: input })).data,
  );
}

export function useUpdateKiosk(tenantId: string) {
  return useChange(tenantId, async ({ id, ...input }: { id: string; name?: string; active?: boolean }) =>
    (await api<Kiosk>(`${base(tenantId)}/${id}`, { method: 'PATCH', body: input })).data,
  );
}

export function useResetKioskKey(tenantId: string) {
  return useChange(tenantId, async (id: string) =>
    (await api<IssuedKioskKey>(`${base(tenantId)}/${id}/reset-key`, { method: 'POST' })).data,
  );
}
