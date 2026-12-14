import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { ImportPage } from '@/features/imports/import-page';
import { canManagePersons } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/persons-import')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canManagePersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function PersonsImportRoute() {
    const { tenantId } = Route.useParams();
    return <ImportPage key={tenantId} tenantId={tenantId} kind="persons" />;
  },
});
