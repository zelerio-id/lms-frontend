export type RequirementState = 'UPCOMING' | 'IN_FORCE' | 'INACTIVE';

export const REQUIREMENT_STATE_LABELS: Record<RequirementState, string> = {
  UPCOMING: 'Akan wajib',
  IN_FORCE: 'Berlaku',
  INACTIVE: 'Nonaktif',
};

export function requirementBadgeVariant(state: RequirementState): 'default' | 'secondary' | 'outline' {
  return state === 'IN_FORCE' ? 'default' : state === 'UPCOMING' ? 'secondary' : 'outline';
}

/** Why a Requirement is unmet. */
export type GapReason = 'MISSING' | 'PENDING' | 'SUSPENDED' | 'EXPIRED';

export const GAP_REASON_LABELS: Record<GapReason, string> = {
  MISSING: 'Belum punya',
  PENDING: 'Menunggu persetujuan',
  SUSPENDED: 'Ditangguhkan',
  EXPIRED: 'Kedaluwarsa',
};

export type GapGroup = 'person' | 'position' | 'organisation' | 'site';

export const GAP_GROUP_LABELS: Record<GapGroup, string> = {
  person: 'Pekerja',
  position: 'Posisi',
  organisation: 'Kontraktor',
  site: 'Site',
};

/** What a Requirement is narrowed to; empty Area and Unit class mean everything. */
export function narrowingText(requirement: { area: { name: string } | null; unitClass: { name: string } | null }): string {
  const parts = [
    requirement.area ? `Area ${requirement.area.name}` : 'Semua area',
    requirement.unitClass ? `kelas unit ${requirement.unitClass.name}` : 'semua kelas unit',
  ];
  return parts.join(', ');
}
