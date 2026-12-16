import { describe, expect, it } from 'vitest';
import type { User, UserRole } from '@/lib/session';
import { navTargets, sidebarGroupsFor, soleTenantName, tenantGroup, visibleGroups } from './nav-links';

const userWith = (...roles: Omit<UserRole, 'id' | 'scopeId'>[]): User => ({
  id: 'u',
  email: 'u@example.com',
  name: null,
  active: true,
  createdAt: '2026-12-11T00:00:00.000Z',
  roles: roles.map((role, index) => ({ id: String(index), scopeId: null, ...role })),
});
const platformAdmin = userWith({ role: 'PLATFORM_ADMIN', scopeType: 'PLATFORM', tenant: null });
const noRole = userWith();
const tenantA = { id: 'a', name: 'PT A', slug: 'pt-a' };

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
              { title: 'Tenant', url: '/tenants' },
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
          { label: 'Akun › Tenant', url: '/tenants' },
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
      items: [{ title: 'Tenant', url: '/tenants' as const, roles: ['PLATFORM_ADMIN' as const] }],
    },
  ];

  it('shows role-restricted entries only to those roles', () => {
    expect(visibleGroups(groups, platformAdmin).map((group) => group.title)).toEqual(['Umum', 'Platform']);
    expect(visibleGroups(groups, noRole).map((group) => group.title)).toEqual(['Umum']);
    expect(visibleGroups(groups, undefined).map((group) => group.title)).toEqual(['Umum']);
  });

  it('drops a collapsible whose links are all hidden', () => {
    const result = visibleGroups(
      [
        {
          title: 'Admin',
          items: [{ title: 'Kelola', items: [{ title: 'Tenant', url: '/tenants', roles: ['PLATFORM_ADMIN'] }] }],
        },
      ],
      noRole,
    );
    expect(result).toEqual([]);
  });
});

describe('tenantGroup', () => {
  it('lists the tenants a user works in, workers only for a verifier', () => {
    const groups = tenantGroup(
      userWith(
        { role: 'TENANT_ADMIN', scopeType: 'TENANT', tenant: tenantA },
        { role: 'VERIFIER', scopeType: 'TENANT', tenant: { id: 'b', name: 'PT B', slug: 'pt-b' } },
      ),
    );
    expect(navTargets(groups)).toEqual([
      {
        title: 'Tenant',
        targets: [
          { label: 'PT A › Akses & aktivitas', url: '/tenants/a' },
          { label: 'PT A › Perlu tindakan', url: '/tenants/a/actions' },
          { label: 'PT A › Organisasi', url: '/tenants/a/organisations' },
          { label: 'PT A › Pekerja', url: '/tenants/a/persons' },
          { label: 'PT A › Matriks kompetensi', url: '/tenants/a/competency-matrix' },
          { label: 'PT A › Laporan gap', url: '/tenants/a/gap-report' },
          { label: 'PT A › Status kepatuhan', url: '/tenants/a/compliance' },
          { label: 'PT A › Dispensasi', url: '/tenants/a/dispensations' },
          { label: 'PT A › Kursus', url: '/tenants/a/courses' },
          { label: 'PT A › Tamu', url: '/tenants/a/visitors' },
          { label: 'PT A › Kiosk', url: '/tenants/a/kiosks' },
          { label: 'PT A › SOP', url: '/tenants/a/sops' },
          { label: 'PT A › Kelas', url: '/tenants/a/classes' },
          { label: 'PT A › Asesmen praktik', url: '/tenants/a/assessments' },
          { label: 'PT A › Verifikasi kredensial', url: '/tenants/a/credential-verification' },
          { label: 'PT A › Jenis kredensial', url: '/tenants/a/credential-types' },
          { label: 'PT A › Site dan area', url: '/tenants/a/sites' },
          { label: 'PT A › Posisi', url: '/tenants/a/positions' },
          { label: 'PT A › Kelas unit', url: '/tenants/a/unit-classes' },
          { label: 'PT A › Ekspor bukti audit', url: '/tenants/a/evidence-export' },
          { label: 'PT A › Retensi data', url: '/tenants/a/retention' },
          { label: 'PT B › Perlu tindakan', url: '/tenants/b/actions' },
          { label: 'PT B › Pekerja', url: '/tenants/b/persons' },
          { label: 'PT B › Matriks kompetensi', url: '/tenants/b/competency-matrix' },
          { label: 'PT B › Laporan gap', url: '/tenants/b/gap-report' },
          { label: 'PT B › Status kepatuhan', url: '/tenants/b/compliance' },
          { label: 'PT B › Dispensasi', url: '/tenants/b/dispensations' },
        ],
      },
    ]);
  });

  it("gives a contractor admin their organisation tree and workers, without master data", () => {
    const groups = tenantGroup(userWith({ role: 'CONTRACTOR_ADMIN', scopeType: 'ORGANISATION', tenant: tenantA }));
    expect(navTargets(groups)).toEqual([
      {
        title: 'Tenant',
        targets: [
          { label: 'PT A › Perlu tindakan', url: '/tenants/a/actions' },
          { label: 'PT A › Organisasi', url: '/tenants/a/organisations' },
          { label: 'PT A › Pekerja', url: '/tenants/a/persons' },
          { label: 'PT A › Matriks kompetensi', url: '/tenants/a/competency-matrix' },
          { label: 'PT A › Laporan gap', url: '/tenants/a/gap-report' },
          { label: 'PT A › Status kepatuhan', url: '/tenants/a/compliance' },
          { label: 'PT A › Dispensasi', url: '/tenants/a/dispensations' },
          { label: 'PT A › Kursus', url: '/tenants/a/courses' },
        ],
      },
    ]);
  });

  it('gives a verifier the workers only', () => {
    const groups = tenantGroup(userWith({ role: 'VERIFIER', scopeType: 'TENANT', tenant: tenantA }));
    expect(navTargets(groups)).toEqual([
      {
        title: 'Tenant',
        targets: [
          { label: 'PT A › Perlu tindakan', url: '/tenants/a/actions' },
          { label: 'PT A › Pekerja', url: '/tenants/a/persons' },
          { label: 'PT A › Matriks kompetensi', url: '/tenants/a/competency-matrix' },
          { label: 'PT A › Laporan gap', url: '/tenants/a/gap-report' },
          { label: 'PT A › Status kepatuhan', url: '/tenants/a/compliance' },
          { label: 'PT A › Dispensasi', url: '/tenants/a/dispensations' },
        ],
      },
    ]);
  });

  it('gives an approver the workers and the endorsement queue', () => {
    const groups = tenantGroup(userWith({ role: 'APPROVER', scopeType: 'TENANT', tenant: tenantA }));
    expect(navTargets(groups)).toEqual([
      {
        title: 'Tenant',
        targets: [
          { label: 'PT A › Perlu tindakan', url: '/tenants/a/actions' },
          { label: 'PT A › Pekerja', url: '/tenants/a/persons' },
          { label: 'PT A › Matriks kompetensi', url: '/tenants/a/competency-matrix' },
          { label: 'PT A › Laporan gap', url: '/tenants/a/gap-report' },
          { label: 'PT A › Status kepatuhan', url: '/tenants/a/compliance' },
          { label: 'PT A › Dispensasi', url: '/tenants/a/dispensations' },
          { label: 'PT A › Pengesahan kredensial', url: '/tenants/a/credential-endorsement' },
        ],
      },
    ]);
  });

  it('is empty for the platform admin and for a user with no tenant', () => {
    expect(tenantGroup(platformAdmin)).toEqual([]);
    expect(tenantGroup(noRole)).toEqual([]);
  });

  it('gives an auditor only the evidence export', () => {
    const groups = tenantGroup(userWith({ role: 'AUDITOR', scopeType: 'TENANT', tenant: tenantA }));
    expect(navTargets(groups)).toEqual([
      { title: 'Tenant', targets: [{ label: 'PT A › Ekspor bukti audit', url: '/tenants/a/evidence-export' }] },
    ]);
  });
});

