import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { Attachment } from '@/api/attachments';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { useCreateSop, usePublishSopVersion, useSetSopActive, useSopReport, useSops, type SopSummary } from '@/api/sops';
import { ChoiceSelect } from '@/components/choice-select';
import { AttachmentUpload } from '@/components/attachment-upload';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';


/** SOPs and policies workers must read and acknowledge; a new version asks everyone again. */
export function Sops({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const list = useSops(tenantId);
  const [reportOf, setReportOf] = useState<string | null>(null);
  const [versionOf, setVersionOf] = useState<SopSummary | null>(null);
  const setActive = useSetSopActive(tenantId);
  const rows = list.data ?? [];

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.sops')}</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          {t('sops.description')}
        </p>
        <NewSop tenantId={tenantId} />
        <ErrorBox error={list.error ?? setActive.error} />
        <div className="mt-4 overflow-x-auto border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('sops.columns.sop')}</TableHead>
                <TableHead>{t('sops.columns.target')}</TableHead>
                <TableHead>{t('sops.columns.due')}</TableHead>
                <TableHead>{t('sops.columns.acknowledged')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isLoading ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground text-center">
                    {t('sops.none')}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      {s.title} <span className="text-muted-foreground text-sm">v{s.version}</span>
                      {!s.active && <Badge variant="outline" className="ml-2">{t('credentialTypes.list.inactive')}</Badge>}
                      {s.earns && <span className="text-muted-foreground block text-sm">{t('sops.earns', { name: s.earns.name })}</span>}
                    </TableCell>
                    <TableCell className="whitespace-normal text-sm">
                      {[s.site?.name, s.position?.name, s.organisation?.name].filter(Boolean).join(' · ') || t('sops.allWorkers')}
                    </TableCell>
                    <TableCell>{formatDay(s.dueDate)}</TableCell>
                    <TableCell>
                      {s.acknowledged} / {s.audience}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setReportOf(reportOf === s.id ? null : s.id)}>
                          {t('sops.report')}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setVersionOf(s)}>
                          {t('sops.newVersion')}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setActive.mutate({ sopId: s.id, active: !s.active })}>
                          {s.active ? t('credentialTypes.detail.deactivate') : t('credentialTypes.detail.activate')}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {versionOf && <NewVersion key={versionOf.id} tenantId={tenantId} sop={versionOf} onDone={() => setVersionOf(null)} />}
        {reportOf && <Report tenantId={tenantId} sopId={reportOf} />}
      </Main>
    </>
  );
}

function NewSop({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const organisations = useOrganisations(tenantId);
  const types = useCredentialTypes(tenantId);
  const create = useCreateSop(tenantId);
  const [file, setFile] = useState<Attachment | null>(null);
  const [form, setForm] = useState({ title: '', dueDate: '', siteId: '', positionId: '', organisationId: '', earns: '' });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!file) return;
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
        onSuccess: () => {
          toast.success(t('sops.created'));
          setFile(null);
          setForm({ title: '', dueDate: '', siteId: '', positionId: '', organisationId: '', earns: '' });
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-3 border-2 p-4 sm:grid-cols-2">
      <div className="grid gap-1">
        <Label htmlFor="sop-title">{t('sops.title')}</Label>
        <Input id="sop-title" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="sop-due">{t('sops.dueDate')}</Label>
        <Input id="sop-due" type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
      </div>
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
      <div className="grid gap-1">
        <Label htmlFor="sop-earns">{t('sops.earnsOptional')}</Label>
        <ChoiceSelect id="sop-earns" value={form.earns} onChange={(earns) => setForm({ ...form, earns })} emptyLabel={t('sops.none2')} options={(types.data ?? []).filter((type) => type.active && !type.earnedByCourse && !type.earnedBySop).map((type) => ({ value: type.id, label: type.name }))} />
      </div>
      <div className="sm:col-span-2">
        <AttachmentUpload tenantId={tenantId} value={file} onChange={setFile} label={t('sops.pdfDocument')} />
      </div>
      <div className="sm:col-span-2">
        <ErrorBox error={create.error} />
        <Button type="submit" disabled={create.isPending || !file}>
          {t('sops.publish')}
        </Button>
      </div>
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
      className="mt-4 grid max-w-xl gap-3 border-2 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!file) return;
        publish.mutate({ attachmentId: file.id, dueDate }, { onSuccess: () => { toast.success(t('sops.versionPublished')); onDone(); } });
      }}
    >
      <h2 className="text-base font-semibold">{t('sops.versionTitle', { title: sop.title })}</h2>
      <p className="text-muted-foreground text-sm">{t('sops.versionHint')}</p>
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
  return (
    <section className="mt-6">
      <ErrorBox error={report.error} />
      {report.isLoading && <Skeleton className="h-24 w-full" />}
      {data && (
        <>
          <h2 className="mb-2 text-base font-semibold">
            {t('sops.reportTitle', { title: data.sop.title, version: data.sop.version, date: formatDay(data.sop.dueDate) })}
          </h2>
          <ul className="mb-3 grid gap-1 text-sm">
            {data.byOrganisation.map((o) => (
              <li key={o.organisation.id}>
                {t('sops.byOrganisation', { name: o.organisation.name, done: o.acknowledged, total: o.total })}
              </li>
            ))}
          </ul>
          <div className="overflow-x-auto border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('sops.columnsReport.worker')}</TableHead>
                  <TableHead>{t('sops.columnsReport.contractor')}</TableHead>
                  <TableHead>{t('sops.columnsReport.status')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.person.id}>
                    <TableCell>
                      {r.person.name} <span className="text-muted-foreground text-sm">{r.person.workerId}</span>
                    </TableCell>
                    <TableCell>{r.organisation.name}</TableCell>
                    <TableCell>
                      {r.acknowledgedAt ? t('sops.acknowledgedOn', { date: new Date(r.acknowledgedAt).toLocaleDateString(intlLocale) }) : r.overdue ? <Badge variant="destructive">{t('sops.overdue')}</Badge> : <Badge variant="secondary">{t('sops.pending')}</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </section>
  );
}
