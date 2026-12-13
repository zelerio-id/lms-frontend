import { Outlet, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { PrivacyNoticeGate } from '@/components/privacy-notice-gate';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { SearchProvider } from '@/context/search-provider';
import { useSession } from '@/lib/use-session';
import { AppSidebar } from './app-sidebar';

/** shadcn's sidebar stores open/closed in this cookie; start the same way. */
function sidebarDefaultOpen(): boolean {
  return !document.cookie.split('; ').includes('sidebar_state=false');
}

/**
 * Shell of every signed-in page: the sidebar, the page beside it, and the
 * command menu (Cmd/Ctrl+K). Each page renders its own `Header` and `Main`.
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
    <SearchProvider>
      <SidebarProvider defaultOpen={sidebarDefaultOpen()}>
        <AppSidebar />
        {/* min-w-0: a wide table scrolls inside its card instead of widening the page. */}
        <SidebarInset className="min-w-0">
          <Outlet />
        </SidebarInset>
      </SidebarProvider>
      <PrivacyNoticeGate />
    </SearchProvider>
  );
}
