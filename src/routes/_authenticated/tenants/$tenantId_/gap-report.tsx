import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { GapReport } from '@/features/requirements/gap-report';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/gap-report')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function GapReportRoute() {
    const { tenantId } = Route.useParams();
    return <GapReport key={tenantId} tenantId={tenantId} />;
  },
});
