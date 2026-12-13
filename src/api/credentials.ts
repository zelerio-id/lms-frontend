import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Awaiting, CredentialStatus } from '@/lib/credentials';

/** Backend `Credential`. Dates are `YYYY-MM-DD`; `expiryDate` null means it never expires. */
export interface Credential {
  id: string;
  person: { id: string; workerId: string; name: string };
  credentialType: { id: string; name: string; category: string; needsVerification: boolean };
  /** The Validity policy version it was issued under. */
  policyVersion: number;
  number: string | null;
  issuer: string | null;
  issueDate: string;
  expiryDate: string | null;
  expiryOverridden: boolean;
  attachment: { id: string; name: string; contentType: string } | null;
  status: CredentialStatus;
  /** Null when the system entered it for a finished course; see `origin`. */
  enteredBy: { id: string; name: string } | null;
  /** The course whose completion earned it, or null when entered from a document. */
  origin: { enrolmentId: string; courseId: string; courseTitle: string; version: number } | null;
  /** The SOP whose acknowledgement earned it, or null. */
  sopOrigin: { sopId: string; title: string; version: number } | null;
  verifiedBy: { id: string; name: string } | null;
  verifiedAt: string | null;
  /** The Credential this renews. */
  supersedesId: string | null;
  /** The Credential renewing this one, while it is pending or in effect. */
  renewedById: string | null;
  /** What a pending Credential waits for; null once decided. */
  awaiting: Awaiting | null;
  endorsementRequired: boolean;
  endorsedBy: { id: string; name: string } | null;
  endorsedAt: string | null;
  /** Why it is suspended or revoked. */
  statusReason: string | null;
  statusChangedBy: { id: string; name: string } | null;
  statusChangedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface CreateCredentialInput {
  credentialTypeId: string;
  number?: string;
  issuer?: string;
  issueDate: string;
  /** Only when the document prints a date that differs from the policy's. */
  expiryDate?: string;
  attachmentId?: string;
  /** The Credential this renews: same holder and type, and active. */
  supersedesId?: string;
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'credentials'] as const;

export function usePersonCredentials(tenantId: string, personId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'person', personId],
    queryFn: async () => (await api<Credential[]>(`/tenants/${tenantId}/persons/${personId}/credentials`)).data,
  });
}

/** The Credential of each type that was valid on `date` (YYYY-MM-DD); off while no date is given. */
export function useCredentialValidity(tenantId: string, personId: string, date: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'validity', personId, date],
    enabled: /^\d{4}-\d{2}-\d{2}$/.test(date),
    queryFn: async () =>
      (await api<{ date: string; credentials: Credential[] }>(`/tenants/${tenantId}/persons/${personId}/credential-validity`, { query: { date } })).data,
  });
}

/** The queues (`awaiting` VERIFICATION or ENDORSEMENT), oldest first. */
export function useCredentialList(tenantId: string, params: { status?: CredentialStatus; awaiting?: Awaiting; page: number }) {
  return useQuery({
    queryKey: [...root(tenantId), 'list', params.status ?? 'all', params.awaiting ?? 'any', params.page],
    queryFn: () =>
      api<Credential[]>(`/tenants/${tenantId}/credentials`, {
        query: { status: params.status, awaiting: params.awaiting, page: params.page, limit: 20 },
      }),
    placeholderData: keepPreviousData,
  });
}

/** Changes also add audit events, so everything under the tenant refreshes. */
function useInvalidate(tenantId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId] });
}

export function useCreateCredential(tenantId: string, personId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: CreateCredentialInput) =>
      (await api<Credential>(`/tenants/${tenantId}/persons/${personId}/credentials`, { method: 'POST', body: input })).data,
    onSuccess: invalidate,
  });
}

export function useVerifyCredential(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (credentialId: string) =>
      (await api<Credential>(`/tenants/${tenantId}/credentials/${credentialId}/verify`, { method: 'POST' })).data,
    onSuccess: invalidate,
  });
}

export function useRejectCredential(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: { credentialId: string; reason: string }) =>
      (
        await api<Credential>(`/tenants/${tenantId}/credentials/${input.credentialId}/reject`, {
          method: 'POST',
          body: { reason: input.reason },
        })
      ).data,
    onSuccess: invalidate,
  });
}

export function useEndorseCredential(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (credentialId: string) =>
      (await api<Credential>(`/tenants/${tenantId}/credentials/${credentialId}/endorse`, { method: 'POST' })).data,
    onSuccess: invalidate,
  });
}

export function useReinstateCredential(tenantId: string) {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (credentialId: string) =>
      (await api<Credential>(`/tenants/${tenantId}/credentials/${credentialId}/reinstate`, { method: 'POST' })).data,
    onSuccess: invalidate,
  });
}

/** A suspension (reversible) or a revocation (final): both need a reason. */
export function useHoldCredential(tenantId: string, kind: 'suspend' | 'revoke') {
  const invalidate = useInvalidate(tenantId);
  return useMutation({
    mutationFn: async (input: { credentialId: string; reason: string }) =>
      (
        await api<Credential>(`/tenants/${tenantId}/credentials/${input.credentialId}/${kind}`, {
          method: 'POST',
          body: { reason: input.reason },
        })
      ).data,
    onSuccess: invalidate,
  });
}
