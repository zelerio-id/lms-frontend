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
  api: { failed: 'Request failed ({{status}}).', signedOut: 'Not signed in.' },
  actions: { viewDetail: 'View details', viewDetailFor: 'View details of {{name}}', cancel: 'Cancel', save: 'Save', saving: 'Saving…', edit: 'Edit', add: 'Add', all: 'All', register: 'Register', menu: 'Actions', menuFor: 'Actions for {{name}}', back: 'Back', next: 'Next', close: 'Close', copy: 'Copy', deactivate: 'Deactivate', reactivate: 'Reactivate', activate: 'Activate' },
  status: { active: 'Active', inactive: 'Inactive' },
  validation: { nameMin: 'Name must be at least 2 characters.', nameMax: 'Name must be at most 120 characters.' },
  fields: { organisation: 'Organisation', site: 'Site', position: 'Position', name: 'Name', status: 'Status', period: 'Period', workerId: 'Worker ID', credential: 'Credential', worker: 'Worker' },
  inactive: '(inactive)',
  search: { label: 'Search the list', placeholder: 'Search…', none: 'Nothing matches.' },
  language: { label: 'Language', change: 'Change language' },
  theme: { change: 'Change theme', light: 'Light', dark: 'Dark', system: 'Follow system' },
};
