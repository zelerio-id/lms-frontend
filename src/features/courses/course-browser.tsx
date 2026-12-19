import { Link } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAssignCourse, useCourseEnrolments, useOverdue, type CourseSummary, type OverdueRow } from '@/api/courses';
import { useMasterData } from '@/api/master-data';
import { ChoiceSelect } from '@/components/choice-select';
import { SectionTitle } from '@/components/data-parts';
import { ErrorBox } from '@/components/error-box';
import { ListDetail, PANEL_CLASS, StatusLine } from '@/components/list-detail';
import { Button } from '@/components/ui/button';
import { progressText } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';
import { CREDENTIALS_ENABLED, COMPETENCIES_ENABLED, REQUIRED_COURSES_ENABLED } from '@/lib/features';
import { useTranslation } from 'react-i18next';
import { AssignDialog } from './detail';
import { outstandingCounts, worstFirst } from './outstanding';

const PARTICIPANTS_SHOWN = 5;

/** The course list beside the chosen course's workers, so assigning needs no page change. */
export function CourseBrowser({ tenantId, courses, overdue }: { tenantId: string; courses: CourseSummary[]; overdue: OverdueRow[] }) {
  const { t } = useTranslation();
  const counts = outstandingCounts(courses, REQUIRED_COURSES_ENABLED ? overdue : []);
  // The order is fixed on first render: a row must not move away from under an admin who just assigned someone.
  const [order] = useState(() => worstFirst(courses, counts).map((c) => c.id));
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  const sorted = [...courses].sort((a, b) => rank(a.id) - rank(b.id));
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <ListDetail
      label={t('courses.admin.browser.list')}
      chosen={chosen}
      onChoose={setChosen}
      items={sorted.map((course) => {
        const outstanding = counts.get(course.id) ?? 0;
        return {
          id: course.id,
          title: course.title,
          keywords: [course.earns?.name, course.code],
          badge: course.active ? undefined : t('credentialTypes.list.inactive'),
          status:
            outstanding > 0 ? (
              <StatusLine tone="alert">{t('courses.admin.browser.outstanding', { count: outstanding })}</StatusLine>
            ) : course.enrolments > 0 ? (
              <StatusLine tone="done">{t('courses.admin.browser.allDone')}</StatusLine>
            ) : (
              <StatusLine tone="quiet">{t('courses.admin.noParticipants')}</StatusLine>
            ),
        };
      })}
    >
      {(id) => <CoursePanel key={id} tenantId={tenantId} course={sorted.find((c) => c.id === id)!} />}
    </ListDetail>
  );
}

