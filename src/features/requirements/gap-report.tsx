import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useGapLines, useGapSummary, type GapGroupRow } from '@/api/requirements';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Figure, SectionTitle } from '@/components/data-parts';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

  const row = (group: GapGroupRow) => (
    <TableRow key={group.id}>
      <TableCell className="whitespace-normal">
        {by === 'person' ? (
          <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: group.id }} className="font-medium hover:underline">
            {group.name}
          </Link>
        ) : (
          group.name
        )}
      </TableCell>
      <TableCell className="w-[30%]">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <div className="bg-destructive h-4" style={{ width: `${(group.gaps / largestGap) * 100}%` }} />
          </div>
          <span className="w-8 text-right tabular-nums">
            <Figure value={group.gaps} alert />
          </span>
        </div>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <Figure value={group.personsWithGaps} />
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <Figure value={group.engagements} />
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <Figure value={group.upcoming} />
      </TableCell>
    </TableRow>
  );

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.gaps')}</h1>
      </Header>
      <Main>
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
        <div className="mb-8 border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{GAP_GROUP_LABELS[by]}</TableHead>
                <TableHead>{t('requirements.gap.columns.gap')}</TableHead>
                <TableHead className="text-right">{t('requirements.gap.columns.personsWithGaps')}</TableHead>
                <TableHead className="text-right">{t('requirements.gap.columns.placements')}</TableHead>
                <TableHead className="text-right">{t('requirements.gap.columns.upcoming')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.isPending && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!summary.isPending && groups.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground h-20 text-center">
                    {t('requirements.gap.noPlacements')}
                  </TableCell>
                </TableRow>
              )}
              {groups.map(row)}
            </TableBody>
          </Table>
        </div>
        <SectionTitle title={t('requirements.gap.details')} />
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('common.fields.worker')}</TableHead>
                <TableHead>{t('requirements.gap.columns.contractor')}</TableHead>
                <TableHead>{t('requirements.gap.columns.positionSite')}</TableHead>
                <TableHead>{t('common.fields.credential')}</TableHead>
                <TableHead>{t('requirements.gap.columns.notes')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!lines.isPending && items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground h-20 text-center">
                    {t('requirements.gap.noGaps')}
                  </TableCell>
                </TableRow>
              )}
              {items.map((line) => (
                <TableRow key={`${line.engagementId}-${line.requirementId}`}>
                  <TableCell className="whitespace-normal">
                    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: line.person.id }} className="font-medium hover:underline">
                      {line.person.name}
                    </Link>
                    <div className="text-muted-foreground text-sm">{line.person.workerId}</div>
                  </TableCell>
                  <TableCell className="whitespace-normal">{line.organisation.name}</TableCell>
                  <TableCell className="whitespace-normal">
                    {line.position.name} · {line.site.name}
                  </TableCell>
                  <TableCell>{line.credentialType.name}</TableCell>
                  <TableCell className="space-x-1 whitespace-normal">
                    {line.kind === 'UPCOMING' ? (
                      <span className="text-muted-foreground">{t('requirements.gap.upcomingOn', { date: formatDay(line.requirementEffectiveDate) })}</span>
                    ) : (
                      <span className="font-medium">{GAP_REASON_LABELS[line.reason]}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Pager page={page} totalPages={lines.data?.meta?.totalPages ?? 1} onPageChange={setPage} />
      </Main>
    </>
  );
}
