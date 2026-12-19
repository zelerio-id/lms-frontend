import { CREDENTIALS_ENABLED } from '@/lib/features';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { Attachment } from '@/api/attachments';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { useCreateSop, usePublishSopVersion, useSetSopActive, useSopReport, useSops, type SopReport, type SopSummary } from '@/api/sops';
import { ChoiceSelect } from '@/components/choice-select';
import { AttachmentUpload } from '@/components/attachment-upload';
import { Deadline, SectionTitle } from '@/components/data-parts';
import { ErrorBox } from '@/components/error-box';
import { FormSteps, StepButtons } from '@/components/form-steps';
import { ListDetail, PANEL_CLASS, StatusLine } from '@/components/list-detail';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { intlLocale } from '@/i18n';
import { formatDay } from '@/lib/credentials';
import { useTranslation } from 'react-i18next';


/** SOPs and policies workers must read and acknowledge; a new version asks everyone again. */
export function Sops({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const list = useSops(tenantId);
  const [chosen, setChosen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Most unacknowledged first; an inactive SOP asks nobody for anything, so it goes last.
  const open = (s: SopSummary) => (s.active ? s.audience - s.acknowledged : -1);
  const rows = [...(list.data ?? [])].sort((a, b) => open(b) - open(a));

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.sops')}</h1>
      </Header>
      <Main>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <p className="text-muted-foreground max-w-2xl text-sm">{t('sops.description')}</p>
          <Button onClick={() => setCreating(true)}>{t('sops.new')}</Button>
        </div>
        <ErrorBox error={list.error} />
        {list.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          !list.error && <p className="text-muted-foreground border-2 p-4">{t('sops.none')}</p>
        ) : (
          <ListDetail
            label={t('nav.pages.sops')}
            chosen={chosen}
            onChoose={setChosen}
            items={rows.map((s) => ({
              id: s.id,
              title: s.title,
              keywords: [s.site?.name, s.position?.name, s.organisation?.name, s.earns?.name],
              badge: s.active ? undefined : t('credentialTypes.list.inactive'),
              status:
                s.audience === 0 ? (
                  <StatusLine tone="quiet">{t('sops.noAudience')}</StatusLine>
                ) : s.acknowledged < s.audience ? (
                  <StatusLine tone={s.active ? 'alert' : 'quiet'}>{t('sops.notAcknowledged', { count: s.audience - s.acknowledged })}</StatusLine>
                ) : (
                  <StatusLine tone="done">{t('sops.allAcknowledged')}</StatusLine>
                ),
            }))}
          >
            {(id) => <SopPanel key={id} tenantId={tenantId} sop={rows.find((s) => s.id === id)!} />}
          </ListDetail>
        )}
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t('sops.new')}</DialogTitle>
            </DialogHeader>
            <NewSop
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

function SopPanel({ tenantId, sop }: { tenantId: string; sop: SopSummary }) {
  const { t } = useTranslation();
  const [versioning, setVersioning] = useState(false);
  const setActive = useSetSopActive(tenantId);
  return (
    <section aria-label={sop.title} className={PANEL_CLASS}>
      <h2 className="text-xl font-semibold">{sop.title}</h2>
      <p className="text-muted-foreground mt-1 text-sm">
        {[`v${sop.version}`, [sop.site?.name, sop.position?.name, sop.organisation?.name].filter(Boolean).join(' · ') || t('sops.allWorkers')].join(' · ')}
      </p>
      {CREDENTIALS_ENABLED && sop.earns && <p className="text-muted-foreground text-sm">{t('sops.earns', { name: sop.earns.name })}</p>}
      <p className="mt-3">
        {t('sops.columns.due')}: <Deadline date={sop.dueDate} />
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setVersioning(true)}>
          {t('sops.newVersion')}
        </Button>
        <Button variant="outline" disabled={setActive.isPending} onClick={() => setActive.mutate({ sopId: sop.id, active: !sop.active })}>
          {sop.active ? t('credentialTypes.detail.deactivate') : t('credentialTypes.detail.activate')}
        </Button>
      </div>
      <ErrorBox error={setActive.error} />
      {sop.audience > 0 && (
        <div className="mt-5">
          <p className="mb-1.5 tabular-nums">{t('sops.acknowledgedOf', { done: sop.acknowledged, total: sop.audience })}</p>
          <div className="bg-muted h-4" aria-hidden>
            <div className={`h-4 ${sop.active && sop.acknowledged < sop.audience ? 'bg-destructive' : 'bg-foreground/70'}`} style={{ width: `${(sop.acknowledged / sop.audience) * 100}%` }} />
          </div>
        </div>
      )}
      <Report tenantId={tenantId} sopId={sop.id} />
      <Dialog open={versioning} onOpenChange={setVersioning}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('sops.versionTitle', { title: sop.title })}</DialogTitle>
            <DialogDescription>{t('sops.versionHint')}</DialogDescription>
          </DialogHeader>
          <NewVersion tenantId={tenantId} sop={sop} onDone={() => setVersioning(false)} />
        </DialogContent>
      </Dialog>
    </section>
  );
}

