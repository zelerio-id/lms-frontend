import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { CourseRules } from '@/features/courses/rules';
import { canManageCourses } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/courses/$courseId_/rules')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId) || !isUuid(params.courseId)) throw notFound();
    if (!canManageCourses(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CourseRulesRoute() {
    const { tenantId, courseId } = Route.useParams();
    return <CourseRules key={courseId} tenantId={tenantId} courseId={courseId} />;
  },
});
