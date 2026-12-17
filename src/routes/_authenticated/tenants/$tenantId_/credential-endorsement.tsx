import { CREDENTIALS_ENABLED } from '@/lib/features';
import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { CredentialEndorsement } from '@/features/credentials/endorsement';
import { canEndorse } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/credential-endorsement')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!CREDENTIALS_ENABLED) throw redirect({ to: '/' });
    if (!canEndorse(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CredentialEndorsementRoute() {
    const { tenantId } = Route.useParams();
    return <CredentialEndorsement key={tenantId} tenantId={tenantId} />;
  },
});
