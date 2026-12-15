import type { Messages } from '../types';
import type { visitors as idVisitors } from '../id/visitors';

export const visitors: Messages<typeof idVisitors> = {
  description: 'Visitors read the safety briefing from a link, then get a daily QR for the gate. No worker or credential records are created; visitor data is deleted automatically after the retention period.',
  linkCopied: 'Link copied.',
  fields: { name: 'Visitor name', company: 'Company', host: 'Host', date: 'Date (empty = today)' },
  register: 'Register visit',
  sendLink: 'Send this link to the visitor:',
  columns: { guest: 'Visitor', host: 'Host', date: 'Date' },
  none: 'No visits yet.',
  status: { cancelled: 'Cancelled', briefed: 'Briefed', notBriefed: 'Not briefed' },
  newLink: 'New link',
  cancel: 'Cancel',
};
