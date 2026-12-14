import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Sops } from '@/features/sops';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/sops/')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function SopsRoute() {
    const { tenantId } = Route.useParams();
    return <Sops key={tenantId} tenantId={tenantId} />;
  },
});
