import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { GapReport } from '@/features/requirements/gap-report';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/gap-report')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function GapReportRoute() {
    const { tenantId } = Route.useParams();
    return <GapReport key={tenantId} tenantId={tenantId} />;
  },
});
