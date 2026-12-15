import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { t } from '@/i18n';

export type OrganisationType = 'IUP_HOLDER' | 'CONTRACTOR' | 'SUBCONTRACTOR';

/** Backend `Organisation`. */
export interface Organisation {
  id: string;
  type: OrganisationType;
  name: string;
  parentId: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrganisationInput {
  name: string;
  type: Exclude<OrganisationType, 'IUP_HOLDER'>;
  parentId: string;
}

export interface UpdateOrganisationInput {
  name?: string;
  active?: boolean;
}

const key = (tenantId: string) => ['tenants', 'detail', tenantId, 'organisations'] as const;

/** Every Organisation the user may see, parents before their children. */
export function useOrganisations(tenantId: string) {
  return useQuery({
    queryKey: key(tenantId),
    queryFn: async () => (await api<Organisation[]>(`/tenants/${tenantId}/organisations`)).data,
  });
}

/** Changes also add audit events, so the whole tenant's data refreshes. */
function useInvalidateTenant(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useCreateOrganisation(tenantId: string) {
  const invalidate = useInvalidateTenant(tenantId);
  return useMutation({
    mutationFn: async (input: CreateOrganisationInput) =>
      (await api<Organisation>(`/tenants/${tenantId}/organisations`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useUpdateOrganisation(tenantId: string) {
  const invalidate = useInvalidateTenant(tenantId);
  return useMutation({
    mutationFn: async ({ id, ...input }: UpdateOrganisationInput & { id: string }) =>
      (await api<Organisation>(`/tenants/${tenantId}/organisations/${id}`, { method: 'PATCH', body: input }))
        .data,
    onSuccess: invalidate,
  });
}

export const ORGANISATION_TYPE_LABELS: Record<OrganisationType, string> = {
  IUP_HOLDER: t('organisations.types.IUP_HOLDER'),
  CONTRACTOR: t('organisations.types.CONTRACTOR'),
  SUBCONTRACTOR: t('organisations.types.SUBCONTRACTOR'),
};

/** Depth of each Organisation within the list (a branch the list starts at is depth 0). */
export function depths(organisations: readonly Organisation[]): Map<string, number> {
  const byId = new Map(organisations.map((organisation) => [organisation.id, organisation]));
  const result = new Map<string, number>();
  const depthOf = (organisation: Organisation): number => {
    const known = result.get(organisation.id);
    if (known !== undefined) return known;
    const parent = organisation.parentId ? byId.get(organisation.parentId) : undefined;
    const depth = parent ? depthOf(parent) + 1 : 0;
    result.set(organisation.id, depth);
    return depth;
  };
  organisations.forEach(depthOf);
  return result;
}
