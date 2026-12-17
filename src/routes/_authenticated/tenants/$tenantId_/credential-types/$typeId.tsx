import { CREDENTIALS_ENABLED } from '@/lib/features';
import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { CredentialTypeDetail } from '@/features/credential-types/detail';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/credential-types/$typeId')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId) || !isUuid(params.typeId)) throw notFound();
    if (!CREDENTIALS_ENABLED) throw redirect({ to: '/' });
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CredentialTypeRoute() {
    const { tenantId, typeId } = Route.useParams();
    return <CredentialTypeDetail key={typeId} tenantId={tenantId} typeId={typeId} />;
  },
});
