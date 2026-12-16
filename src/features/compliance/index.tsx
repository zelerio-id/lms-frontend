import { Link } from '@tanstack/react-router';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useComplianceJobs, useExpiryRuns, useComplianceList, useComplianceSummary, useRecomputeCompliance } from '@/api/compliance';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { TenantBackLink } from '@/components/tenant-back-link';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { StateBar, StateHeadline } from '@/components/state-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { canViewTenant } from '@/lib/access';
import { formatDay } from '@/lib/credentials';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_ICONS, COMPLIANCE_STATE_LABELS, COMPLIANCE_STATES, reasonText, type ComplianceState, type ReasonKind } from '@/lib/compliance';
import { useSession } from '@/lib/use-session';
import { StatusBadge } from './components/status-badge';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

/** Which state's colour and icon a reason is drawn in. */
const REASON_STATE: Record<ReasonKind, ComplianceState> = {
  MISSING: 'NON_COMPLIANT',
  PENDING: 'NON_COMPLIANT',
  SUSPENDED: 'NON_COMPLIANT',
  EXPIRED: 'NON_COMPLIANT',
  DISPENSED: 'DISPENSED',
  EXPIRING: 'EXPIRING',
};

const TIME_ZONE_LABELS: Record<string, string> = { 'Asia/Jakarta': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' };
const timeFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** Compliance status of every current placement, worst first, with the jobs that keep it up to date. */
export function ComplianceList({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const isAdmin = canViewTenant(user, tenantId);
  const [state, setState] = useState<ComplianceState | undefined>();
  const [page, setPage] = useState(1);
  const list = useComplianceList(tenantId, { state, page });
  const summary = useComplianceSummary(tenantId);
  const jobs = useComplianceJobs(tenantId, isAdmin);
  const recompute = useRecomputeCompliance(tenantId);
  const expiryRuns = useExpiryRuns(tenantId, isAdmin);
  const summaryTotal = summary.data ? COMPLIANCE_STATES.reduce((sum, value) => sum + (summary.data?.[value] ?? 0), 0) : 0;
  const rows = list.data?.data ?? [];
  const running = jobs.data?.some((job) => job.status === 'QUEUED' || job.status === 'RUNNING') ?? false;
  const queryClient = useQueryClient();
  // A job that finishes changes the statuses behind the list.
  useEffect(() => {
    if (!running) void queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId, 'compliance', 'list'] });
    if (!running) void queryClient.invalidateQueries({ queryKey: ['tenants', 'detail', tenantId, 'compliance', 'summary'] });
  }, [running, tenantId, queryClient]);

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.compliance')}</h1>
      </Header>
      <Main>
        <TenantBackLink tenantId={tenantId} />
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-muted-foreground">{t('status.description')}</p>
          </div>
          {isAdmin && (
            <Button
              size="sm"
              variant="outline"
              disabled={recompute.isPending || running}
              onClick={() => recompute.mutate(undefined, { onSuccess: () => toast.success(t('status.recomputeStarted')) })}
            >
              {t('status.recomputeAll')}
            </Button>
          )}
        </div>
        <ErrorBox error={list.error ?? recompute.error} />
        {summary.data && (
          <div className="mb-6">
            <StateHeadline counts={summary.data} total={summaryTotal} />
            {summaryTotal > 0 && <StateBar counts={summary.data} total={summaryTotal} tall />}
          </div>
        )}
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label={t('status.filterLabel')}>
          {COMPLIANCE_STATES.map((value) => {
            const Icon = COMPLIANCE_STATE_ICONS[value];
            const chosen = state === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={chosen}
                onClick={() => { setState(chosen ? undefined : value); setPage(1); }}
                className={cn('flex min-h-24 flex-col justify-between gap-2 border-2 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', chosen ? 'border-foreground bg-muted' : 'bg-card hover:bg-muted')}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-4xl leading-none font-semibold tabular-nums">{summary.data?.[value] ?? '–'}</span>
                  <Icon className="text-muted-foreground size-6 shrink-0" aria-hidden />
                </span>
                <span className="flex items-center gap-2 font-medium">
                  <span className={cn('size-3 shrink-0', COMPLIANCE_STATE_CLASSES[value])} aria-hidden />
                  {COMPLIANCE_STATE_LABELS[value]}
                </span>
              </button>
            );
          })}
        </div>
        {state !== undefined && (
          <div className="mb-4">
            <Button size="sm" variant="outline" onClick={() => { setState(undefined); setPage(1); }}>
              <X />
              {t('status.showAll')}
            </Button>
          </div>
        )}
        {list.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          !list.error && <p className="text-muted-foreground border-2 p-4">{t('status.empty')} {isAdmin ? t('status.emptyAdminHint') : ''}</p>
        ) : (
          <ul className="grid gap-2">
            {rows.map((row) => (
              <li key={row.engagementId} className="bg-card flex border-2">
                <div className="grid min-w-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_auto] lg:items-start">
                  <div className="min-w-0">
                    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: row.person.id }} className="font-semibold break-words hover:underline">
                      {row.person.name}
                    </Link>
                    <p className="text-sm">{row.position.name} · {row.site.name}</p>
                    <p className="text-muted-foreground text-sm break-words">{row.person.workerId} · {row.organisation.name}</p>
                  </div>
                  {row.reasons.length > 0 ? (
                    <ul className="grid min-w-0 gap-1 text-sm">
                      {row.reasons.map((reason) => {
                        const tone = REASON_STATE[reason.kind];
                        const Icon = COMPLIANCE_STATE_ICONS[tone];
                        return (
                          <li key={`${reason.requirementId}-${reason.kind}`} className={cn('flex items-start gap-2', tone === 'NON_COMPLIANT' ? 'text-destructive font-medium' : 'text-muted-foreground')}>
                            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                            {reasonText(reason)}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <span className="hidden lg:block" />
                  )}
                  <div><StatusBadge state={row.state} /></div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pager page={page} totalPages={list.data?.meta?.totalPages ?? 1} onPageChange={setPage} />
        {isAdmin && ((jobs.data?.length ?? 0) > 0 || (expiryRuns.data?.length ?? 0) > 0) && (
          <details className="mt-8 border-2" open={running || undefined}>
            <summary className="flex min-h-11 cursor-pointer items-center px-3 font-medium">{t('status.system')}</summary>
            <div className="px-3 pt-3 [&>div:last-child]:mb-3">
        {isAdmin && (jobs.data?.length ?? 0) > 0 && (
          <div className="mb-6 border-2 p-3">
            <h3 className="mb-2 text-sm font-semibold">{t('status.jobs.heading')}</h3>
            <ul className="grid gap-2 text-sm">
              {jobs.data?.slice(0, 3).map((job) => (
                <li key={job.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{t(`status.jobs.source.${job.source}`)}</span>
                  <span className="text-muted-foreground">{timeFormat.format(new Date(job.createdAt))}</span>
                  <span className={job.status === 'FAILED' ? 'text-destructive' : undefined}>{t(`status.jobs.status.${job.status}`)}</span>
                  <progress className="h-2 w-32" max={job.total} value={job.processed} aria-label={t('status.jobs.progress')} />
                  <span className="text-muted-foreground">
                    {t('status.jobs.of', { processed: job.processed, total: job.total })}
                  </span>
                  {job.error && <span className="text-destructive">{job.error}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {isAdmin && (expiryRuns.data?.length ?? 0) > 0 && (
          <div className="mb-6 border-2 p-3">
            <h3 className="mb-1 text-sm font-semibold">{t('status.daily.heading')}</h3>
            <p className="text-muted-foreground mb-2 text-sm">
              {t('status.daily.description')}
            </p>
            <ul className="grid gap-1 text-sm">
              {expiryRuns.data?.slice(0, 3).map((run) => (
                <li key={run.id} className="flex flex-wrap gap-x-3">
                  <span>{formatDay(run.runOn)}</span>
                  <span className="text-muted-foreground">{TIME_ZONE_LABELS[run.timeZone] ?? run.timeZone}</span>
                  <span>{run.finishedAt ? t('status.daily.summary', { engagements: run.engagements, changed: run.changed }) : t('status.daily.running')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
            </div>
          </details>
        )}
      </Main>
    </>
  );
}
