import type { Messages } from '../types';
import type { requirements as idRequirements } from '../id/requirements';

export const requirements: Messages<typeof idRequirements> = {
  states: { UPCOMING: 'Upcoming', IN_FORCE: 'In force', INACTIVE: 'Inactive' },
  gapReasons: { MISSING: 'Not held', PENDING: 'Awaiting approval', SUSPENDED: 'Suspended', EXPIRED: 'Expired' },
  gapGroups: { person: 'Worker', position: 'Position', organisation: 'Contractor', site: 'Site' },
  narrowing: { area: 'Area {{name}}', allAreas: 'All areas', unitClass: 'unit class {{name}}', allUnitClasses: 'all unit classes' },
  gap: {
    description: 'Required credentials that placed workers do not hold yet. Rules not yet in force ("upcoming") are not counted as gaps.',
    groupBy: 'Group by',
    none: 'No credential gaps.',
    headline_one: '<red>{{gaps}}</red> required credentials are unmet, for {{count}} worker.',
    headline_other: '<red>{{gaps}}</red> required credentials are unmet, for {{count}} workers.',
    notEvaluated_one: '{{count}} rule is narrowed to an area or unit class and cannot be evaluated yet.',
    notEvaluated_other: '{{count}} rules are narrowed to an area or unit class and cannot be evaluated yet.',
    columns: { gap: 'Gaps', personsWithGaps: 'Workers with gaps', placements: 'Placements', upcoming: 'Upcoming', contractor: 'Contractor', positionSite: 'Position and site', notes: 'Notes' },
    noPlacements: 'No active placements yet.',
    details: 'Details',
    noGaps: 'No gaps.',
    upcomingOn: 'Required from {{date}}',
  },
};
