import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { ActionsPage } from '@/features/actions';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/actions')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function ActionsRoute() {
    const { tenantId } = Route.useParams();
    return <ActionsPage key={tenantId} tenantId={tenantId} />;
  },
});
