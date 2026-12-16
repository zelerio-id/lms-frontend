import { Link } from '@tanstack/react-router';
import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { useGapLines, useGapSummary, type GapGroupRow } from '@/api/requirements';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { TenantBackLink } from '@/components/tenant-back-link';
import { Pager } from '@/components/pager';
import { SectionTitle } from '@/components/data-parts';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_ICONS } from '@/lib/compliance';
import { cn } from '@/lib/utils';
import { formatDay } from '@/lib/credentials';
import { GAP_GROUP_LABELS, GAP_REASON_LABELS, type GapGroup } from '@/lib/requirements';
import { Trans, useTranslation } from 'react-i18next';

const GROUPS = Object.keys(GAP_GROUP_LABELS) as GapGroup[];

/** What each current worker lacks against the Competency matrix: counts per group, then the lines. */
export function GapReport({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const [by, setBy] = useState<GapGroup>('person');
  const [page, setPage] = useState(1);
  const summary = useGapSummary(tenantId, { by });
  const lines = useGapLines(tenantId, { page });
  const groups = [...(summary.data?.groups ?? [])].sort((a, b) => b.gaps - a.gaps || b.personsWithGaps - a.personsWithGaps || a.name.localeCompare(b.name));
  const largestGap = Math.max(1, ...groups.map((group) => group.gaps));
  const totalGaps = groups.reduce((sum, group) => sum + group.gaps, 0);
  const totalPersons = groups.reduce((sum, group) => sum + group.personsWithGaps, 0);
  const items = lines.data?.data ?? [];

  const withGaps = groups.filter((group) => group.gaps > 0);
  const clear = groups.filter((group) => group.gaps === 0);
  const name = (group: GapGroupRow) =>
    by === 'person' ? (
      <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: group.id }} className="font-medium break-words hover:underline">
        {group.name}
      </Link>
    ) : (
      <span className="font-medium break-words">{group.name}</span>
    );

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.gaps')}</h1>
      </Header>
      <Main>
        <TenantBackLink tenantId={tenantId} />
        <div className="mb-6">
          <p className="text-muted-foreground">
            {t('requirements.gap.description')}
          </p>
        </div>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t('requirements.gap.groupBy')}>
          {GROUPS.map((group) => (
            <Button key={group} size="sm" variant={by === group ? 'default' : 'outline'} aria-pressed={by === group} onClick={() => setBy(group)}>
              {GAP_GROUP_LABELS[group]}
            </Button>
          ))}
        </div>
        <ErrorBox error={summary.error ?? lines.error} />
        {summary.data && (
          <p className="mb-6 text-[1.75rem] leading-tight font-semibold">
            {totalGaps === 0 ? (
              t('requirements.gap.none')
            ) : (
              <Trans i18nKey="requirements.gap.headline" values={{ gaps: totalGaps, count: totalPersons }} components={{ red: <span className="text-destructive" /> }} />
            )}
          </p>
        )}
        {!!summary.data?.notEvaluated && (
          <p className="text-muted-foreground mb-3 text-sm">
            {t('requirements.gap.notEvaluated', { count: summary.data.notEvaluated })}
          </p>
        )}
        {summary.isPending && <Skeleton className="mb-8 h-48 w-full" />}
        {summary.data && groups.length === 0 && <p className="text-muted-foreground mb-8 border-2 p-4">{t('requirements.gap.noPlacements')}</p>}
        {withGaps.length > 0 && (
          <ol className="bg-card mb-4 border-2">
            {withGaps.map((group) => (
              <li key={group.id} className="grid gap-x-4 gap-y-1 border-b p-3 last:border-b-0 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:items-center">
                <div className="min-w-0">
                  {name(group)}
                  <p className="text-muted-foreground text-sm">
                    {[
                      by !== 'person' && t('requirements.gap.personsCount', { count: group.personsWithGaps }),
                      by !== 'person' && t('requirements.gap.placementsCount', { count: group.engagements }),
                      group.upcoming > 0 && t('requirements.gap.upcomingCount', { count: group.upcoming }),
                    ].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="bg-muted h-6 flex-1">
                    <div className="bg-destructive h-full" style={{ width: `${(group.gaps / largestGap) * 100}%` }} />
                  </div>
                  <span className="text-destructive w-24 text-right font-semibold tabular-nums">{t('requirements.gap.gapCount', { count: group.gaps })}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
        {clear.length > 0 && (
          <details className="mb-10 border-2">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 font-medium">
              <CircleCheck className="size-5 text-emerald-700 dark:text-emerald-400" aria-hidden />
              {t('requirements.gap.clear', { count: clear.length })}
            </summary>
            <ul className="grid gap-x-6 gap-y-2 border-t-2 p-3 sm:grid-cols-2 xl:grid-cols-3">
              {clear.map((group) => (
                <li key={group.id} className="min-w-0">
                  {name(group)}
                  {group.upcoming > 0 && <span className="text-muted-foreground text-sm"> · {t('requirements.gap.upcomingCount', { count: group.upcoming })}</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
        <SectionTitle title={t('requirements.gap.details')} count={lines.data?.meta?.total} />
        {lines.isPending && <Skeleton className="h-32 w-full" />}
        {!lines.isPending && !lines.error && items.length === 0 && <p className="text-muted-foreground border-2 p-4">{t('requirements.gap.noGaps')}</p>}
        <ul className="grid gap-2">
          {items.map((line) => {
            const upcoming = line.kind === 'UPCOMING';
            const tone = upcoming || line.reason === 'PENDING' ? 'EXPIRING' : 'NON_COMPLIANT';
            const Icon = COMPLIANCE_STATE_ICONS[tone];
            return (
              <li key={`${line.engagementId}-${line.requirementId}`} className="bg-card flex border-2">
                <span className={cn('w-2 shrink-0', COMPLIANCE_STATE_CLASSES[tone])} aria-hidden />
                <div className="grid min-w-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_auto] lg:items-center">
                  <div className="min-w-0">
                    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: line.person.id }} className="font-semibold break-words hover:underline">
                      {line.person.name}
                    </Link>
                    <p className="text-muted-foreground text-sm break-words">{line.person.workerId} · {line.organisation.name}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium">{line.credentialType.name}</p>
                    <p className="text-muted-foreground text-sm">{line.position.name} · {line.site.name}</p>
                  </div>
                  <div>
                    <span className={cn('inline-flex items-center gap-2 px-2 py-1 text-sm', COMPLIANCE_STATE_CLASSES[tone])}>
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {upcoming ? t('requirements.gap.upcomingOn', { date: formatDay(line.requirementEffectiveDate) }) : GAP_REASON_LABELS[line.reason]}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <Pager page={page} totalPages={lines.data?.meta?.totalPages ?? 1} onPageChange={setPage} />
      </Main>
    </>
  );
}
