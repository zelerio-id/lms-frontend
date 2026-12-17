import { createFileRoute, notFound } from '@tanstack/react-router';
import { CREDENTIALS_ENABLED } from '@/lib/features';
import { Verification } from '@/features/verification';

/** What a card's QR opens. Public and outside the signed-in layout: light, for a phone at the gate. */
export const Route = createFileRoute('/verify/$token')({
  beforeLoad: ({ params }) => {
    // A visitor's pass opens here too and has nothing to do with compliance.
    if (!CREDENTIALS_ENABLED && !params.token.startsWith('v.')) throw notFound();
  },
  component: function VerifyRoute() {
    const { token } = Route.useParams();
    return <Verification key={token} token={token} />;
  },
});
