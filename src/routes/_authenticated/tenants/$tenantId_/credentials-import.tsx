import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { ImportPage } from '@/features/imports/import-page';
import { canManagePersons } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/credentials-import')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canManagePersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CredentialsImportRoute() {
    const { tenantId } = Route.useParams();
    return <ImportPage key={tenantId} tenantId={tenantId} kind="credentials" />;
  },
});
