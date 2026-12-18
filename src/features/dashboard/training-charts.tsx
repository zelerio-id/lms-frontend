import { Link } from '@tanstack/react-router';
import { CircleCheck, Clock, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CourseSummary } from '@/api/courses';

const R = 80;
const LENGTH = 2 * Math.PI * R;
const GAP = 3;
const SHOWN = 5;

interface Slice {
  id: 'done' | 'running' | 'late';
  value: number;
  icon: LucideIcon;
  fill: string;
  stroke: string;
}

/** Every enrolment as finished, still running or late. */
export function StatusDonut({ done, running, late }: { done: number; running: number; late: number }) {
  const { t } = useTranslation();
  const total = done + running + late;
  const slices: Slice[] = [
    { id: 'done', value: done, icon: CircleCheck, fill: 'bg-emerald-500', stroke: 'stroke-emerald-500' },
    { id: 'running', value: running, icon: Clock, fill: 'bg-muted-foreground/40', stroke: 'stroke-muted-foreground/40' },
    { id: 'late', value: late, icon: TriangleAlert, fill: 'bg-destructive', stroke: 'stroke-destructive' },
  ];
  if (total === 0) return <p className="text-muted-foreground py-3">{t('dashboard.training.noEnrolments')}</p>;
  const shown = slices.filter((slice) => slice.value > 0);
  const gap = shown.length > 1 ? GAP : 0;
  let start = 0;
  return (
    <div className="flex flex-col items-center gap-x-8 gap-y-5 py-2 sm:flex-row">
      <div className="relative size-48 shrink-0">
        <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
          {shown.map((slice) => {
            const share = (slice.value / total) * LENGTH;
            const offset = start;
            start += share;
            return (
              <circle key={slice.id} cx="100" cy="100" r={R} fill="none" strokeWidth="34" strokeDasharray={`${Math.max(share - gap, 1)} ${LENGTH}`} strokeDashoffset={-offset} className={slice.stroke}>
                <title>{`${t(`dashboard.training.state.${slice.id}`)}: ${slice.value}`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[1.75rem] font-semibold tabular-nums">{Math.floor((done / total) * 100)}%</span>
          <span className="text-muted-foreground text-sm">{t('dashboard.training.state.done')}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 divide-y">
        {slices.map(({ id, value, icon: Icon, fill }) => (
          <li key={id} className="flex min-h-12 items-center gap-3 py-2">
            <span className={`${fill} size-5 shrink-0`} aria-hidden />
            <Icon className="size-4 shrink-0" aria-hidden />
            <span>{t(`dashboard.training.state.${id}`)}</span>
            <span className={`ml-auto text-xl tabular-nums ${id === 'late' && value > 0 ? 'text-destructive font-semibold' : ''}`}>{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How much of each training is finished, the furthest behind first. */
export function CourseBars({ tenantId, courses }: { tenantId: string; courses: CourseSummary[] }) {
  const { t } = useTranslation();
  const rows = courses
    .filter((course) => course.enrolments > 0)
    .sort((a, b) => a.completed / a.enrolments - b.completed / b.enrolments || b.enrolments - a.enrolments);
  if (rows.length === 0) return <p className="text-muted-foreground py-3">{t('dashboard.training.noEnrolments')}</p>;
  return (
    <>
      <ul className="grid gap-4 py-2">
        {rows.slice(0, SHOWN).map((course) => (
          <li key={course.id}>
            <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: course.id }} className="hover:bg-muted focus-visible:ring-ring grid gap-1 outline-none focus-visible:ring-2">
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate">{course.title}</span>
                <span className="text-muted-foreground shrink-0 tabular-nums">{t('dashboard.training.done', { done: course.completed, total: course.enrolments })}</span>
              </span>
              <span className="bg-muted block h-3" aria-hidden>
                <span className="block h-full bg-emerald-500" style={{ width: `${(course.completed / course.enrolments) * 100}%` }} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/tenants/$tenantId/courses" params={{ tenantId }} className="underline">
        {t('dashboard.training.all', { count: rows.length })}
      </Link>
    </>
  );
}
