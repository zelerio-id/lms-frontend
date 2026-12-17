import { CREDENTIALS_ENABLED } from '@/lib/features';
import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { ComplianceList } from '@/features/compliance';
import { canViewPersons } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';
import type { ComplianceFilters } from '@/api/compliance';
import { COMPLIANCE_STATES } from '@/lib/compliance';

type Search = Omit<ComplianceFilters, 'personId'> & { view?: 'certificates' };

const id = (value: unknown) => (typeof value === 'string' && isUuid(value) ? value : undefined);

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/compliance')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    view: search.view === 'certificates' ? 'certificates' : undefined,
    state: COMPLIANCE_STATES.find((state) => state === search.state),
    siteId: id(search.siteId),
    positionId: id(search.positionId),
    organisationId: id(search.organisationId),
  }),
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!CREDENTIALS_ENABLED) throw redirect({ to: '/' });
    if (!canViewPersons(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function ComplianceRoute() {
    const { tenantId } = Route.useParams();
    const { view, ...search } = Route.useSearch();
    return <ComplianceList key={`${tenantId}:${JSON.stringify(search)}`} tenantId={tenantId} view={view ?? 'workers'} initial={search} />;
  },
});
