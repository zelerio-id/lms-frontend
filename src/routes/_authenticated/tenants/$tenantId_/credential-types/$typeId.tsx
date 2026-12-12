import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { CredentialTypeDetail } from '@/features/credential-types/detail';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/credential-types/$typeId')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success || !z.uuid().safeParse(params.typeId).success) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CredentialTypeRoute() {
    const { tenantId, typeId } = Route.useParams();
    return <CredentialTypeDetail key={typeId} tenantId={tenantId} typeId={typeId} />;
  },
});
