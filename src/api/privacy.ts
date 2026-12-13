import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

/** Backend `PrivacyNotice`: the notice in force and where this User stands on it. */
export interface PrivacyNotice {
  version: number;
  title: string;
  sections: { heading: string; body: string }[];
  acceptedVersion: number | null;
  acceptedAt: string | null;
  required: boolean;
}

/** Backend `RetentionRecord`: a Person whose retention period has ended. */
export interface RetentionRecord {
  personId: string;
  workerId: string;
  name: string;
  organisation: string;
  /** `YYYY-MM-DD`: last Engagement end, or the registration date when never placed. */
  since: string;
  /** `YYYY-MM-DD`: the day the retention period ended. */
  pastSince: string;
  hasEngagements: boolean;
}

const NOTICE_KEY = ['privacy-notice'];

export function usePrivacyNotice(enabled = true) {
  return useQuery({
    queryKey: NOTICE_KEY,
    queryFn: async () => (await api<PrivacyNotice>('/privacy-notice')).data,
    enabled,
    staleTime: Infinity,
  });
}

export function useAcceptPrivacyNotice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (version: number) => (await api<PrivacyNotice>('/privacy-notice/accept', { method: 'POST', body: { version } })).data,
    onSuccess: (notice) => client.setQueryData(NOTICE_KEY, notice),
  });
}

const root = (tenantId: string) => ['retention', tenantId];
export const RETENTION_PAGE_SIZE = 20;

export function useRetention(tenantId: string, page: number) {
  return useQuery({
    queryKey: [...root(tenantId), 'list', page],
    queryFn: () => api<RetentionRecord[]>(`/tenants/${tenantId}/retention?page=${page}&limit=${RETENTION_PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
}

export function useRetentionSettings(tenantId: string) {
  return useQuery({
    queryKey: [...root(tenantId), 'settings'],
    queryFn: async () => (await api<{ years: number }>(`/tenants/${tenantId}/retention-settings`)).data,
  });
}

export function useUpdateRetentionSettings(tenantId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (years: number) =>
      (await api<{ years: number }>(`/tenants/${tenantId}/retention-settings`, { method: 'PATCH', body: { years } })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: root(tenantId) }),
  });
}
