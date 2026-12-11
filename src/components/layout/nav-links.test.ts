import { describe, expect, it } from 'vitest';
import { navTargets, visibleGroups } from './nav-links';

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

describe('visibleGroups', () => {
  const groups = [
    { title: 'Umum', items: [{ title: 'Dashboard', url: '/' as const }] },
    {
      title: 'Platform',
      items: [{ title: 'Tenant', url: '/tenants' as const, roles: ['ADMIN' as const] }],
    },
  ];

  it('shows role-restricted entries only to those roles', () => {
    expect(visibleGroups(groups, 'ADMIN').map((group) => group.title)).toEqual(['Umum', 'Platform']);
    expect(visibleGroups(groups, 'USER').map((group) => group.title)).toEqual(['Umum']);
    expect(visibleGroups(groups, undefined).map((group) => group.title)).toEqual(['Umum']);
  });

  it('drops a collapsible whose links are all hidden', () => {
    const result = visibleGroups(
      [
        {
          title: 'Admin',
          items: [{ title: 'Kelola', items: [{ title: 'Tenant', url: '/tenants', roles: ['ADMIN'] }] }],
        },
      ],
      'USER',
    );
    expect(result).toEqual([]);
  });
});
