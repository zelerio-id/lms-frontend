import type { Messages } from '../types';
import type { evidence as idEvidence } from '../id/evidence';

export const evidence: Messages<typeof idEvidence> = {
  description: 'One Excel file with sheets for workers, credentials, history and dispensations, for the scope and period below. Every download is recorded in the audit log.',
  access: 'Your auditor access is valid from {{from}} to {{until}}, and only for the scope you were invited to.',
  excel: 'Excel file',
  contractor: 'Contractor',
  credentialType: 'Credential type',
  workerNumber: 'Worker number',
  allWorkers: 'All workers',
  from: 'Period from',
  to: 'Period to',
  invalidPeriod: 'The period ends before it starts.',
  downloadExcel: 'Download Excel',
  downloaded: 'Downloaded: {{list}}.',
  rowsOf: '{{count}} {{sheet}} rows',
  pdfTitle: 'Competency history PDF per worker',
  pdfHint: 'Credentials with dates, verification and endorsement, and dispensations, using the period above.',
  memberNumber: 'Worker number',
  example: 'e.g. BA-0005',
  downloadPdf: 'Download PDF',
};
