import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { saveBase64 } from './imports';

export interface ExportFilters {
  siteId?: string;
  organisationId?: string;
  credentialTypeId?: string;
  workerId?: string;
  from?: string;
  to?: string;
}

/** Backend `ExportOptions`: what the caller may pick, already limited to their scope. */
export interface ExportOptions {
  sites: { id: string; name: string }[];
  organisations: { id: string; name: string }[];
  credentialTypes: { id: string; name: string }[];
  /** Set for an Auditor: the period their access lasts. */
  access: { from: string; until: string } | null;
}

interface ExportFile {
  filename: string;
  contentType: string;
  base64: string;
  counts: Record<string, number>;
}

export function useExportOptions(tenantId: string) {
  return useQuery({
    queryKey: ['export-options', tenantId],
    queryFn: async () => (await api<ExportOptions>(`/tenants/${tenantId}/exports/options`)).data,
  });
}

const clean = <T extends object>(filters: T) => Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''));

/** Builds the workbook, saves it, and returns the rows each sheet holds. */
export function useExportWorkbook(tenantId: string) {
  return useMutation({
    mutationFn: async (filters: ExportFilters) => {
      const file = (await api<ExportFile>(`/tenants/${tenantId}/exports/workbook`, { method: 'POST', body: clean(filters) })).data;
      saveBase64(file);
      return file.counts;
    },
  });
}

export function useExportPersonPdf(tenantId: string) {
  return useMutation({
    mutationFn: async (input: { workerId: string; from?: string; to?: string }) => {
      const file = (await api<ExportFile>(`/tenants/${tenantId}/exports/person-pdf`, { method: 'POST', body: clean(input) })).data;
      saveBase64(file);
      return file.counts;
    },
  });
}
