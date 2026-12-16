import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useDashboard, type DashboardFilters, type DashboardGroup } from '@/api/dashboard';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Deadline, Figure, SectionTitle } from '@/components/data-parts';
import { TabBar } from '@/components/tab-bar';
import { StateBar, StateHeadline, StateLegend } from '@/components/state-bar';

const ALL = 'all';

/** Groups sorted by who may not work, so the worst place is the first row. */
function GroupTable({ rows, label }: { rows: DashboardGroup[]; label: string }) {
  const { t } = useTranslation();
  const sorted = [...rows].sort((a, b) => b.counts.NON_COMPLIANT - a.counts.NON_COMPLIANT || b.total - a.total || a.name.localeCompare(b.name));
  const largest = Math.max(1, ...rows.map((row) => row.total));
  return (
      <Table>
        <TableHeader className="[&_tr]:border-foreground/40">
          <TableRow>
            <TableHead>{label}</TableHead>
            <TableHead className="w-[38%]">{t('dashboard.columns.spread')}</TableHead>
            <TableHead className="text-right">{t('dashboard.columns.workers')}</TableHead>
            <TableHead className="text-right">{t('dashboard.columns.nonCompliant')}</TableHead>
            <TableHead className="text-right" title={t('dashboard.columns.attentionHint')}>
              {t('dashboard.columns.attention')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground h-16 text-center">
                {t('dashboard.noStatus')}
              </TableCell>
            </TableRow>
          )}
          {sorted.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="whitespace-normal">{row.name}</TableCell>
              <TableCell>
                <StateBar counts={row.counts} total={row.total} scale={row.total / largest} />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <Figure value={row.total} />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <Figure value={row.counts.NON_COMPLIANT} alert />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <Figure value={row.counts.DISPENSED + row.counts.EXPIRING} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string | undefined; onChange: (value: string | undefined) => void; options: { id: string; name: string }[] }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-base">{label}</span>
      <Select value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? undefined : next)}>
        <SelectTrigger size="sm" className="w-44" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('dashboard.filters.all')}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function PersonLink({ tenantId, person }: { tenantId: string; person: { id: string; workerId: string; name: string } }) {
  return (
    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: person.id }} className="underline-offset-4 hover:underline">
      {person.name}
      <span className="text-muted-foreground ml-2 font-mono text-sm">{person.workerId}</span>
    </Link>
  );
}