describe('sidebarGroupsFor', () => {
  it('puts the pages of a lone Tenant straight in the menu and names the Tenant for the title', () => {
    const user = userWith({ role: 'VERIFIER', scopeType: 'TENANT', tenant: tenantA });
    expect(soleTenantName(user)).toBe('PT A');
    const groups = sidebarGroupsFor(user);
    const menu = groups.flatMap((group) => group.items);
    expect(menu.every((item) => !item.items && item.icon)).toBe(true);
    expect(groups.find((group) => group.title === 'Tenaga kerja')!.items.map((item) => item.title)).toContain('Pekerja');
    expect(groups[0]!.items.map((item) => item.title).slice(0, 2)).toEqual(['Dashboard', 'Perlu tindakan']);
    expect(groups.some((group) => group.items.some((item) => item.items))).toBe(false);
  });

  it('groups a tenant admin\'s pages by function, in order, without empty groups', () => {
    const groups = sidebarGroupsFor(userWith({ role: 'TENANT_ADMIN', scopeType: 'TENANT', tenant: tenantA }));
    expect(groups.map((group) => group.title)).toEqual(['Utama', 'Tenaga kerja', 'Kepatuhan', 'Pembelajaran', 'Kredensial', 'Data master', 'Audit dan data']);
    const verifier = sidebarGroupsFor(userWith({ role: 'VERIFIER', scopeType: 'TENANT', tenant: tenantA }));
    expect(verifier.map((group) => group.title)).toEqual(['Utama', 'Tenaga kerja', 'Kepatuhan']);
  });

  it('keeps a list per Tenant when there are several, and for a platform admin', () => {
    const two = userWith(
      { role: 'VERIFIER', scopeType: 'TENANT', tenant: tenantA },
      { role: 'VERIFIER', scopeType: 'TENANT', tenant: { id: 'b', name: 'PT B', slug: 'pt-b' } },
    );
    expect(soleTenantName(two)).toBeNull();
    expect(sidebarGroupsFor(two).find((group) => group.title === 'Tenant')!.items).toHaveLength(2);
    expect(soleTenantName(platformAdmin)).toBeNull();
  });
});
