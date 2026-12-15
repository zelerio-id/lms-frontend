import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { t } from '@/i18n';
import { api } from '@/lib/api';
export { CATEGORY_LABELS } from '@/lib/credential-types';

export type CredentialCategory =
  | 'INTERNAL_TRAINING'
  | 'VOC'
  | 'EXTERNAL_CERTIFICATE'
  | 'REGULATOR_CARD'
  | 'INTERNAL_PERMIT'
  | 'INDUCTION'
  | 'MEDICAL';

export type PolicyStatus = 'SCHEDULED' | 'CURRENT' | 'SUPERSEDED';

export const POLICY_STATUS_LABELS: Record<PolicyStatus, string> = {
  SCHEDULED: t('credentialTypes.policyStatuses.SCHEDULED'),
  CURRENT: t('credentialTypes.policyStatuses.CURRENT'),
  SUPERSEDED: t('credentialTypes.policyStatuses.SUPERSEDED'),
};

/** Backend `ValidityPolicy`: one version of the rule. `durationMonths` null means no expiry. */
export interface ValidityPolicy {
  id: string;
  version: number;
  durationMonths: number | null;
  reminderDays: number[];
  graceDays: number;
  regulationReference: string | null;
  /** `YYYY-MM-DD`. */
  effectiveDate: string;
  status: PolicyStatus;
  createdAt: string;
}

interface TypeFields {
  id: string;
  name: string;
  category: CredentialCategory;
  issuer: string | null;
  needsVerification: boolean;
  needsEndorsement: boolean;
  employerBound: boolean;
  /** The course whose completion earns this type, or null. */
  earnedByCourse: { id: string; title: string } | null;
  /** The SOP whose acknowledgement earns it, or null. */
  earnedBySop: { id: string; title: string } | null;
  active: boolean;
  /** The rule in force today; null means the type has none yet and cannot be used. */
  currentPolicy: ValidityPolicy | null;
  createdAt: string;
  updatedAt: string;
}

export interface CredentialTypeItem extends TypeFields {
  policyVersions: number;
}

export interface CredentialType extends TypeFields {
  policies: ValidityPolicy[];
}

export interface CredentialTypeTemplate {
  key: string;
  name: string;
  category: CredentialCategory;
  issuer: string | null;
  needsEndorsement: boolean;
  employerBound: boolean;
  durationMonths: number | null;
  hasPolicy: boolean;
  added: boolean;
}

export interface PolicyInput {
  durationMonths: number | null;
  reminderDays: number[];
  graceDays: number;
  regulationReference?: string | null;
  effectiveDate: string;
}

export interface CreateCredentialTypeInput {
  name: string;
  category: CredentialCategory;
  issuer?: string;
  needsVerification: boolean;
  needsEndorsement: boolean;
  employerBound: boolean;
  earnedByCourseId?: string | null;
  policy?: PolicyInput;
}

export interface UpdateCredentialTypeInput {
  name?: string;
  category?: CredentialCategory;
  issuer?: string | null;
  needsVerification?: boolean;
  needsEndorsement?: boolean;
  employerBound?: boolean;
  earnedByCourseId?: string | null;
  active?: boolean;
}

export const DEFAULT_REMINDER_DAYS = [30, 14, 7];

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'credential-types'] as const;

export function useCredentialTypes(tenantId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'list'],
    queryFn: async () => (await api<CredentialTypeItem[]>(`/tenants/${tenantId}/credential-types`)).data,
  });
}

export function useCredentialType(tenantId: string, typeId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'one', typeId],
    queryFn: async () => (await api<CredentialType>(`/tenants/${tenantId}/credential-types/${typeId}`)).data,
  });
}

export function useCredentialTypeTemplates(tenantId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...root(tenantId), 'templates'],
    queryFn: async () => (await api<CredentialTypeTemplate[]>(`/tenants/${tenantId}/credential-type-templates`)).data,
    enabled,
  });
}

/** Changes also add audit events, so the tenant's other data refreshes too. */
function useInvalidate(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useCreateCredentialType(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: CreateCredentialTypeInput) =>
      (await api<CredentialType>(`/tenants/${tenantId}/credential-types`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useUpdateCredentialType(tenantId: string, typeId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: UpdateCredentialTypeInput) =>
      (await api<CredentialType>(`/tenants/${tenantId}/credential-types/${typeId}`, { method: 'PATCH', body: input })).data,
    onSuccess: invalidate,
  });
}

/** Adds the next version of a type's Validity policy; the earlier versions stay as they are. */
export function useAddPolicy(tenantId: string, typeId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: PolicyInput) =>
      (await api<CredentialType>(`/tenants/${tenantId}/credential-types/${typeId}/policies`, { method: 'POST', body: input }))
        .data,
    onSuccess: invalidate,
  });
}

export function useApplyTemplates(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (keys: string[] | undefined) =>
      (
        await api<{ created: CredentialTypeItem[] }>(`/tenants/${tenantId}/credential-types/from-templates`, {
          method: 'POST',
          body: keys ? { keys } : {},
        })
      ).data,
    onSuccess: invalidate,
  });
}
