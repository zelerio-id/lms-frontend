import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Competencies } from '@/features/competencies';
import { canViewTenant } from '@/lib/access';
import { COMPETENCIES_ENABLED } from '@/lib/features';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/competencies')({
  // The platform admin or the tenant's admin; the API checks the same.
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!COMPETENCIES_ENABLED || !canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CompetenciesRoute() {
    const { tenantId } = Route.useParams();
    return <Competencies key={tenantId} tenantId={tenantId} />;
  },
});
