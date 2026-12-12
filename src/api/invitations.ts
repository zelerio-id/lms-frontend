import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Role, ScopeType } from '@/lib/session';
import type { RoleOffer } from './access';

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'CANCELLED' | 'EXPIRED';

/** One of a Tenant's invitations (backend `Invitation`); never carries the token. */
export interface Invitation {
  id: string;
  email: string;
  role: Role;
  scopeType: ScopeType;
  scopeId: string | null;
  /** At ORGANISATION scope, the Organisation scopeId names. */
  organisation: { id: string; name: string } | null;
  /** An auditor's access period; null for other roles. */
  accessFrom: string | null;
  accessUntil: string | null;
  status: InvitationStatus;
  expiresAt: string;
  invitedBy: { id: string; email: string; name: string | null } | null;
  acceptedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

/** What the accept page shows before the invitee sets a password. */
export interface InvitationPreview {
  email: string;
  role: Role;
  tenant: { name: string };
  organisation: { name: string } | null;
  accessFrom: string | null;
  accessUntil: string | null;
  invitedBy: { name: string | null; email: string } | null;
  expiresAt: string;
}

export type CreateInvitationInput = RoleOffer;

const PAGE_SIZE = 20;
const key = (tenantId: string) => ['tenants', 'detail', tenantId] as const;

export function useInvitations(tenantId: string, page: number) {
  return useQuery({
    queryKey: [...key(tenantId), 'invitations', page],
    queryFn: () => api<Invitation[]>(`/tenants/${tenantId}/invitations?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
}

/** Sending or cancelling also adds an audit event, so the whole page refreshes. */
export function useCreateInvitation(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateInvitationInput) =>
      (await api<Invitation>(`/tenants/${tenantId}/invitations`, { method: 'POST', body: input })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(tenantId) }),
  });
}

/** A new link and expiry for a pending or expired invitation; the old link stops working. */
export function useResendInvitation(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (invitationId: string) =>
      (await api<Invitation>(`/tenants/${tenantId}/invitations/${invitationId}/resend`, { method: 'POST' })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(tenantId) }),
  });
}

export function useCancelInvitation(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (invitationId: string) =>
      (await api<Invitation>(`/tenants/${tenantId}/invitations/${invitationId}`, { method: 'DELETE' })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(tenantId) }),
  });
}

/** The accept page's first request; the token goes in the body, not the URL. */
export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: ['invitations', 'preview', token],
    queryFn: async () =>
      (await api<InvitationPreview>('/invitations/preview', { method: 'POST', body: { token }, anonymous: true }))
        .data,
    enabled: token.length > 0,
    // An ended invitation stays ended; retrying only spends the rate limit.
    retry: false,
    staleTime: Infinity,
  });
}
