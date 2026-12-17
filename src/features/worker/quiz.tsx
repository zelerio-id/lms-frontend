import { useEffect, useState } from 'react';
import { useStartAttempt, useSubmitAttempt, type AttemptResult, type WorkerAttempt, type WorkerQuizSummary } from '@/api/worker-courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { countdown, quizRulesText } from '@/lib/courses';
import { CircleCheck, Clock, ListChecks, Maximize2, OctagonX, Timer } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Callout, Chip, ItemCard } from './cards';
import { cn } from '@/lib/utils';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

const clock = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

/** The quiz of a course on the worker's phone: rules, attempts, taking it and the result. */
export function WorkerQuiz({
  enrolmentId,
  quiz,
  lessonsDone,
  completed,
  closed = false,
  onTakingChange,
}: {
  enrolmentId: string;
  quiz: WorkerQuizSummary;
  lessonsDone: boolean;
  completed: boolean;
  /** A classroom test the instructor has closed: the result stays, the start button goes. */
  closed?: boolean;
  /** Tells the player a quiz is open, so it can step aside and leave the questions alone on the page. */
  onTakingChange?: (taking: boolean) => void;
}) {
  const { t } = useTranslation();
  const start = useStartAttempt(enrolmentId);
  const [attempt, setAttempt] = useState<WorkerAttempt | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const taking = attempt !== null;
  useEffect(() => {
    onTakingChange?.(taking);
    return () => onTakingChange?.(false);
  }, [taking, onTakingChange]);

  if (attempt) {
    return (
      <Taking
        enrolmentId={enrolmentId}
        attempt={attempt}
        onResult={(r) => {
          setAttempt(null);
          setResult(r);
        }}
      />
    );
  }

  const blocked = !lessonsDone
    ? t('worker.quiz.doLessons')
    : quiz.attemptsLeft === 0
      ? t('worker.quiz.noAttempts')
      : quiz.availableAt
        ? t('worker.quiz.retryAt', { time: clock.format(new Date(quiz.availableAt)) })
        : null;

  const passed = quiz.passed || completed;
  return (
    <section className="grid gap-3">
      <ItemCard icon={ListChecks} tone={passed ? 'ok' : blocked ? 'neutral' : 'info'} title={t('worker.quiz.title', { title: quiz.title })} meta={quizRulesText(quiz)}>
        {quiz.attempts.map((a) => (
          <Chip key={a.number} icon={a.passed ? CircleCheck : OctagonX} tone={a.passed ? 'ok' : 'bad'}>
            {t('worker.quiz.attempt', { number: a.number, score: a.score, result: a.passed ? t('worker.quiz.passedShort') : a.timedOut ? t('worker.quiz.timedOutShort') : t('worker.quiz.failedShort') })}
          </Chip>
        ))}
      </ItemCard>
      {result && <ResultView result={result} />}
      {passed ? (
        <Callout icon={CircleCheck} tone="ok" title={t('worker.quiz.passed')} />
      ) : closed ? null : (
        <>
          {blocked && (
            <Chip icon={Clock} tone="warn" className="justify-self-start">
              {blocked}
            </Chip>
          )}
          <ErrorBox error={start.error} />
          <Button
            size="lg"
            className="h-14 text-lg"
            disabled={blocked !== null || start.isPending}
            onClick={() => start.mutate(undefined, { onSuccess: (a) => { setResult(null); setAttempt(a); } })}
          >
            {quiz.open ? t('worker.quiz.resume') : t('worker.quiz.start')}
          </Button>
        </>
      )}
    </section>
  );
}

/** The pre-test: asked once before the lessons open, with nothing to pass. */
export function WorkerPreTest({ enrolmentId, onTakingChange }: { enrolmentId: string; onTakingChange: (taking: boolean) => void }) {
  const { t } = useTranslation();
  const start = useStartAttempt(enrolmentId, 'PRE');
  const [attempt, setAttempt] = useState<WorkerAttempt | null>(null);
  const taking = attempt !== null;
  useEffect(() => {
    onTakingChange(taking);
    return () => onTakingChange(false);
  }, [taking, onTakingChange]);

  if (attempt) return <Taking enrolmentId={enrolmentId} attempt={attempt} onResult={() => setAttempt(null)} />;
  return (
    <section className="grid gap-3">
      <ItemCard icon={ListChecks} tone="info" title={t('worker.preTest.title')} meta={t('worker.preTest.hint')} />
      <ErrorBox error={start.error} />
      <Button size="lg" className="h-14 text-lg" disabled={start.isPending} onClick={() => start.mutate(undefined, { onSuccess: setAttempt })}>
        {t('worker.preTest.start')}
      </Button>
    </section>
  );
}

