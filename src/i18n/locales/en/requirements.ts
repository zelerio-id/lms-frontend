import type { Messages } from '../types';
import type { requirements as idRequirements } from '../id/requirements';

export const requirements: Messages<typeof idRequirements> = {
  states: { UPCOMING: 'Upcoming', IN_FORCE: 'In force', INACTIVE: 'Inactive' },
  gapReasons: { MISSING: 'Not held', PENDING: 'Awaiting approval', SUSPENDED: 'Suspended', EXPIRED: 'Expired' },
  narrowing: { area: 'Area {{name}}', allAreas: 'All areas', unitClass: 'unit class {{name}}', allUnitClasses: 'all unit classes' },
  matrix: {
    views: { label: 'View', grid: 'Matrix', list: 'Rule list' },
    notRequired: 'Not required',
    narrowedOnly: 'Only in certain areas or unit classes',
    description: 'Credentials each position must hold at each site.',
    importExport: 'Import / export',
    addRule: 'Add rule',
    effectiveFrom: 'Effective from',
    none: 'No rules in the matrix yet.',
    notEvaluated: 'Cannot be evaluated yet',
    activated: 'Rule activated.',
    deactivated: 'Rule deactivated.',
    dialog: {
      title: 'Add matrix rule',
      description: 'This position at this site must hold the following credential from the effective date.',
      choose: 'Choose',
      area: 'Area',
      unitClass: 'Unit class',
      credentialType: 'Credential type',
      narrowed: 'Rules narrowed to an area or unit class are saved and shown in the matrix, but are not counted on the Compliance page yet.',
      added: 'Rule added to the matrix.',
      allUnitClasses: 'All unit classes',
    },
  },
  gap: {
    lacking_one: '{{count}} worker lacks it',
    lacking_other: '{{count}} workers lack it',
    dispensedCount_one: '{{count}} on a dispensation',
    dispensedCount_other: '{{count}} on a dispensation',
    dispensed: 'Dispensation',
    dispensedUntil: 'Dispensation until {{date}}',
    upcomingCount_one: '{{count}} upcoming',
    upcomingCount_other: '{{count}} upcoming',
    noGaps: 'Every required certificate is held.',
    upcomingOn: 'Required from {{date}}',
  },
};
