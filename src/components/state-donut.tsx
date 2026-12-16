import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DashboardFilters, StateCounts } from '@/api/dashboard';
import { canViewPersons } from '@/lib/access';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_ICONS, COMPLIANCE_STATE_LABELS, COMPLIANCE_STATE_STROKES, COMPLIANCE_STATES, type ComplianceState } from '@/lib/compliance';
import { useSession } from '@/lib/use-session';

const R = 80;
const LENGTH = 2 * Math.PI * R;
const GAP = 3;

/**
 * The four states as a donut beside their figures. A legend row (and its slice,
 * for a pointer) opens the workers in that state, with the dashboard's filters.
 */
export function StateDonut({ tenantId, counts, total, filters }: { tenantId: string; counts: StateCounts; total: number; filters: DashboardFilters }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canOpen = canViewPersons(useSession()?.user, tenantId);
  const target = (state: ComplianceState) => ({ to: '/tenants/$tenantId/compliance', params: { tenantId }, search: { ...filters, state } }) as const;
  const shown = COMPLIANCE_STATES.filter((state) => counts[state] > 0);
  const gap = shown.length > 1 ? GAP : 0;
  // Rounded down, so the centre never says 100% while somebody may not work.
  const allowed = Math.floor(((total - counts.NON_COMPLIANT) / total) * 100);
  let start = 0;

  return (
    <div className="flex flex-col items-center gap-x-10 gap-y-5 md:flex-row">
      <div className="relative size-56 shrink-0">
        <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
          {shown.map((state) => {
            const share = (counts[state] / total) * LENGTH;
            const offset = start;
            start += share;
            return (
              <circle
                key={state}
                cx="100"
                cy="100"
                r={R}
                fill="none"
                strokeWidth="34"
                strokeDasharray={`${Math.max(share - gap, 1)} ${LENGTH}`}
                strokeDashoffset={-offset}
                className={`${COMPLIANCE_STATE_STROKES[state]} ${canOpen ? 'cursor-pointer transition-opacity hover:opacity-75' : ''}`}
                onClick={canOpen ? () => void navigate(target(state)) : undefined}
              >
                <title>{`${COMPLIANCE_STATE_LABELS[state]}: ${counts[state]}`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-semibold tabular-nums">{allowed}%</span>
          <span className="text-muted-foreground text-base">{t('compliance.donut.allowed')}</span>
        </div>
      </div>
      <ul className="w-full max-w-xl divide-y">
        {COMPLIANCE_STATES.map((state) => {
          const Icon = COMPLIANCE_STATE_ICONS[state];
          const value = counts[state];
          const loud = state === 'NON_COMPLIANT' && value > 0;
          const content = (
            <>
              <span className={`${COMPLIANCE_STATE_CLASSES[state]} size-5 shrink-0`} aria-hidden />
              <Icon className="size-4 shrink-0" aria-hidden />
              <span>{COMPLIANCE_STATE_LABELS[state]}</span>
              <span className={`ml-auto text-2xl tabular-nums ${loud ? 'text-destructive font-semibold' : ''}`}>{value}</span>
              <span className="text-muted-foreground w-12 text-right tabular-nums">{Math.round((value / total) * 100)}%</span>
              {canOpen && <ChevronRight className={`size-5 shrink-0 ${value > 0 ? '' : 'invisible'}`} aria-hidden />}
            </>
          );
          const row = 'flex min-h-12 items-center gap-3 px-2 py-2';
          return (
            <li key={state}>
              {canOpen && value > 0 ? (
                <Link {...target(state)} className={`${row} hover:bg-muted focus-visible:ring-ring outline-none focus-visible:ring-2`}>
                  {content}
                </Link>
              ) : (
                <div className={row}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
