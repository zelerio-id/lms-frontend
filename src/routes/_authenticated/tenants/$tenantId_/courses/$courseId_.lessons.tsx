import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { CourseLessons } from '@/features/courses/lessons';
import { canAssignCourses } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/courses/$courseId_/lessons')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId) || !isUuid(params.courseId)) throw notFound();
    if (!canAssignCourses(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CourseLessonsRoute() {
    const { tenantId, courseId } = Route.useParams();
    return <CourseLessons key={courseId} tenantId={tenantId} courseId={courseId} />;
  },
});
