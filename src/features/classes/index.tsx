import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useRoleAssignments } from '@/api/access';
import {
  useAttend,
  useCancelClass,
  useClass,
  useClasses,
  useCreateClass,
  useDecide,
  useDownloadSheet,
  useEnrolGaps,
  useEnrolInClass,
  type ClassOutcome,
} from '@/api/classes';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { usePersons } from '@/api/persons';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { ListDetail, PANEL_CLASS, StatusLine } from '@/components/list-detail';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { byRelevance } from './by-relevance';
import { hasStarted } from './has-started';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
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
const when = (iso: string) => new Date(iso).toLocaleString(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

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
                  <StatusLine tone="quiet">{when(c.startsAt)}</StatusLine>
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

function NewClass({ tenantId, onCreated }: { tenantId: string; onCreated: (id: string) => void }) {
  const { t } = useTranslation();
  const sites = useMasterData(tenantId, 'sites');
  const types = useCredentialTypes(tenantId);
  const access = useRoleAssignments(tenantId, 1);
  const create = useCreateClass(tenantId);
  const instructors = (access.data?.data ?? []).filter((r) => r.role === 'INSTRUCTOR');
  const [form, setForm] = useState({ title: '', siteId: '', instructorId: '', startsAt: '', capacity: '20', typeId: '' });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate(
      {
        title: form.title,
        siteId: form.siteId || (sites.data ?? []).find((s) => s.active)?.id || '',
        instructorId: form.instructorId || instructors[0]?.user.id || '',
        startsAt: new Date(form.startsAt).toISOString(),
        capacity: Number(form.capacity),
        ...(form.typeId ? { credentialTypeId: form.typeId } : {}),
      },
      { onSuccess: (created) => { toast.success(t('classes.scheduled')); onCreated(created.id); } },
    );
  };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <div className="grid gap-1">
        <Label htmlFor="class-title">{t('classes.title')}</Label>
        <Input id="class-title" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-start">{t('classes.startsAt')}</Label>
        <Input id="class-start" type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-site">{t('common.fields.site')}</Label>
        <ChoiceSelect
          id="class-site"
          value={form.siteId || (sites.data ?? []).find((s) => s.active)?.id || ''}
          onChange={(siteId) => setForm({ ...form, siteId })}
          options={(sites.data ?? []).filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }))}
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-instructor">{t('classes.instructor')}</Label>
        <ChoiceSelect
          id="class-instructor"
          value={form.instructorId || instructors[0]?.user.id || ''}
          onChange={(instructorId) => setForm({ ...form, instructorId })}
          disabled={instructors.length === 0}
          placeholder={t('classes.noInstructorPlaceholder')}
          options={instructors.map((r) => ({ value: r.user.id, label: r.user.name ?? r.user.email }))}
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="class-cap">{t('classes.capacity')}</Label>
        <Input id="class-cap" type="number" min={1} max={1000} required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
      </div>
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
      <div className="sm:col-span-2">
        <ErrorBox error={create.error} />
        {instructors.length === 0 && !access.isLoading && (
          <p className="text-muted-foreground mb-2 text-sm">
            {t('classes.noInstructorHint')}
          </p>
        )}
        <Button type="submit" disabled={create.isPending || instructors.length === 0}>
          {t('classes.schedule')}
        </Button>
      </div>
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
  const sheet = useDownloadSheet(tenantId);
  const cancel = useCancelClass(tenantId);
  const [scan, setScan] = useState('');
  // Re-read the clock so the outcome buttons unlock when the class starts.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const [q, setQ] = useState('');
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

  return (
    <section aria-label={data.title} className={`${PANEL_CLASS} grid gap-5`}>
      <div>
        <h2 className="text-xl font-semibold">{data.title}</h2>
        <p className="mt-1">{when(data.startsAt)}</p>
        <p className="text-muted-foreground text-sm">
          {data.site.name}
          {data.credentialType && t('classes.grants', { name: data.credentialType.name })}
        </p>
        <p className="text-muted-foreground text-sm">
          {t('classes.summary', { instructor: data.instructor.name, enrolled: data.enrolled, capacity: data.capacity, attended: data.attended, passed: data.passed })}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" disabled={sheet.isPending} onClick={() => sheet.mutate(classId)}>
            {t('classes.downloadSheet')}
          </Button>
          {isAdmin && open && (
            <Button variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate(classId)}>
              {t('classes.cancel')}
            </Button>
          )}
        </div>
      </div>
      <ErrorBox error={attend.error ?? decide.error ?? enrol.error ?? gaps.error ?? sheet.error ?? cancel.error} />
      {open && (
        <form onSubmit={submitScan} className="flex flex-wrap items-end gap-2">
          <div className="grid w-full gap-1 sm:w-auto">
            <Label htmlFor="scan">{t('classes.scanLabel')}</Label>
            <Input id="scan" autoFocus={focusScan} className="w-full sm:w-72" value={scan} onChange={(e) => setScan(e.target.value)} />
          </div>
          <Button type="submit" disabled={attend.isPending}>
            {t('classes.recordAttendance')}
          </Button>
        </form>
      )}
      {open && isAdmin && (
        <div className="grid gap-2 border-2 p-3">
          <p className="text-sm font-medium">{t('classes.addParticipants')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Input aria-label={t('classes.searchWorker')} placeholder={t('classes.searchPlaceholder')} className="w-full sm:w-64" value={q} onChange={(e) => setQ(e.target.value)} />
            {data.credentialType && (
              <Button
                size="sm"
                variant="secondary"
                disabled={gaps.isPending}
                onClick={() => gaps.mutate(undefined, { onSuccess: (r) => toast.success(t('classes.enrolled', { enrolled: r.enrolled, skipped: r.skipped })) })}
              >
                {t('classes.enrolMissing', { name: data.credentialType.name })}
              </Button>
            )}
          </div>
          {debounced && (
            <ul className="grid gap-1 text-sm">
              {(people.data?.data ?? []).slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <span>{p.name} <span className="text-muted-foreground text-sm">{p.workerId}</span></span>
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
        <p className="text-muted-foreground text-sm">{t('classes.decideFrom', { time: when(data.startsAt) })}</p>
      )}
      <ul className="grid gap-2">
        {data.roster.length === 0 && <li className="text-muted-foreground border-2 p-4 text-center text-sm">{t('classes.noParticipants')}</li>}
        {data.roster.map((r) => (
          <li key={r.person.id} className="flex flex-wrap items-center justify-between gap-2 border-2 p-3 text-sm">
            <div>
              <p className="font-medium">
                {r.person.name} <span className="text-muted-foreground text-sm">{r.person.workerId}</span>
              </p>
              <p className="text-muted-foreground text-sm">
                {r.organisation.name} · {OUTCOME_LABELS[r.outcome]}
                {r.attendedVia && t('classes.via', { how: r.attendedVia === 'QR' ? t('classes.viaQr') : t('classes.viaWorkerId') })}
              </p>
            </div>
            {open && r.outcome === 'ATTENDED' && (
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
    </section>
  );
}
