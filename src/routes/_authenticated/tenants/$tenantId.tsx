import { createFileRoute } from '@tanstack/react-router';
import { TenantDetail } from '@/features/tenants/detail';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId')({
  component: function TenantDetailRoute() {
    const { tenantId } = Route.useParams();
    return <TenantDetail key={tenantId} tenantId={tenantId} />;
  },
});
