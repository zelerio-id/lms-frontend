import { Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCourseFeedback } from '@/api/course-feedback';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { intlLocale } from '@/i18n';
import { formatDay } from '@/lib/credentials';

const SHOWN = 5;
const average = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** On a published course: what the workers who finished it thought of it. For tenant admins. */
export function FeedbackPanel({ tenantId, courseId }: { tenantId: string; courseId: string }) {
  const { t } = useTranslation();
  const feedback = useCourseFeedback(tenantId, courseId);
  const [all, setAll] = useState(false);
  const data = feedback.data;
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-lg font-semibold">{t('courses.admin.feedback.heading')}</h3>
      <ErrorBox error={feedback.error} />
      {data && data.count === 0 && <p className="text-muted-foreground text-sm">{t('courses.admin.feedback.none')}</p>}
      {data && data.average !== null && (
        <>
          <p className="mb-3 flex items-center gap-2">
            <Star className="fill-foreground size-6" aria-hidden />
            <span className="text-xl font-semibold tabular-nums">{average.format(data.average)}</span>
            <span className="text-muted-foreground">{t('courses.admin.feedback.count', { count: data.count })}</span>
          </p>
          {data.comments.length > 0 && (
            <ul className="grid max-w-2xl divide-y border-y">
              {(all ? data.comments : data.comments.slice(0, SHOWN)).map((row) => (
                <li key={row.id} className="grid gap-1 py-3">
                  <p className="break-words whitespace-pre-wrap">{row.comment}</p>
                  <p className="text-muted-foreground text-sm">
                    {t('courses.admin.feedback.rating', { rating: row.rating })} · {row.person.name} ({row.person.workerId}) · {formatDay(row.date)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {!all && data.comments.length > SHOWN && (
            <Button variant="link" className="h-auto p-0 pt-2" onClick={() => setAll(true)}>
              {t('courses.admin.feedback.showAll', { count: data.comments.length })}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
