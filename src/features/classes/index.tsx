import { CREDENTIALS_ENABLED } from '@/lib/features';
import { CalendarDays, MapPin, UserRound } from 'lucide-react';
import { Fragment, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useRoleAssignments } from '@/api/access';
import {
  useAttend,
  useCancelClass,
  useClass,
  useClasses,
  useCreateClass,
  useDecide,
  useDownloadClassFile,
  useEnrolGaps,
  useEnrolInClass,
  usePractical,
  useSetTests,
  type ClassDetail,
  type ClassOutcome,
} from '@/api/classes';
import { useCourses } from '@/api/courses';
import { effectivenessText } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { usePersons } from '@/api/persons';
import { ChoiceSelect } from '@/components/choice-select';
import { SectionTitle } from '@/components/data-parts';
import { ErrorBox } from '@/components/error-box';
import { FormSteps, StepButtons } from '@/components/form-steps';
import { ListDetail, PANEL_CLASS, StatusLine } from '@/components/list-detail';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { byRelevance } from './by-relevance';
import { hasStarted } from './has-started';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { canViewTenant } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const OUTCOME_LABELS: Record<ClassOutcome, string> = {
  ENROLLED: t('classes.outcomes.ENROLLED'),
  ATTENDED: t('classes.outcomes.ATTENDED'),
  PASSED: t('classes.outcomes.PASSED'),
  FAILED: t('classes.outcomes.FAILED'),
};
/** Solid only where something is left to do or went wrong. */
const OUTCOME_VARIANT = { ENROLLED: 'secondary', ATTENDED: 'default', PASSED: 'outline', FAILED: 'destructive' } as const;
const when = (iso: string) => new Date(iso).toLocaleString(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });
const period = (c: { startsAt: string; endsOn: string | null }) => (c.endsOn ? t('classes.period', { start: when(c.startsAt), end: formatDay(c.endsOn) }) : when(c.startsAt));

