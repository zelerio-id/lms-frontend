import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { ComplianceList } from '@/features/compliance';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/compliance')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function ComplianceRoute() {
    const { tenantId } = Route.useParams();
    return <ComplianceList key={tenantId} tenantId={tenantId} />;
  },
});
