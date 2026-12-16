import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTenants } from '@/api/tenants';
import { DetailCell } from '@/components/detail-button';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CreateTenantDialog } from './components/create-tenant-dialog';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

const dateFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium' });

/** Platform admin: every client of the platform. */
export function Tenants() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const tenants = useTenants(page);
  const meta = tenants.data?.meta;
  const rows = tenants.data?.data ?? [];

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.tenants')}</h1>
      </Header>
      <Main>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-muted-foreground">{t('tenants.description')}</p>
          </div>
          <CreateTenantDialog />
        </div>
        <ErrorBox error={tenants.error} />
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('common.fields.name')}</TableHead>
                <TableHead>{t('tenants.columns.slug')}</TableHead>
                <TableHead>{t('common.fields.status')}</TableHead>
                <TableHead>{t('tenants.columns.created')}</TableHead>
                <TableHead><span className="sr-only">{t('common.actions.viewDetail')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.isPending &&
                Array.from({ length: 3 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!tenants.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground h-24 text-center">
                    {t('tenants.none')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableCell className="font-medium">
                    <Link
                      to="/tenants/$tenantId"
                      params={{ tenantId: tenant.id }}
                      className="hover:underline focus-visible:underline"
                    >
                      {tenant.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-sm">{tenant.slug}</TableCell>
                  <TableCell>
                    <Badge variant={tenant.active ? 'secondary' : 'outline'}>
                      {tenant.active ? t('common.status.active') : t('common.status.inactive')}
                    </Badge>
                  </TableCell>
                  <TableCell>{dateFormat.format(new Date(tenant.createdAt))}</TableCell>
                  <DetailCell tenantId={tenant.id} name={tenant.name} />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
      </Main>
    </>
  );
}
