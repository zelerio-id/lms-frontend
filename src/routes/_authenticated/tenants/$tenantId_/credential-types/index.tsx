import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { CredentialTypes } from '@/features/credential-types';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/credential-types/')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CredentialTypesRoute() {
    const { tenantId } = Route.useParams();
    return <CredentialTypes key={tenantId} tenantId={tenantId} />;
  },
});
