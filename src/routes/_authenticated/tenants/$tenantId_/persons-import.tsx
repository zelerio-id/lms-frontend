import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { PersonsImportPage } from '@/features/imports/persons-import';
import { canManagePersons } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/persons-import')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canManagePersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function PersonsImportRoute() {
    const { tenantId } = Route.useParams();
    return <PersonsImportPage key={tenantId} tenantId={tenantId} />;
  },
});
