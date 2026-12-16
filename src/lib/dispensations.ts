import { t } from '@/i18n';

export type DispensationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'EXPIRED';

export const DISPENSATION_STATUSES: DispensationStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'];

export const DISPENSATION_STATUS_LABELS: Record<DispensationStatus, string> = {
  PENDING: t('dispensations.statuses.PENDING'),
  APPROVED: t('dispensations.statuses.APPROVED'),
  REJECTED: t('dispensations.statuses.REJECTED'),
  WITHDRAWN: t('dispensations.statuses.WITHDRAWN'),
  EXPIRED: t('dispensations.statuses.EXPIRED'),
};

/** Days a request covers, counting both ends. */
export function dispensationDays(startDate: string, endDate: string): number {
  const ms = Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

/** The status to show: an approved one is "Berlaku" while in force, "Terjadwal" before it starts. */
export function dispensationStatusLabel(status: DispensationStatus, inForce: boolean): string {
  if (status === 'APPROVED') return inForce ? t('dispensations.statuses.inForce') : t('dispensations.statuses.notStarted');
  return DISPENSATION_STATUS_LABELS[status];
}

/**
 * The Dispensation that makes the API refuse a new request for this Requirement:
 * one still waiting, or an approved one whose end has not passed.
 */
export function liveDispensation<T extends { status: DispensationStatus; endDate: string; requirement: { id: string } }>(
  rows: T[],
  requirementId: string,
  today: string,
): T | undefined {
  return rows.find((row) => row.requirement.id === requirementId && (row.status === 'PENDING' || (row.status === 'APPROVED' && row.endDate >= today)));
}

/**
 * The withdraw button for a row, or null for none: "Tarik" takes back a request
 * still waiting (whoever may ask, platform admin included; an approver decides it
 * instead), "Cabut" ends an approved one.
 */
export function withdrawLabel(
  status: DispensationStatus,
  who: { canDecide: boolean; canRequest: boolean; isAdmin: boolean; isOwn: boolean },
): 'Tarik' | 'Cabut' | null {
  if (status === 'PENDING') return who.isAdmin || (who.canRequest && who.isOwn) ? 'Tarik' : null;
  if (status === 'APPROVED') return who.canDecide || who.isAdmin ? 'Cabut' : null;
  return null;
}
