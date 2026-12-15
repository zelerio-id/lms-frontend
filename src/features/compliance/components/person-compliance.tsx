import { useState } from 'react';
import { useComplianceList } from '@/api/compliance';
import { usePersonDispensations } from '@/api/dispensations';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { DispensationRequestDialog, type DispensationTarget } from '@/features/dispensations/components/request-dialog';
import { canRequestDispensations } from '@/lib/access';
import { reasonText } from '@/lib/compliance';
import { formatDay, todayInJakarta } from '@/lib/credentials';
import { liveDispensation } from '@/lib/dispensations';
import { useSession } from '@/lib/use-session';
import { StatusBadge } from './status-badge';
import { useTranslation } from 'react-i18next';

/** The Person's Compliance status at each Site they are currently placed, with the reasons. */
export function PersonCompliance({ tenantId, personId }: { tenantId: string; personId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const mayRequest = canRequestDispensations(user, tenantId);
  const [target, setTarget] = useState<DispensationTarget | null>(null);
  const list = useComplianceList(tenantId, { personId, page: 1 });
  const dispensations = usePersonDispensations(tenantId, personId, mayRequest);
  const rows = list.data?.data ?? [];

  /** Asking for a Dispensation, or where the one already asked for stands. If they cannot be read, the API still refuses a duplicate. */
  const requestAction = (requirementId: string, open: () => void) => {
    if (dispensations.isPending) return null;
    const live = liveDispensation(dispensations.data ?? [], requirementId, todayInJakarta());
    if (live) {
      return (
        <span className="px-2 text-sm font-medium">
          {live.status === 'PENDING' ? t('status.person.dispensationPending') : t('status.person.dispensationApproved', { date: formatDay(live.startDate) })}
        </span>
      );
    }
    return (
      <Button variant="link" size="sm" className="h-auto px-2 py-0" onClick={open}>
        {t('status.person.requestDispensation')}
      </Button>
    );
  };

  return (
    <section className="mb-8">
      <h3 className="mb-2 text-lg font-semibold">{t('status.person.heading')}</h3>
      <ErrorBox error={list.error} />
      {!list.isPending && rows.length === 0 && (
        <p className="text-muted-foreground text-sm">{t('status.person.empty')}</p>
      )}
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.engagementId} className="border-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge state={row.state} />
              <span className="text-sm font-medium">
                {row.position.name} · {row.site.name}
              </span>
              <span className="text-muted-foreground text-sm">{row.organisation.name}</span>
            </div>
            {row.reasons.length > 0 ? (
              <ul className="text-muted-foreground mt-2 list-disc pl-5 text-sm">
                {row.reasons.map((reason) => (
                  <li key={`${reason.requirementId}-${reason.kind}`}>
                    {reasonText(reason)}
                    {mayRequest && row.state === 'NON_COMPLIANT' && ['MISSING', 'PENDING', 'SUSPENDED', 'EXPIRED'].includes(reason.kind) &&
                      requestAction(reason.requirementId, () =>
                        setTarget({
                          personId,
                          personName: row.person.name,
                          requirementId: reason.requirementId,
                          credentialTypeName: reason.credentialType.name,
                        }),
                      )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground mt-2 text-sm">{t('status.person.allMet')}</p>
            )}
          </li>
        ))}
      </ul>
    <DispensationRequestDialog tenantId={tenantId} target={target} onClose={() => setTarget(null)} />
    </section>
  );
}
