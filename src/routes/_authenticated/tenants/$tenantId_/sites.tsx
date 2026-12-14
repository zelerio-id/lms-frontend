import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Sites } from '@/features/master-data/sites';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

// `$tenantId_`: a sibling of the tenant page, not nested inside it.
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/sites')({
  // The platform admin or the tenant's admin; the API checks the same.
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function SitesRoute() {
    const { tenantId } = Route.useParams();
    return (
      <Sites key={tenantId} tenantId={tenantId} />
    );
  },
});
