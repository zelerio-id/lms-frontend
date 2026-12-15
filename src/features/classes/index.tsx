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
const when = (iso: string) => new Date(iso).toLocaleString(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** Classroom sessions: admins schedule and enrol; the instructor takes attendance and records who passed. */
export function Classes({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const isAdmin = canViewTenant(user, tenantId);
  const list = useClasses(tenantId);
  const cancel = useCancelClass(tenantId);
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = list.data ?? [];

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.classes')}</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          {t('classes.description')}
        </p>
        {isAdmin && <NewClass tenantId={tenantId} />}
        <ErrorBox error={list.error ?? cancel.error} />
        <ul className="mt-4 grid gap-2">
          {list.isLoading && <Skeleton className="h-16 w-full" />}
          {!list.isLoading && rows.length === 0 && <li className="text-muted-foreground border-2 p-4 text-center text-sm">{t('classes.none')}</li>}
          {rows.map((c) => (
            <li key={c.id} className="grid gap-2 border-2 p-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {c.title}
                    {c.cancelledAt && <Badge variant="outline" className="ml-2">{t('classes.cancelled')}</Badge>}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {c.site.name}
                    {c.credentialType && t('classes.grants', { name: c.credentialType.name })}
                  </p>
                </div>
                <p className="text-muted-foreground text-sm">{when(c.startsAt)}</p>
              </div>
              <p className="text-muted-foreground text-sm">
                {t('classes.summary', { instructor: c.instructor.name, enrolled: c.enrolled, capacity: c.capacity, attended: c.attended, passed: c.passed })}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setOpenId(openId === c.id ? null : c.id)}>
                  {openId === c.id ? t('classes.close') : t('classes.open')}
                </Button>
                {isAdmin && !c.cancelledAt && (
                  <Button size="sm" variant="ghost" onClick={() => cancel.mutate(c.id)}>
                    {t('classes.cancel')}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {openId && <Session key={openId} tenantId={tenantId} classId={openId} isAdmin={isAdmin} />}
      </Main>
    </>
  );
}

function NewClass({ tenantId }: { tenantId: string }) {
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
      { onSuccess: () => { toast.success(t('classes.scheduled')); setForm({ ...form, title: '' }); } },
    );
  };
  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-3 border-2 p-4 sm:grid-cols-2">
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

function Session({ tenantId, classId, isAdmin }: { tenantId: string; classId: string; isAdmin: boolean }) {
  const { t } = useTranslation();
  const detail = useClass(tenantId, classId);
  const attend = useAttend(tenantId, classId);
  const decide = useDecide(tenantId, classId);
  const enrol = useEnrolInClass(tenantId, classId);
  const gaps = useEnrolGaps(tenantId, classId);
  const sheet = useDownloadSheet(tenantId);
  const [scan, setScan] = useState('');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const people = usePersons(tenantId, { page: 1, q: debounced });
  const data = detail.data;
  if (detail.isLoading) return <Skeleton className="mt-6 h-32 w-full" />;
  if (!data) return <ErrorBox error={detail.error} />;
  const open = !data.cancelledAt;

  const submitScan = (event: FormEvent) => {
    event.preventDefault();
    const value = scan.trim();
    if (!value) return;
    // A QR token is long and URL-safe; a Worker ID is short.
    attend.mutate(value.length > 20 ? { qrToken: value.split('/').pop() } : { workerId: value }, { onSuccess: () => setScan('') });
  };

  return (
    <section className="mt-6 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {data.title}: {when(data.startsAt)}
        </h2>
        <Button size="sm" variant="outline" disabled={sheet.isPending} onClick={() => sheet.mutate(classId)}>
          {t('classes.downloadSheet')}
        </Button>
      </div>
      <ErrorBox error={attend.error ?? decide.error ?? enrol.error ?? gaps.error ?? sheet.error} />
      {open && (
        <form onSubmit={submitScan} className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1">
            <Label htmlFor="scan">{t('classes.scanLabel')}</Label>
            <Input id="scan" autoFocus className="w-72" value={scan} onChange={(e) => setScan(e.target.value)} />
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
            <Input aria-label={t('classes.searchWorker')} placeholder={t('classes.searchPlaceholder')} className="w-64" value={q} onChange={(e) => setQ(e.target.value)} />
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
                <Button size="sm" onClick={() => decide.mutate({ personId: r.person.id, outcome: 'PASSED' })}>
                  {t('classes.pass')}
                </Button>
                <Button size="sm" variant="outline" onClick={() => decide.mutate({ personId: r.person.id, outcome: 'FAILED' })}>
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
