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
import { TenantBackLink } from '@/components/tenant-back-link';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Deadline } from '@/components/data-parts';
import { cn } from '@/lib/utils';
import { canDecideDispensations, canRequestDispensations, canViewTenant } from '@/lib/access';
import { formatDay, todayInJakarta } from '@/lib/credentials';
import { dispensationDays, DISPENSATION_STATUSES, DISPENSATION_STATUS_LABELS, dispensationStatusLabel, withdrawLabel, type DispensationStatus } from '@/lib/dispensations';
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
        <TenantBackLink tenantId={tenantId} />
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
        {list.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          !list.error && <p className="text-muted-foreground border-2 p-4">{status === undefined ? t('dispensations.none') : status === 'PENDING' ? t('dispensations.nonePending') : t('dispensations.noneWithStatus', { status: DISPENSATION_STATUS_LABELS[status] })}</p>
        ) : (
          <ul className="grid gap-4 xl:grid-cols-2">
            {rows.map((row) => {
              const withdraw = withdrawLabel(row.status, { canDecide, canRequest, isAdmin, isOwn: row.requestedBy.id === user?.id });
              const total = dispensationDays(row.startDate, row.endDate);
              const elapsed = Math.min(total, Math.max(0, dispensationDays(row.startDate, todayInJakarta())));
              const waiting = row.status === 'PENDING';
              return (
                <li key={row.id} className={cn('bg-card flex flex-col border-2 border-t-[6px]', row.inForce ? 'border-t-orange-400' : waiting ? 'border-t-primary' : 'border-t-border')}>
                  <div className="flex flex-wrap items-start justify-between gap-2 p-4">
                    <div className="min-w-0">
                      <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: row.person.id }} className="text-lg font-semibold break-words hover:underline">
                        {row.person.name}
                      </Link>
                      <p className="text-muted-foreground font-mono text-sm break-all">{row.person.workerId}</p>
                    </div>
                    <Badge variant={waiting ? 'secondary' : 'outline'}>{dispensationStatusLabel(row.status, row.inForce)}</Badge>
                  </div>
                  <div className="grid gap-4 px-4 pb-4">
                    <div>
                      <p className="font-medium">{row.requirement.credentialType.name}</p>
                      <p className="text-muted-foreground text-sm">{row.requirement.position.name} · {row.site.name}</p>
                    </div>
                    <div>
                      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                        {row.inForce ? <Deadline date={row.endDate} /> : <span className="font-medium">{t('dispensations.days', { count: total })}</span>}
                        <span className="text-muted-foreground">{formatDay(row.startDate)} – {formatDay(row.endDate)}</span>
                      </div>
                      {row.inForce && (
                        <div className="bg-muted h-3" aria-hidden>
                          <div className="h-full bg-orange-400" style={{ width: `${(elapsed / total) * 100}%` }} />
                        </div>
                      )}
                    </div>
                    <div className="bg-muted border-l-4 border-l-border p-3">
                      <p className="break-words">{row.reason}</p>
                      <p className="text-muted-foreground mt-1 text-sm">{t('dispensations.requestedBy', { name: row.requestedBy.name })}</p>
                      {row.decisionReason && <p className="mt-2 text-sm">{t('dispensations.rejected', { reason: row.decisionReason })}</p>}
                      {row.withdrawnReason && <p className="mt-2 text-sm">{t('dispensations.revoked', { reason: row.withdrawnReason })}</p>}
                    </div>
                  </div>
                  {((canDecide && waiting) || withdraw) && (
                    <div className="mt-auto flex flex-wrap justify-end gap-2 border-t-2 p-3">
                      {withdraw && (
                        <Button size="sm" variant="ghost" className={cn(canDecide && waiting && 'mr-auto')} aria-label={t('dispensations.withdrawFor', { action: t(`dispensations.withdraw.${withdraw}`), name: row.person.name })} onClick={() => setDeciding({ kind: 'withdraw', row })}>
                          {t(`dispensations.withdraw.${withdraw}`)}
                        </Button>
                      )}
                      {canDecide && waiting && (
                        <>
                          <Button size="sm" variant="outline" aria-label={t('dispensations.rejectFor', { name: row.person.name })} onClick={() => setDeciding({ kind: 'reject', row })}>
                            <X />
                            {t('dispensations.reject')}
                          </Button>
                          <Button size="sm" disabled={approve.isPending} aria-label={t('dispensations.approveFor', { name: row.person.name })} onClick={() => approve.mutate(row.id, { onSuccess: () => toast.success(t('dispensations.approved')) })}>
                            <Check />
                            {t('dispensations.approve')}
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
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
