import { t } from '@/i18n';

export type RequirementState = 'UPCOMING' | 'IN_FORCE' | 'INACTIVE';

export const REQUIREMENT_STATE_LABELS: Record<RequirementState, string> = {
  UPCOMING: t('requirements.states.UPCOMING'),
  IN_FORCE: t('requirements.states.IN_FORCE'),
  INACTIVE: t('requirements.states.INACTIVE'),
};

export function requirementBadgeVariant(state: RequirementState): 'default' | 'secondary' | 'outline' {
  return state === 'UPCOMING' ? 'secondary' : 'outline';
}

/** Why a Requirement is unmet. */
export type GapReason = 'MISSING' | 'PENDING' | 'SUSPENDED' | 'EXPIRED';

export const GAP_REASON_LABELS: Record<GapReason, string> = {
  MISSING: t('requirements.gapReasons.MISSING'),
  PENDING: t('requirements.gapReasons.PENDING'),
  SUSPENDED: t('requirements.gapReasons.SUSPENDED'),
  EXPIRED: t('requirements.gapReasons.EXPIRED'),
};

export type GapGroup = 'person' | 'position' | 'organisation' | 'site';

export const GAP_GROUP_LABELS: Record<GapGroup, string> = {
  person: t('requirements.gapGroups.person'),
  position: t('requirements.gapGroups.position'),
  organisation: t('requirements.gapGroups.organisation'),
  site: t('requirements.gapGroups.site'),
};

/** What a Requirement is narrowed to; empty Area and Unit class mean everything. */
export function narrowingText(requirement: { area: { name: string } | null; unitClass: { name: string } | null }): string {
  const parts = [
    requirement.area ? t('requirements.narrowing.area', { name: requirement.area.name }) : t('requirements.narrowing.allAreas'),
    requirement.unitClass ? t('requirements.narrowing.unitClass', { name: requirement.unitClass.name }) : t('requirements.narrowing.allUnitClasses'),
  ];
  return parts.join(', ');
}
