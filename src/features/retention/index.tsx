import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { RETENTION_PAGE_SIZE, useRetention, useRetentionSettings, useUpdateRetentionSettings } from '@/api/privacy';
import { DetailCell } from '@/components/detail-button';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

/** Workers past their retention period: flagged for the admin to review, never deleted by the system. */
export function Retention({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const list = useRetention(tenantId, page);
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;
  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.retention')}</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          {t('retention.description')}
        </p>
        <RetentionSetting tenantId={tenantId} />
        <ErrorBox error={list.error} />
        <div className="mt-6 overflow-x-auto border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('common.fields.workerId')}</TableHead>
                <TableHead>{t('common.fields.name')}</TableHead>
                <TableHead>{t('common.fields.organisation')}</TableHead>
                <TableHead>{t('retention.columns.since')}</TableHead>
                <TableHead>{t('retention.columns.past')}</TableHead>
                <TableHead><span className="sr-only">{t('common.actions.viewDetail')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isLoading ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground text-center">
                    {t('retention.none')}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.personId}>
                    <TableCell className="font-mono text-sm">{row.workerId}</TableCell>
                    <TableCell>
                      <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: row.personId }} className="hover:underline">
                        {row.name}
                      </Link>
                    </TableCell>
                    <TableCell>{row.organisation}</TableCell>
                    <TableCell>
                      {row.since}
                      <span className="text-muted-foreground block text-sm">{row.hasEngagements ? t('retention.ended') : t('retention.unplaced')}</span>
                    </TableCell>
                    <TableCell>{row.pastSince}</TableCell>
                    <DetailCell tenantId={tenantId} personId={row.personId} name={row.name} />
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {meta && meta.totalPages > 1 && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
        {meta && <p className="text-muted-foreground mt-2 text-sm">{t('retention.flagged', { total: meta.total, size: RETENTION_PAGE_SIZE })}</p>}
      </Main>
    </>
  );
}

/** Years kept after a placement ends; changing it changes who is flagged. */
function RetentionSetting({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const settings = useRetentionSettings(tenantId);
  const update = useUpdateRetentionSettings(tenantId);
  const [value, setValue] = useState('');
  useEffect(() => {
    if (settings.data) setValue(String(settings.data.years));
  }, [settings.data]);
  const years = Number(value);
  const valid = Number.isInteger(years) && years >= 1 && years <= 50;
  return (
    <section className="max-w-sm">
      <h3 className="mb-2 text-sm font-semibold">{t('retention.setting')}</h3>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) update.mutate(years, { onSuccess: () => toast.success(t('retention.saved')) });
        }}
      >
        <div className="grid gap-1">
          <label htmlFor="retention-years" className="text-muted-foreground text-sm">
            {t('retention.years')}
          </label>
          <Input id="retention-years" type="number" min={1} max={50} value={value} onChange={(event) => setValue(event.target.value)} className="w-28" />
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={!valid || update.isPending || years === settings.data?.years}>
          {t('common.actions.save')}
        </Button>
      </form>
      <ErrorBox error={settings.error ?? update.error} />
    </section>
  );
}
