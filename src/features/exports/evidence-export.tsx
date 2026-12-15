import { Download, FileText } from 'lucide-react';
import { useState } from 'react';
import { useExportOptions, useExportPersonPdf, useExportWorkbook, type ExportFilters } from '@/api/exports';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

const dateText = (iso: string) => new Date(iso).toLocaleDateString(intlLocale, { day: 'numeric', month: 'long', year: 'numeric' });

/** The evidence package for an audit (PRD R12): one workbook, and the competency history of a worker as a PDF. */
export function EvidenceExport({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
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
      <ChoiceSelect
        value={filters[key] ?? ''}
        onChange={set(key)}
        emptyLabel={t('common.actions.all')}
        options={(items ?? []).map((item) => ({ value: item.id, label: item.name }))}
      />
    </label>
  );

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.evidence')}</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t('evidence.description')}
          </p>
        </div>
        {options.data?.access && (
          <p className="bg-muted mb-4 p-3 text-sm">
            {t('evidence.access', { from: dateText(options.data.access.from), until: dateText(options.data.access.until) })}
          </p>
        )}
        <ErrorBox error={options.error} />

        <section className="mb-8">
          <h3 className="mb-3 text-lg font-semibold">{t('evidence.excel')}</h3>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {picker('siteId', t('common.fields.site'), options.data?.sites)}
            {picker('organisationId', t('evidence.contractor'), options.data?.organisations)}
            {picker('credentialTypeId', t('evidence.credentialType'), options.data?.credentialTypes)}
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{t('evidence.workerNumber')}</span>
              <Input value={filters.workerId ?? ''} onChange={(event) => set('workerId')(event.target.value)} placeholder={t('evidence.allWorkers')} />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{t('evidence.from')}</span>
              <Input type="date" value={filters.from ?? ''} onChange={(event) => set('from')(event.target.value)} />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{t('evidence.to')}</span>
              <Input type="date" value={filters.to ?? ''} onChange={(event) => set('to')(event.target.value)} />
            </label>
          </div>
          {invalidPeriod && <p className="text-destructive mb-3 text-sm">{t('evidence.invalidPeriod')}</p>}
          <ErrorBox error={workbook.error} />
          <Button onClick={() => workbook.mutate(filters)} disabled={workbook.isPending || invalidPeriod}>
            <Download />
            {t('evidence.downloadExcel')}
          </Button>
          {counts && (
            <p className="text-muted-foreground mt-3 text-sm" aria-live="polite">
              {t('evidence.downloaded', { list: Object.entries(counts).map(([sheet, n]) => t('evidence.rowsOf', { count: n, sheet: sheet.toLowerCase() })).join(', ') })}
            </p>
          )}
        </section>

        <section>
          <h3 className="mb-1 text-lg font-semibold">{t('evidence.pdfTitle')}</h3>
          <p className="text-muted-foreground mb-3 text-sm">{t('evidence.pdfHint')}</p>
          <div className="flex max-w-md items-end gap-2">
            <label className="block flex-1 text-sm">
              <span className="mb-1 block font-medium">{t('evidence.memberNumber')}</span>
              <Input value={workerId} onChange={(event) => setWorkerId(event.target.value)} placeholder={t('evidence.example')} />
            </label>
            <Button variant="outline" disabled={!workerId.trim() || pdf.isPending || invalidPeriod} onClick={() => pdf.mutate({ workerId: workerId.trim(), from: filters.from, to: filters.to })}>
              <FileText />
              {t('evidence.downloadPdf')}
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
