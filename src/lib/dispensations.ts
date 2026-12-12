export type DispensationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'EXPIRED';

export const DISPENSATION_STATUSES: DispensationStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'];

export const DISPENSATION_STATUS_LABELS: Record<DispensationStatus, string> = {
  PENDING: 'Menunggu persetujuan',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
  WITHDRAWN: 'Dicabut',
  EXPIRED: 'Berakhir',
};

/** Days a request covers, counting both ends. */
export function dispensationDays(startDate: string, endDate: string): number {
  const ms = Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

/** The status to show: an approved one is "Berlaku" while in force, "Terjadwal" before it starts. */
export function dispensationStatusLabel(status: DispensationStatus, inForce: boolean): string {
  if (status === 'APPROVED') return inForce ? 'Berlaku' : 'Disetujui, belum mulai';
  return DISPENSATION_STATUS_LABELS[status];
}
