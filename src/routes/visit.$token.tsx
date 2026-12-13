import { createFileRoute } from '@tanstack/react-router';
import { VisitPage } from '@/features/visitors/visit-page';

/** A visitor's link. Public and outside the signed-in layout, built for a phone. */
export const Route = createFileRoute('/visit/$token')({
  component: function VisitRoute() {
    const { token } = Route.useParams();
    return <VisitPage key={token} token={token} />;
  },
});
