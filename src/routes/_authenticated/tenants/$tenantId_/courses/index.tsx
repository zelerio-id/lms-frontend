import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { Courses } from '@/features/courses';
import { canAssignCourses } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

// `$tenantId_`: a sibling of the tenant page, not nested inside it.
export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/courses/')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId)) throw notFound();
    if (!canAssignCourses(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CoursesRoute() {
    const { tenantId } = Route.useParams();
    return <Courses key={tenantId} tenantId={tenantId} />;
  },
});
