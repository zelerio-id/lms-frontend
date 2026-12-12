import { createFileRoute } from '@tanstack/react-router';
import { Verification } from '@/features/verification';

/** What a card's QR opens. Public and outside the signed-in layout: light, for a phone at the gate. */
export const Route = createFileRoute('/verify/$token')({
  component: function VerifyRoute() {
    const { token } = Route.useParams();
    return <Verification key={token} token={token} />;
  },
});
