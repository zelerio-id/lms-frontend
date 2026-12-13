import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { Assessments } from '@/features/assessments';
import { canViewTenant, hasRoleIn, isPlatformAdmin } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/assessments/')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    const user = loadSession()?.user;
    if (!canViewTenant(user, params.tenantId) && !hasRoleIn(user, params.tenantId, ['ASSESSOR']) && !isPlatformAdmin(user)) throw redirect({ to: '/' });
  },
  component: function AssessmentsRoute() {
    const { tenantId } = Route.useParams();
    return <Assessments key={tenantId} tenantId={tenantId} />;
  },
});
