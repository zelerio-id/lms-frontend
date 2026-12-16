import type { Messages } from '../types';
import type { compliance as idCompliance } from '../id/compliance';

export const compliance: Messages<typeof idCompliance> = {
  states: {
    COMPLIANT: 'Compliant',
    EXPIRING: 'Expiring soon',
    DISPENSED: 'Dispensation',
    NON_COMPLIANT: 'Non-compliant',
  },
  reasons: {
    MISSING: '{{name}}: not held',
    PENDING: '{{name}}: awaiting verification or endorsement',
    SUSPENDED: '{{name}}: suspended',
    EXPIRED: '{{name}}: expired',
    EXPIRED_ON: '{{name}}: expired {{date}}',
    DISPENSED: '{{name}}: dispensation',
    DISPENSED_UNTIL: '{{name}}: dispensation until {{date}}',
    EXPIRING: '{{name}}: expires soon',
    EXPIRING_ON: '{{name}}: expires {{date}}',
  },
  headline: {
    none: 'No workers are placed yet.',
    allClear_one: 'No worker is non-compliant, out of {{count}} worker.',
    allClear_other: 'No worker is non-compliant, out of {{count}} workers.',
    bad_one: '<red>{{bad}}</red> of {{count}} worker may not work yet.',
    bad_other: '<red>{{bad}}</red> of {{count}} workers may not work yet.',
    attention: 'Note: {{notes}}.',
    dispensed_one: '{{count}} working on a dispensation',
    dispensed_other: '{{count}} working on a dispensation',
    expiring_one: '{{count}} expiring soon',
    expiring_other: '{{count}} expiring soon',
  },
  donut: { allowed: 'may work' },
  groupBar: '{{state}} {{count}}',
};
