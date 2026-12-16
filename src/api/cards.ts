import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ComplianceState, ReasonKind } from '@/lib/compliance';
import type { VerificationColour } from '@/lib/verification';

type Named = { id: string; name: string };

export interface Card {
  id: string;
  status: 'ACTIVE' | 'REVOKED';
  issuedAt: string;
  issuedBy: Named;
  revokedAt: string | null;
  revokedBy: Named | null;
  revokedReason: string | null;
  replaced: boolean;
}

export interface PersonCard {
  card: Card | null;
  history: Card[];
  eligibility: { eligible: boolean; hasPhoto: boolean; hasCurrentEngagement: boolean };
}

/** Returned once, when a card is issued or replaced. */
export interface IssuedCard {
  card: Card;
  token: string;
  verifyUrl: string;
  qrSvg: string;
}

export interface PublicVerification {
  name: string;
  company: string;
  colour: VerificationColour;
  photoUrl: string | null;
  checkedAt: string;
  /** Present on a visitor's day pass. */
  visitor?: true;
}

export interface VerificationDetails extends PublicVerification {
  workerId: string;
  engagements: {
    organisation: Named;
    site: Named;
    position: Named;
    state: ComplianceState;
    reasons: { credentialType: Named; kind: ReasonKind; expiryDate: string | null }[];
    evaluatedOn: string;
  }[];
  credentials: { id: string; credentialType: Named; number: string | null; status: string; issueDate: string; expiryDate: string | null }[];
  dispensations: { id: string; credentialType: Named; site: Named; startDate: string; endDate: string; reason: string }[];
}

const key = (tenantId: string, personId: string) => ['tenants', 'detail', tenantId, 'persons', personId, 'card'] as const;
const path = (tenantId: string, personId: string) => `/tenants/${tenantId}/persons/${personId}/card`;

export function usePersonCard(tenantId: string, personId: string) {
  return useQuery({
    queryKey: key(tenantId, personId),
    queryFn: async () => (await api<PersonCard>(path(tenantId, personId))).data,
  });
}

/** Issue, replace and revoke all change what the card section shows. */
function useCardAction<T, V>(tenantId: string, personId: string, run: (variables: V) => Promise<T>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(tenantId, personId) }),
  });
}

export function useIssueCard(tenantId: string, personId: string) {
  return useCardAction(tenantId, personId, async () => (await api<IssuedCard>(path(tenantId, personId), { method: 'POST' })).data);
}

export function useReplaceCard(tenantId: string, personId: string) {
  return useCardAction(
    tenantId,
    personId,
    async (reason: string) => (await api<IssuedCard>(`${path(tenantId, personId)}/replace`, { method: 'POST', body: { reason } })).data,
  );
}

export function useRevokeCard(tenantId: string, personId: string) {
  return useCardAction(
    tenantId,
    personId,
    async (reason: string) => (await api<Card>(`${path(tenantId, personId)}/revoke`, { method: 'POST', body: { reason } })).data,
  );
}

/** The printable card; needs the token, so it only works right after issuing. */
export function useCardPdf(tenantId: string, personId: string) {
  return useMutation({
    mutationFn: async (token: string) =>
      (await api<{ filename: string; contentType: string; base64: string }>(`${path(tenantId, personId)}/pdf`, { method: 'POST', body: { token } })).data,
  });
}

/** The public scan: no sign-in. */
export function usePublicVerification(token: string) {
  return useQuery({
    queryKey: ['verify', token],
    retry: false,
    queryFn: async () => (await api<PublicVerification>(`/verify/${encodeURIComponent(token)}`, { anonymous: true })).data,
  });
}

/** The signed-in view of a scan. */
export function useVerificationDetails(token: string, enabled: boolean) {
  return useQuery({
    queryKey: ['verify', token, 'details'],
    enabled,
    retry: false,
    queryFn: async () => (await api<VerificationDetails>(`/verify/${encodeURIComponent(token)}/details`)).data,
  });
}