function Taking({ enrolmentId, attempt, onResult }: { enrolmentId: string; attempt: WorkerAttempt; onResult: (result: AttemptResult) => void }) {
  const { t } = useTranslation();
  const submit = useSubmitAttempt(enrolmentId);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [now, setNow] = useState(() => Date.now());

  function send() {
    submit.mutate({ attemptId: attempt.id, answers }, { onSuccess: onResult });
  }

  useEffect(() => {
    if (!attempt.deadline) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [attempt.deadline]);

  const answered = attempt.questions.filter((q) => (answers[q.id] ?? []).length > 0).length;

  // Time is up: send what there is. The server is the one that decides whether it counts.
  const over = attempt.deadline !== null && new Date(attempt.deadline).getTime() <= now;
  useEffect(() => {
    if (over && !submit.isPending && !submit.isSuccess) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  function choose(questionId: string, optionId: string, multiple: boolean, on: boolean) {
    setAnswers((current) => {
      const had = current[questionId] ?? [];
      const next = multiple ? (on ? [...had, optionId] : had.filter((id) => id !== optionId)) : [optionId];
      return { ...current, [questionId]: next };
    });
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <div className="bg-background sticky top-0 z-10 grid gap-2 border-b py-2">
        <div className="flex items-center justify-between gap-2 text-lg font-semibold">
          <span>
            {t('worker.quiz.answered', { answered, total: attempt.questions.length })}
          </span>
          {attempt.deadline && (
            <span role="timer" className="flex items-center gap-1.5">
              <Timer className="size-5" aria-hidden /> {countdown(attempt.deadline, now)}
            </span>
          )}
        </div>
        <div className="bg-muted h-2 w-full overflow-hidden" aria-hidden>
          <div className="bg-primary h-full" style={{ width: `${Math.round((answered / Math.max(1, attempt.questions.length)) * 100)}%` }} />
        </div>
      </div>
      {attempt.questions.map((q, index) => (
        <fieldset key={q.id} className="bg-card grid gap-3 border px-3 py-3">
          <legend className="sr-only">{t('worker.quiz.question', { number: index + 1 })}</legend>
          <div className="flex items-start gap-3">
            <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center text-lg font-semibold">{index + 1}</span>
            <p className="text-lg leading-snug font-semibold">{q.text}</p>
          </div>
          {q.kind === 'MULTIPLE' && <Chip className="justify-self-start">{t('worker.quiz.pickAll')}</Chip>}
          <div className={cn('grid gap-3', q.options.some((o) => o.imageUrl) && 'grid-cols-2')}>
          {q.options.map((o, position) => {
            const multiple = q.kind === 'MULTIPLE';
            const on = (answers[q.id] ?? []).includes(o.id);
            if (q.options.some((x) => x.imageUrl)) {
              return <PictureOption key={o.id} option={o} number={position + 1} name={q.id} multiple={multiple} on={on} onChange={(checked) => choose(q.id, o.id, multiple, checked)} />;
            }
            return (
              <label
                key={o.id}
                className={cn('flex min-h-14 items-center gap-3 border px-3 py-2 text-lg', on ? 'border-primary bg-primary/10 font-medium' : 'border-border')}
              >
                <input
                  className="size-6 shrink-0"
                  type={multiple ? 'checkbox' : 'radio'}
                  name={q.id}
                  checked={on}
                  onChange={(e) => choose(q.id, o.id, multiple, e.target.checked)}
                />
                {o.text}
              </label>
            );
          })}
          </div>
        </fieldset>
      ))}
      <ErrorBox error={submit.error} />
      <Button type="submit" size="lg" className="h-14 text-lg" disabled={submit.isPending}>
        {submit.isPending ? t('worker.quiz.submitting') : t('worker.quiz.submit')}
      </Button>
    </form>
  );
}

/** An answer in a question that has pictures: tapping the tile chooses it, the corner button enlarges. */
function PictureOption({ option, number, name, multiple, on, onChange }: { option: WorkerAttempt['questions'][number]['options'][number]; number: number; name: string; multiple: boolean; on: boolean; onChange: (checked: boolean) => void }) {
  const { t } = useTranslation();
  const [large, setLarge] = useState(false);
  const label = option.text || t('worker.quiz.optionPicture', { number });
  return (
    <div className={cn('relative min-w-0 border', on ? 'border-primary bg-primary/10 ring-primary ring-2' : 'border-border')}>
      <label className="flex h-full flex-col">
        {option.imageUrl && <img src={option.imageUrl} alt="" className="bg-muted aspect-square w-full object-contain" />}
        <span className="flex min-h-14 items-center gap-2 px-2 py-2 text-lg">
          <input className="size-6 shrink-0" type={multiple ? 'checkbox' : 'radio'} name={name} checked={on} onChange={(e) => onChange(e.target.checked)} />
          <span className={cn('min-w-0 break-words', on && 'font-medium')}>{label}</span>
        </span>
      </label>
      {option.imageUrl && (
        <>
          <Button type="button" size="icon" variant="outline" className="bg-background absolute top-1 right-1 size-11" aria-label={t('worker.quiz.enlarge', { number })} onClick={() => setLarge(true)}>
            <Maximize2 className="size-5" />
          </Button>
          <Dialog open={large} onOpenChange={setLarge}>
            <DialogContent className="p-2 pt-12" aria-describedby={undefined}>
              <DialogTitle className="sr-only">{label}</DialogTitle>
              <img src={option.imageUrl} alt={label} className="max-h-[75dvh] w-full object-contain" />
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}

function ResultView({ result }: { result: AttemptResult }) {
  const { t } = useTranslation();
  return (
    <Callout
      icon={result.passed ? CircleCheck : OctagonX}
      tone={result.passed ? 'ok' : 'bad'}
      title={result.passed ? t('worker.quiz.passedScore', { score: result.score }) : result.timedOut ? t('worker.quiz.timedOut') : t('worker.quiz.failedScore', { score: result.score })}
    >
      <p>{t('worker.quiz.passMark', { mark: result.passMark })}</p>
      {!result.passed && result.attemptsLeft !== null && <p>{t('worker.quiz.attemptsLeft', { count: result.attemptsLeft })}</p>}
      {result.wrong && result.wrong.length > 0 && (
        <div>
          <p className="font-semibold">{t('worker.quiz.wrong')}</p>
          <ul className="list-disc pl-5">
            {result.wrong.map((w) => (
              <li key={w.text}>{w.text}</li>
            ))}
          </ul>
        </div>
      )}
    </Callout>
  );
}
