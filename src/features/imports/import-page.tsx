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
import { useTranslation } from 'react-i18next';

const OUTCOME_VARIANTS: Record<ImportOutcome, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  CREATE: 'default',
  UPDATE: 'secondary',
  UNCHANGED: 'outline',
  ERROR: 'destructive',
};
const SHOWN = 200;

/** The two columns of the file shown for each row, by the template's own (Indonesian) header. */
const SHOWN_HEADERS: Record<ImportKind, [string, string]> = {
  persons: ['Nomor induk', 'Nama'],
  credentials: ['Nomor induk', 'Jenis kredensial'],
  competencies: ['Kode', 'Nama'],
  'course-competencies': ['Kode kompetensi', 'Kursus'],
  'training-history': ['ID pekerja', 'Nama training'],
};
/** Where "back" leads: the list the imported rows end up in. */
const LISTS = {
  persons: { to: '/tenants/$tenantId/persons', label: 'nav.pages.persons' },
  credentials: { to: '/tenants/$tenantId/persons', label: 'nav.pages.persons' },
  competencies: { to: '/tenants/$tenantId/competencies', label: 'nav.pages.competencies' },
  'course-competencies': { to: '/tenants/$tenantId/courses', label: 'nav.pages.courses' },
  'training-history': { to: '/tenants/$tenantId/persons', label: 'nav.pages.persons' },
} as const;

/** A spreadsheet import (workers, credentials or competencies): check first, then import. */
export function ImportPage({ tenantId, kind }: { tenantId: string; kind: ImportKind }) {
  const { t } = useTranslation();
  const [firstHeader, secondHeader] = SHOWN_HEADERS[kind];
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
        <h1 className="text-xl font-semibold">{t(`imports.${kind}.title`)}</h1>
      </Header>
      <Main>
        <Link to={LISTS[kind].to} params={{ tenantId }} className="text-muted-foreground hover:text-foreground mb-4 inline-block text-sm">
          ← {t(LISTS[kind].label)}
        </Link>
        <p className="text-muted-foreground mb-6">{t(`imports.${kind}.intro`)}</p>

        <section className="mb-6 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => template.mutate('xlsx')} disabled={template.isPending}>
            <Download />
            {t('imports.template.excel')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => template.mutate('csv')} disabled={template.isPending}>
            <Download />
            {t('imports.template.csv')}
          </Button>
        </section>

        <section className="mb-6 flex flex-wrap items-center gap-3">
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
        <ErrorBox error={run.error} />

        {result && (
          <section aria-live="polite">
            <h3 className="mb-2 text-lg font-semibold">{result.applied ? t('imports.applied') : t('imports.preview')}</h3>
            <p className="mb-3 text-sm">
              {t('imports.summary', { count: result.counts.rows, create: result.counts.create, update: result.counts.update, unchanged: result.counts.unchanged })}{' '}
              <span className={result.counts.error > 0 ? 'text-destructive font-medium' : ''}>{t('imports.failedN', { n: result.counts.error })}</span>.
            </p>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {!result.applied && (
                <Button size="sm" onClick={() => check(true)} disabled={importable === 0 || run.isPending}>
                  <Upload />
                  {t('imports.importRows', { count: importable })}
                </Button>
              )}
              {failed.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => saveBlob(new Blob([failedRowsCsv(result.headers, failed)], { type: 'text/csv;charset=utf-8' }), t(`imports.${kind}.failedFile`))}
                >
                  <Download />
                  {t('imports.downloadFailed', { count: failed.length })}
                </Button>
              )}
            </div>
            {!result.applied && result.counts.error > 0 && importable > 0 && (
              <p className="text-muted-foreground mb-3 text-sm">{t('imports.skipped')}</p>
            )}
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">{t('imports.columns.line')}</TableHead>
                    <TableHead>{t(`imports.${kind}.firstLabel`)}</TableHead>
                    <TableHead>{t(`imports.${kind}.secondLabel`)}</TableHead>
                    <TableHead>{t('imports.columns.result')}</TableHead>
                    <TableHead>{t('imports.columns.note')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.rows.slice(0, SHOWN).map((row) => (
                    <TableRow key={`${row.cells.Tab ?? ''}:${row.line}`}>
                      <TableCell>
                        {row.line}
                        {row.cells.Tab && <span className="text-muted-foreground block text-sm">{row.cells.Tab}</span>}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{row.cells[firstHeader]}</TableCell>
                      <TableCell className="whitespace-normal">{row.cells[secondHeader]}</TableCell>
                      <TableCell>
                        <Badge variant={OUTCOME_VARIANTS[row.outcome]}>{t(`imports.outcome.${row.outcome}`)}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-normal text-sm">
                        {row.errors.length > 0
                          ? row.errors.join('; ')
                          : (row.note ??
                            [row.person === 'NEW' && t('imports.notes.newPerson'), row.person === 'UPDATED' && t('imports.notes.updatedPerson'), row.engagement === 'NEW' && t('imports.notes.newEngagement'), row.engagement === 'UPDATED' && t('imports.notes.updatedEngagement')]
                              .filter(Boolean)
                              .join(', '))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {result.rows.length > SHOWN && <p className="text-muted-foreground mt-1 text-sm">{t('imports.shown', { shown: SHOWN, total: result.rows.length })}</p>}
          </section>
        )}
      </Main>
    </>
  );
}
