import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { NamedList } from '@/features/master-data/named-list';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

// `$tenantId_`: a sibling of the tenant page, not nested inside it.
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/unit-classes')({
  // The platform admin or the tenant's admin; the API checks the same.
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function UnitClassesRoute() {
    const { tenantId } = Route.useParams();
    return (
      <NamedList
        key={tenantId}
        tenantId={tenantId}
        kind="unit-classes"
      />
    );
  },
});
