import { Link } from '@tanstack/react-router';
import { ArrowLeft, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { useCourse, useCourseVersion, useStartVersion, type CourseVersion } from '@/api/courses';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { canManageCourses } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { useTranslation } from 'react-i18next';

/**
 * A page for one part of a course (lessons, quizzes), so the course page stays short.
 * Changes go into the draft; saving or cancelling the edit is on the course page.
 */
export function VersionPage({
  tenantId,
  courseId,
  title,
  children,
}: {
  tenantId: string;
  courseId: string;
  title: string;
  children: (version: CourseVersion, canManage: boolean) => ReactNode;
}) {
  const user = useSession()?.user;
  const canManage = canManageCourses(user, tenantId);
  const { t } = useTranslation();
  const course = useCourse(tenantId, courseId);
  const versions = course.data?.versions ?? [];
  const published = versions.find((v) => v.status === 'PUBLISHED');
  const shown = canManage ? versions[0] : (published ?? versions[0]);
  const version = useCourseVersion(tenantId, courseId, shown?.id ?? null);
  const start = useStartVersion(tenantId, courseId);

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{version.data?.title ?? t('nav.pages.courses')}</h1>
      </Header>
      <Main>
        <Link
          to="/tenants/$tenantId/courses/$courseId"
          params={{ tenantId, courseId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t('courses.admin.backToCourse')}
        </Link>
        <ErrorBox error={course.error ?? version.error ?? start.error} />
        {course.isLoading && <Skeleton className="h-40 w-full" />}
        {version.data && (
          <>
            {canManage && version.data.status === 'DRAFT' && published && (
              <p role="status" className="bg-muted mb-4 border-2 p-3">{t('courses.admin.editingElsewhere')}</p>
            )}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">{title}</h2>
              {canManage && versions[0]?.status === 'PUBLISHED' && (
                <Button size="sm" disabled={start.isPending} onClick={() => start.mutate()}>
                  <Pencil className="size-4" aria-hidden />
                  {t('courses.admin.edit')}
                </Button>
              )}
            </div>
            {children(version.data, canManage)}
          </>
        )}
      </Main>
    </>
  );
}
