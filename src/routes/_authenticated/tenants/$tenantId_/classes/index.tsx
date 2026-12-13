import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { Classes } from '@/features/classes';
import { canViewTenant, hasRoleIn, isPlatformAdmin } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/classes/')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    const user = loadSession()?.user;
    if (!canViewTenant(user, params.tenantId) && !hasRoleIn(user, params.tenantId, ['INSTRUCTOR']) && !isPlatformAdmin(user)) throw redirect({ to: '/' });
  },
  component: function ClassesRoute() {
    const { tenantId } = Route.useParams();
    return <Classes key={tenantId} tenantId={tenantId} />;
  },
});
