import { Trans, useTranslation } from 'react-i18next';
import type { StateCounts } from '@/api/dashboard';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_ICONS, COMPLIANCE_STATE_LABELS, COMPLIANCE_STATES } from '@/lib/compliance';

const percent = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

/**
 * A stacked bar of the four states. `scale` (0 to 1) shortens it so a table's
 * bars show the size of each group; `numbers` prints each segment's count.
 */
export function StateBar({ counts, total, tall, scale = 1, numbers }: { counts: StateCounts; total: number; tall?: boolean; scale?: number; numbers?: boolean }) {
  return (
    <div
      className={`flex overflow-hidden ${tall ? 'h-9' : 'h-5'}`}
      style={{ width: `${Math.max(scale, 0.04) * 100}%` }}
      role="img"
      aria-label={COMPLIANCE_STATES.map((s) => `${COMPLIANCE_STATE_LABELS[s]} ${counts[s]}`).join(', ')}
    >
      {COMPLIANCE_STATES.map((state) =>
        counts[state] > 0 ? (
          <div
            key={state}
            className={`${COMPLIANCE_STATE_CLASSES[state]} border-background flex items-center justify-center border-r-2 text-base font-medium tabular-nums last:border-r-0`}
            style={{ width: `${(counts[state] / total) * 100}%` }}
            title={`${COMPLIANCE_STATE_LABELS[state]}: ${counts[state]}`}
          >
            {numbers && counts[state] / total >= 0.05 ? counts[state] : null}
          </div>
        ) : null,
      )}
    </div>
  );
}

/** The key of the bar and the figures it stands for, each with its swatch, icon and word. */
export function StateLegend({ counts, total }: { counts: StateCounts; total: number }) {
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
      {COMPLIANCE_STATES.map((state) => {
        const Icon = COMPLIANCE_STATE_ICONS[state];
        const value = counts[state];
        const loud = state === 'NON_COMPLIANT' && value > 0;
        return (
          <div key={state} className="flex items-center gap-3">
            <span className={`${COMPLIANCE_STATE_CLASSES[state]} size-5 shrink-0`} aria-hidden />
            <dt className="flex items-center gap-1.5 text-base">
              <Icon className="size-4 shrink-0" aria-hidden />
              {COMPLIANCE_STATE_LABELS[state]}
            </dt>
            <dd className={`ml-auto tabular-nums ${loud ? 'text-destructive text-2xl font-semibold' : 'text-2xl'}`}>
              {value}
              <span className="text-muted-foreground ml-1.5 text-base">{percent(value, total)}%</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The picture as a sentence: what the reader should take away before any chart. */
export function StateHeadline({ counts, total }: { counts: StateCounts; total: number }) {
  const { t } = useTranslation();
  const bad = counts.NON_COMPLIANT;
  const notes = [
    counts.DISPENSED > 0 && t('compliance.headline.dispensed', { count: counts.DISPENSED }),
    counts.EXPIRING > 0 && t('compliance.headline.expiring', { count: counts.EXPIRING }),
  ].filter(Boolean);
  return (
    <div className="mb-4">
      <p className="text-[1.75rem] leading-tight font-semibold">
        {total === 0 ? (
          t('compliance.headline.none')
        ) : bad === 0 ? (
          t('compliance.headline.allClear', { count: total })
        ) : (
          <Trans i18nKey="compliance.headline.bad" values={{ bad, count: total }} components={{ red: <span className="text-destructive" /> }} />
        )}
      </p>
      {notes.length > 0 && <p className="text-muted-foreground mt-1 text-lg">{t('compliance.headline.attention', { notes: notes.join(', ') })}</p>}
    </div>
  );
}
