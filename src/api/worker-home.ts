import { useQuery } from '@tanstack/react-query';
import type { ComplianceState, ReasonKind } from '@/lib/compliance';
import type { Awaiting, CredentialStatus } from '@/lib/credentials';
import { workerApi } from '@/lib/worker-api';

type Named = { id: string; name: string };

export interface WorkerHome {
  person: { id: string; workerId: string; name: string; organisation: Named };
  /** `featureStage` is absent from a backend older than the field. */
  tenant: { id: string; name: string; slug: string; featureStage?: number };
  state: ComplianceState | null;
  statuses: {
    engagementId: string;
    organisation: Named;
    site: Named;
    position: Named;
    state: ComplianceState;
    reasons: { credentialType: Named; kind: ReasonKind; expiryDate: string | null; course: { id: string; title: string; enrolmentId: string | null } | null }[];
    evaluatedOn: string;
  }[];
  credentials: {
    id: string;
    credentialType: Named;
    number: string | null;
    status: CredentialStatus;
    awaiting: Awaiting | null;
    issueDate: string;
    expiryDate: string | null;
  }[];
  card: { active: boolean; issuedAt: string | null };
}

export interface WorkerPass {
  token: string;
  verifyUrl: string;
  qrSvg: string;
  expiresAt: string;
}

export function useWorkerHome(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['worker', 'home'],
    queryFn: async () => (await workerApi<WorkerHome>('/worker/home')).data,
  });
}

/** The gate QR. A pass lasts five minutes, so it is renewed every four while the page is open. */
export function useWorkerPass(enabled: boolean) {
  return useQuery({
    queryKey: ['worker', 'pass'],
    enabled,
    refetchInterval: 4 * 60 * 1000,
    refetchIntervalInBackground: false,
    queryFn: async () => (await workerApi<WorkerPass>('/worker/pass')).data,
  });
}
