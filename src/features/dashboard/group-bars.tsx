import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DashboardFilters, DashboardGroup } from '@/api/dashboard';
import { canViewPersons } from '@/lib/access';
import { useSession } from '@/lib/use-session';

const badShare = (group: DashboardGroup) => (group.total === 0 ? 0 : group.counts.NON_COMPLIANT / group.total);

/**
 * How much of each Site, Contractor or Position may work, the lowest share
 * first. A row opens that group's workers, with the dashboard's filters.
 */
export function GroupBars({ tenantId, rows, filters, filterKey }: { tenantId: string; rows: DashboardGroup[]; filters: DashboardFilters; filterKey: keyof DashboardFilters }) {
  const { t } = useTranslation();
  const canOpen = canViewPersons(useSession()?.user, tenantId);
  if (rows.length === 0) return <p className="text-muted-foreground py-6 text-center">{t('dashboard.noStatus')}</p>;
  const sorted = [...rows].sort((a, b) => badShare(b) - badShare(a) || b.counts.NON_COMPLIANT - a.counts.NON_COMPLIANT || a.name.localeCompare(b.name));
  return (
    <ul className="@container divide-y">
      {sorted.map((row) => {
        const bad = row.counts.NON_COMPLIANT;
        // Rounded down, like the donut's centre: never 100% while somebody may not work.
        const allowed = Math.floor((1 - badShare(row)) * 100);
        const content = (
          <>
            <span className="min-w-0 break-words">{row.name}</span>
            <span className="bg-muted order-last col-span-full h-4 @2xl:order-none @2xl:col-span-1" aria-hidden>
              <span className="bg-primary block h-full" style={{ width: `${allowed}%` }} />
            </span>
            <span className="text-right text-xl font-semibold tabular-nums">
              {allowed}%<span className="sr-only"> {t('compliance.donut.allowed')}</span>
            </span>
            <span className={bad > 0 ? 'text-destructive col-span-2 @2xl:col-span-1' : 'text-muted-foreground col-span-2 @2xl:col-span-1'}>
              {bad > 0 ? t('dashboard.groups.bad', { count: bad }) : t('dashboard.groups.clear')}
            </span>
            {canOpen && <ChevronRight className="hidden size-5 @2xl:block" aria-hidden />}
          </>
        );
        const layout = 'grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-2 py-3 @2xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_3.5rem_8.5rem_1.25rem]';
        return (
          <li key={row.id}>
            {canOpen ? (
              <Link to="/tenants/$tenantId/compliance" params={{ tenantId }} search={{ ...filters, [filterKey]: row.id }} className={`${layout} hover:bg-muted/50 focus-visible:ring-ring outline-none focus-visible:ring-2`}>
                {content}
              </Link>
            ) : (
              <div className={layout}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
