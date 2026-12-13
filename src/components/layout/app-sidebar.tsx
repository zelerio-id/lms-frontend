import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar';
import { useSession } from '@/lib/use-session';
import { AppTitle } from './app-title';
import { sidebarGroupsFor, soleTenantName } from './nav-links';
import { NavGroup } from './nav-group';
import { NavUser } from './nav-user';

export function AppSidebar() {
  const session = useSession();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <AppTitle tenantName={soleTenantName(session?.user)} />
      </SidebarHeader>
      <SidebarContent>
        {sidebarGroupsFor(session?.user).map((group) => (
          <NavGroup key={group.title} {...group} />
        ))}
      </SidebarContent>
      <SidebarFooter>{session && <NavUser user={session.user} />}</SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
