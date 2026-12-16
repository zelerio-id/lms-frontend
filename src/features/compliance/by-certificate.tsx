import { Link } from '@tanstack/react-router';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useAllComplianceStatuses, type ComplianceStatus } from '@/api/compliance';
import { useTranslation } from 'react-i18next';
import { useAllGapLines, type GapFilters, type GapLine } from '@/api/requirements';
import { ErrorBox } from '@/components/error-box';
import { Skeleton } from '@/components/ui/skeleton';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_ICONS } from '@/lib/compliance';
import { formatDay } from '@/lib/credentials';
import { GAP_REASON_LABELS } from '@/lib/requirements';

interface Line extends GapLine {
  /** Set when an approved Dispensation covers this gap; `null` inside is one with no end date. */
  dispensation?: { until: string | null };
}

interface Certificate {
  id: string;
  name: string;
  /** Workers it stops today: not those on a Dispensation, nor rules not yet in force. */
  workers: number;
  /** Workers who lack it but work on a Dispensation. */
  dispensed: number;
  lines: Line[];
}

const rank = (line: Line) => (line.kind === 'UPCOMING' ? 2 : line.dispensation ? 1 : 0);

function byCertificate(gaps: GapLine[], statuses: ComplianceStatus[]): Certificate[] {
  // The gap lines do not know about Dispensations; the compliance reasons do.
  const covered = new Map<string, { until: string | null }>();
  for (const status of statuses) {
    for (const reason of status.reasons) {
      if (reason.kind === 'DISPENSED') covered.set(`${status.engagementId}|${reason.requirementId}`, { until: reason.expiryDate });
    }
  }
  const groups = new Map<string, { name: string; lines: Line[] }>();
  for (const gap of gaps) {
    let group = groups.get(gap.credentialType.id);
    if (!group) groups.set(gap.credentialType.id, (group = { name: gap.credentialType.name, lines: [] }));
    group.lines.push({ ...gap, dispensation: gap.kind === 'UNMET' ? covered.get(`${gap.engagementId}|${gap.requirementId}`) : undefined });
  }
  return [...groups]
    .map(([id, { name, lines }]) => {
      const people = (wanted: number) => new Set(lines.filter((line) => rank(line) === wanted).map((line) => line.person.id));
      const stopped = people(0);
      return { id, name, workers: stopped.size, dispensed: [...people(1)].filter((person) => !stopped.has(person)).length, lines: lines.sort((a, b) => rank(a) - rank(b)) };
    })
    .sort((a, b) => b.workers - a.workers || b.dispensed - a.dispensed || a.name.localeCompare(b.name));
}

/** The gaps by Credential type, the one most workers lack first. A row opens to the workers. */
export function ByCertificate({ tenantId, filters }: { tenantId: string; filters: GapFilters }) {
  const { t } = useTranslation();
  const gaps = useAllGapLines(tenantId, filters);
  const statuses = useAllComplianceStatuses(tenantId, filters);
  if (gaps.isPending || statuses.isPending) return <Skeleton className="h-64 w-full" />;
  if (!gaps.data || !statuses.data) return <ErrorBox error={gaps.error ?? statuses.error} />;
  const certificates = byCertificate(gaps.data, statuses.data);
  const DispensedIcon = COMPLIANCE_STATE_ICONS.DISPENSED;
  if (certificates.length === 0) return <p className="text-muted-foreground border-2 p-4">{t('requirements.gap.noGaps')}</p>;
  const largest = Math.max(1, ...certificates.map((certificate) => certificate.workers));
  return (
    <ul className="bg-card divide-y border-2">
      {certificates.map((certificate) => {
        const upcoming = certificate.lines.filter((line) => line.kind === 'UPCOMING').length;
        return (
          <li key={certificate.id}>
            <details className="group @container">
              <summary className="hover:bg-muted/50 focus-visible:ring-ring grid min-h-14 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto_1.25rem] items-center gap-x-4 gap-y-2 px-3 py-3 outline-none focus-visible:ring-2 @2xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_9rem_1.25rem] [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 font-medium break-words">{certificate.name}</span>
                <span className="bg-muted order-last col-span-full h-4 @2xl:order-none @2xl:col-span-1" aria-hidden>
                  <span className="bg-destructive block h-full" style={{ width: `${(certificate.workers / largest) * 100}%` }} />
                </span>
                <span className="grid tabular-nums">
                  {certificate.workers > 0 && <span className="text-destructive font-semibold">{t('requirements.gap.lacking', { count: certificate.workers })}</span>}
                  {certificate.dispensed > 0 && <span className="text-muted-foreground text-sm">{t('requirements.gap.dispensedCount', { count: certificate.dispensed })}</span>}
                  {certificate.workers === 0 && certificate.dispensed === 0 && <span className="text-muted-foreground">{t('requirements.gap.upcomingCount', { count: upcoming })}</span>}
                </span>
                <ChevronDown className="size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
              </summary>
              <ul className="bg-muted/40 divide-y border-t">
                {certificate.lines.map((line) => (
                  <li key={`${line.engagementId}-${line.requirementId}`}>
                    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: line.person.id }} className="hover:bg-muted focus-visible:ring-ring flex min-h-12 items-center gap-3 px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-inset">
                      <span className="grid min-w-0 flex-1 gap-x-4 @2xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] @2xl:items-center">
                        <span className="min-w-0">
                          <span className="block break-words">{line.person.name}</span>
                          <span className="text-muted-foreground block text-sm">{line.position.name} · {line.site.name}</span>
                        </span>
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className={line.kind === 'UPCOMING' || line.dispensation || line.reason === 'PENDING' ? 'text-muted-foreground' : 'text-destructive'}>
                            {line.kind === 'UPCOMING' ? t('requirements.gap.upcomingOn', { date: formatDay(line.requirementEffectiveDate) }) : GAP_REASON_LABELS[line.reason]}
                          </span>
                          {line.dispensation && (
                            <span className={`inline-flex items-center gap-2 px-2 py-1 text-sm ${COMPLIANCE_STATE_CLASSES.DISPENSED}`}>
                              <DispensedIcon className="size-4 shrink-0" aria-hidden />
                              {line.dispensation.until ? t('requirements.gap.dispensedUntil', { date: formatDay(line.dispensation.until) }) : t('requirements.gap.dispensed')}
                            </span>
                          )}
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
