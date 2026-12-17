import { CREDENTIALS_ENABLED } from '@/lib/features';
import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { MatrixImportPage } from '@/features/imports/matrix-import-page';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/matrix-import')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!CREDENTIALS_ENABLED) throw redirect({ to: '/' });
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function MatrixImportRoute() {
    const { tenantId } = Route.useParams();
    return <MatrixImportPage key={tenantId} tenantId={tenantId} />;
  },
});
