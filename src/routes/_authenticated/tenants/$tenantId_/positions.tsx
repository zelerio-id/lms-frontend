import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { NamedList } from '@/features/master-data/named-list';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';

// `$tenantId_`: a sibling of the tenant page, not nested inside it.
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/positions')({
  // The platform admin or the tenant's admin; the API checks the same.
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function PositionsRoute() {
    const { tenantId } = Route.useParams();
    return (
      <NamedList
        key={tenantId}
        tenantId={tenantId}
        kind="positions"
        title="Posisi"
        description="Jabatan yang menentukan kredensial apa yang diwajibkan, misalnya operator haul truck."
        noun="posisi"
        placeholder="Operator Haul Truck"
        nameTakenCode="POSITION_NAME_TAKEN"
      />
    );
  },
});
