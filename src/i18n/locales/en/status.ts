import type { Messages } from '../types';
import type { status as idStatus } from '../id/status';

export const status: Messages<typeof idStatus> = {
  showAll: 'Show all',
  system: 'System activity',
  description: 'Whether each worker meets the competency matrix at the site where they are placed.',
  recomputeAll: 'Recalculate all',
  recomputeStarted: 'Recalculation started.',
  filterLabel: 'Filter by status',
  all: 'All',
  jobs: {
    heading: 'Latest recalculations',
    source: { REQUIREMENT: 'Matrix rule change', FULL: 'Recalculate all' },
    status: { QUEUED: 'Queued', RUNNING: 'Running', DONE: 'Done', FAILED: 'Failed' },
    progress: 'Progress',
    of: '{{processed}} of {{total}}',
  },
  daily: {
    heading: 'Daily check',
    description: "Runs when each site time zone's local day begins, so an expired credential affects the status at once.",
    summary: '{{engagements}} placements, {{changed}} changed',
    running: 'Running',
  },
  columns: { worker: 'Worker', positionSite: 'Position and site', status: 'Status', reasons: 'Reasons' },
  empty: 'No status yet.',
  emptyAdminHint: 'Use "Recalculate all" if placements already exist.',
  person: {
    heading: 'Compliance status',
    empty: 'No status yet: this worker is not placed, or it has not been calculated.',
    allMet: 'All required credentials are met.',
    requestDispensation: 'Request a dispensation',
    dispensationPending: 'Dispensation awaiting approval',
    dispensationApproved: 'Dispensation approved, starting {{date}}',
  },
};
