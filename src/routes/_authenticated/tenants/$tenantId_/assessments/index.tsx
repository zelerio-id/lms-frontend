import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Assessments } from '@/features/assessments';
import { canViewTenant, hasRoleIn, isPlatformAdmin } from '@/lib/access';
import { ASSESSMENTS_ENABLED } from '@/lib/features';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/assessments/')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!ASSESSMENTS_ENABLED) throw redirect({ to: '/' });
    const user = loadSession()?.user;
    if (!canViewTenant(user, params.tenantId) && !hasRoleIn(user, params.tenantId, ['ASSESSOR']) && !isPlatformAdmin(user)) throw redirect({ to: '/' });
  },
  component: function AssessmentsRoute() {
    const { tenantId } = Route.useParams();
    return <Assessments key={tenantId} tenantId={tenantId} />;
  },
});
