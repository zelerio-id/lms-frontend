import { Link } from '@tanstack/react-router';
import { ArrowLeft, FileText, Stamp } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useOpenAttachment } from '@/api/attachments';
import { useCredentialList, useEndorseCredential } from '@/api/credentials';
import { DetailButton } from '@/components/detail-button';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { TenantBackLink } from '@/components/tenant-back-link';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';
import { useTranslation } from 'react-i18next';

/** The approver's queue: Credentials already checked (where the type needs it) and waiting for a sign-off. */
export function CredentialEndorsement({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const queue = useCredentialList(tenantId, { awaiting: 'ENDORSEMENT', page });
  const endorse = useEndorseCredential(tenantId);
  const open = useOpenAttachment(tenantId);
  const rows = queue.data?.data ?? [];
  const meta = queue.data?.meta;

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.endorsement')}</h1>
      </Header>
      <Main>
        <TenantBackLink tenantId={tenantId} />
        <Link
          to="/tenants/$tenantId/persons"
          params={{ tenantId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t('credentials.queue.backPersons')}
        </Link>
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t('credentials.queue.endorseDescription')}
            {meta ? ` ${t('credentials.queue.waiting', { count: meta.total })}` : ''}
          </p>
        </div>
        <ErrorBox error={queue.error ?? endorse.error ?? open.error} />
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('credentials.queue.columns.worker')}</TableHead>
                <TableHead>{t('credentials.queue.columns.credential')}</TableHead>
                <TableHead>{t('credentials.queue.columns.expires')}</TableHead>
                <TableHead>{t('credentials.queue.columns.verifiedBy')}</TableHead>
                <TableHead className="text-right">{t('credentials.queue.columns.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.isPending && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!queue.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground h-20 text-center">
                    {t('credentials.queue.noneEndorse')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-40 break-words whitespace-normal">
                    <Link
                      to="/tenants/$tenantId/persons/$personId"
                      params={{ tenantId, personId: row.person.id }}
                      className="font-medium hover:underline"
                    >
                      {row.person.name}
                    </Link>
                    <div className="text-muted-foreground font-mono text-sm break-all">{row.person.workerId}</div>
                  </TableCell>
                  <TableCell className="max-w-40 break-words whitespace-normal">
                    {row.credentialType.name}
                    <div className="text-muted-foreground text-sm break-all">{row.number ?? t('credentials.noNumber')}</div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.expiryDate ? formatDay(row.expiryDate) : t('credentials.duration.never')}
                  </TableCell>
                  <TableCell className="max-w-32 break-words whitespace-normal">{row.verifiedBy?.name ?? '–'}</TableCell>
                  <TableCell>
                    <div className="flex min-w-36 flex-wrap justify-end gap-1">
                      <DetailButton tenantId={tenantId} personId={row.person.id} name={row.person.name} />
                      {row.attachment && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t('credentials.queue.openScan', { name: row.person.name })}
                          disabled={open.isPending}
                          onClick={() => open.mutate(row.attachment!.id)}
                        >
                          <FileText />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        disabled={endorse.isPending}
                        aria-label={t('credentials.queue.endorseFor', { credential: row.credentialType.name, name: row.person.name })}
                        onClick={() => endorse.mutate(row.id, { onSuccess: () => toast.success(t('credentials.queue.endorsed')) })}
                      >
                        <Stamp />
                        {t('credentials.queue.endorse')}
                      </Button>
                    </div>
                  </TableCell>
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
