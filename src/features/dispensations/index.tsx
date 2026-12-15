import { Link } from '@tanstack/react-router';
import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  useApproveDispensation,
  useDispensationList,
  useDispensationSettings,
  useUpdateDispensationSettings,
  type Dispensation,
} from '@/api/dispensations';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canDecideDispensations, canRequestDispensations, canViewTenant } from '@/lib/access';
import { formatDay } from '@/lib/credentials';
import { DISPENSATION_STATUSES, DISPENSATION_STATUS_LABELS, dispensationStatusLabel, withdrawLabel, type DispensationStatus } from '@/lib/dispensations';
import { useSession } from '@/lib/use-session';
import { DispensationDecisionDialog, type DecisionKind } from './components/decision-dialog';
import { useTranslation } from 'react-i18next';

/** Dispensations: the approvers' queue, and the history for everyone who may read them. */
export function DispensationList({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const canDecide = canDecideDispensations(user, tenantId);
  const canRequest = canRequestDispensations(user, tenantId);
  const isAdmin = canViewTenant(user, tenantId);
  const [status, setStatus] = useState<DispensationStatus | undefined>(canDecide ? 'PENDING' : undefined);
  const [page, setPage] = useState(1);
  const list = useDispensationList(tenantId, { status, page });
  const approve = useApproveDispensation(tenantId);
  const [deciding, setDeciding] = useState<{ kind: DecisionKind; row: Dispensation } | null>(null);
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const pick = (value: DispensationStatus | undefined) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.dispensations')}</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t('dispensations.description')}
          </p>
        </div>
        <ErrorBox error={list.error ?? approve.error} />
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t('dispensations.filterLabel')}>
          <Button size="sm" variant={status === undefined ? 'default' : 'outline'} aria-pressed={status === undefined} onClick={() => pick(undefined)}>
            {t('common.actions.all')}
          </Button>
          {DISPENSATION_STATUSES.map((value) => (
            <Button key={value} size="sm" variant={status === value ? 'default' : 'outline'} aria-pressed={status === value} onClick={() => pick(value)}>
              {DISPENSATION_STATUS_LABELS[value]}
            </Button>
          ))}
        </div>
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('common.fields.worker')}</TableHead>
                <TableHead>{t('dispensations.columns.rule')}</TableHead>
                <TableHead>{t('common.fields.period')}</TableHead>
                <TableHead>{t('dispensations.columns.reason')}</TableHead>
                <TableHead>{t('common.fields.status')}</TableHead>
                <TableHead className="text-right">{t('dispensations.columns.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isPending && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!list.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                    {t('dispensations.none')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => {
                const withdraw = withdrawLabel(row.status, { canDecide, canRequest, isAdmin });
                return (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-40 break-words whitespace-normal">
                      <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: row.person.id }} className="font-medium hover:underline">
                        {row.person.name}
                      </Link>
                      <div className="text-muted-foreground font-mono text-sm break-all">{row.person.workerId}</div>
                    </TableCell>
                    <TableCell className="max-w-44 break-words whitespace-normal">
                      {row.requirement.credentialType.name}
                      <div className="text-muted-foreground text-sm">
                        {row.requirement.position.name} · {row.site.name}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDay(row.startDate)} – {formatDay(row.endDate)}
                    </TableCell>
                    <TableCell className="max-w-56 break-words whitespace-normal">
                      {row.reason}
                      <div className="text-muted-foreground text-sm">{t('dispensations.requestedBy', { name: row.requestedBy.name })}</div>
                      {row.decisionReason && <div className="text-muted-foreground text-sm">{t('dispensations.rejected', { reason: row.decisionReason })}</div>}
                      {row.withdrawnReason && <div className="text-muted-foreground text-sm">{t('dispensations.revoked', { reason: row.withdrawnReason })}</div>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={row.inForce ? 'outline' : row.status === 'PENDING' ? 'secondary' : 'outline'}>
                        {dispensationStatusLabel(row.status, row.inForce)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-36 flex-wrap justify-end gap-1">
                        {canDecide && row.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              disabled={approve.isPending}
                              aria-label={t('dispensations.approveFor', { name: row.person.name })}
                              onClick={() => approve.mutate(row.id, { onSuccess: () => toast.success(t('dispensations.approved')) })}
                            >
                              <Check />
                              {t('dispensations.approve')}
                            </Button>
                            <Button size="sm" variant="outline" aria-label={t('dispensations.rejectFor', { name: row.person.name })} onClick={() => setDeciding({ kind: 'reject', row })}>
                              <X />
                              {t('dispensations.reject')}
                            </Button>
                          </>
                        )}
                        {withdraw && (
                          <Button size="sm" variant="ghost" aria-label={t('dispensations.withdrawFor', { action: t(`dispensations.withdraw.${withdraw}`), name: row.person.name })} onClick={() => setDeciding({ kind: 'withdraw', row })}>
                            {t(`dispensations.withdraw.${withdraw}`)}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
        {isAdmin && <MaxDaysSetting tenantId={tenantId} />}
        <DispensationDecisionDialog tenantId={tenantId} kind={deciding?.kind ?? 'reject'} dispensation={deciding?.row ?? null} onClose={() => setDeciding(null)} />
      </Main>
    </>
  );
}

/** The longest a Dispensation may last in this Tenant. */
function MaxDaysSetting({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const settings = useDispensationSettings(tenantId);
  const update = useUpdateDispensationSettings(tenantId);
  const [value, setValue] = useState('');
  useEffect(() => {
    if (settings.data) setValue(String(settings.data.maxDays));
  }, [settings.data]);
  const days = Number(value);
  const valid = Number.isInteger(days) && days >= 1 && days <= 365;
  return (
    <section className="mt-8 max-w-sm">
      <h3 className="mb-2 text-sm font-semibold">{t('dispensations.maxDays.heading')}</h3>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) update.mutate(days, { onSuccess: () => toast.success(t('dispensations.maxDays.saved')) });
        }}
      >
        <div className="grid gap-1">
          <label htmlFor="max-days" className="text-muted-foreground text-sm">
            {t('dispensations.maxDays.days')}
          </label>
          <Input id="max-days" type="number" min={1} max={365} value={value} onChange={(event) => setValue(event.target.value)} className="w-28" />
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={!valid || update.isPending || days === settings.data?.maxDays}>
          {t('common.actions.save')}
        </Button>
      </form>
      <ErrorBox error={settings.error ?? update.error} />
    </section>
  );
}
