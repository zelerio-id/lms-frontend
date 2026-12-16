import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { type ComplianceFilters, useComplianceJobs, useComplianceList, useComplianceSummary, useRecomputeCompliance } from '@/api/compliance';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { TenantBackLink } from '@/components/tenant-back-link';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { StateHeadline } from '@/components/state-headline';
import { TabBar } from '@/components/tab-bar';
import { ByCertificate } from './by-certificate';
import { Skeleton } from '@/components/ui/skeleton';
import { canViewTenant } from '@/lib/access';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_ICONS, COMPLIANCE_STATE_LABELS, COMPLIANCE_STATES, reasonText, type ComplianceState, type ReasonKind } from '@/lib/compliance';
import { useSession } from '@/lib/use-session';
import { StatusBadge } from './components/status-badge';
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

/** Compliance of every current placement, by worker (worst first) or by the Credential types they lack. */
export function ComplianceList({ tenantId, view, initial = {} }: { tenantId: string; view: 'workers' | 'certificates'; initial?: Omit<ComplianceFilters, 'personId'> }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const user = useSession()?.user;
  const isAdmin = canViewTenant(user, tenantId);
  const { state: initialState, ...scope } = initial;
  const scoped = Object.values(scope).some(Boolean);
  const [state, setState] = useState(initialState);
  const [page, setPage] = useState(1);
  // The page opens as a summary; the workers are listed once somebody asks for them.
  const [all, setAll] = useState(false);
  const listOpen = all || scoped || state !== undefined;
  const list = useComplianceList(tenantId, { ...scope, state, page }, listOpen);
  const summary = useComplianceSummary(tenantId);
  const jobs = useComplianceJobs(tenantId, isAdmin);
  const recompute = useRecomputeCompliance(tenantId);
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
        <div className="mb-6 flex flex-wrap items-start justify-between gap-2">
          <div>{summary.data && <StateHeadline counts={summary.data} total={summaryTotal} />}</div>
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
        <TabBar
          label={t('status.views.label')}
          value={view}
          onChange={(next) => void navigate({ to: '/tenants/$tenantId/compliance', params: { tenantId }, search: { ...initial, state, view: next === 'certificates' ? next : undefined }, replace: true })}
          tabs={[
            { id: 'workers', label: t('status.views.workers') },
            { id: 'certificates', label: t('status.views.certificates') },
          ]}
        />
        {scoped && (
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <p>{t('status.scoped')}</p>
            <Button size="sm" variant="outline" asChild>
              <Link to="/tenants/$tenantId/compliance" params={{ tenantId }} search={{ view: view === 'certificates' ? view : undefined }}>
                <X />
                {t('status.clearScope')}
              </Link>
            </Button>
          </div>
        )}
        {view === 'certificates' ? (
          <ByCertificate tenantId={tenantId} filters={scope} />
        ) : (
          <>
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label={t('status.filterLabel')}>
          {COMPLIANCE_STATES.map((value) => {
            const Icon = COMPLIANCE_STATE_ICONS[value];
            const chosen = state === value;
            const empty = summary.data?.[value] === 0;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={chosen}
                disabled={empty && !chosen}
                onClick={() => { setState(chosen ? undefined : value); setPage(1); }}
                className={cn('group flex min-h-24 cursor-pointer flex-col justify-between gap-2 border-2 p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default motion-reduce:transition-none', chosen ? 'border-foreground bg-muted' : 'bg-card enabled:hover:border-foreground enabled:hover:bg-muted')}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-4xl leading-none font-semibold tabular-nums">{summary.data?.[value] ?? '–'}</span>
                  <Icon className="text-muted-foreground size-6 shrink-0" aria-hidden />
                </span>
                <span className="flex items-center gap-2 font-medium">
                  <span className={cn('size-3 shrink-0', COMPLIANCE_STATE_CLASSES[value])} aria-hidden />
                  {COMPLIANCE_STATE_LABELS[value]}
                </span>
                <span className="mt-1 flex items-center justify-between gap-2 border-t pt-2 text-sm">
                  {empty && !chosen ? (
                    <span className="text-muted-foreground">{t('status.tile.empty')}</span>
                  ) : (
                    <>
                      <span className="underline underline-offset-4">{t(chosen ? 'status.tile.close' : 'status.tile.open')}</span>
                      {chosen ? <ChevronDown className="size-5" aria-hidden /> : <ChevronRight className="size-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden />}
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        {!listOpen ? (
          <Button variant="outline" onClick={() => setAll(true)}>
            {t('status.showAll')}
          </Button>
        ) : (
          <>
        {(!scoped || state !== undefined) && (
          <div className="mb-4">
            <Button size="sm" variant="outline" onClick={() => { setState(undefined); setAll(false); setPage(1); }}>
              <X />
              {t('status.closeList')}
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
          </>
        )}
          </>
        )}
      </Main>
    </>
  );
}
