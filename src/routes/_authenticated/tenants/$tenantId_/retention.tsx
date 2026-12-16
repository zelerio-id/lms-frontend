import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Retention } from '@/features/retention';
import { canViewTenant } from '@/lib/access';
import { RETENTION_ENABLED } from '@/lib/features';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/retention')({
  beforeLoad: ({ params }) => {
    if (!RETENTION_ENABLED) throw redirect({ to: '/' });
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function RetentionRoute() {
    const { tenantId } = Route.useParams();
    return <Retention key={tenantId} tenantId={tenantId} />;
  },
});
