import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useActions } from '@/api/actions';
import { useCourses } from '@/api/courses';
import { SectionTitle } from '@/components/data-parts';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { canAssignCourses } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { CourseBars, StatusDonut } from './training-charts';

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-card min-w-0 border-2 p-4">
      <SectionTitle title={title} />
      {children}
    </section>
  );
}

/** How far the training has got. Courses are for those who assign them; asking otherwise is a 403. */
function Charts({ tenantId, late }: { tenantId: string; late: number }) {
  const { t } = useTranslation();
  const courses = useCourses(tenantId);
  if (courses.isPending) return <Skeleton className="h-72 w-full" />;
  if (!courses.data) return <ErrorBox error={courses.error} />;
  const enrolled = courses.data.reduce((sum, c) => sum + c.enrolments, 0);
  const completed = courses.data.reduce((sum, c) => sum + c.completed, 0);
  const overdue = Math.min(late, enrolled - completed);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title={t('dashboard.training.status')}>
        <StatusDonut done={completed} running={enrolled - completed - overdue} late={overdue} />
      </Panel>
      <Panel title={t('dashboard.training.perCourse')}>
        <CourseBars tenantId={tenantId} courses={courses.data} />
      </Panel>
    </div>
  );
}

/** The dashboard while Credentials and compliance are hidden: the finding in a sentence, then two charts. */
export function TrainingDashboard({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const actions = useActions(tenantId);
  const late = actions.data?.courses.total ?? 0;
  const sops = actions.data?.sops.total ?? 0;
  return (
    <div className="grid min-w-0 gap-4">
      <div>
        <p className="text-muted-foreground text-lg">{tenantName}</p>
        {actions.data && (
          <p className="text-[1.75rem] leading-tight font-semibold">
            {late > 0 ? <span className="text-destructive">{t('dashboard.training.late', { count: late })}</span> : t('dashboard.training.onTime')}
          </p>
        )}
        {sops > 0 && <p className="text-destructive">{t('dashboard.training.sops', { count: sops })}</p>}
        {(late > 0 || sops > 0) && (
          <Link to="/tenants/$tenantId/actions" params={{ tenantId }} className="underline">
            {t('dashboard.training.see')}
          </Link>
        )}
      </div>
      <ErrorBox error={actions.error} />
      {canAssignCourses(user, tenantId) && <Charts tenantId={tenantId} late={late} />}
    </div>
  );
}
