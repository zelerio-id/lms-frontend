import type { Messages } from '../types';
import type { retention as idRetention } from '../id/retention';

export const retention: Messages<typeof idRetention> = {
  description: 'The workers below are past the retention period. The system only flags them; no data is deleted automatically. Review and decide what to do outside the app.',
  setting: 'Retention period',
  years: 'Years after the placement ends (1–50)',
  saved: 'Retention period saved.',
  columns: { since: 'Since', past: 'Past retention' },
  none: 'No workers are past the retention period.',
  ended: 'last placement ended',
  unplaced: 'registered, never placed',
  flagged: '{{total}} workers flagged ({{size}} per page).',
};
