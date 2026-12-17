import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { ImportPage } from '@/features/imports/import-page';
import { canViewTenant } from '@/lib/access';
import { COMPETENCIES_ENABLED } from '@/lib/features';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/course-competencies-import')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!COMPETENCIES_ENABLED || !canViewTenant(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CourseCompetenciesImportRoute() {
    const { tenantId } = Route.useParams();
    return <ImportPage key={tenantId} tenantId={tenantId} kind="course-competencies" />;
  },
});
