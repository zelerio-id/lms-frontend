import { isPlatformAdmin } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Check, FileText, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useOpenAttachment } from '@/api/attachments';
import { useCredentialList, useVerifyCredential, type Credential } from '@/api/credentials';
import { DetailButton } from '@/components/detail-button';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';
import { ReasonDialog } from './components/reason-dialog';
import { useTranslation } from 'react-i18next';

/** The tenant admin's queue: Credentials entered by contractors, waiting to be checked against their scan. */
export function CredentialVerification({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const [page, setPage] = useState(1);
  const queue = useCredentialList(tenantId, { awaiting: 'VERIFICATION', page });
  const verify = useVerifyCredential(tenantId);
  const open = useOpenAttachment(tenantId);
  const [rejecting, setRejecting] = useState<Credential | null>(null);
  const rows = queue.data?.data ?? [];
  const meta = queue.data?.meta;

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.verification')}</h1>
      </Header>
      <Main>
        {isPlatformAdmin(user) && (
          <Link
            to="/tenants/$tenantId"
            params={{ tenantId }}
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t('credentials.queue.backOverview')}
          </Link>
        )}
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t('credentials.queue.verifyDescription')}
            {meta ? ` ${t('credentials.queue.waiting', { count: meta.total })}` : ''}
          </p>
        </div>
        <ErrorBox error={queue.error ?? verify.error ?? open.error} />
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('credentials.queue.columns.worker')}</TableHead>
                <TableHead>{t('credentials.queue.columns.credential')}</TableHead>
                <TableHead className="hidden xl:table-cell">{t('credentials.queue.columns.issued')}</TableHead>
                <TableHead>{t('credentials.queue.columns.expires')}</TableHead>
                <TableHead className="hidden xl:table-cell">{t('credentials.queue.columns.enteredBy')}</TableHead>
                <TableHead className="text-right">{t('credentials.queue.columns.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.isPending && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!queue.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                    {t('credentials.queue.noneVerify')}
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
                  <TableCell className="hidden whitespace-nowrap xl:table-cell">{formatDay(row.issueDate)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.expiryDate ? formatDay(row.expiryDate) : t('credentials.duration.never')}
                    {row.expiryOverridden && <div className="text-muted-foreground text-sm">{t('credentials.section.perDocument')}</div>}
                  </TableCell>
                  <TableCell className="hidden max-w-32 break-words whitespace-normal xl:table-cell">{row.enteredBy?.name ?? t('credentials.queue.systemCourse')}</TableCell>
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
                        disabled={verify.isPending}
                        aria-label={t('credentials.queue.approveFor', { credential: row.credentialType.name, name: row.person.name })}
                        onClick={() =>
                          verify.mutate(row.id, { onSuccess: () => toast.success(t('credentials.queue.approved')) })
                        }
                      >
                        <Check />
                        {t('credentials.queue.approve')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={t('credentials.queue.rejectFor', { credential: row.credentialType.name, name: row.person.name })}
                        onClick={() => setRejecting(row)}
                      >
                        <X />
                        {t('credentials.queue.reject')}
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
      <ReasonDialog tenantId={tenantId} kind="reject" credential={rejecting} onClose={() => setRejecting(null)} />
    </>
  );
}
