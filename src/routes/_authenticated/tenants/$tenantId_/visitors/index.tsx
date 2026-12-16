import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Visitors } from '@/features/visitors';
import { canViewTenant } from '@/lib/access';
import { VISITORS_ENABLED } from '@/lib/features';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/visitors/')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!VISITORS_ENABLED) throw redirect({ to: '/' });
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function VisitorsRoute() {
    const { tenantId } = Route.useParams();
    return <Visitors key={tenantId} tenantId={tenantId} />;
  },
});
