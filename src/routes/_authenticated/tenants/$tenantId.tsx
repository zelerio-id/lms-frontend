import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { TenantDetail } from '@/features/tenants/detail';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId')({
  // The platform admin, or this tenant's admin; the API checks the same.
  beforeLoad: ({ params }) => {
    // Tenant ids are UUIDs; anything else is a page that does not exist.
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function TenantDetailRoute() {
    const { tenantId } = Route.useParams();
    return <TenantDetail key={tenantId} tenantId={tenantId} />;
  },
});
