import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Persons } from '@/features/persons';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

// `$tenantId_`: a sibling of the tenant page, not nested inside it.
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/persons/')({
  // Admins, contractor admins and verifiers; the API narrows what each sees.
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function PersonsRoute() {
    const { tenantId } = Route.useParams();
    return <Persons key={tenantId} tenantId={tenantId} />;
  },
});