const SOP_STEPS = ['document', 'audience'] as const;

function NewSop({ tenantId, onCreated }: { tenantId: string; onCreated: (id: string) => void }) {
  const { t } = useTranslation();
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const organisations = useOrganisations(tenantId);
  const types = useCredentialTypes(tenantId);
  const create = useCreateSop(tenantId);
  const [file, setFile] = useState<Attachment | null>(null);
  const [form, setForm] = useState({ title: '', dueDate: '', siteId: '', positionId: '', organisationId: '', earns: '' });

  const [step, setStep] = useState(0);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!file) return;
    if (step < SOP_STEPS.length - 1) return setStep(step + 1);
    create.mutate(
      {
        title: form.title,
        attachmentId: file.id,
        dueDate: form.dueDate,
        siteId: form.siteId || null,
        positionId: form.positionId || null,
        organisationId: form.organisationId || null,
        earnsCredentialTypeId: form.earns || null,
      },
      {
        onSuccess: (created) => {
          onCreated(created.id);
          toast.success(t('sops.created'));
          setFile(null);
          setStep(0);
          setForm({ title: '', dueDate: '', siteId: '', positionId: '', organisationId: '', earns: '' });
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <FormSteps labels={SOP_STEPS.map((key) => t(`sops.steps.${key}`))} current={step} />
      {/* Hidden rather than removed, so the uploaded file stays. */}
      <div className={step === 0 ? 'grid gap-3' : 'hidden'}>
        <div className="grid gap-1">
          <Label htmlFor="sop-title">{t('sops.title')}</Label>
          <Input id="sop-title" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="sop-due">{t('sops.dueDate')}</Label>
          <Input id="sop-due" type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
        </div>
        <AttachmentUpload tenantId={tenantId} value={file} onChange={setFile} label={t('sops.pdfDocument')} />
      </div>
      {step === 1 && (
        <>
          <p className="text-muted-foreground text-sm">{t('sops.audienceHint')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <Label htmlFor="sop-site">{t('common.fields.site')}</Label>
            <ChoiceSelect id="sop-site" value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} emptyLabel={t('sops.allSites')} options={(sites.data ?? []).filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }))} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="sop-position">{t('common.fields.position')}</Label>
            <ChoiceSelect id="sop-position" value={form.positionId} onChange={(positionId) => setForm({ ...form, positionId })} emptyLabel={t('sops.allPositions')} options={(positions.data ?? []).filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="sop-org">{t('sops.organisation')}</Label>
            <ChoiceSelect id="sop-org" value={form.organisationId} onChange={(organisationId) => setForm({ ...form, organisationId })} emptyLabel={t('sops.allOrganisations')} options={(organisations.data ?? []).filter((o) => o.active).map((o) => ({ value: o.id, label: o.name }))} />
          </div>
          <div className={CREDENTIALS_ENABLED ? 'grid gap-1' : 'hidden'}>
            <Label htmlFor="sop-earns">{t('sops.earnsOptional')}</Label>
            <ChoiceSelect id="sop-earns" value={form.earns} onChange={(earns) => setForm({ ...form, earns })} emptyLabel={t('sops.none2')} options={(types.data ?? []).filter((type) => type.active && !type.earnedByCourse && !type.earnedBySop).map((type) => ({ value: type.id, label: type.name }))} />
          </div>
          </div>
          <p className="bg-muted p-3">
            <span className="font-medium break-words">{form.title}</span>
            <span className="text-muted-foreground block text-sm">
              {t('sops.dueDate')}: {form.dueDate && formatDay(form.dueDate)} · {file?.name}
            </span>
          </p>
          <ErrorBox error={create.error} />
        </>
      )}
      <StepButtons step={step} count={SOP_STEPS.length} onBack={() => setStep(step - 1)} submitLabel={t('sops.publish')} disabled={!file || create.isPending} />
    </form>
  );
}

