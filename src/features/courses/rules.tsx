import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useCourse } from '@/api/courses';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from 'react-i18next';
import { RulesPanel } from './rules-panel';

/** Who may take one course and who gets it, on its own page. Saved at once, not part of an edit. */
export function CourseRules({ tenantId, courseId }: { tenantId: string; courseId: string }) {
  const { t } = useTranslation();
  const course = useCourse(tenantId, courseId);
  const data = course.data;
  // The newest version's title, as on the course page.
  const title = data?.versions[0]?.title;

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{title ?? t('nav.pages.courses')}</h1>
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
        <ErrorBox error={course.error} />
        {course.isLoading && <Skeleton className="h-40 w-full" />}
        {data && (
          <>
            <h2 className="mb-3 text-xl font-semibold">{t('courses.admin.rules.title')}</h2>
            <RulesPanel key={JSON.stringify([data.prerequisites, data.targets, data.visitorBriefing, data.selfEnrolment])} tenantId={tenantId} course={data} />
          </>
        )}
      </Main>
    </>
  );
}
