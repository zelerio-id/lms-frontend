import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

/** Backend `Attachment`: what a stored file is; its bytes are fetched through a link. */
export interface Attachment {
  id: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  sha256: string;
  uploadedById: string;
  createdAt: string;
}

export function useUploadAttachment(tenantId: string) {
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append('file', file);
      return (await api<Attachment>(`/tenants/${tenantId}/attachments`, { method: 'POST', body })).data;
    },
  });
}

/** Asks for a short-lived link to the file (recorded in the audit log) and opens it in a new tab. */
export function useOpenAttachment(tenantId: string) {
  return useMutation({
    mutationFn: async (attachmentId: string) => {
      const { url } = (
        await api<{ url: string; expiresAt: string }>(`/tenants/${tenantId}/attachments/${attachmentId}/download`, {
          method: 'POST',
        })
      ).data;
      window.open(url, '_blank', 'noopener');
    },
  });
}

/**
 * A short-lived link to an image, for showing it in the page (a face photo).
 * Each fetch is an audited download, so use it only where one worker is shown,
 * and the link is kept for two minutes instead of being asked for again.
 */
export function useAttachmentUrl(tenantId: string, attachmentId: string | undefined) {
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId, 'attachment-url', attachmentId],
    enabled: Boolean(attachmentId),
    staleTime: 2 * 60_000,
    gcTime: 2 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () =>
      (
        await api<{ url: string; expiresAt: string }>(`/tenants/${tenantId}/attachments/${attachmentId}/download`, {
          method: 'POST',
        })
      ).data.url,
  });
}

/**
 * Photo links for the workers of one list page, in a single request (one audit
 * event for the lot). Pass only the ids that have a photo; the answer maps
 * worker id to link, and a worker out of scope is simply missing.
 */
export function usePersonPhotoUrls(tenantId: string, personIds: string[]) {
  const ids = [...personIds].sort();
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId, 'person-photo-urls', ids],
    enabled: ids.length > 0,
    staleTime: 2 * 60_000,
    gcTime: 2 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { photos } = (
        await api<{ photos: { personId: string; url: string }[]; expiresAt: string }>(
          `/tenants/${tenantId}/attachments/person-photos`,
          { method: 'POST', body: { personIds: ids } },
        )
      ).data;
      return Object.fromEntries(photos.map((photo) => [photo.personId, photo.url])) as Record<string, string>;
    },
  });
}
