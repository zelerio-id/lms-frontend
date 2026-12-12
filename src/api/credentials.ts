import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { CredentialStatus } from '@/lib/credentials';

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
  enteredBy: { id: string; name: string };
  verifiedBy: { id: string; name: string } | null;
  verifiedAt: string | null;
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
}

const root = (tenantId: string) => ['tenants', 'detail', tenantId, 'credentials'] as const;

export function usePersonCredentials(tenantId: string, personId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'person', personId],
    queryFn: async () => (await api<Credential[]>(`/tenants/${tenantId}/persons/${personId}/credentials`)).data,
  });
}

/** The verification queue: `status` PENDING, oldest first. */
export function useCredentialList(tenantId: string, params: { status?: CredentialStatus; page: number }) {
  return useQuery({
    queryKey: [...root(tenantId), 'list', params.status ?? 'all', params.page],
    queryFn: () =>
      api<Credential[]>(`/tenants/${tenantId}/credentials`, {
        query: { status: params.status, page: params.page, limit: 20 },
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
