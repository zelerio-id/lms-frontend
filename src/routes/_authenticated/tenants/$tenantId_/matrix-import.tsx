import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { MatrixImportPage } from '@/features/imports/matrix-import-page';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/matrix-import')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function MatrixImportRoute() {
    const { tenantId } = Route.useParams();
    return <MatrixImportPage key={tenantId} tenantId={tenantId} />;
  },
});
