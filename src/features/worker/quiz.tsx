import { useEffect, useState } from 'react';
import { useStartAttempt, useSubmitAttempt, type AttemptResult, type WorkerAttempt, type WorkerQuizSummary } from '@/api/worker-courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { countdown, quizRulesText } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';

const clock = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

/** The quiz of a course on the worker's phone: rules, attempts, taking it and the result. */
export function WorkerQuiz({ enrolmentId, quiz, lessonsDone, completed }: { enrolmentId: string; quiz: WorkerQuizSummary; lessonsDone: boolean; completed: boolean }) {
  const start = useStartAttempt(enrolmentId);
  const [attempt, setAttempt] = useState<WorkerAttempt | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);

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

  return (
    <section className="grid gap-2 rounded-md border p-3">
      <h3 className="text-base font-semibold">Kuis: {quiz.title}</h3>
      <p className="text-muted-foreground text-base">{quizRulesText(quiz)}</p>
      {result && <ResultView result={result} />}
      {quiz.attempts.length > 0 && (
        <ul className="text-muted-foreground text-base">
          {quiz.attempts.map((a) => (
            <li key={a.number}>
              Percobaan {a.number}: nilai {a.score}, {a.passed ? 'lulus' : a.timedOut ? 'waktu habis' : 'belum lulus'} ({formatDay(a.submittedAt.slice(0, 10))})
            </li>
          ))}
        </ul>
      )}
      {quiz.passed || completed ? (
        <p className="text-base font-medium text-emerald-700 dark:text-emerald-400">Kamu lulus kuis ini.</p>
      ) : (
        <>
          {blocked && <p className="text-muted-foreground text-base">{blocked}</p>}
          <ErrorBox error={start.error} />
          <Button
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
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {attempt.deadline && (
        <p className="bg-background sticky top-0 z-10 py-1 text-base font-semibold" role="timer">
          Sisa waktu {countdown(attempt.deadline, now)}
        </p>
      )}
      {attempt.questions.map((q, index) => (
        <fieldset key={q.id} className="grid gap-2 rounded-md border p-3">
          <legend className="px-1 text-base font-medium">
            {index + 1}. {q.text}
          </legend>
          {q.kind === 'MULTIPLE' && <p className="text-muted-foreground text-base">Pilih semua yang benar.</p>}
          {q.options.map((o) => {
            const multiple = q.kind === 'MULTIPLE';
            return (
              <label key={o.id} className="flex min-h-12 items-center gap-3 rounded-md border px-3 py-2 text-base">
                <input
                  className="size-6 shrink-0"
                  type={multiple ? 'checkbox' : 'radio'}
                  name={q.id}
                  checked={(answers[q.id] ?? []).includes(o.id)}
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
    <div className={`rounded-md p-3 text-base ${result.passed ? 'bg-emerald-600 text-white' : 'bg-muted'}`} role="status">
      <p className="font-medium">
        {result.timedOut ? 'Waktu habis.' : `Nilai ${result.score} (minimal ${result.passMark}).`} {result.passed ? 'Kamu lulus!' : 'Belum lulus.'}
      </p>
      {!result.passed && result.attemptsLeft !== null && <p>Sisa kesempatan: {result.attemptsLeft}.</p>}
      {result.wrong && result.wrong.length > 0 && (
        <p className="mt-1">Yang masih salah: {result.wrong.map((w) => w.text).join('; ')}</p>
      )}
    </div>
  );
}
