import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { CourseQuizzes } from '@/features/courses/quizzes';
import { canAssignCourses } from '@/lib/access';
import { loadSession } from '@/lib/session';
import { isUuid } from '@/lib/uuid';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/courses/$courseId_/quiz')({
  beforeLoad: ({ params }) => {
    if (!isUuid(params.tenantId) || !isUuid(params.courseId)) throw notFound();
    if (!canAssignCourses(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CourseQuizRoute() {
    const { tenantId, courseId } = Route.useParams();
    return <CourseQuizzes key={courseId} tenantId={tenantId} courseId={courseId} />;
  },
});
