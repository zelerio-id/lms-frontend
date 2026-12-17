import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { t } from '@/i18n';

export type EngagementStatus = 'UPCOMING' | 'CURRENT' | 'ENDED';

/** Backend `Engagement`: a Person placed at an Organisation, Site and Position for a period. */
export interface Engagement {
  id: string;
  personId: string;
  organisation: { id: string; name: string };
  site: { id: string; name: string; timeZone: string };
  position: { id: string; name: string };
  /** `YYYY-MM-DD`, inclusive. */
  startDate: string;
  endDate: string | null;
  status: EngagementStatus;
}

/** One row of the Person list. */
export interface PersonListItem {
  id: string;
  workerId: string;
  name: string;
  badgeNumber: string | null;
  hasPhoto: boolean;
  organisation: { id: string; name: string };
  current: { site: string; position: string; organisation: string }[];
}

/** Backend `Person`. The NIK never arrives whole: only whether it is set and its last four digits. */
export interface Person {
  id: string;
  workerId: string;
  name: string;
  badgeNumber: string | null;
  grade: string | null;
  hasNik: boolean;
  nikLast4: string | null;
  photo: { id: string; name: string; contentType: string } | null;
  organisation: { id: string; name: string };
  engagements: Engagement[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePersonInput {
  workerId?: string;
  name: string;
  badgeNumber?: string;
  grade?: string;
  nik?: string;
  organisationId: string;
  photoId?: string;
}

export interface UpdatePersonInput {
  name?: string;
  badgeNumber?: string | null;
  grade?: string | null;
  nik?: string | null;
  photoId?: string | null;
}

export interface CreateEngagementInput {
  organisationId: string;
  siteId: string;
  positionId: string;
  startDate: string;
  endDate?: string | null;
}

export interface UpdateEngagementInput {
  positionId?: string;
  startDate?: string;
  endDate?: string | null;
}

export const PERSONS_PAGE_SIZE = 20;

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'persons'] as const;

/** One page of Persons the user may see; `q` matches Worker ID or name. */
export function usePersons(tenantId: string, params: { page: number; q: string }) {
  const query = new URLSearchParams({ page: String(params.page), limit: String(PERSONS_PAGE_SIZE) });
  if (params.q.trim()) query.set('q', params.q.trim());
  return useQuery({
    queryKey: [...root(tenantId), 'list', params.page, params.q.trim()],
    queryFn: () => api<PersonListItem[]>(`/tenants/${tenantId}/persons?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function usePerson(tenantId: string, personId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'one', personId],
    queryFn: async () => (await api<Person>(`/tenants/${tenantId}/persons/${personId}`)).data,
  });
}

/** Changes also add audit events, so the tenant's other data refreshes too. */
function useInvalidate(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useCreatePerson(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: CreatePersonInput) =>
      (await api<Person>(`/tenants/${tenantId}/persons`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useUpdatePerson(tenantId: string, personId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: UpdatePersonInput) =>
      (await api<Person>(`/tenants/${tenantId}/persons/${personId}`, { method: 'PATCH', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useCreateEngagement(tenantId: string, personId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: CreateEngagementInput) =>
      (await api<Engagement>(`/tenants/${tenantId}/persons/${personId}/engagements`, { method: 'POST', body: input }))
        .data,
    onSuccess: invalidate,
  });
}

export function useUpdateEngagement(tenantId: string, personId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async ({ id, ...input }: UpdateEngagementInput & { id: string }) =>
      (
        await api<Engagement>(`/tenants/${tenantId}/persons/${personId}/engagements/${id}`, {
          method: 'PATCH',
          body: input,
        })
      ).data,
    onSuccess: invalidate,
  });
}

export interface EndedEngagement {
  engagement: Engagement;
  effects: { revokedCredentials: number; cardRevoked: boolean };
}

/** Ends the Engagement now: the employer-bound Credentials and the Card go with it. */
export function useEndEngagement(tenantId: string, personId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (id: string) =>
      (
        await api<EndedEngagement>(`/tenants/${tenantId}/persons/${personId}/engagements/${id}/end`, {
          method: 'POST',
          body: {},
        })
      ).data,
    onSuccess: invalidate,
  });
}

export const ENGAGEMENT_STATUS_LABELS: Record<EngagementStatus, string> = {
  UPCOMING: t('persons.detail.status.UPCOMING'),
  CURRENT: t('persons.detail.status.CURRENT'),
  ENDED: t('persons.detail.status.ENDED'),
};
