import type { LinkProps } from '@tanstack/react-router';
import type { ElementType } from 'react';

interface BaseNavItem {
  title: string;
  badge?: string;
  icon?: ElementType;
}

/** A single link in the sidebar. */
export type NavLink = BaseNavItem & {
  url: LinkProps['to'];
  items?: never;
};

/** A sidebar entry that opens a list of links. */
export type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: LinkProps['to'] })[];
  url?: never;
};

export type NavItem = NavCollapsible | NavLink;

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface SidebarData {
  navGroups: NavGroup[];
}
