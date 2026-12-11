import { describe, expect, it } from 'vitest';
import { navTargets } from './nav-links';

describe('navTargets', () => {
  it('keeps plain links and spreads a collapsible into its links', () => {
    const groups = navTargets([
      {
        title: 'Umum',
        items: [
          { title: 'Dashboard', url: '/' },
          {
            title: 'Akun',
            items: [
              { title: 'Masuk', url: '/sign-in' },
              { title: 'Daftar', url: '/sign-up' },
            ],
          },
        ],
      },
    ]);
    expect(groups).toEqual([
      {
        title: 'Umum',
        targets: [
          { label: 'Dashboard', url: '/' },
          { label: 'Akun › Masuk', url: '/sign-in' },
          { label: 'Akun › Daftar', url: '/sign-up' },
        ],
      },
    ]);
  });
});
