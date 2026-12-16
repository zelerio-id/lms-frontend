import { Trans, useTranslation } from 'react-i18next';
import type { StateCounts } from '@/api/dashboard';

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
