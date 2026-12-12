import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { CompetencyMatrix } from '@/features/requirements';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/competency-matrix')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CompetencyMatrixRoute() {
    const { tenantId } = Route.useParams();
    return <CompetencyMatrix key={tenantId} tenantId={tenantId} />;
  },
});