function NewVersion({ tenantId, sop, onDone }: { tenantId: string; sop: SopSummary; onDone: () => void }) {
  const { t } = useTranslation();
  const publish = usePublishSopVersion(tenantId, sop.id);
  const [file, setFile] = useState<Attachment | null>(null);
  const [dueDate, setDueDate] = useState('');
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!file) return;
        publish.mutate({ attachmentId: file.id, dueDate }, { onSuccess: () => { toast.success(t('sops.versionPublished')); onDone(); } });
      }}
    >
      <div className="grid gap-1">
        <Label htmlFor="ver-due">{t('sops.dueDate')}</Label>
        <Input id="ver-due" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      <AttachmentUpload tenantId={tenantId} value={file} onChange={setFile} label={t('sops.pdfDocument')} />
      <ErrorBox error={publish.error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={publish.isPending || !file}>
          {t('sops.publishVersion')}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t('common.actions.cancel')}
        </Button>
      </div>
    </form>
  );
}

function Report({ tenantId, sopId }: { tenantId: string; sopId: string }) {
  const { t } = useTranslation();
  const report = useSopReport(tenantId, sopId);
  const data = report.data;
  // Who still has to act first: overdue, then pending, then done.
  const weight = (r: SopReport['rows'][number]) => (r.acknowledgedAt ? 2 : r.overdue ? 0 : 1);
  const rows = [...(data?.rows ?? [])].sort((a, b) => weight(a) - weight(b));
  return (
    <>
      <ErrorBox error={report.error} />
      {report.isLoading && <Skeleton className="mt-6 h-24 w-full" />}
      {data && data.byOrganisation.length > 0 && (
        <div className="mt-6">
          <SectionTitle title={t('sops.byContractor')} />
          <ul className="divide-y">
            {data.byOrganisation.map((o) => (
              <li key={o.organisation.id} className="py-3">
                {t('sops.byOrganisation', { name: o.organisation.name, done: o.acknowledged, total: o.total })}
              </li>
            ))}
          </ul>
        </div>
      )}
      {data && rows.length > 0 && (
        <div className="mt-6">
          <SectionTitle title={t('sops.columnsReport.worker')} count={rows.length} />
          <ul className="divide-y">
            {rows.map((r) => (
              <li key={r.person.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  {r.person.name}
                  <span className="text-muted-foreground block text-sm">{[r.person.workerId, r.organisation.name].join(' · ')}</span>
                </div>
                {r.acknowledgedAt ? <span className="text-sm">{t('sops.acknowledgedOn', { date: new Date(r.acknowledgedAt).toLocaleDateString(intlLocale) })}</span> : r.overdue ? <Badge variant="destructive">{t('sops.overdue')}</Badge> : <Badge variant="secondary">{t('sops.pending')}</Badge>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
