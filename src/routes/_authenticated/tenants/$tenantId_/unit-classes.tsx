import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { NamedList } from '@/features/master-data/named-list';
import { canViewTenant } from '@/lib/access';
import { loadSession } from '@/lib/session';

// `$tenantId_`: a sibling of the tenant page, not nested inside it.
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/unit-classes')({
  // The platform admin or the tenant's admin; the API checks the same.
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success) throw notFound();
    if (!canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function UnitClassesRoute() {
    const { tenantId } = Route.useParams();
    return (
      <NamedList
        key={tenantId}
        tenantId={tenantId}
        kind="unit-classes"
        title="Kelas unit"
        description="Kategori alat tambang yang bisa punya persyaratan sendiri, misalnya HD 785 atau excavator 40–100 ton."
        noun="kelas unit"
        placeholder="HD 785"
        nameTakenCode="UNIT_CLASS_NAME_TAKEN"
      />
    );
  },
});
