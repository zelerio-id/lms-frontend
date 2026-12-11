import { useQueryClient } from '@tanstack/react-query';
import { Outlet, createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { LogOut } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { logout } from '@/lib/api';
import { loadSession } from '@/lib/session';
import { useSession } from '@/lib/use-session';

export const Route = createFileRoute('/_app')({
  beforeLoad: () => {
    if (!loadSession()) throw redirect({ to: '/login' });
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const session = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // The session can end while the app is open (refresh token dead, other tab).
  useEffect(() => {
    if (!session) void navigate({ to: '/login' });
  }, [session, navigate]);

  if (!session) return null;

  return (
    <div className="min-h-screen">
      <header className="flex h-14 items-center justify-between border-b px-4">
        <span className="font-semibold">LMS</span>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground text-sm">
            {session.user.name ?? session.user.email}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await logout();
              queryClient.clear();
              await navigate({ to: '/login' });
            }}
          >
            <LogOut />
            Keluar
          </Button>
        </div>
      </header>
      <main className="p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}
