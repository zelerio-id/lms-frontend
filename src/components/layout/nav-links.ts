import type { LinkProps } from '@tanstack/react-router';
import type { User } from '@/lib/session';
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

const allowed = (item: { roles?: User['role'][] }, role: User['role'] | undefined) =>
  !item.roles || (!!role && item.roles.includes(role));

/** The sidebar as one role sees it: hidden entries removed, empty groups dropped. */
export function visibleGroups(groups: NavGroup[], role: User['role'] | undefined): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item): NavItem[] => {
        if (!allowed(item, role)) return [];
        if (!item.items) return [item];
        const items = item.items.filter((sub) => allowed(sub, role));
        return items.length ? [{ ...item, items }] : [];
      }),
    }))
    .filter((group) => group.items.length > 0);
}
