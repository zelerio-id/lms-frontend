import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: () => {
    if (!loadSession()) throw redirect({ to: '/sign-in' });
  },
  component: AuthenticatedLayout,
});
