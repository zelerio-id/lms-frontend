import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDashboard, type DashboardFilters } from '@/api/dashboard';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TabBar } from '@/components/tab-bar';
import { StateHeadline } from '@/components/state-headline';
import { StateDonut } from '@/components/state-donut';
import { GroupBars } from './group-bars';
import { TaskList } from './task-list';

const ALL = 'all';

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

/** The compliance dashboard of a Tenant (PRD R11): the headline, the split by status, by Site, Contractor and Position, plus what needs doing. A summary only: names and per-Credential detail are on the pages it links to. */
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
              <StateDonut tenantId={tenantId} counts={data.counts} total={data.total} filters={filters} />
            </div>
          )}
          {/* Side by side when the content area has room (not the viewport: the sidebar takes some). */}
          <div className="@container mb-6">
          <div className="grid gap-6 @5xl:grid-cols-2">
          <section className="bg-card min-w-0 border-2 p-4">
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
            <GroupBars
              tenantId={tenantId}
              filters={filters}
              filterKey={({ site: 'siteId', contractor: 'organisationId', position: 'positionId' } as const)[group]}
              rows={{ site: data.bySite, contractor: data.byOrganisation, position: data.byPosition }[group]}
            />
          </section>

          <TaskList tenantId={tenantId} data={data} filters={filters} />
          </div>
          </div>
        </>
      )}
    </div>
  );
}
