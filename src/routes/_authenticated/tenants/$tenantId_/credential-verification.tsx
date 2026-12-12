import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { CredentialVerification } from '@/features/credentials/verification';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/credential-verification')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CredentialVerificationRoute() {
    const { tenantId } = Route.useParams();
    return <CredentialVerification key={tenantId} tenantId={tenantId} />;
  },
});
