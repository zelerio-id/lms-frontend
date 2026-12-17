import { CREDENTIALS_ENABLED } from '@/lib/features';
import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { DispensationList } from '@/features/dispensations';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/dispensations')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!CREDENTIALS_ENABLED) throw redirect({ to: '/' });
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function DispensationsRoute() {
    const { tenantId } = Route.useParams();
    return <DispensationList key={tenantId} tenantId={tenantId} />;
  },
});
