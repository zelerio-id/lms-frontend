import { Link } from '@tanstack/react-router';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { saveBlob, useDownloadMatrix, useImportMatrix, type MatrixImportResult } from '@/api/imports';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { failedRowsCsv } from './csv';

const OUTCOME_LABELS = { ADD: 'Baru', CHANGE: 'Diubah', UNCHANGED: 'Tidak berubah', ERROR: 'Gagal' } as const;
const OUTCOME_VARIANTS = { ADD: 'default', CHANGE: 'secondary', UNCHANGED: 'outline', ERROR: 'destructive' } as const;
const SHOWN = 200;

/** Export, edit and import the Competency matrix through one template (PRD R6, R13). */
export function MatrixImportPage({ tenantId }: { tenantId: string }) {
  const [file, setFile] = useState<File | undefined>();
  const [removeMissing, setRemoveMissing] = useState(false);
  const [result, setResult] = useState<MatrixImportResult | undefined>();
  const input = useRef<HTMLInputElement>(null);
  const download = useDownloadMatrix(tenantId);
  const run = useImportMatrix(tenantId);

  const check = (apply: boolean, remove = removeMissing) => {
    if (file) run.mutate({ file, apply, removeMissing: remove }, { onSuccess: setResult });
  };
  const failed = result?.rows.filter((row) => row.outcome === 'ERROR') ?? [];
  const changes = result ? result.counts.add + result.counts.change + result.counts.remove : 0;

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Impor matriks kompetensi</h1>
      </Header>
      <Main>
        <Link to="/tenants/$tenantId/competency-matrix" params={{ tenantId }} className="text-muted-foreground hover:text-foreground mb-4 inline-block text-sm">
          ← Matriks kompetensi
        </Link>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Impor matriks kompetensi</h2>
          <p className="text-muted-foreground">
            Unduh matriks yang berlaku, ubah di Excel, lalu impor kembali. Periksa dulu: pratinjau menunjukkan aturan yang ditambah, diubah, dan dinonaktifkan sebelum disimpan. Status kepatuhan pekerja dihitung ulang setelah impor.
          </p>
        </div>

        <section className="mb-6 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => download.mutate({ what: 'export', format: 'xlsx' })} disabled={download.isPending}>
            <Download />
            Unduh matriks (Excel)
          </Button>
          <Button variant="outline" size="sm" onClick={() => download.mutate({ what: 'export', format: 'csv' })} disabled={download.isPending}>
            <Download />
            Unduh matriks (CSV)
          </Button>
          <Button variant="ghost" size="sm" onClick={() => download.mutate({ what: 'template', format: 'xlsx' })} disabled={download.isPending}>
            Template kosong
          </Button>
        </section>

        <section className="mb-4 flex flex-wrap items-center gap-3">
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
        <label className="mb-6 flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={removeMissing}
            onChange={(event) => {
              setRemoveMissing(event.target.checked);
              setResult(undefined);
            }}
          />
          <span>
            Nonaktifkan aturan yang tidak ada di berkas
            <span className="text-muted-foreground block">Biarkan mati kalau berkasnya hanya sebagian matriks. Aturan tidak pernah dihapus, hanya dinonaktifkan.</span>
          </span>
        </label>
        <ErrorBox error={run.error} />

        {result && (
          <section aria-live="polite">
            <h3 className="mb-2 text-lg font-semibold">{result.applied ? 'Hasil impor' : 'Pratinjau (belum disimpan)'}</h3>
            <p className="mb-3 text-sm">
              {result.counts.rows} baris: {result.counts.add} baru, {result.counts.change} diubah, {result.counts.unchanged} tidak berubah,{' '}
              <span className={result.counts.error > 0 ? 'text-destructive font-medium' : ''}>{result.counts.error} gagal</span>
              {result.removeMissing && <>, {result.counts.remove} dinonaktifkan</>}.
            </p>
            {result.removalsHeld && (
              <p className="text-destructive mb-3 text-sm">
                Penonaktifan ditahan karena ada baris yang gagal. Perbaiki dulu, supaya salah ketik tidak mematikan aturan yang seharusnya tetap.
              </p>
            )}
            {result.applied && result.recompute && (
              <p className="text-muted-foreground mb-3 text-sm">
                {result.recompute.jobId
                  ? `Status kepatuhan ${result.recompute.engagements} penempatan dihitung ulang di latar belakang.`
                  : `Status kepatuhan ${result.recompute.engagements} penempatan sudah dihitung ulang.`}
              </p>
            )}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {!result.applied && (
                <Button size="sm" onClick={() => check(true)} disabled={changes === 0 || run.isPending}>
                  <Upload />
                  Impor {changes} perubahan
                </Button>
              )}
              {failed.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => saveBlob(new Blob([failedRowsCsv(result.headers, failed)], { type: 'text/csv;charset=utf-8' }), 'baris-gagal-matriks.csv')}
                >
                  <Download />
                  Unduh {failed.length} baris gagal
                </Button>
              )}
            </div>

            <div className="mb-6 rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Baris</TableHead>
                    <TableHead>Posisi</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Kredensial</TableHead>
                    <TableHead>Hasil</TableHead>
                    <TableHead>Keterangan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.rows.slice(0, SHOWN).map((row) => (
                    <TableRow key={row.line}>
                      <TableCell>{row.line}</TableCell>
                      <TableCell>{row.cells['Posisi']}</TableCell>
                      <TableCell>{row.cells['Site']}</TableCell>
                      <TableCell>{row.cells['Jenis kredensial']}</TableCell>
                      <TableCell>
                        <Badge variant={OUTCOME_VARIANTS[row.outcome]}>{OUTCOME_LABELS[row.outcome]}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-normal text-sm">{row.errors.length > 0 ? row.errors.join('; ') : row.note}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {result.rows.length > SHOWN && <p className="text-muted-foreground mb-4 text-xs">Menampilkan {SHOWN} dari {result.rows.length} baris.</p>}

            {result.removed.length > 0 && (
              <>
                <h3 className="mb-2 text-lg font-semibold">Dinonaktifkan ({result.removed.length})</h3>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Posisi</TableHead>
                        <TableHead>Site</TableHead>
                        <TableHead>Kredensial</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.removed.slice(0, SHOWN).map((line) => (
                        <TableRow key={line.id}>
                          <TableCell>{line.position.name}</TableCell>
                          <TableCell>{line.site.name}</TableCell>
                          <TableCell>{line.credentialType.name}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </section>
        )}
      </Main>
    </>
  );
}
