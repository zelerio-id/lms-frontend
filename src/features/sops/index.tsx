import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { Attachment } from '@/api/attachments';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { useCreateSop, usePublishSopVersion, useSetSopActive, useSopReport, useSops, type SopSummary } from '@/api/sops';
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

const selectClass = 'border-input bg-background h-9 rounded-md border px-2 text-sm';

/** SOPs and policies workers must read and acknowledge; a new version asks everyone again. */
export function Sops({ tenantId }: { tenantId: string }) {
  const list = useSops(tenantId);
  const [reportOf, setReportOf] = useState<string | null>(null);
  const [versionOf, setVersionOf] = useState<SopSummary | null>(null);
  const setActive = useSetSopActive(tenantId);
  const rows = list.data ?? [];

  return (
    <>
      <Header>
        <h1 className="text-lg font-semibold">SOP dan kebijakan</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          Pekerja dalam sasaran membaca dokumen PDF dan mengakuinya. Versi baru meminta pengakuan ulang dari semua orang. Daftar pekerja yang terlambat ada di "Perlu tindakan" dan email harian.
        </p>
        <NewSop tenantId={tenantId} />
        <ErrorBox error={list.error ?? setActive.error} />
        <div className="mt-4 overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SOP</TableHead>
                <TableHead>Sasaran</TableHead>
                <TableHead>Batas</TableHead>
                <TableHead>Sudah mengakui</TableHead>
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
                    Belum ada SOP.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      {s.title} <span className="text-muted-foreground text-xs">v{s.version}</span>
                      {!s.active && <Badge variant="outline" className="ml-2">Nonaktif</Badge>}
                      {s.earns && <span className="text-muted-foreground block text-xs">Memberi kredensial: {s.earns.name}</span>}
                    </TableCell>
                    <TableCell className="whitespace-normal text-xs">
                      {[s.site?.name, s.position?.name, s.organisation?.name].filter(Boolean).join(' · ') || 'Semua pekerja'}
                    </TableCell>
                    <TableCell>{formatDay(s.dueDate)}</TableCell>
                    <TableCell>
                      {s.acknowledged} / {s.audience}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setReportOf(reportOf === s.id ? null : s.id)}>
                          Laporan
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setVersionOf(s)}>
                          Versi baru
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setActive.mutate({ sopId: s.id, active: !s.active })}>
                          {s.active ? 'Nonaktifkan' : 'Aktifkan'}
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
          toast.success('SOP dibuat.');
          setFile(null);
          setForm({ title: '', dueDate: '', siteId: '', positionId: '', organisationId: '', earns: '' });
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-3 rounded-md border p-4 sm:grid-cols-2">
      <div className="grid gap-1">
        <Label htmlFor="sop-title">Judul</Label>
        <Input id="sop-title" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="sop-due">Batas pengakuan</Label>
        <Input id="sop-due" type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="sop-site">Site</Label>
        <select id="sop-site" className={selectClass} value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })}>
          <option value="">Semua Site</option>
          {(sites.data ?? []).filter((s) => s.active).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="sop-position">Posisi</Label>
        <select id="sop-position" className={selectClass} value={form.positionId} onChange={(e) => setForm({ ...form, positionId: e.target.value })}>
          <option value="">Semua Posisi</option>
          {(positions.data ?? []).filter((p) => p.active).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="sop-org">Organisasi (termasuk di bawahnya)</Label>
        <select id="sop-org" className={selectClass} value={form.organisationId} onChange={(e) => setForm({ ...form, organisationId: e.target.value })}>
          <option value="">Semua organisasi</option>
          {(organisations.data ?? []).filter((o) => o.active).map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="sop-earns">Memberi kredensial (opsional)</Label>
        <select id="sop-earns" className={selectClass} value={form.earns} onChange={(e) => setForm({ ...form, earns: e.target.value })}>
          <option value="">Tidak ada</option>
          {(types.data ?? []).filter((t) => t.active && !t.earnedByCourse && !t.earnedBySop).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <AttachmentUpload tenantId={tenantId} value={file} onChange={setFile} label="Dokumen PDF" />
      </div>
      <div className="sm:col-span-2">
        <ErrorBox error={create.error} />
        <Button type="submit" disabled={create.isPending || !file}>
          Terbitkan SOP
        </Button>
      </div>
    </form>
  );
}

function NewVersion({ tenantId, sop, onDone }: { tenantId: string; sop: SopSummary; onDone: () => void }) {
  const publish = usePublishSopVersion(tenantId, sop.id);
  const [file, setFile] = useState<Attachment | null>(null);
  const [dueDate, setDueDate] = useState('');
  return (
    <form
      className="mt-4 grid max-w-xl gap-3 rounded-md border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!file) return;
        publish.mutate({ attachmentId: file.id, dueDate }, { onSuccess: () => { toast.success('Versi baru terbit; semua diminta mengakui ulang.'); onDone(); } });
      }}
    >
      <h2 className="text-base font-semibold">Versi baru: {sop.title}</h2>
      <p className="text-muted-foreground text-xs">Semua pekerja dalam sasaran harus mengakui versi ini lagi.</p>
      <div className="grid gap-1">
        <Label htmlFor="ver-due">Batas pengakuan</Label>
        <Input id="ver-due" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      <AttachmentUpload tenantId={tenantId} value={file} onChange={setFile} label="Dokumen PDF" />
      <ErrorBox error={publish.error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={publish.isPending || !file}>
          Terbitkan versi baru
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Batal
        </Button>
      </div>
    </form>
  );
}

function Report({ tenantId, sopId }: { tenantId: string; sopId: string }) {
  const report = useSopReport(tenantId, sopId);
  const data = report.data;
  return (
    <section className="mt-6">
      <ErrorBox error={report.error} />
      {report.isLoading && <Skeleton className="h-24 w-full" />}
      {data && (
        <>
          <h2 className="mb-2 text-base font-semibold">
            {data.sop.title} v{data.sop.version}: batas {formatDay(data.sop.dueDate)}
          </h2>
          <ul className="mb-3 grid gap-1 text-sm">
            {data.byOrganisation.map((o) => (
              <li key={o.organisation.id}>
                {o.organisation.name}: {o.acknowledged} dari {o.total} sudah mengakui
              </li>
            ))}
          </ul>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pekerja</TableHead>
                  <TableHead>Kontraktor</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.person.id}>
                    <TableCell>
                      {r.person.name} <span className="text-muted-foreground text-xs">{r.person.workerId}</span>
                    </TableCell>
                    <TableCell>{r.organisation.name}</TableCell>
                    <TableCell>
                      {r.acknowledgedAt ? `Mengakui ${new Date(r.acknowledgedAt).toLocaleDateString('id-ID')}` : r.overdue ? <Badge variant="destructive">Terlambat</Badge> : <Badge variant="secondary">Belum</Badge>}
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
