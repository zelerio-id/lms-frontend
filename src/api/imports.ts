import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';

export type ImportOutcome = 'CREATE' | 'UPDATE' | 'UNCHANGED' | 'ERROR';

/** Backend `PersonsImportResult`: one row per spreadsheet row, with what it would do or why it failed. */
export interface PersonsImportResult {
  applied: boolean;
  fileHash: string;
  headers: string[];
  counts: { rows: number; create: number; update: number; unchanged: number; error: number };
  rows: {
    line: number;
    cells: Record<string, string>;
    outcome: ImportOutcome;
    person: 'NEW' | 'UPDATED' | 'SAME' | null;
    engagement: 'NEW' | 'UPDATED' | 'SAME' | null;
    errors: string[];
    note: string | null;
  }[];
}

interface TemplateFile {
  filename: string;
  contentType: string;
  base64: string;
}

/** Saves a file the API returned as base64. */
export function saveBase64(file: TemplateFile) {
  const bytes = Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0));
  saveBlob(new Blob([bytes], { type: file.contentType }), file.filename);
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Which spreadsheet import: the path under `.../imports/` and the file the template is saved as. */
export type ImportKind = 'persons' | 'credentials' | 'competencies' | 'course-competencies' | 'training-history';

export function useDownloadTemplate(tenantId: string, kind: ImportKind) {
  return useMutation({
    mutationFn: async (format: 'xlsx' | 'csv') => {
      const file = (await api<TemplateFile>(`/tenants/${tenantId}/imports/${kind}/template`, { query: { format } })).data;
      saveBase64(file);
    },
  });
}

/** `apply` false checks every row and saves nothing. */
export function useImportFile(tenantId: string, kind: ImportKind) {
  return useMutation({
    mutationFn: async ({ file, apply }: { file: File; apply: boolean }) => {
      const body = new FormData();
      body.append('file', file);
      const path = apply ? kind : `${kind}/preview`;
      return (await api<PersonsImportResult>(`/tenants/${tenantId}/imports/${path}`, { method: 'POST', body })).data;
    },
  });
}

/** Backend `MatrixImportResult`: what a matrix file would add, change and switch off. */
export interface MatrixImportResult {
  applied: boolean;
  fileHash: string;
  headers: string[];
  removeMissing: boolean;
  counts: { rows: number; add: number; change: number; remove: number; unchanged: number; error: number };
  rows: { line: number; cells: Record<string, string>; outcome: 'ADD' | 'CHANGE' | 'UNCHANGED' | 'ERROR'; errors: string[]; note: string | null }[];
  removed: {
    id: string;
    position: { id: string; name: string };
    site: { id: string; name: string };
    area: { id: string; name: string } | null;
    unitClass: { id: string; name: string } | null;
    credentialType: { id: string; name: string };
    effectiveDate: string;
  }[];
  removalsHeld: boolean;
  recompute: { engagements: number; jobId: string | null } | null;
}

/** The empty template, or the Tenant's current matrix in the same template. */
export function useDownloadMatrix(tenantId: string) {
  return useMutation({
    mutationFn: async ({ what, format }: { what: 'template' | 'export'; format: 'xlsx' | 'csv' }) => {
      saveBase64((await api<TemplateFile>(`/tenants/${tenantId}/imports/matrix/${what}`, { query: { format } })).data);
    },
  });
}

export function useImportMatrix(tenantId: string) {
  return useMutation({
    mutationFn: async ({ file, apply, removeMissing }: { file: File; apply: boolean; removeMissing: boolean }) => {
      const body = new FormData();
      body.append('file', file);
      const path = apply ? 'matrix' : 'matrix/preview';
      return (await api<MatrixImportResult>(`/tenants/${tenantId}/imports/${path}`, { method: 'POST', body, query: { removeMissing: String(removeMissing) } })).data;
    },
  });
}
