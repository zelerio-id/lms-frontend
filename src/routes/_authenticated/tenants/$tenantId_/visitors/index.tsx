import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { Visitors } from '@/features/visitors';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/visitors/')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function VisitorsRoute() {
    const { tenantId } = Route.useParams();
    return <Visitors key={tenantId} tenantId={tenantId} />;
  },
});
