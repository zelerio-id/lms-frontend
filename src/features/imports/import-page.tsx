import { Link } from '@tanstack/react-router';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { saveBlob, useDownloadTemplate, useImportFile, type ImportKind, type ImportOutcome, type PersonsImportResult } from '@/api/imports';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { failedRowsCsv } from './csv';

const OUTCOME_LABELS: Record<ImportOutcome, string> = {
  CREATE: 'Baru',
  UPDATE: 'Diperbarui',
  UNCHANGED: 'Tidak berubah',
  ERROR: 'Gagal',
};
const OUTCOME_VARIANTS: Record<ImportOutcome, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  CREATE: 'default',
  UPDATE: 'secondary',
  UNCHANGED: 'outline',
  ERROR: 'destructive',
};
const SHOWN = 200;

const KINDS: Record<ImportKind, { title: string; heading: string; intro: string; back: 'persons'; second: { header: string; label: string }; failedFile: string }> = {
  persons: {
    title: 'Impor pekerja',
    heading: 'Impor pekerja dan penempatan',
    intro:
      'Isi templatenya, periksa hasilnya baris demi baris, lalu impor. Mengimpor ulang memperbarui pekerja dengan nomor induk yang sama, tidak menggandakan.',
    back: 'persons',
    second: { header: 'Nama', label: 'Nama' },
    failedFile: 'baris-gagal-pekerja.csv',
  },
  credentials: {
    title: 'Impor kredensial',
    heading: 'Impor kredensial',
    intro:
      'Cocokkan dengan pekerja lewat nomor induk (impor pekerja dulu). Hasil impor tenant admin langsung aktif; hasil admin kontraktor mengikuti aturan verifikasi. Data yang sama (pekerja, jenis, dan nomor) dilewati.',
    back: 'persons',
    second: { header: 'Jenis kredensial', label: 'Jenis kredensial' },
    failedFile: 'baris-gagal-kredensial.csv',
  },
};

/** Import of workers and placements from the fixed template (PRD R13): check first, then import. */
export function ImportPage({ tenantId, kind }: { tenantId: string; kind: ImportKind }) {
  const config = KINDS[kind];
  const [file, setFile] = useState<File | undefined>();
  const [result, setResult] = useState<PersonsImportResult | undefined>();
  const input = useRef<HTMLInputElement>(null);
  const template = useDownloadTemplate(tenantId, kind);
  const run = useImportFile(tenantId, kind);

  const check = (apply: boolean) => {
    if (file) run.mutate({ file, apply }, { onSuccess: setResult });
  };
  const failed = result?.rows.filter((row) => row.outcome === 'ERROR') ?? [];
  const importable = result ? result.counts.create + result.counts.update : 0;

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">{config.title}</h1>
      </Header>
      <Main>
        <Link to="/tenants/$tenantId/persons" params={{ tenantId }} className="text-muted-foreground hover:text-foreground mb-4 inline-block text-sm">
          ← Pekerja
        </Link>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">{config.heading}</h2>
          <p className="text-muted-foreground">{config.intro}</p>
        </div>

        <section className="mb-6 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => template.mutate('xlsx')} disabled={template.isPending}>
            <Download />
            Template Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => template.mutate('csv')} disabled={template.isPending}>
            <Download />
            Template CSV
          </Button>
        </section>

        <section className="mb-6 flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            accept=".xlsx,.csv"
            className="sr-only"
            aria-label="Berkas impor"
            onChange={(event) => {
              setFile(event.target.files?.[0]);
              setResult(undefined);
            }}
          />
          <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
            <FileSpreadsheet />
            {file ? 'Ganti berkas' : 'Pilih berkas'}
          </Button>
          {file && <span className="text-sm">{file.name}</span>}
          <Button size="sm" onClick={() => check(false)} disabled={!file || run.isPending}>
            Periksa
          </Button>
        </section>
        <ErrorBox error={run.error} />

        {result && (
          <section aria-live="polite">
            <h3 className="mb-2 text-lg font-semibold">{result.applied ? 'Hasil impor' : 'Pratinjau (belum disimpan)'}</h3>
            <p className="mb-3 text-sm">
              {result.counts.rows} baris: {result.counts.create} baru, {result.counts.update} diperbarui, {result.counts.unchanged} tidak berubah,{' '}
              <span className={result.counts.error > 0 ? 'text-destructive font-medium' : ''}>{result.counts.error} gagal</span>.
            </p>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {!result.applied && (
                <Button size="sm" onClick={() => check(true)} disabled={importable === 0 || run.isPending}>
                  <Upload />
                  Impor {importable} baris
                </Button>
              )}
              {failed.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => saveBlob(new Blob([failedRowsCsv(result.headers, failed)], { type: 'text/csv;charset=utf-8' }), config.failedFile)}
                >
                  <Download />
                  Unduh {failed.length} baris gagal
                </Button>
              )}
            </div>
            {!result.applied && result.counts.error > 0 && importable > 0 && (
              <p className="text-muted-foreground mb-3 text-sm">Baris yang gagal dilewati; baris lainnya tetap diimpor.</p>
            )}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Baris</TableHead>
                    <TableHead>Nomor induk</TableHead>
                    <TableHead>{config.second.label}</TableHead>
                    <TableHead>Hasil</TableHead>
                    <TableHead>Keterangan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.rows.slice(0, SHOWN).map((row) => (
                    <TableRow key={row.line}>
                      <TableCell>{row.line}</TableCell>
                      <TableCell className="font-mono text-xs">{row.cells['Nomor induk']}</TableCell>
                      <TableCell className="whitespace-normal">{row.cells[config.second.header]}</TableCell>
                      <TableCell>
                        <Badge variant={OUTCOME_VARIANTS[row.outcome]}>{OUTCOME_LABELS[row.outcome]}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-normal text-sm">
                        {row.errors.length > 0
                          ? row.errors.join('; ')
                          : (row.note ??
                            [row.person === 'NEW' && 'pekerja baru', row.person === 'UPDATED' && 'data pekerja diperbarui', row.engagement === 'NEW' && 'penempatan baru', row.engagement === 'UPDATED' && 'penempatan diperbarui']
                              .filter(Boolean)
                              .join(', '))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {result.rows.length > SHOWN && <p className="text-muted-foreground mt-1 text-xs">Menampilkan {SHOWN} dari {result.rows.length} baris; berkas baris gagal memuat semuanya.</p>}
          </section>
        )}
      </Main>
    </>
  );
}
