import { Outlet, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { useSession } from '@/lib/use-session';
import { AppSidebar } from './app-sidebar';

/** shadcn's sidebar stores open/closed in this cookie; start the same way. */
function sidebarDefaultOpen(): boolean {
  return !document.cookie.split('; ').includes('sidebar_state=false');
}

/**
 * Shell of every signed-in page: the sidebar, and the page beside it. Each
 * page renders its own `Header` and `Main`.
 */
export function AuthenticatedLayout() {
  const session = useSession();
  const navigate = useNavigate();

  // The session can end while the app is open (refresh token dead, other tab).
  useEffect(() => {
    if (!session) void navigate({ to: '/sign-in' });
  }, [session, navigate]);

  if (!session) return null;

  return (
    <SidebarProvider defaultOpen={sidebarDefaultOpen()}>
      <AppSidebar />
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}
