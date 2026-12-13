import { createFileRoute } from '@tanstack/react-router';
import { WorkerEntry } from '@/features/worker';

/** A worker's own sign-in and page. Public and outside the signed-in layout, built for a phone. */
export const Route = createFileRoute('/w/$tenantSlug')({
  component: function WorkerRoute() {
    const { tenantSlug } = Route.useParams();
    return <WorkerEntry key={tenantSlug} tenantSlug={tenantSlug} />;
  },
});
