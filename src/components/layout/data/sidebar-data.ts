import { Building2, LayoutDashboard } from 'lucide-react';
import { t } from '@/i18n';
import type { SidebarData } from '../types';

/**
 * The sidebar menu. Add a page here after adding its route; `roles` hides an
 * entry (and its command-menu target) from everyone else. Per-tenant entries
 * come from `tenantGroup()` in `nav-links.ts`.
 */
export const sidebarData: SidebarData = {
  navGroups: [
    {
      title: t('nav.groups.general'),
      items: [{ title: t('nav.pages.dashboard'), url: '/', icon: LayoutDashboard }],
    },
    {
      title: t('nav.groups.platform'),
      items: [{ title: t('nav.pages.tenants'), url: '/tenants', icon: Building2, roles: ['PLATFORM_ADMIN'] }],
    },
  ],
};
