import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

/** The four kinds of master data, as their API paths name them. */
export type MasterKind = 'sites' | 'areas' | 'positions' | 'unit-classes';

export type SiteTimeZone = 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';

/** WIB, WITA and WIT: the zones a Site can be in (backend `SITE_TIME_ZONES`). */
export const SITE_TIME_ZONES: Record<SiteTimeZone, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

interface Named {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Backend `Site`. */
export interface Site extends Named {
  timeZone: SiteTimeZone;
}

/** Backend `Area`; its Site never changes. */
export interface Area extends Named {
  siteId: string;
}

/** Backend `Position` and `UnitClass`: a name that can be switched off. */
export type Position = Named;
export type UnitClass = Named;

interface Kinds {
  sites: Site;
  areas: Area;
  positions: Position;
  'unit-classes': UnitClass;
}

export interface CreateInput {
  sites: { name: string; timeZone: SiteTimeZone };
  areas: { siteId: string; name: string };
  positions: { name: string };
  'unit-classes': { name: string };
}

export interface UpdateInput {
  sites: { name?: string; timeZone?: SiteTimeZone; active?: boolean };
  areas: { name?: string; active?: boolean };
  positions: { name?: string; active?: boolean };
  'unit-classes': { name?: string; active?: boolean };
}

const key = (tenantId: string, kind: MasterKind) => ['tenants', 'detail', tenantId, 'master-data', kind] as const;

/** Every row of one kind, active or not, by name. */
export function useMasterData<K extends MasterKind>(tenantId: string, kind: K) {
  return useQuery({
    queryKey: key(tenantId, kind),
    queryFn: async () => (await api<Kinds[K][]>(`/tenants/${tenantId}/${kind}`)).data,
  });
}

/** Changes also add audit events, so the tenant's other data refreshes too. */
function useInvalidateTenant(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useCreateMasterData<K extends MasterKind>(tenantId: string, kind: K) {
  const invalidate = useInvalidateTenant(tenantId);
  return useMutation({
    mutationFn: async (input: CreateInput[K]) =>
      (await api<Kinds[K]>(`/tenants/${tenantId}/${kind}`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useUpdateMasterData<K extends MasterKind>(tenantId: string, kind: K) {
  const invalidate = useInvalidateTenant(tenantId);
  return useMutation({
    mutationFn: async ({ id, ...input }: UpdateInput[K] & { id: string }) =>
      (await api<Kinds[K]>(`/tenants/${tenantId}/${kind}/${id}`, { method: 'PATCH', body: input })).data,
    onSuccess: invalidate,
  });
}
