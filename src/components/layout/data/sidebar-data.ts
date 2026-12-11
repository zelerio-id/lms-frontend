import { LayoutDashboard } from 'lucide-react';
import type { SidebarData } from '../types';

/** The sidebar menu. Add a page here after adding its route. */
export const sidebarData: SidebarData = {
  navGroups: [
    {
      title: 'Umum',
      items: [{ title: 'Dashboard', url: '/', icon: LayoutDashboard }],
    },
  ],
};
