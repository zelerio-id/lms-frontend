import { Link } from '@tanstack/react-router';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

/** The app's mark and name at the top of the sidebar, with the user's Tenant under it when they have one; links home. */
export function AppTitle({ tenantName }: { tenantName?: string | null }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg" asChild>
          <Link to="/" onClick={() => setOpenMobile(false)}>
            <img src="/icon.svg" alt="" className="size-8 rounded-lg" />
            <div className="grid flex-1 text-start text-sm leading-tight">
              <span className="truncate font-semibold">LMS</span>
              <span className="text-sidebar-foreground/75 truncate text-sm">
                {tenantName ?? 'Learning Management System'}
              </span>
            </div>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
