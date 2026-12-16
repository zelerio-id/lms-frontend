import { ArrowLeft, HardHat, CalendarClock, CheckCircle2, CircleCheck, Circle, ClipboardCheck, Film, Lock, SquarePlay, Type, Wrench } from 'lucide-react';
import { useState } from 'react';
import { useCompleteLesson, useLessonFile, useSignUpForCourse, useWorkerCatalog, useWorkerCourse, useWorkerCourses } from '@/api/worker-courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { LessonType } from '@/api/courses';
import { progressText, youtubeEmbedUrl, youtubeWatchUrl } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';
import { WorkerQuiz } from './quiz';
import { Callout, Chip, ItemCard, SectionHeading } from './cards';
import { todayInJakarta } from '@/lib/credentials';
import { useTranslation } from 'react-i18next';

const icons = { TEXT: Type, PDF: ClipboardCheck, VIDEO: Film, YOUTUBE: SquarePlay } as const;

/** "Kursusku" on a worker's page: what was assigned, how far along they are, and what they may sign up for. */
export function WorkerCourseList({ onOpen }: { onOpen: (enrolmentId: string) => void }) {
  const { t } = useTranslation();
  const list = useWorkerCourses();
  const rows = list.data ?? [];
  if (list.isLoading) return <Skeleton className="h-16 w-full" />;
  if (list.error) return <ErrorBox error={list.error} />;
  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <SectionHeading icon={HardHat} count={rows.length}>
          {t('worker.courses.mine')}
        </SectionHeading>
        {rows.length === 0 ? (
          <p className="text-muted-foreground text-lg">{t('worker.courses.none')}</p>
        ) : (
          <ul className="grid gap-3">
            {rows.map((row) => (
              <li key={row.enrolmentId}>
                <ItemCard
                  icon={row.completedOn ? CheckCircle2 : HardHat}
                  tone={row.completedOn ? 'ok' : row.waitingFor.length > 0 ? 'neutral' : 'info'}
                  title={row.title}
                  meta={row.completedOn ? t('worker.courses.completedOn', { date: formatDay(row.completedOn) }) : progressText(row.lessonsDone, row.lessonsTotal)}
                  onClick={() => onOpen(row.enrolmentId)}
                  locked={row.waitingFor.length > 0}
                >
                  {!row.completedOn && <ProgressBar done={row.lessonsDone} total={row.lessonsTotal} />}
                  {!row.completedOn && row.dueOn && <DueChip dueOn={row.dueOn} />}
                  {row.waitingFor.length > 0 && (
                    <Chip icon={Lock} tone="warn">
                      {t('worker.courses.doFirst', { items: row.waitingFor.join(', ') })}
                    </Chip>
                  )}
                </ItemCard>
              </li>
            ))}
          </ul>
        )}
      </section>
      <WorkerCatalog onOpen={onOpen} />
    </div>
  );
}

function DueChip({ dueOn }: { dueOn: string }) {
  const { t } = useTranslation();
  const late = dueOn < todayInJakarta();
  return (
    <Chip icon={CalendarClock} tone="warn" className="justify-self-start">
      {t(late ? 'worker.courses.late' : 'worker.courses.due', { date: formatDay(dueOn) })}
    </Chip>
  );
}

