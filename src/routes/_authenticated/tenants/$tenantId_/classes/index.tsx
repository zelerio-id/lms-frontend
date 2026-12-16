import { CLASSES_ENABLED } from '@/lib/features';
import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Classes } from '@/features/classes';
import { canViewTenant, hasRoleIn, isPlatformAdmin } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/classes/')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    const user = loadSession()?.user;
    if (!CLASSES_ENABLED) throw redirect({ to: '/' });
    if (!canViewTenant(user, params.tenantId) && !hasRoleIn(user, params.tenantId, ['INSTRUCTOR']) && !isPlatformAdmin(user)) throw redirect({ to: '/' });
  },
  component: function ClassesRoute() {
    const { tenantId } = Route.useParams();
    return <Classes key={tenantId} tenantId={tenantId} />;
  },
});
