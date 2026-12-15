import type { Messages } from '../types';
import type { actions as idActions } from '../id/actions';

export const actions: Messages<typeof idActions> = {
  description: 'Credentials that expire soon or have expired, and those waiting to be processed. The same list is emailed every morning, only when it has something in it.',
  empty: 'Nothing needs action today.',
  none: 'None.',
  showing: 'Showing {{shown}} of {{total}}.',
  awaiting: { VERIFICATION: 'Awaiting verification', ENDORSEMENT: 'Awaiting endorsement' },
  columns: { awaiting: 'Waiting for', validity: 'Validity', expired: 'Expired', expiring: 'Expiring soon', sop: 'SOP', due: 'Due' },
  course: 'Course: {{title}}',
  headline: {
    expired_one: '<red>{{count}}</red> credential has expired',
    expired_other: '<red>{{count}}</red> credentials have expired',
    withExpiring_one: ', {{count}} expires soon.',
    withExpiring_other: ', {{count}} expire soon.',
    end: '.',
    onlyExpiring_one: '{{count}} credential expires soon.',
    onlyExpiring_other: '{{count}} credentials expire soon.',
    clear: 'No credentials have expired.',
    waiting: 'Waiting to be processed: {{items}}.',
    waitingCredentials_one: '{{count}} credential',
    waitingCredentials_other: '{{count}} credentials',
    waitingDispensations_one: '{{count}} dispensation',
    waitingDispensations_other: '{{count}} dispensations',
    waitingSops_one: '{{count}} SOP overdue',
    waitingSops_other: '{{count}} SOPs overdue',
  },
  sections: {
    byContractor: 'Summary by contractor',
    expired: 'Expired',
    expiring: 'Expiring soon',
    expiringHint: "Within the reminder window of each credential's validity rule.",
    pending: 'Awaiting verification or endorsement',
    sops: 'SOPs not acknowledged (overdue)',
    dispensations: 'Dispensations awaiting a decision',
  },
  decide: 'Decisions are made on the <link>Dispensations</link> page.',
};
