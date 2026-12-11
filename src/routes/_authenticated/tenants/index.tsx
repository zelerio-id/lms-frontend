import { createFileRoute, redirect } from '@tanstack/react-router';
import { Tenants } from '@/features/tenants';
import { isPlatformAdmin } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/')({
  // The API refuses others anyway; this keeps them off an empty page.
  beforeLoad: () => {
    if (!isPlatformAdmin(loadSession()?.user)) throw redirect({ to: '/' });
  },
  component: Tenants,
});
