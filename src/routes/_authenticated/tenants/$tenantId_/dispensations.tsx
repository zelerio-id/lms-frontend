import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { DispensationList } from '@/features/dispensations';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/dispensations')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function DispensationsRoute() {
    const { tenantId } = Route.useParams();
    return <DispensationList key={tenantId} tenantId={tenantId} />;
  },
});
