import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Kiosks } from '@/features/kiosks';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/kiosks/')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function KiosksRoute() {
    const { tenantId } = Route.useParams();
    return <Kiosks key={tenantId} tenantId={tenantId} />;
  },
});
