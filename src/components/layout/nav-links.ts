import type { LinkProps } from '@tanstack/react-router';
import { Building2 } from 'lucide-react';
import { hasRole, isPlatformAdmin, tenantsWhere } from '@/lib/access';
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
 * One entry per Tenant the user administers. The platform admin reaches every
 * Tenant through the list instead, so gets none.
 */
export function tenantGroup(user: User | undefined): NavGroup[] {
  if (isPlatformAdmin(user)) return [];
  const tenants = tenantsWhere(user, ['TENANT_ADMIN']);
  if (tenants.length === 0) return [];
  return [
    {
      title: 'Tenant',
      items: tenants.map((tenant) => ({
        title: tenant.name,
        // A concrete path: the menu has no params to fill in.
        url: `/tenants/${tenant.id}` as LinkProps['to'],
        icon: Building2,
      })),
    },
  ];
}

/** Everything the sidebar and the command menu show this user. */
export function navGroupsFor(user: User | undefined): NavGroup[] {
  return [...visibleGroups(sidebarData.navGroups, user), ...tenantGroup(user)];
}
