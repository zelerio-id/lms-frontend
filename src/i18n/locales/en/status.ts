import type { Messages } from '../types';
import type { status as idStatus } from '../id/status';

export const status: Messages<typeof idStatus> = {
  showAll: 'View all workers',
  closeList: 'Close list',
  tile: { open: 'View workers', close: 'Close', empty: 'No workers' },
  scoped: 'This list uses the filters from the dashboard. The figures in the status tiles are still for all workers.',
  clearScope: 'Clear filters',
  views: { label: 'View', workers: 'By worker', certificates: 'By certificate' },
  recomputeAll: 'Recalculate all',
  recomputeStarted: 'Recalculation started.',
  filterLabel: 'Filter by status',
  all: 'All',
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
