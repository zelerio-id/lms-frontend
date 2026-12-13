import { Download, FileText } from 'lucide-react';
import { useState } from 'react';
import { useExportOptions, useExportPersonPdf, useExportWorkbook, type ExportFilters } from '@/api/exports';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const selectClass = 'border-input bg-background h-9 w-full rounded-md border px-3 text-sm';
const dateText = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

/** The evidence package for an audit (PRD R12): one workbook, and the competency history of a worker as a PDF. */
export function EvidenceExport({ tenantId }: { tenantId: string }) {
  const options = useExportOptions(tenantId);
  const workbook = useExportWorkbook(tenantId);
  const pdf = useExportPersonPdf(tenantId);
  const [filters, setFilters] = useState<ExportFilters>({});
  const [workerId, setWorkerId] = useState('');
  const set = (key: keyof ExportFilters) => (value: string) => setFilters((current) => ({ ...current, [key]: value || undefined }));
  const invalidPeriod = !!filters.from && !!filters.to && filters.to < filters.from;
  const counts = workbook.data;

  const picker = (key: 'siteId' | 'organisationId' | 'credentialTypeId', label: string, items: { id: string; name: string }[] | undefined) => (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <select className={selectClass} value={filters[key] ?? ''} onChange={(event) => set(key)(event.target.value)}>
        <option value="">Semua</option>
        {items?.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Ekspor bukti audit</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Ekspor bukti audit</h2>
          <p className="text-muted-foreground">
            Satu berkas Excel dengan lembar pekerja, kredensial, riwayat, dan dispensasi, sesuai cakupan dan periode di bawah. Setiap unduhan tercatat di catatan audit.
          </p>
        </div>
        {options.data?.access && (
          <p className="bg-muted mb-4 rounded-md p-3 text-sm">
            Akses auditor Anda berlaku {dateText(options.data.access.from)} sampai {dateText(options.data.access.until)}, dan hanya untuk cakupan yang diundang.
          </p>
        )}
        <ErrorBox error={options.error} />

        <section className="mb-8">
          <h3 className="mb-3 text-lg font-semibold">Berkas Excel</h3>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {picker('siteId', 'Site', options.data?.sites)}
            {picker('organisationId', 'Kontraktor', options.data?.organisations)}
            {picker('credentialTypeId', 'Jenis kredensial', options.data?.credentialTypes)}
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Nomor induk pekerja</span>
              <Input value={filters.workerId ?? ''} onChange={(event) => set('workerId')(event.target.value)} placeholder="Semua pekerja" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Periode dari</span>
              <Input type="date" value={filters.from ?? ''} onChange={(event) => set('from')(event.target.value)} />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Periode sampai</span>
              <Input type="date" value={filters.to ?? ''} onChange={(event) => set('to')(event.target.value)} />
            </label>
          </div>
          {invalidPeriod && <p className="text-destructive mb-3 text-sm">Akhir periode lebih awal dari awalnya.</p>}
          <ErrorBox error={workbook.error} />
          <Button onClick={() => workbook.mutate(filters)} disabled={workbook.isPending || invalidPeriod}>
            <Download />
            Unduh Excel
          </Button>
          {counts && (
            <p className="text-muted-foreground mt-3 text-sm" aria-live="polite">
              Terunduh: {Object.entries(counts).map(([sheet, n]) => `${n} baris ${sheet.toLowerCase()}`).join(', ')}.
            </p>
          )}
        </section>

        <section>
          <h3 className="mb-1 text-lg font-semibold">PDF riwayat kompetensi per pekerja</h3>
          <p className="text-muted-foreground mb-3 text-sm">Kredensial dengan tanggal, verifikasi dan pengesahan, serta dispensasi, memakai periode di atas.</p>
          <div className="flex max-w-md items-end gap-2">
            <label className="block flex-1 text-sm">
              <span className="mb-1 block font-medium">Nomor induk</span>
              <Input value={workerId} onChange={(event) => setWorkerId(event.target.value)} placeholder="mis. BA-0005" />
            </label>
            <Button variant="outline" disabled={!workerId.trim() || pdf.isPending || invalidPeriod} onClick={() => pdf.mutate({ workerId: workerId.trim(), from: filters.from, to: filters.to })}>
              <FileText />
              Unduh PDF
            </Button>
          </div>
          <div className="mt-3">
            <ErrorBox error={pdf.error} />
          </div>
        </section>
      </Main>
    </>
  );
}
