import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ location }) => {
    // Remember the page, so signing in lands back on it.
    if (!loadSession()) throw redirect({ to: '/sign-in', search: { redirect: location.href } });
  },
  component: AuthenticatedLayout,
});
