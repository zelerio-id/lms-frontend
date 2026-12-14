import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Organisations } from '@/features/organisations';
import { canViewOrganisations } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

// `$tenantId_`: a sibling of the tenant page, not nested inside it.
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/organisations')({
  // The platform admin, the tenant's admin, or a contractor admin there; the API checks the same.
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewOrganisations(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function OrganisationsRoute() {
    const { tenantId } = Route.useParams();
    return <Organisations key={tenantId} tenantId={tenantId} />;
  },
});
