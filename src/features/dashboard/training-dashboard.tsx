import { Link, type LinkProps } from '@tanstack/react-router';
import { HardHat, ScrollText, School, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useActions } from '@/api/actions';
import { useClasses } from '@/api/classes';
import { useCourses } from '@/api/courses';
import { SectionTitle } from '@/components/data-parts';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { intlLocale } from '@/i18n';
import { canAssignCourses, canViewTenant } from '@/lib/access';
import { CLASSES_ENABLED } from '@/lib/features';
import { useSession } from '@/lib/use-session';

const when = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

function Row({ icon: Icon, text, detail, urgent, link }: { icon: LucideIcon; text: string; detail?: string; urgent?: boolean; link: LinkProps }) {
  const { t } = useTranslation();
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <span className={`flex size-11 shrink-0 items-center justify-center ${urgent ? 'bg-destructive/10 text-destructive' : 'bg-muted'}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-52">
        <p>{text}</p>
        {detail && <p className="text-muted-foreground text-sm">{detail}</p>}
      </div>
      <Button variant="outline" className="min-w-28" asChild>
        <Link {...link}>{t('dashboard.tasks.see')}</Link>
      </Button>
    </li>
  );
}

function Courses({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const courses = useCourses(tenantId);
  if (!courses.data) return <ErrorBox error={courses.error} />;
  const enrolled = courses.data.reduce((sum, c) => sum + c.enrolments, 0);
  const completed = courses.data.reduce((sum, c) => sum + c.completed, 0);
  return (
    <Row
      icon={HardHat}
      text={t('dashboard.training.open', { count: enrolled - completed })}
      detail={t('dashboard.training.done', { done: completed, total: enrolled })}
      link={{ to: '/tenants/$tenantId/courses', params: { tenantId } }}
    />
  );
}

function Classes({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const classes = useClasses(tenantId);
  if (!classes.data) return <ErrorBox error={classes.error} />;
  const now = Date.now();
  const upcoming = classes.data.filter((c) => !c.cancelledAt && Date.parse(c.startsAt) >= now).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const next = upcoming[0];
  return (
    <Row
      icon={School}
      text={next ? t('dashboard.training.classes', { count: upcoming.length }) : t('dashboard.training.noClasses')}
      detail={next && t('dashboard.training.nextClass', { title: next.course?.title ?? next.title, when: when.format(new Date(next.startsAt)) })}
      link={{ to: '/tenants/$tenantId/classes', params: { tenantId } }}
    />
  );
}

/** The dashboard while Credentials and compliance are hidden: training in progress, what is late, the next class. */
export function TrainingDashboard({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const actions = useActions(tenantId);
  const link: LinkProps = { to: '/tenants/$tenantId/actions', params: { tenantId } };
  return (
    <section className="bg-card min-w-0 border-2 p-4">
      <SectionTitle title={tenantName} />
      <ErrorBox error={actions.error} />
      {actions.isPending && <Skeleton className="h-32 w-full" />}
      <ul className="divide-y">
        {actions.data && actions.data.courses.total > 0 && <Row icon={TriangleAlert} urgent text={t('dashboard.training.late', { count: actions.data.courses.total })} link={link} />}
        {actions.data && actions.data.sops.total > 0 && <Row icon={ScrollText} urgent text={t('dashboard.training.sops', { count: actions.data.sops.total })} link={link} />}
        {canAssignCourses(user, tenantId) && <Courses tenantId={tenantId} />}
        {CLASSES_ENABLED && canViewTenant(user, tenantId) && <Classes tenantId={tenantId} />}
      </ul>
    </section>
  );
}
