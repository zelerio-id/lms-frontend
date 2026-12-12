import { useMutation } from '@tanstack/react-query';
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
