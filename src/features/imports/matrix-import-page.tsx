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
import { useTranslation } from 'react-i18next';

const OUTCOME_VARIANTS = { ADD: 'default', CHANGE: 'secondary', UNCHANGED: 'outline', ERROR: 'destructive' } as const;
const SHOWN = 200;

/** Export, edit and import the Competency matrix through one template (PRD R6, R13). */
export function MatrixImportPage({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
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
        <h1 className="text-xl font-semibold">{t('imports.matrix.title')}</h1>
      </Header>
      <Main>
        <Link to="/tenants/$tenantId/competency-matrix" params={{ tenantId }} className="text-muted-foreground hover:text-foreground mb-4 inline-block text-sm">
          ← {t('nav.pages.matrix')}
        </Link>
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t('imports.matrix.intro')}
          </p>
        </div>

        <section className="mb-6 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => download.mutate({ what: 'export', format: 'xlsx' })} disabled={download.isPending}>
            <Download />
            {t('imports.matrix.downloadExcel')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => download.mutate({ what: 'export', format: 'csv' })} disabled={download.isPending}>
            <Download />
            {t('imports.matrix.downloadCsv')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => download.mutate({ what: 'template', format: 'xlsx' })} disabled={download.isPending}>
            {t('imports.matrix.emptyTemplate')}
          </Button>
        </section>

        <section className="mb-4 flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            accept=".xlsx,.csv"
            className="sr-only"
            aria-label={t('imports.file.label')}
            onChange={(event) => {
              setFile(event.target.files?.[0]);
              setResult(undefined);
            }}
          />
          <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
            <FileSpreadsheet />
            {file ? t('imports.file.change') : t('imports.file.choose')}
          </Button>
          {file && <span className="text-sm">{file.name}</span>}
          <Button size="sm" onClick={() => check(false)} disabled={!file || run.isPending}>
            {t('imports.check')}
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
            {t('imports.matrix.removeMissing')}
            <span className="text-muted-foreground block">{t('imports.matrix.removeHint')}</span>
          </span>
        </label>
        <ErrorBox error={run.error} />

        {result && (
          <section aria-live="polite">
            <h3 className="mb-2 text-lg font-semibold">{result.applied ? t('imports.applied') : t('imports.preview')}</h3>
            <p className="mb-3 text-sm">
              {t('imports.matrix.summary', { count: result.counts.rows, add: result.counts.add, change: result.counts.change, unchanged: result.counts.unchanged })}{' '}
              <span className={result.counts.error > 0 ? 'text-destructive font-medium' : ''}>{t('imports.failedN', { n: result.counts.error })}</span>
              {result.removeMissing && t('imports.matrix.deactivated', { count: result.counts.remove })}.
            </p>
            {result.removalsHeld && (
              <p className="text-destructive mb-3 text-sm">
                {t('imports.matrix.held')}
              </p>
            )}
            {result.applied && result.recompute && (
              <p className="text-muted-foreground mb-3 text-sm">
                {result.recompute.jobId
                  ? t('imports.matrix.recomputeJob', { count: result.recompute.engagements })
                  : t('imports.matrix.recomputeDone', { count: result.recompute.engagements })}
              </p>
            )}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {!result.applied && (
                <Button size="sm" onClick={() => check(true)} disabled={changes === 0 || run.isPending}>
                  <Upload />
                  {t('imports.matrix.importChanges', { count: changes })}
                </Button>
              )}
              {failed.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => saveBlob(new Blob([failedRowsCsv(result.headers, failed)], { type: 'text/csv;charset=utf-8' }), t('imports.matrix.failedFile'))}
                >
                  <Download />
                  {t('imports.downloadFailed', { count: failed.length })}
                </Button>
              )}
            </div>

            <div className="mb-6 border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">{t('imports.columns.line')}</TableHead>
                    <TableHead>{t('common.fields.position')}</TableHead>
                    <TableHead>{t('common.fields.site')}</TableHead>
                    <TableHead>{t('common.fields.credential')}</TableHead>
                    <TableHead>{t('imports.columns.result')}</TableHead>
                    <TableHead>{t('imports.columns.note')}</TableHead>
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
                        <Badge variant={OUTCOME_VARIANTS[row.outcome]}>{t(`imports.matrixOutcome.${row.outcome}`)}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-normal text-sm">{row.errors.length > 0 ? row.errors.join('; ') : row.note}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {result.rows.length > SHOWN && <p className="text-muted-foreground mb-4 text-sm">{t('imports.matrix.shown', { shown: SHOWN, total: result.rows.length })}</p>}

            {result.removed.length > 0 && (
              <>
                <h3 className="mb-2 text-lg font-semibold">{t('imports.matrix.removed', { count: result.removed.length })}</h3>
                <div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('common.fields.position')}</TableHead>
                        <TableHead>{t('common.fields.site')}</TableHead>
                        <TableHead>{t('common.fields.credential')}</TableHead>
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
