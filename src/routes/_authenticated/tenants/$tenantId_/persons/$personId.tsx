import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { PersonDetail } from '@/features/persons/detail';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/persons/$personId')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success || !z.uuid().safeParse(params.personId).success) throw notFound();
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function PersonRoute() {
    const { tenantId, personId } = Route.useParams();
    return <PersonDetail key={personId} tenantId={tenantId} personId={personId} />;
  },
});
