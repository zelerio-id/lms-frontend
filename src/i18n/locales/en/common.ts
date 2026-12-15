import type { Messages } from '../types';
import type { common as idCommon } from '../id/common';

export const common: Messages<typeof idCommon> = {
  somethingWentWrong: 'Something went wrong.',
  deadline: { overdue_one: '{{count}} day overdue', overdue_other: '{{count}} days overdue', today: 'today', left_one: 'in {{count}} day', left_other: 'in {{count}} days' },
  roles: {
    PLATFORM_ADMIN: 'Platform admin',
    TENANT_ADMIN: 'Tenant admin',
    APPROVER: 'Approver',
    CONTRACTOR_ADMIN: 'Contractor admin',
    VERIFIER: 'Verifier',
    AUDITOR: 'Auditor',
    INSTRUCTOR: 'Instructor',
    ASSESSOR: 'Assessor',
  },
  language: { label: 'Language', change: 'Change language' },
  theme: { change: 'Change theme', light: 'Light', dark: 'Dark', system: 'Follow system' },
};