/** Courses the worker may take up on their own. */
function WorkerCatalog({ onOpen }: { onOpen: (enrolmentId: string) => void }) {
  const { t } = useTranslation();
  const catalog = useWorkerCatalog();
  const signUp = useSignUpForCourse();
  const rows = catalog.data ?? [];
  if (catalog.isLoading) return <Skeleton className="h-16 w-full" />;
  if (catalog.error) return <ErrorBox error={catalog.error} />;
  if (rows.length === 0) return null;
  return (
    <section className="grid gap-3">
      <SectionHeading icon={Wrench}>{t('worker.courses.available')}</SectionHeading>
      {signUp.error && <ErrorBox error={signUp.error} />}
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.courseId}>
            <ItemCard icon={Wrench} title={row.title} meta={`${t('worker.courses.lessons', { count: row.lessonsTotal })}${row.hasQuiz ? t('worker.courses.withQuiz') : ''}`}>
              {row.prerequisites.length > 0 && (
                <Chip icon={Lock} tone="warn">
                  {t('worker.courses.doFirst', { items: row.prerequisites.join(', ') })}
                </Chip>
              )}
              <Button
                className="mt-3 h-11 min-h-11! w-full text-base!"
                disabled={signUp.isPending || row.prerequisites.length > 0}
                onClick={() => signUp.mutate(row.courseId, { onSuccess: (done) => onOpen(done.enrolmentId) })}
              >
                {t('worker.courses.signUp')}
              </Button>
            </ItemCard>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The course player: lessons in order, each opened and marked done by the worker. */
export function WorkerCoursePlayer({ enrolmentId, onBack }: { enrolmentId: string; onBack: () => void }) {
  const { t } = useTranslation();
  const course = useWorkerCourse(enrolmentId);
  const [openId, setOpenId] = useState<string | null>(null);
  const [taking, setTaking] = useState(false);
  const data = course.data;
  if (course.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return <ErrorBox error={course.error} />;
  const done = data.lessons.filter((l) => l.completed).length;
  const lesson = data.lessons.find((l) => l.id === openId) ?? null;
  const next = data.lessons.find((l) => !l.completed) ?? null;

  return (
    <div className="grid gap-6">
      <div className={taking ? 'hidden' : 'contents'}>
      <Button variant="ghost" size="lg" className="h-14 justify-self-start text-lg" onClick={lesson ? () => setOpenId(null) : onBack}>
        <ArrowLeft className="size-4" aria-hidden /> {lesson ? t('worker.courses.lessonList') : t('worker.courses.back')}
      </Button>
      <div className="grid gap-2">
        <h2 className="text-2xl font-semibold">{data.title}</h2>
        <p className="text-muted-foreground text-lg">{data.completedOn ? t('worker.courses.completedOn', { date: formatDay(data.completedOn) }) : progressText(done, data.lessons.length)}</p>
        {!data.completedOn && <ProgressBar done={done} total={data.lessons.length} />}
        {!data.completedOn && data.dueOn && <DueChip dueOn={data.dueOn} />}
      </div>
      {data.waitingFor.length > 0 && (
        <p className="bg-muted px-3 py-3 text-lg" role="status">
          {t('worker.courses.opensAfter', { items: data.waitingFor.join(', ') })}
        </p>
      )}
      {data.completedOn && (
        <Callout icon={CircleCheck} tone="ok" title={t('worker.courses.finished')} />
      )}
      {!lesson && next && data.waitingFor.length === 0 && (
        <Button size="lg" className="h-14 text-lg" onClick={() => setOpenId(next.id)}>
          {done === 0 ? t('worker.courses.start') : t('worker.courses.continue')}: {next.title}
        </Button>
      )}
      {lesson ? (
        <LessonView key={lesson.id} enrolmentId={enrolmentId} lesson={lesson} onDone={() => setOpenId(data.lessons.find((l) => !l.completed && l.id !== lesson.id)?.id ?? null)} />
      ) : (
        <ol className="grid gap-3">
          {data.lessons.map((l, index) => (
            <li key={l.id}>
              <ItemCard
                icon={icons[l.type]}
                tone={l.completed ? 'ok' : 'neutral'}
                title={`${index + 1}. ${l.title}`}
                meta={l.completed ? t('worker.courses.lessonDone') : t(`worker.courses.lessonTypes.${l.type}`)}
                onClick={() => setOpenId(l.id)}
                locked={data.waitingFor.length > 0 && !l.completed}
                trailing={l.completed ? <CheckCircle2 className="size-6 shrink-0 text-emerald-700 dark:text-emerald-400" aria-label={t('worker.courses.lessonDone')} /> : <Circle className="text-muted-foreground size-6 shrink-0" aria-label={t('worker.courses.lessonNotDone')} />}
              />
            </li>
          ))}
        </ol>
      )}
      </div>
      {!lesson && data.quiz && (
        <WorkerQuiz enrolmentId={enrolmentId} quiz={data.quiz} lessonsDone={done === data.lessons.length} completed={data.completedOn !== null} onTakingChange={setTaking} />
      )}
    </div>
  );
}

/** A thin bar under a course title; the words carry the number, the bar only helps the eye. */
function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div className="bg-muted h-2 w-full overflow-hidden" aria-hidden>
      <div className="bg-primary h-full" style={{ width: `${total === 0 ? 0 : Math.round((done / total) * 100)}%` }} />
    </div>
  );
}

function LessonView({ enrolmentId, lesson, onDone }: { enrolmentId: string; lesson: { id: string; title: string; type: LessonType; body: string | null; completed: boolean }; onDone: () => void }) {
  const { t } = useTranslation();
  const file = useLessonFile(enrolmentId);
  const complete = useCompleteLesson(enrolmentId);
  return (
    <div className="grid gap-4">
      <h3 className="text-2xl font-semibold">{lesson.title}</h3>
      <ErrorBox error={file.error ?? complete.error} />
      {lesson.type === 'TEXT' && <p className="text-lg whitespace-pre-wrap">{lesson.body}</p>}
      {lesson.type === 'PDF' && (
        <Button
          variant="outline"
          disabled={file.isPending}
          onClick={() => file.mutate(lesson.id, { onSuccess: (link) => window.open(link.url, '_blank', 'noopener') })}
        >
          {t('worker.courses.openPdf')}
        </Button>
      )}
      {lesson.type === 'YOUTUBE' && lesson.body && (
        <div className="grid gap-2">
          <iframe
            src={youtubeEmbedUrl(lesson.body)}
            title={lesson.title}
            className="aspect-video w-full bg-black"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
          />
          <a className="text-muted-foreground text-lg underline" href={youtubeWatchUrl(lesson.body)} target="_blank" rel="noopener noreferrer">
            {t('worker.courses.youtubeFallback')}
          </a>
        </div>
      )}
      {lesson.type === 'VIDEO' &&
        (file.data ? (
          // A link that lives a few minutes; no download button, and a refresh asks for a new one.
          <video src={file.data.url} controls controlsList="nodownload" playsInline className="w-full bg-black" />
        ) : (
          <Button variant="outline" disabled={file.isPending} onClick={() => file.mutate(lesson.id)}>
            {t('worker.courses.playVideo')}
          </Button>
        ))}
      <Button
        disabled={complete.isPending || lesson.completed}
        onClick={() => complete.mutate(lesson.id, { onSuccess: onDone })}
      >
        {lesson.completed ? t('worker.courses.alreadyDone') : t('worker.courses.markDone')}
      </Button>
    </div>
  );
}
