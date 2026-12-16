import { Link } from '@tanstack/react-router';
import { ArrowRight, Check } from 'lucide-react';
import { useCourses } from '@/api/courses';
import { usePersons } from '@/api/persons';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/**
 * The dashboard of a Tenant that has only the learning stages open: the few
 * steps from an empty account to workers finishing a course, in order.
 */
export function LearningStart({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const { t } = useTranslation();
  const courses = useCourses(tenantId);
  const persons = usePersons(tenantId, { page: 1, q: '' });
  if (courses.isPending || persons.isPending) return <Skeleton className="h-64 w-full max-w-2xl" />;

  const list = courses.data ?? [];
  const sum = (pick: (course: (typeof list)[number]) => number) => list.reduce((total, course) => total + pick(course), 0);
  const assigned = sum((course) => course.enrolments);
  const completed = sum((course) => course.completed);
  const workers = persons.data?.meta?.total ?? 0;
  const steps = [
    { id: 'course', done: list.some((course) => course.published), to: '/tenants/$tenantId/courses' },
    { id: 'certificate', done: list.some((course) => course.earns), to: '/tenants/$tenantId/credential-types' },
    { id: 'workers', done: workers > 0, to: '/tenants/$tenantId/persons' },
    { id: 'assign', done: assigned > 0, to: '/tenants/$tenantId/courses' },
    { id: 'results', done: completed > 0, to: '/tenants/$tenantId/courses' },
  ] as const;
  const next = steps.find((step) => !step.done);

  return (
    <div className="max-w-2xl">
      <h3 className="text-2xl font-semibold tracking-tight">{t('dashboard.start.title')}</h3>
      <p className="text-muted-foreground mt-1 mb-5">
        {tenantName} · {t('dashboard.start.progress', { done: steps.filter((step) => step.done).length, total: steps.length })}
      </p>
      <ErrorBox error={courses.error ?? persons.error} />
      <ol className="grid gap-3">
        {steps.map((step, index) => (
          <li key={step.id}>
            <Link
              to={step.to}
              params={{ tenantId }}
              className={cn('bg-card hover:bg-muted flex items-center gap-4 border-2 p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring', step === next && 'border-primary')}
            >
              <span className={cn('flex size-10 shrink-0 items-center justify-center font-semibold', step.done ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                {step.done ? <Check className="size-5" aria-label={t('dashboard.start.done')} /> : index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{t(`dashboard.start.steps.${step.id}.title`)}</span>
                <span className="text-muted-foreground block text-sm">{t(`dashboard.start.steps.${step.id}.hint`)}</span>
              </span>
              <ArrowRight className="text-muted-foreground size-5 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ol>
      {assigned > 0 && <p className="mt-4 font-medium">{t('dashboard.start.completed', { completed, assigned })}</p>}
    </div>
  );
}
