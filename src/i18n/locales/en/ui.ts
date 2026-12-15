import type { Messages } from '../types';
import type { ui as idUi } from '../id/ui';

export const ui: Messages<typeof idUi> = {
  search: { placeholder: 'Search', title: 'Search', description: 'Search for a page or command.', input: 'Type a page or command…', empty: 'No results.' },
  theme: { heading: 'Theme', light: 'Light theme', dark: 'Dark theme', system: 'Follow system theme' },
  signOut: 'Sign out',
  pager: { page: 'Page {{page}} of {{total}}', previous: 'Previous', next: 'Next' },
  password: { hide: 'Hide password', show: 'Show password' },
  attachment: {
    label: 'Attachment',
    open: 'Open',
    remove: 'Remove attachment',
    uploading: 'Uploading…',
    choose: 'Choose file',
    hint: 'PDF, JPEG, PNG or WebP, 10 MB at most.',
    empty: 'The file is empty.',
    type: 'Only PDF, JPEG, PNG or WebP files.',
    tooLarge: 'The file is larger than {{mb}} MB.',
  },
  privacy: { intro: 'Please read this before using the app.', accept: 'I understand and agree' },
  notFound: { title: 'Page not found.', hint: 'The address may be wrong or the page has moved.', home: 'Back to home' },
};
