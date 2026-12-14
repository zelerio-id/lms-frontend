import { useEffect, useState } from 'react';
import { useStartAttempt, useSubmitAttempt, type AttemptResult, type WorkerAttempt, type WorkerQuizSummary } from '@/api/worker-courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { countdown, quizRulesText } from '@/lib/courses';
import { CircleCheck, Clock, ListChecks, OctagonX, Timer } from 'lucide-react';
import { Callout, Chip, ItemCard } from './cards';
import { cn } from '@/lib/utils';

const clock = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

/** The quiz of a course on the worker's phone: rules, attempts, taking it and the result. */
export function WorkerQuiz({
  enrolmentId,
  quiz,
  lessonsDone,
  completed,
  onTakingChange,
}: {
  enrolmentId: string;
  quiz: WorkerQuizSummary;
  lessonsDone: boolean;
  completed: boolean;
  /** Tells the player a quiz is open, so it can step aside and leave the questions alone on the page. */
  onTakingChange?: (taking: boolean) => void;
}) {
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
    ? 'Selesaikan semua pelajaran dulu.'
    : quiz.attemptsLeft === 0
      ? 'Kesempatanmu habis. Hubungi admin.'
      : quiz.availableAt
        ? `Bisa dicoba lagi ${clock.format(new Date(quiz.availableAt))}.`
        : null;

  const passed = quiz.passed || completed;
  return (
    <section className="grid gap-3">
      <ItemCard icon={ListChecks} tone={passed ? 'ok' : blocked ? 'neutral' : 'info'} title={`Kuis: ${quiz.title}`} meta={quizRulesText(quiz)}>
        {quiz.attempts.map((a) => (
          <Chip key={a.number} icon={a.passed ? CircleCheck : OctagonX} tone={a.passed ? 'ok' : 'bad'}>
            Percobaan {a.number}: {a.score} · {a.passed ? 'lulus' : a.timedOut ? 'waktu habis' : 'belum lulus'}
          </Chip>
        ))}
      </ItemCard>
      {result && <ResultView result={result} />}
      {passed ? (
        <Callout icon={CircleCheck} tone="ok" title="Kamu lulus kuis ini" />
      ) : (
        <>
          {blocked && (
            <Chip icon={Clock} tone="warn" className="justify-self-start">
              {blocked}
            </Chip>
          )}
          <ErrorBox error={start.error} />
          <Button
            size="lg"
            className="h-12 text-base"
            disabled={blocked !== null || start.isPending}
            onClick={() => start.mutate(undefined, { onSuccess: (a) => { setResult(null); setAttempt(a); } })}
          >
            {quiz.open ? 'Lanjutkan kuis' : 'Mulai kuis'}
          </Button>
        </>
      )}
    </section>
  );
}

function Taking({ enrolmentId, attempt, onResult }: { enrolmentId: string; attempt: WorkerAttempt; onResult: (result: AttemptResult) => void }) {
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
        <div className="flex items-center justify-between gap-2 text-base font-semibold">
          <span>
            Terjawab {answered} dari {attempt.questions.length}
          </span>
          {attempt.deadline && (
            <span role="timer" className="flex items-center gap-1.5">
              <Timer className="size-5" aria-hidden /> {countdown(attempt.deadline, now)}
            </span>
          )}
        </div>
        <div className="bg-muted h-2 w-full overflow-hidden rounded-full" aria-hidden>
          <div className="bg-primary h-full" style={{ width: `${Math.round((answered / Math.max(1, attempt.questions.length)) * 100)}%` }} />
        </div>
      </div>
      {attempt.questions.map((q, index) => (
        <fieldset key={q.id} className="bg-card grid gap-3 rounded-xl border p-4 shadow-xs">
          <legend className="sr-only">Soal {index + 1}</legend>
          <div className="flex items-start gap-3">
            <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-base font-bold">{index + 1}</span>
            <p className="text-base leading-snug font-semibold">{q.text}</p>
          </div>
          {q.kind === 'MULTIPLE' && <Chip className="justify-self-start">Pilih semua yang benar</Chip>}
          {q.options.map((o) => {
            const multiple = q.kind === 'MULTIPLE';
            const on = (answers[q.id] ?? []).includes(o.id);
            return (
              <label
                key={o.id}
                className={cn('flex min-h-12 items-center gap-3 rounded-lg border-2 px-3 py-2 text-base', on ? 'border-primary bg-primary/10 font-medium' : 'border-border')}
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
        </fieldset>
      ))}
      <ErrorBox error={submit.error} />
      <Button type="submit" size="lg" className="h-12 text-base" disabled={submit.isPending}>
        {submit.isPending ? 'Mengirim…' : 'Kirim jawaban'}
      </Button>
    </form>
  );
}

function ResultView({ result }: { result: AttemptResult }) {
  return (
    <Callout
      icon={result.passed ? CircleCheck : OctagonX}
      tone={result.passed ? 'ok' : 'bad'}
      title={result.passed ? `Lulus! Nilai ${result.score}` : result.timedOut ? 'Waktu habis' : `Belum lulus. Nilai ${result.score}`}
    >
      <p>Nilai minimal {result.passMark}.</p>
      {!result.passed && result.attemptsLeft !== null && <p>Sisa kesempatan: {result.attemptsLeft}.</p>}
      {result.wrong && result.wrong.length > 0 && (
        <div>
          <p className="font-semibold">Yang masih salah:</p>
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