function CoursePanel({ tenantId, course }: { tenantId: string; course: CourseSummary }) {
  const { t } = useTranslation();
  const [siteId, setSiteId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [all, setAll] = useState(false);
  const sites = useMasterData(tenantId, 'sites');
  const overdue = useOverdue(tenantId, { siteId: siteId || undefined });
  const enrolments = useCourseEnrolments(tenantId, course.id);
  const assign = useAssignCourse(tenantId, course.id, course.published?.id ?? '');
  const required = REQUIRED_COURSES_ENABLED ? (overdue.data ?? []).filter((r) => r.course.id === course.id) : [];
  const requiredIds = new Set(required.map((r) => r.person.id));
  // Someone listed as still lacking the Credential is not repeated among the participants.
  const participants = (enrolments.data ?? [])
    .filter((e) => e.completedOn !== null || !requiredIds.has(e.person.id))
    .sort((a, b) => Number(a.completedOn !== null) - Number(b.completedOn !== null));
  const canAssign = course.active && course.published !== null;

  const assignOne = (person: OverdueRow['person']) =>
    assign.mutate([person.id], {
      onSuccess: (result) =>
        result.created > 0
          ? toast.success(t('courses.admin.browser.assignedOne', { name: person.name }))
          : toast.info(t('courses.admin.browser.alreadyHas', { name: person.name })),
    });

  return (
    <section aria-label={course.title} className={PANEL_CLASS}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{course.title}</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {[
              COMPETENCIES_ENABLED && course.code,
              t('courses.admin.browser.lessons', { count: course.lessonCount }),
              COMPETENCIES_ENABLED && course.competencyCount > 0 && t('courses.admin.competencies.count', { count: course.competencyCount }),
              course.published ? t('courses.admin.isPublished') : t('courses.admin.notPublished'),
              course.latest.status === 'DRAFT' && course.published && t('courses.admin.unsaved'),
            ].filter(Boolean).join(' · ')}
          </p>
          {CREDENTIALS_ENABLED && course.earns && <p className="text-muted-foreground text-sm">{t('courses.admin.earns', { name: course.earns.name })}</p>}
        </div>
        <Button asChild variant="outline">
          <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: course.id }}>{t('courses.admin.browser.open')}</Link>
        </Button>
      </div>

      {course.enrolments > 0 && (
        <div className="mt-5">
          <p className="mb-1.5 tabular-nums">{t('courses.admin.browser.finished', { done: course.completed, total: course.enrolments })}</p>
          <div className="bg-muted h-4" aria-hidden>
            <div className={`h-4 ${course.completed < course.enrolments ? 'bg-destructive' : 'bg-foreground/70'}`} style={{ width: `${(course.completed / course.enrolments) * 100}%` }} />
          </div>
        </div>
      )}

      <ErrorBox error={overdue.error ?? enrolments.error ?? assign.error} />

      {REQUIRED_COURSES_ENABLED && course.earns && (
        <div className="mt-6">
          <SectionTitle title={t('courses.admin.overdue.title')} count={overdue.data ? required.length : undefined} />
          <ChoiceSelect aria-label={t('common.fields.site')} className="my-2 w-full sm:w-56" value={siteId} onChange={setSiteId} emptyLabel={t('courses.admin.rules.allSites')} options={(sites.data ?? []).map((s) => ({ value: s.id, label: s.name }))} />
          {overdue.isLoading ? (
            <p className="text-muted-foreground py-3">{t('courses.admin.loading')}</p>
          ) : required.length === 0 ? (
            !overdue.error && <p className="text-muted-foreground py-3">{t('courses.admin.overdue.none')}</p>
          ) : (
            <ul className="divide-y">
              {required.map((r) => (
                <li key={`${r.person.id}-${r.site.id}-${r.credentialType.id}`} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    {r.person.name}
                    <span className="text-muted-foreground block text-sm">{[r.person.workerId, r.organisation.name, r.site.name].join(' · ')}</span>
                    <span className="block text-sm">
                      {r.reason === 'EXPIRED' ? t('courses.admin.overdue.expired') : t('courses.admin.overdue.missing')}
                      {' · '}
                      {r.enrolment ? progressText(r.enrolment.lessonsDone, r.enrolment.lessonsTotal) : t('courses.admin.overdue.notAssigned')}
                    </span>
                  </div>
                  {!r.enrolment && canAssign && (
                    <Button disabled={assign.isPending} aria-label={t('courses.admin.browser.assignName', { name: r.person.name })} onClick={() => assignOne(r.person)}>
                      {t('courses.admin.assign')}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {(participants.length > 0 || enrolments.isLoading || canAssign) && (
        <div className="mt-6">
          <SectionTitle
            title={t('courses.admin.columns.participants')}
            count={enrolments.data ? participants.length : undefined}
            action={
              canAssign && (
                <Button size="sm" variant={course.earns && required.some((r) => !r.enrolment) ? 'outline' : 'default'} onClick={() => setAssigning(true)}>
                  {t('courses.admin.assignToWorkers')}
                </Button>
              )
            }
          />
          {enrolments.isLoading ? (
            <p className="text-muted-foreground py-3">{t('courses.admin.loading')}</p>
          ) : participants.length === 0 ? (
            <p className="text-muted-foreground py-3">{t('courses.admin.noParticipants')}</p>
          ) : (
            <ul className="divide-y">
              {(all ? participants : participants.slice(0, PARTICIPANTS_SHOWN)).map((e) => (
                <li key={e.id} className="py-3">
                  {e.person.name}
                  <span className="text-muted-foreground block text-sm">{[e.person.workerId, e.organisation.name].join(' · ')}</span>
                  <span className="block text-sm">{e.completedOn ? t('courses.admin.browser.finishedOn', { date: formatDay(e.completedOn) }) : progressText(e.lessonsDone, e.lessonsTotal)}</span>
                </li>
              ))}
            </ul>
          )}
          {!all && participants.length > PARTICIPANTS_SHOWN && (
            <Button variant="outline" className="mt-2 w-full" onClick={() => setAll(true)}>
              {t('courses.admin.showAllParticipants', { count: participants.length })}
              <ChevronDown className="size-4" aria-hidden />
            </Button>
          )}
        </div>
      )}

      {!canAssign && <p className="text-muted-foreground mt-6 text-sm">{course.active ? t('courses.admin.browser.publishFirst') : t('courses.admin.browser.activateFirst')}</p>}
      {assigning && course.published && <AssignDialog tenantId={tenantId} courseId={course.id} version={course.published} onClose={() => setAssigning(false)} />}
    </section>
  );
}