/** The compliance dashboard of a Tenant (PRD R11): the headline, the split by status, by Site, Contractor and Position, plus what needs attention. */
export function ComplianceDashboard({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<DashboardFilters>({});
  const [group, setGroup] = useState<'site' | 'contractor' | 'position'>('site');
  const dashboard = useDashboard(tenantId, filters);
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const organisations = useOrganisations(tenantId);
  const data = dashboard.data;
  const set = (key: keyof DashboardFilters) => (value: string | undefined) => setFilters((current) => ({ ...current, [key]: value }));
  const largestGap = Math.max(1, ...(data?.gaps.map((gap) => gap.workers) ?? []));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h3 className="text-muted-foreground text-base font-medium">{tenantName}</h3>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <FilterSelect label={t('dashboard.filters.site')} value={filters.siteId} onChange={set('siteId')} options={(sites.data ?? []).map((s) => ({ id: s.id, name: s.name }))} />
        <FilterSelect
          label={t('dashboard.filters.contractor')}
          value={filters.organisationId}
          onChange={set('organisationId')}
          options={(organisations.data ?? []).map((o) => ({ id: o.id, name: o.name }))}
        />
        <FilterSelect label={t('dashboard.filters.position')} value={filters.positionId} onChange={set('positionId')} options={(positions.data ?? []).map((p) => ({ id: p.id, name: p.name }))} />
        </div>
      </div>
      <ErrorBox error={dashboard.error} />
      {dashboard.isPending && <Skeleton className="h-48 w-full" />}
      {data && (
        <>
          <StateHeadline counts={data.counts} total={data.total} />
          {data.total > 0 && (
            <div className="mb-8">
              <StateBar counts={data.counts} total={data.total} tall numbers />
              <StateLegend counts={data.counts} total={data.total} />
            </div>
          )}
          <section className="bg-card mb-6 border-2 p-4">
            <TabBar
              label={t('dashboard.columns.spread')}
              value={group}
              onChange={setGroup}
              tabs={[
                { id: 'site', label: t('dashboard.bySite') },
                { id: 'contractor', label: t('dashboard.byContractor') },
                { id: 'position', label: t('dashboard.byPosition') },
              ]}
            />
            <GroupTable label={t(`dashboard.filters.${group}`)} rows={{ site: data.bySite, contractor: data.byOrganisation, position: data.byPosition }[group]} />
          </section>

          <section className="bg-card mb-6 border-2 p-4">
            <SectionTitle title={t('dashboard.biggestGaps')} />
            <Table>
              <TableHeader className="[&_tr]:border-foreground/40">
                <TableRow>
                  <TableHead>{t('dashboard.columns.credential')}</TableHead>
                  <TableHead>{t('dashboard.columns.problem')}</TableHead>
                  <TableHead className="w-[38%]">{t('dashboard.columns.affected')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.gaps.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-muted-foreground h-16 text-center">
                      {t('dashboard.noGaps')}
                    </TableCell>
                  </TableRow>
                )}
                {data.gaps.map((gap) => (
                  <TableRow key={`${gap.credentialType.id}-${gap.kind}`}>
                    <TableCell className="whitespace-normal">{gap.credentialType.name}</TableCell>
                    <TableCell>{t(`dashboard.gapKinds.${gap.kind}`)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="bg-foreground/70 h-4" style={{ width: `${(gap.workers / largestGap) * 100}%` }} />
                        </div>
                        <span className="w-6 text-right font-medium tabular-nums">{gap.workers}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section className="bg-card mb-6 border-2 p-4">
            <SectionTitle title={t('dashboard.expiringSoon')} count={data.expiring.total} />
            <Table>
              <TableBody>
                {data.expiring.items.length === 0 && (
                  <TableRow>
                    <TableCell className="text-muted-foreground h-16 text-center">{t('dashboard.none')}</TableCell>
                  </TableRow>
                )}
                {data.expiring.items.map((item) => (
                  <TableRow key={item.credentialId}>
                    <TableCell>
                      <PersonLink tenantId={tenantId} person={item.person} />
                    </TableCell>
                    <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                    <TableCell className="text-right">{item.expiryDate ? <Deadline date={item.expiryDate} /> : '–'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {data.expiring.total > data.expiring.items.length && (
              <p className="text-muted-foreground mt-2 text-base">
                <Trans
                  i18nKey="dashboard.fullList"
                  components={{ link: <Link to="/tenants/$tenantId/actions" params={{ tenantId }} className="text-foreground underline underline-offset-4" /> }}
                />
              </p>
            )}
          </section>

          <div className="mb-6 grid gap-6 xl:grid-cols-2">
            <section className="bg-card min-w-0 border-2 p-4">
              <SectionTitle title={t('dashboard.activeDispensations')} count={data.dispensations.total} />
              <Table>
                <TableBody>
                  {data.dispensations.items.length === 0 && (
                    <TableRow>
                      <TableCell className="text-muted-foreground h-16 text-center">{t('dashboard.none')}</TableCell>
                    </TableRow>
                  )}
                  {data.dispensations.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                      <TableCell className="text-right">
                        <Deadline date={item.endDate} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
            <section className="bg-card min-w-0 border-2 p-4">
              <SectionTitle title={t('dashboard.verificationQueue')} count={data.verificationQueue.total} />
              <p className="text-muted-foreground mb-1 text-base">
                {t('dashboard.queueSummary', { verification: data.verificationQueue.awaitingVerification, endorsement: data.verificationQueue.awaitingEndorsement })}
              </p>
              <Table>
                <TableBody>
                  {data.verificationQueue.items.length === 0 && (
                    <TableRow>
                      <TableCell className="text-muted-foreground h-16 text-center">{t('dashboard.queueEmpty')}</TableCell>
                    </TableRow>
                  )}
                  {data.verificationQueue.items.map((item) => (
                    <TableRow key={item.credentialId}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">{t(`dashboard.awaiting.${item.awaiting === 'ENDORSEMENT' ? 'ENDORSEMENT' : 'VERIFICATION'}`)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
