import { MessageSquare, Pencil, Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Feedback, useSaveFeedback, useWorkerFeedback } from '@/api/course-feedback';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { SectionHeading } from './cards';

const STARS = [1, 2, 3, 4, 5];

/** On a finished course: the worker's rating of it. Offered, never required; once sent it can be changed. */
export function WorkerFeedback({ enrolmentId }: { enrolmentId: string }) {
  const { t } = useTranslation();
  const feedback = useWorkerFeedback(enrolmentId);
  const [editing, setEditing] = useState(false);
  if (feedback.isLoading) return null;
  if (feedback.data === undefined) return <ErrorBox error={feedback.error} />;
  const sent = feedback.data;
  return (
    <section className="grid gap-3">
      <SectionHeading icon={MessageSquare}>{t('worker.feedback.heading')}</SectionHeading>
      {sent && !editing ? (
        <div className="bg-card grid gap-3 border px-3 py-3">
          <p className="flex items-center gap-2" aria-label={t('worker.feedback.stars', { count: sent.rating })}>
            {STARS.map((n) => (
              <Star key={n} className={cn('size-8', n <= sent.rating ? 'fill-primary' : 'text-muted-foreground')} aria-hidden />
            ))}
          </p>
          {sent.comment && <p className="text-lg break-words whitespace-pre-wrap">{sent.comment}</p>}
          <p className="text-muted-foreground text-lg">{t('worker.feedback.thanks')}</p>
          <Button variant="outline" size="lg" className="h-14 text-lg" onClick={() => setEditing(true)}>
            <Pencil aria-hidden />
            {t('worker.feedback.change')}
          </Button>
        </div>
      ) : (
        <FeedbackForm enrolmentId={enrolmentId} sent={sent} onDone={() => setEditing(false)} />
      )}
    </section>
  );
}

function FeedbackForm({ enrolmentId, sent, onDone }: { enrolmentId: string; sent: Feedback | null; onDone: () => void }) {
  const { t } = useTranslation();
  const save = useSaveFeedback(enrolmentId);
  const [rating, setRating] = useState(sent?.rating ?? 0);
  const [comment, setComment] = useState(sent?.comment ?? '');
  return (
    <form
      className="bg-card grid gap-4 border px-3 py-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (rating > 0) save.mutate({ rating, comment: comment.trim() || null }, { onSuccess: onDone });
      }}
    >
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-lg">{t('worker.feedback.question')}</legend>
        <div className="grid grid-cols-5 gap-2">
          {STARS.map((n) => (
            <label key={n} className="has-focus-visible:ring-ring flex h-14 cursor-pointer items-center justify-center border has-checked:bg-muted has-focus-visible:ring-2">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={t('worker.feedback.stars', { count: n })} />
              <Star className={cn('size-9', n <= rating ? 'fill-primary' : 'text-muted-foreground')} aria-hidden />
            </label>
          ))}
        </div>
        {rating > 0 && <p className="text-muted-foreground text-lg">{t('worker.feedback.stars', { count: rating })}</p>}
      </fieldset>
      <label className="grid gap-2 text-lg">
        {t('worker.feedback.comment')}
        <Textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} rows={3} className="text-lg!" />
      </label>
      <ErrorBox error={save.error} />
      <Button type="submit" size="lg" className="h-14 text-lg" disabled={rating === 0 || save.isPending}>
        {t('worker.feedback.send')}
      </Button>
      {sent && (
        <Button type="button" variant="ghost" size="lg" className="h-14 text-lg" onClick={onDone}>
          {t('common.actions.cancel')}
        </Button>
      )}
    </form>
  );
}
