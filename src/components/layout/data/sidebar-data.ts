import { Building2, LayoutDashboard } from 'lucide-react';
import type { SidebarData } from '../types';

/**
 * The sidebar menu. Add a page here after adding its route; `roles` hides an
 * entry (and its command-menu target) from everyone else. Per-tenant entries
 * come from `tenantGroup()` in `nav-links.ts`.
 */
export const sidebarData: SidebarData = {
  navGroups: [
    {
      title: 'Umum',
      items: [{ title: 'Dashboard', url: '/', icon: LayoutDashboard }],
    },
    {
      title: 'Platform',
      items: [{ title: 'Tenant', url: '/tenants', icon: Building2, roles: ['PLATFORM_ADMIN'] }],
    },
  ],
};
