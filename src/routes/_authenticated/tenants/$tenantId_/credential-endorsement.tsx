import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { CredentialEndorsement } from '@/features/credentials/endorsement';
import { canEndorse } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/credential-endorsement')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canEndorse(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CredentialEndorsementRoute() {
    const { tenantId } = Route.useParams();
    return <CredentialEndorsement key={tenantId} tenantId={tenantId} />;
  },
});