/** Classroom sessions: admins schedule and enrol; the instructor takes attendance and records who passed. */
export function Classes({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const isAdmin = canViewTenant(user, tenantId);
  const list = useClasses(tenantId);
  const [chosen, setChosen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const rows = byRelevance(list.data ?? [], Date.now());

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.classes')}</h1>
      </Header>
      <Main>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <p className="text-muted-foreground max-w-2xl text-sm">{t('classes.description')}</p>
          {isAdmin && <Button onClick={() => setCreating(true)}>{t('classes.schedule')}</Button>}
        </div>
        <ErrorBox error={list.error} />
        {list.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          !list.error && <p className="text-muted-foreground border-2 p-4">{t('classes.none')}</p>
        ) : (
          <ListDetail
            label={t('nav.pages.classes')}
            chosen={chosen}
            onChoose={setChosen}
            items={rows.map((c) => ({
              id: c.id,
              title: c.title,
              keywords: [c.site.name, c.instructor.name, c.credentialType?.name, when(c.startsAt)],
              badge: c.cancelledAt ? t('classes.cancelled') : undefined,
              status: (
                <>
                  <StatusLine tone="quiet">{period(c)}</StatusLine>
                  <StatusLine tone="quiet">{t('classes.seats', { enrolled: c.enrolled, capacity: c.capacity })}</StatusLine>
                </>
              ),
            }))}
          >
            {(id) => <Session key={id} tenantId={tenantId} classId={id} isAdmin={isAdmin} focusScan={id === chosen} />}
          </ListDetail>
        )}
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t('classes.schedule')}</DialogTitle>
            </DialogHeader>
            <NewClass
              tenantId={tenantId}
              onCreated={(id) => {
                setChosen(id);
                setCreating(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </Main>
    </>
  );
}

const STEPS = ['material', 'schedule', 'instructor'] as const;

function NewClass({ tenantId, onCreated }: { tenantId: string; onCreated: (id: string) => void }) {
  const { t } = useTranslation();
  const sites = useMasterData(tenantId, 'sites');
  const types = useCredentialTypes(tenantId);
  const courses = useCourses(tenantId);
  const taught = (courses.data ?? []).filter((c) => c.active && c.published);
  const access = useRoleAssignments(tenantId, 1);
  const create = useCreateClass(tenantId);
  const instructors = (access.data?.data ?? []).filter((r) => r.role === 'INSTRUCTOR');
  const [form, setForm] = useState({ title: '', courseId: '', siteId: '', instructorId: '', startsAt: '', endsOn: '', capacity: '20', typeId: '' });
  const [step, setStep] = useState(0);
  const siteId = form.siteId || (sites.data ?? []).find((s) => s.active)?.id || '';
  const instructorId = form.instructorId || instructors[0]?.user.id || '';
  // Each step is its own submit, so the browser checks that step's required fields before moving on.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (step < STEPS.length - 1) return setStep(step + 1);
    create.mutate(
      {
        title: form.title,
        siteId,
        instructorId,
        startsAt: new Date(form.startsAt).toISOString(),
        capacity: Number(form.capacity),
        ...(form.endsOn ? { endsOn: form.endsOn } : {}),
        ...(form.courseId ? { courseId: form.courseId } : form.typeId ? { credentialTypeId: form.typeId } : {}),
      },
      { onSuccess: (created) => { toast.success(t('classes.scheduled')); onCreated(created.id); } },
    );
  };
  const summary = [
    [t('classes.title'), form.title],
    [t('classes.startsAt'), form.startsAt && period({ startsAt: form.startsAt, endsOn: form.endsOn || null })],
    [t('common.fields.site'), (sites.data ?? []).find((s) => s.id === siteId)?.name],
  ];

  return (
    <form onSubmit={submit} className="grid gap-4">
      <FormSteps labels={STEPS.map((key) => t(`classes.steps.${key}`))} current={step} />

      {step === 0 && (
        <>
          <div className="grid gap-1">
            <Label htmlFor="class-course">{t('classes.course')}</Label>
            <ChoiceSelect
              id="class-course"
              value={form.courseId}
              onChange={(courseId) => setForm({ ...form, courseId, title: form.title || (taught.find((c) => c.id === courseId)?.title ?? '') })}
              emptyLabel={t('classes.noCourse')}
              options={taught.map((c) => ({ value: c.id, label: c.title }))}
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="class-title">{t('classes.title')}</Label>
            <Input id="class-title" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid content-start gap-1">
              <Label htmlFor="class-start">{t('classes.startsAt')}</Label>
              <Input id="class-start" type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            </div>
            <div className="grid content-start gap-1">
              <Label htmlFor="class-end">{t('classes.endsOn')}</Label>
              <Input id="class-end" type="date" min={form.startsAt.slice(0, 10)} value={form.endsOn} onChange={(e) => setForm({ ...form, endsOn: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="class-site">{t('common.fields.site')}</Label>
            <ChoiceSelect id="class-site" value={siteId} onChange={(value) => setForm({ ...form, siteId: value })} options={(sites.data ?? []).filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }))} />
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid content-start gap-1">
              <Label htmlFor="class-instructor">{t('classes.instructor')}</Label>
              <ChoiceSelect
                id="class-instructor"
                value={instructorId}
                onChange={(value) => setForm({ ...form, instructorId: value })}
                disabled={instructors.length === 0}
                placeholder={t('classes.noInstructorPlaceholder')}
                options={instructors.map((r) => ({ value: r.user.id, label: r.user.name ?? r.user.email }))}
              />
            </div>
            <div className="grid content-start gap-1">
              <Label htmlFor="class-cap">{t('classes.capacity')}</Label>
              <Input id="class-cap" type="number" min={1} max={1000} required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            </div>
          </div>
          {CREDENTIALS_ENABLED && !form.courseId && (
            <div className="grid gap-1">
              <Label htmlFor="class-type">{t('classes.credentialOnPass')}</Label>
              <ChoiceSelect
                id="class-type"
                value={form.typeId}
                onChange={(typeId) => setForm({ ...form, typeId })}
                emptyLabel={t('classes.noCredential')}
                options={(types.data ?? []).filter((type) => type.active).map((type) => ({ value: type.id, label: type.name }))}
              />
            </div>
          )}
          <dl className="bg-muted grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 p-3">
            {summary.map(([label, value]) => (
              <Fragment key={label}>
                <dt className="text-muted-foreground text-sm">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </Fragment>
            ))}
          </dl>
          {instructors.length === 0 && !access.isLoading && <p className="text-muted-foreground text-sm">{t('classes.noInstructorHint')}</p>}
          <ErrorBox error={create.error} />
        </>
      )}

      <StepButtons
        step={step}
        count={STEPS.length}
        onBack={() => setStep(step - 1)}
        submitLabel={t('classes.schedule')}
        disabled={step === STEPS.length - 1 && (create.isPending || instructors.length === 0)}
      />
    </form>
  );
}

function Session({ tenantId, classId, isAdmin, focusScan }: { tenantId: string; classId: string; isAdmin: boolean; focusScan: boolean }) {
  const { t } = useTranslation();
  const detail = useClass(tenantId, classId);
  const attend = useAttend(tenantId, classId);
  const decide = useDecide(tenantId, classId);
  const enrol = useEnrolInClass(tenantId, classId);
  const gaps = useEnrolGaps(tenantId, classId);
  const sheet = useDownloadClassFile(tenantId, 'sheet');
  const report = useDownloadClassFile(tenantId, 'report');
  const tests = useSetTests(tenantId, classId);
  const practical = usePractical(tenantId, classId);
  const cancel = useCancelClass(tenantId);
  const [scan, setScan] = useState('');
  // Re-read the clock so the outcome buttons unlock when the class starts.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const people = usePersons(tenantId, { page: 1, q: debounced });
  const data = detail.data;
  if (detail.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return <ErrorBox error={detail.error} />;
  const open = !data.cancelledAt;
  const started = hasStarted(data.startsAt, now);

  const submitScan = (event: FormEvent) => {
    event.preventDefault();
    const value = scan.trim();
    if (!value) return;
    // A QR token is long and URL-safe; a Worker ID is short.
    attend.mutate(value.length > 20 ? { qrToken: value.split('/').pop() } : { workerId: value }, { onSuccess: () => setScan('') });
  };

  const canAdd = open && isAdmin;
  const downloads = 'text-foreground h-11 px-0 underline';

  return (
    // One box: the parts inside are told apart by headings and hairlines, not more boxes.
    <section aria-label={data.title} className={`${PANEL_CLASS} grid gap-6`}>
      <div>
        <h2 className="text-xl font-semibold">{data.title}</h2>
        {data.cancelledAt && <Badge variant="destructive">{t('classes.cancelled')}</Badge>}
        <ul className="mt-2 grid gap-1">
          <li className="flex items-center gap-2 font-medium">
            <CalendarDays className="size-5 shrink-0" aria-hidden />
            {period(data)}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="text-muted-foreground size-5 shrink-0" aria-hidden />
            {data.site.name}
          </li>
          <li className="flex items-center gap-2">
            <UserRound className="text-muted-foreground size-5 shrink-0" aria-hidden />
            {data.instructor.name}
          </li>
        </ul>
        {(data.course || (CREDENTIALS_ENABLED && data.credentialType)) && (
          <p className="text-muted-foreground mt-1 text-sm">
            {data.course?.title}
            {CREDENTIALS_ENABLED && data.credentialType && t('classes.grants', { name: data.credentialType.name })}
          </p>
        )}
        <dl className="mt-4 grid grid-cols-3 divide-x-2 border-y-2 py-3">
          {(
            [
              ['enrolled', data.enrolled, t('classes.ofCapacity', { capacity: data.capacity })],
              ['attended', data.attended, null],
              ['passed', data.passed, null],
            ] as const
          ).map(([key, value, note]) => (
            <div key={key} className="px-3 first:pl-0">
              <dt className="text-muted-foreground text-sm">{t(`classes.figures.${key}`)}</dt>
              <dd className="text-2xl font-semibold tabular-nums">
                {value}
                {note && <span className="text-muted-foreground text-base font-normal"> {note}</span>}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-1 flex flex-wrap gap-x-5">
          <Button variant="link" className={downloads} disabled={sheet.isPending} onClick={() => sheet.mutate(classId)}>
            {t('classes.downloadSheet')}
          </Button>
          {data.usesPractical && (
            <Button variant="link" className={downloads} disabled={report.isPending} onClick={() => report.mutate(classId)}>
              {t('classes.downloadReport')}
            </Button>
          )}
          {isAdmin && open && (
            <Button variant="link" className="text-destructive h-11 px-0 underline" disabled={cancel.isPending} onClick={() => cancel.mutate(classId)}>
              {t('classes.cancel')}
            </Button>
          )}
        </div>
      </div>

      <ErrorBox error={attend.error ?? decide.error ?? practical.error ?? tests.error ?? enrol.error ?? gaps.error ?? sheet.error ?? report.error ?? cancel.error} />

      {open && (
        <form onSubmit={submitScan} className="bg-muted grid gap-1 p-3">
          <Label htmlFor="scan">{t(CREDENTIALS_ENABLED ? 'classes.scanLabel' : 'classes.idLabel')}</Label>
          <div className="flex flex-wrap gap-2">
            <Input id="scan" autoFocus={focusScan} className="bg-background min-w-48 flex-1" value={scan} onChange={(e) => setScan(e.target.value)} />
            <Button type="submit" disabled={attend.isPending}>
              {t('classes.recordAttendance')}
            </Button>
          </div>
        </form>
      )}

      {open && (data.preTest || data.postTest) && (
        <div>
          <SectionTitle title={t('classes.tests.heading')} />
          <div className="divide-y">
            {(
              [
                ['pre', data.preTest],
                ['post', data.postTest],
              ] as const
            ).map(
              ([kind, test]) =>
                test && (
                  <div key={kind} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <p>
                      <span className="font-medium">{t(`classes.tests.${kind}`)}</span>
                      <Badge className="ml-2" variant={test.open ? 'default' : 'secondary'}>
                        {t(test.open ? 'classes.tests.open' : 'classes.tests.closed')}
                      </Badge>
                    </p>
                    <Button size="sm" variant="outline" disabled={tests.isPending} onClick={() => tests.mutate({ [kind]: !test.open })}>
                      {t(`classes.tests.${test.open ? 'closeAction' : 'openAction'}.${kind}`)}
                    </Button>
                  </div>
                ),
            )}
          </div>
          <p className="text-muted-foreground text-sm">{t('classes.tests.hint')}</p>
        </div>
      )}

      <div>
        <SectionTitle
          title={t('classes.participants')}
          action={
            canAdd && (
              <Button size="sm" variant="outline" aria-expanded={adding} onClick={() => setAdding(!adding)}>
                {t(adding ? 'classes.close' : 'classes.addParticipants')}
              </Button>
            )
          }
        />
        {canAdd && adding && (
          <div className="bg-muted mt-2 grid gap-2 p-3">
            <Input autoFocus aria-label={t('classes.searchWorker')} placeholder={t('classes.searchPlaceholder')} className="bg-background" value={q} onChange={(e) => setQ(e.target.value)} />
            {CREDENTIALS_ENABLED && data.credentialType && (
              <Button
                size="sm"
                variant="outline"
                className="justify-self-start"
                disabled={gaps.isPending}
                onClick={() => gaps.mutate(undefined, { onSuccess: (r) => toast.success(t('classes.enrolled', { enrolled: r.enrolled, skipped: r.skipped })) })}
              >
                {t('classes.enrolMissing', { name: data.credentialType.name })}
              </Button>
            )}
            {debounced && (
              <ul className="divide-y">
                {(people.data?.data ?? []).slice(0, 8).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span>
                      {p.name} <span className="text-muted-foreground text-sm">{p.workerId}</span>
                    </span>
                    <Button size="sm" variant="ghost" disabled={enrol.isPending} onClick={() => enrol.mutate([p.id])}>
                      {t('classes.add')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {open && !started && data.roster.some((r) => r.outcome === 'ATTENDED') && (
          <p className="text-muted-foreground mt-2 text-sm">{t(data.usesPractical ? 'classes.practicalFrom' : 'classes.decideFrom', { time: when(data.startsAt) })}</p>
        )}
        <ul className="divide-y">
          {data.roster.length === 0 && <li className="text-muted-foreground py-3">{t('classes.noParticipants')}</li>}
        {data.roster.map((r) => (
          <li key={r.person.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div>
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {r.person.name} <span className="text-muted-foreground font-mono text-sm font-normal">{r.person.workerId}</span>
                <Badge variant={OUTCOME_VARIANT[r.outcome]}>{outcomeText(data, r)}</Badge>
              </p>
              <p className="text-muted-foreground text-sm">
                {r.organisation.name}
                {r.attendedVia && t('classes.via', { how: r.attendedVia === 'QR' ? t('classes.viaQr') : t('classes.viaWorkerId') })}
              </p>
              {data.usesPractical && r.outcome !== 'ENROLLED' && (data.preTest || data.postTest) && (
                <p className="mt-1 flex flex-wrap gap-x-4 tabular-nums">
                  {data.preTest && <span>{t('classes.scores.pre', { score: r.scores.pre ?? '–' })}</span>}
                  {data.postTest && <span>{t('classes.scores.post', { score: r.scores.post ?? '–' })}</span>}
                  {data.preTest && data.postTest && <span>{t('classes.scores.effectiveness', { value: effectivenessText(r.scores.effectiveness) })}</span>}
                </p>
              )}
            </div>
            {open && data.usesPractical && (r.outcome === 'ATTENDED' || r.outcome === 'FAILED') && (
              <div className="flex flex-wrap gap-1" role="group" aria-label={t('classes.practical.label', { name: r.person.name })}>
                {(['C', 'NC'] as const).map((result) => (
                  <Button key={result} size="sm" variant={r.practical === result ? 'default' : 'outline'} aria-pressed={r.practical === result} disabled={!started || practical.isPending} onClick={() => practical.mutate({ personId: r.person.id, result })}>
                    {t(`classes.practical.${result}`)}
                  </Button>
                ))}
              </div>
            )}
            {open && !data.usesPractical && r.outcome === 'ATTENDED' && (
              <div className="flex gap-1">
                <Button size="sm" disabled={!started} onClick={() => decide.mutate({ personId: r.person.id, outcome: 'PASSED' })}>
                  {t('classes.pass')}
                </Button>
                <Button size="sm" variant="outline" disabled={!started} onClick={() => decide.mutate({ personId: r.person.id, outcome: 'FAILED' })}>
                  {t('classes.fail')}
                </Button>
              </div>
            )}
          </li>
        ))}
        </ul>
      </div>
    </section>
  );
}

function outcomeText(data: ClassDetail, row: ClassDetail['roster'][number]) {
  if (!data.usesPractical) return OUTCOME_LABELS[row.outcome];
  if (row.outcome === 'FAILED') return t('classes.practical.notYet');
  if (row.outcome === 'ATTENDED' && row.practical === 'C') return t('classes.practical.waitingPostTest');
  return OUTCOME_LABELS[row.outcome];
}
