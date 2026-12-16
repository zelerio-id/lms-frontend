import { Link, type LinkProps } from '@tanstack/react-router';
import { FileCheck2, FileSearch, Hourglass, Stamp, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Dashboard, DashboardFilters } from '@/api/dashboard';
import { SectionTitle } from '@/components/data-parts';
import { Button } from '@/components/ui/button';
import { canEndorse, canViewPersons, canViewTenant } from '@/lib/access';
import { todayInJakarta } from '@/lib/credentials';
import { useSession } from '@/lib/use-session';

const daysUntil = (date: string) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${todayInJakarta()}T00:00:00Z`)) / 86_400_000);

/** The Credential type that stops the most workers, its causes added up. */
function commonestGap(gaps: Dashboard['gaps']) {
  const byType = new Map<string, { name: string; workers: number }>();
  for (const gap of gaps) {
    byType.set(gap.credentialType.id, { name: gap.credentialType.name, workers: (byType.get(gap.credentialType.id)?.workers ?? 0) + gap.workers });
  }
  return [...byType.values()].sort((a, b) => b.workers - a.workers || a.name.localeCompare(b.name))[0];
}

interface Task {
  id: string;
  icon: LucideIcon;
  text: string;
  detail?: string;
  /** Somebody may not work until this is done. */
  urgent?: boolean;
  action?: { label: string; link: LinkProps };
}

/**
 * What waits for somebody, one sentence and one button per kind of work. No
 * names: those are on the page the button opens. A kind with nothing is left out.
 */
export function TaskList({ tenantId, data, filters }: { tenantId: string; data: Dashboard; filters: DashboardFilters }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const params = { tenantId };
  const see = (link: LinkProps) => (canViewPersons(user, tenantId) ? { label: t('dashboard.tasks.see'), link } : undefined);
  const actions = see({ to: '/tenants/$tenantId/actions', params });
  const when = (date: string | null | undefined) => {
    if (!date) return undefined;
    const days = daysUntil(date);
    return days <= 0 ? t('common.deadline.today') : t('common.deadline.left', { count: days });
  };
  const nearestExpiry = when(data.expiring.items[0]?.expiryDate);
  const nearestEnd = when(data.dispensations.items[0]?.endDate);
  const { awaitingVerification, awaitingEndorsement } = data.verificationQueue;

  const gap = commonestGap(data.gaps);

  const tasks: Task[] = [];
  if (data.counts.NON_COMPLIANT > 0)
    tasks.push({
      id: 'gaps',
      icon: TriangleAlert,
      urgent: true,
      text: t('dashboard.tasks.gaps', { count: data.counts.NON_COMPLIANT }),
      detail: gap && t('dashboard.tasks.commonest', { name: gap.name, count: gap.workers }),
      action: see({ to: '/tenants/$tenantId/compliance', params, search: { ...filters, state: 'NON_COMPLIANT' } }),
    });
  if (data.expiring.total > 0)
    tasks.push({ id: 'expiring', icon: Hourglass, text: t('dashboard.tasks.expiring', { count: data.expiring.total }), detail: nearestExpiry && t('dashboard.tasks.nearest', { when: nearestExpiry }), action: actions });
  if (awaitingVerification > 0)
    tasks.push({
      id: 'verification',
      icon: FileSearch,
      text: t('dashboard.tasks.verification', { count: awaitingVerification }),
      action: canViewTenant(user, tenantId) ? { label: t('dashboard.tasks.verify'), link: { to: '/tenants/$tenantId/credential-verification', params } } : actions,
    });
  if (awaitingEndorsement > 0)
    tasks.push({
      id: 'endorsement',
      icon: Stamp,
      text: t('dashboard.tasks.endorsement', { count: awaitingEndorsement }),
      action: canEndorse(user, tenantId) ? { label: t('dashboard.tasks.endorse'), link: { to: '/tenants/$tenantId/credential-endorsement', params } } : actions,
    });
  if (data.dispensations.total > 0)
    tasks.push({ id: 'dispensations', icon: FileCheck2, text: t('dashboard.tasks.dispensations', { count: data.dispensations.total }), detail: nearestEnd && t('dashboard.tasks.nearestEnd', { when: nearestEnd }), action: see({ to: '/tenants/$tenantId/dispensations', params }) });

  return (
    <section className="bg-card min-w-0 border-2 p-4">
      <SectionTitle title={t('dashboard.tasks.title')} />
      {tasks.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center">{t('dashboard.tasks.empty')}</p>
      ) : (
        <ul className="divide-y">
          {tasks.map(({ id, icon: Icon, text, detail, urgent, action }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className={`flex size-11 shrink-0 items-center justify-center ${urgent ? 'bg-destructive/10 text-destructive' : 'bg-muted'}`}>
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 basis-52">
                <p>{text}</p>
                {detail && <p className="text-muted-foreground text-sm">{detail}</p>}
              </div>
              {action && (
                <Button variant="outline" className="min-w-28" asChild>
                  <Link {...action.link}>{action.label}</Link>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
