import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { CourseDetail } from '@/features/courses/detail';
import { canAssignCourses } from '@/lib/access';
import { loadSession } from '@/lib/session';

export const Route = createFileRoute('/_authenticated/tenants/$tenantId_/courses/$courseId')({
  beforeLoad: ({ params }) => {
    if (!z.uuid().safeParse(params.tenantId).success || !z.uuid().safeParse(params.courseId).success) throw notFound();
    if (!canAssignCourses(loadSession()?.user, params.tenantId)) throw redirect({ to: '/' });
  },
  component: function CourseDetailRoute() {
    const { tenantId, courseId } = Route.useParams();
    return <CourseDetail key={courseId} tenantId={tenantId} courseId={courseId} />;
  },
});
