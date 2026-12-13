import type { LinkProps } from '@tanstack/react-router';
import { Building2 } from 'lucide-react';
import { canExportEvidence, canViewOrganisations, canViewPersons, canViewTenant, hasRole, hasRoleIn, isPlatformAdmin, tenantsWhere } from '@/lib/access';
import type { User } from '@/lib/session';
import { sidebarData } from './data/sidebar-data';
import type { NavGroup, NavItem } from './types';

export interface NavTarget {
  /** Shown in the search list: "Kelas › Semua" for a link inside a collapsible. */
  label: string;
  url: LinkProps['to'];
}

/** Every page the sidebar links to, grouped as in the sidebar. */
export function navTargets(groups: NavGroup[]): { title: string; targets: NavTarget[] }[] {
  return groups.map((group) => ({
    title: group.title,
    targets: group.items.flatMap((item) =>
      item.items
        ? item.items.map((sub) => ({ label: `${item.title} › ${sub.title}`, url: sub.url }))
        : [{ label: item.title, url: item.url }],
    ),
  }));
}

const allowed = (item: { roles?: NavItem['roles'] }, user: User | undefined) =>
  !item.roles || hasRole(user, item.roles);

/** The sidebar as one user sees it: hidden entries removed, empty groups dropped. */
export function visibleGroups(groups: NavGroup[], user: User | undefined): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item): NavItem[] => {
        if (!allowed(item, user)) return [];
        if (!item.items) return [item];
        const items = item.items.filter((sub) => allowed(sub, user));
        return items.length ? [{ ...item, items }] : [];
      }),
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * One entry per Tenant the user works in: its overview, Organisation tree,
 * workers and master data for a tenant admin; the Organisation tree (their
 * subtree) and workers for a contractor admin; the workers for a verifier. The platform admin reaches every Tenant through the list
 * instead, so gets none.
 */
export function tenantGroup(user: User | undefined): NavGroup[] {
  if (isPlatformAdmin(user)) return [];
  const tenants = tenantsWhere(user, ['TENANT_ADMIN', 'CONTRACTOR_ADMIN', 'VERIFIER', 'APPROVER', 'AUDITOR']);
  if (tenants.length === 0) return [];
  // Concrete paths: the menu has no params to fill in.
  const overview = (id: string) => ({ title: 'Ringkasan', url: `/tenants/${id}` as LinkProps['to'] });
  const page = (title: string, path: string) => (id: string) => ({
    title,
    url: `/tenants/${id}/${path}` as LinkProps['to'],
  });
  const actions = page('Perlu tindakan', 'actions');
  const organisations = page('Organisasi', 'organisations');
  const persons = page('Pekerja', 'persons');
  const matrix = page('Matriks kompetensi', 'competency-matrix');
  const gaps = page('Laporan gap', 'gap-report');
  const compliance = page('Status kepatuhan', 'compliance');
  const dispensations = page('Dispensasi', 'dispensations');
  const evidence = page('Ekspor bukti audit', 'evidence-export');
  const retention = page('Retensi data', 'retention');
  const endorsement = page('Pengesahan kredensial', 'credential-endorsement');
  // Master data is the tenant admin's; a contractor admin only has their subtree.
  const masterData = [
    page('Verifikasi kredensial', 'credential-verification'),
    page('Jenis kredensial', 'credential-types'),
    page('Site dan area', 'sites'), page('Posisi', 'positions'), page('Kelas unit', 'unit-classes')];
  return [
    {
      title: 'Tenant',
      items: tenants.map((tenant) => ({
        title: tenant.name,
        icon: Building2,
        items: [
          ...(canViewTenant(user, tenant.id)
            ? [overview(tenant.id), actions(tenant.id), organisations(tenant.id), persons(tenant.id), matrix(tenant.id), gaps(tenant.id), compliance(tenant.id), dispensations(tenant.id), ...masterData.map((link) => link(tenant.id)), evidence(tenant.id), retention(tenant.id)]
            : canViewOrganisations(user, tenant.id)
              ? [actions(tenant.id), organisations(tenant.id), persons(tenant.id), matrix(tenant.id), gaps(tenant.id), compliance(tenant.id), dispensations(tenant.id)]
              : canExportEvidence(user, tenant.id) && !canViewPersons(user, tenant.id)
                ? [evidence(tenant.id)]
                : [actions(tenant.id), persons(tenant.id), ...(canViewPersons(user, tenant.id) ? [matrix(tenant.id), gaps(tenant.id), compliance(tenant.id), dispensations(tenant.id)] : [])]),
          // An approver endorses; the entry sits beside the workers.
          ...(hasRoleIn(user, tenant.id, ['APPROVER']) ? [endorsement(tenant.id)] : []),
        ],
      })),
    },
  ];
}

/** Everything the sidebar and the command menu show this user. */
export function navGroupsFor(user: User | undefined): NavGroup[] {
  return [...visibleGroups(sidebarData.navGroups, user), ...tenantGroup(user)];
}
