import { createFileRoute, redirect } from '@tanstack/react-router';
import { loadSession } from '@/lib/session';

/** Every /tenants page is for the platform admin. */
export const Route = createFileRoute('/_authenticated/tenants')({
  // The API refuses others anyway; this keeps them off an empty page.
  beforeLoad: () => {
    if (loadSession()?.user.role !== 'ADMIN') throw redirect({ to: '/' });
  },
});
