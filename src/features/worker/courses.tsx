import { ArrowLeft, ChevronRight, type LucideIcon, HardHat, CalendarClock, CheckCircle2, CircleCheck, ClipboardCheck, Film, ListTodo, Lock, SquarePlay, Type, Wrench } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { type WorkerCatalogRow, type WorkerCourse, type WorkerCourseRow, useCompleteLesson, useLessonFile, useSignUpForCourse, useWorkerCatalog, useWorkerCourse, useWorkerCourses } from '@/api/worker-courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { LessonType } from '@/api/courses';
import { effectivenessText, progressText, youtubeEmbedUrl, youtubeWatchUrl } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';
import { WorkerPreTest, WorkerQuiz } from './quiz';
import { WorkerFeedback } from './feedback';
import { COMPETENCIES_ENABLED } from '@/lib/features';
import { Callout, Chip, ItemCard, SectionHeading } from './cards';
import { todayInJakarta } from '@/lib/credentials';
import { useTranslation } from 'react-i18next';

const icons = { TEXT: Type, PDF: ClipboardCheck, VIDEO: Film, YOUTUBE: SquarePlay } as const;

/** "Kursusku" on a worker's page: what was assigned, how far along they are, and what they may sign up for. */
export function WorkerCourseList({ onOpen, all: showAll, onAllChange }: { onOpen: (enrolmentId: string) => void; all: boolean; onAllChange: (all: boolean) => void }) {
  const { t } = useTranslation();
  const list = useWorkerCourses();
  const catalog = useWorkerCatalog();
  const signUp = useSignUpForCourse();
  // One card per course: a retake hides the earlier completion, and of several completions only the newest shows.
  const rows = (list.data ?? []).filter((row, index, all) => {
    if (!row.completedOn) return true;
    return !all.some((other, at) => other.courseId === row.courseId && (!other.completedOn || other.completedOn > row.completedOn! || (other.completedOn === row.completedOn && at < index)));
  });
  const mine = new Set(rows.filter((row) => !row.classroom || row.completedOn).map((row) => row.courseId));
  const offered = catalog.data ?? [];
  const take = (courseId: string) => signUp.mutate(courseId, { onSuccess: (done) => onOpen(done.enrolmentId) });
  if (list.isLoading) return <Skeleton className="h-16 w-full" />;
  if (list.error) return <ErrorBox error={list.error} />;
  const section = (shown: WorkerCourseRow[]) => (
      <section className="grid gap-3">
        <SectionHeading icon={HardHat} count={rows.length}>
          {t('worker.courses.mine')}
        </SectionHeading>
        {rows.length === 0 ? (
          <p className="text-muted-foreground text-lg">{t('worker.courses.none')}</p>
        ) : (
          <ul className="grid gap-3">
            {shown.map((row) => (
              <li key={row.enrolmentId}>
                <CourseCard course={row} onOpen={() => onOpen(row.enrolmentId)} />
              </li>
            ))}
          </ul>
        )}
        {shown.length < rows.length && (
          <Button variant="ghost" className="h-11! min-h-11! justify-self-center px-3 text-base! underline underline-offset-4" onClick={() => onAllChange(true)}>
            {t('worker.courses.showAll')}
          </Button>
        )}
      </section>
  );
  if (showAll)
    return (
      <div className="grid gap-4">
        <Button variant="ghost" size="lg" className="h-14 justify-self-start text-lg" onClick={() => onAllChange(false)}>
          <ArrowLeft className="size-4" aria-hidden /> {t('worker.courses.back')}
        </Button>
        {section(rows)}
      </div>
    );
  return (
    <div className="grid gap-6">
      {signUp.error && <ErrorBox error={signUp.error} />}
      {section(rows.slice(0, 3))}
      {catalog.isLoading ? (
        <Skeleton className="h-16 w-full" />
      ) : catalog.error ? (
        <ErrorBox error={catalog.error} />
      ) : (
        <WorkerCatalog rows={offered.filter((c) => !mine.has(c.courseId))} disabled={signUp.isPending} onSignUp={take} />
      )}
    </div>
  );
}

/**
 * The courses on the worker's home page, the first thing it is for: the one to
 * continue as a large card, the other unfinished ones under it. A course that
 * can be opened now comes before a locked one, then the nearest deadline, then
 * the one already begun.
 */
export function WorkerHomeCourses({ onOpen, onShowAll }: { onOpen: (enrolmentId: string) => void; onShowAll: () => void }) {
  const { t } = useTranslation();
  const list = useWorkerCourses();
  if (list.isLoading) return <Skeleton className="h-48 w-full" />;
  if (list.error) return <ErrorBox error={list.error} />;
  const open = (list.data ?? [])
    .filter((row) => !row.completedOn)
    .sort(
      (a, b) =>
        Number(a.waitingFor.length > 0) - Number(b.waitingFor.length > 0) ||
        (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999') ||
        b.lessonsDone - a.lessonsDone,
    );
  const [first, ...rest] = open;
  if (!first)
    return (
      <section className="grid gap-3">
        <ItemCard icon={CheckCircle2} tone="ok" title={t('worker.courses.noneOpen')} meta={t('worker.courses.noneOpenHint')} />
        <Button variant="ghost" className="h-11! min-h-11! justify-self-center px-3 text-base! underline underline-offset-4" onClick={onShowAll}>
          {t('worker.courses.showAll')}
        </Button>
      </section>
    );
  return (
    <>
      <section className="grid gap-3">
        <SectionHeading icon={HardHat}>{t(first.lessonsDone > 0 ? 'worker.courses.continueTitle' : 'worker.courses.startTitle')}</SectionHeading>
        <ContinueCard course={first} onOpen={() => onOpen(first.enrolmentId)} />
      </section>
      <section className="grid gap-3">
        {rest.length > 0 && (
          <>
            <SectionHeading icon={ListTodo} count={rest.length}>
              {t('worker.courses.others')}
            </SectionHeading>
            <ul className="grid gap-3">
              {rest.slice(0, 3).map((row) => (
                <li key={row.enrolmentId}>
                  <CourseCard course={row} onOpen={() => onOpen(row.enrolmentId)} />
                </li>
              ))}
            </ul>
          </>
        )}
        <Button variant="ghost" className="h-11! min-h-11! justify-self-center px-3 text-base! underline underline-offset-4" onClick={onShowAll}>
          {t('worker.courses.showAll')}
        </Button>
      </section>
    </>
  );
}

const BAND = {
  open: 'bg-stone-800 text-stone-50 dark:bg-stone-700',
  done: 'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50',
  locked: 'bg-muted text-muted-foreground',
};

/** The top of a card for a course without a picture: a large icon on a block of the state's colour, with the state in words. */
function CardBand({ icon: Icon, look, label }: { icon: LucideIcon; look: keyof typeof BAND; label: string }) {
  return (
    <span className={cn('flex h-20 items-center justify-between gap-3 px-3', BAND[look])}>
      <Icon className="size-12 shrink-0" strokeWidth={1.5} aria-hidden />
      <span className="text-right text-base font-semibold">{label}</span>
    </span>
  );
}

/**
 * The course's picture, if it has one that loads (a link can have expired, or
 * there is no signal); otherwise the plain card is drawn.
 */
function usePicture(url: string | null) {
  const [broken, setBroken] = useState<string | null>(null);
  return { picture: url && url !== broken ? url : null, onBroken: () => setBroken(url) };
}

/**
 * A course's picture as a rounded card: the state in the top corner, title and
 * progress over a dark fade at the bottom. Buttons and chips go under it.
 */
function PictureFace({ src, onBroken, icon: Icon, label, warn, title, meta, progress }: { src: string; onBroken: () => void; icon: LucideIcon; label?: string; warn?: string; title: string; meta: string; progress?: { done: number; total: number } }) {
  return (
    <span className="relative isolate flex aspect-[2/1] w-full flex-col justify-end overflow-hidden rounded-[14px] text-left text-white">
      <img src={src} alt="" loading="lazy" onError={onBroken} className="absolute inset-0 -z-20 size-full object-cover" />
      <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/50 to-black/5" aria-hidden />
      {warn && (
        <span className="absolute top-2 right-2 left-2 flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-[10px] bg-amber-50 px-2 py-1 text-sm leading-tight font-semibold text-amber-950">
          <Lock className="size-4 shrink-0" aria-hidden />
          <span className="line-clamp-2">{warn}</span>
        </span>
      )}
      {label && !warn && (
        <span className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1 text-base font-semibold">
          <Icon className="size-5 shrink-0" aria-hidden />
          {label}
        </span>
      )}
      <span className="grid gap-1.5 p-3">
        <span className="line-clamp-2 text-xl leading-snug font-semibold break-words">{title}</span>
        <span className="text-base text-white/85">{meta}</span>
        {progress && <ProgressBar {...progress} />}
      </span>
    </span>
  );
}

/** One of the worker's courses as a card; the whole card opens it, unless it is still locked. */
function CourseCard({ course, onOpen }: { course: WorkerCourseRow; onOpen: () => void }) {
  const { t } = useTranslation();
  const done = course.completedOn !== null;
  const locked = !done && course.waitingFor.length > 0;
  const state = done ? 'done' : locked ? 'locked' : course.lessonsDone > 0 ? 'started' : 'fresh';
  const action = { done: 'view', locked: null, started: 'continueCourse', fresh: 'startCourse' } as const;
  const key = action[state];
  const { picture, onBroken } = usePicture(course.coverUrl);
  const icon = done ? CheckCircle2 : locked ? Lock : HardHat;
  const look = done ? 'done' : locked ? 'locked' : 'open';
  const label = t(`worker.courses.states.${state}`);
  const meta = done ? t('worker.courses.completedOn', { date: formatDay(course.completedOn!) }) : course.classroom ? t('worker.classroom.label') : progressText(course.lessonsDone, course.lessonsTotal);
  const progress = done || course.classroom ? undefined : { done: course.lessonsDone, total: course.lessonsTotal };
  const extras = (
    <>
      {!done && course.dueOn && <DueChip dueOn={course.dueOn} />}
      {locked && (
        <Chip icon={Lock} tone="warn" className="justify-self-start">
          {t('worker.courses.doFirst', { items: course.waitingFor.join(', ') })}
        </Chip>
      )}
    </>
  );
  if (picture)
    return (
      <button type="button" disabled={locked} onClick={onOpen} className="focus-visible:ring-ring grid w-full gap-2 rounded-[14px] text-left outline-none focus-visible:ring-2">
        <PictureFace src={picture} onBroken={onBroken} icon={icon} label={label} warn={locked ? t('worker.courses.doFirst', { items: course.waitingFor.join(', ') }) : undefined} title={course.title} meta={meta} progress={progress} />
        {!done && course.dueOn && <DueChip dueOn={course.dueOn} />}
      </button>
    );
  return (
    <button type="button" disabled={locked} onClick={onOpen} className="bg-card border-border focus-visible:ring-ring grid w-full border text-left outline-none focus-visible:ring-2">
      <CardBand icon={icon} look={look} label={label} />
      <span className="grid gap-3 px-3 py-3">
        <span className="text-xl leading-snug font-semibold break-words">{course.title}</span>
        <span className="grid gap-2">
          <span className="text-muted-foreground text-lg">{meta}</span>
          {progress && <ProgressBar {...progress} />}
        </span>
        {extras}
      </span>
      {key && (
        <span className="flex min-h-14 items-center justify-between border-t px-3 text-lg font-semibold">
          {t(`worker.courses.${key}`)}
          <ChevronRight className="size-7" aria-hidden />
        </span>
      )}
    </button>
  );
}

/** The course to continue, the first thing on the home page. */
function ContinueCard({ course, onOpen }: { course: WorkerCourseRow; onOpen: () => void }) {
  const { t } = useTranslation();
  const { picture, onBroken } = usePicture(course.coverUrl);
  const locked = course.waitingFor.length > 0;
  const extras = (
    <>
      {course.dueOn && <DueChip dueOn={course.dueOn} />}
      {locked && (
        <Chip icon={Lock} tone="warn" className="justify-self-start">
          {t('worker.courses.doFirst', { items: course.waitingFor.join(', ') })}
        </Chip>
      )}
    </>
  );
  const open = (className: string) => (
    <Button className={className} onClick={onOpen}>
      {t(locked ? 'worker.courses.view' : course.lessonsDone > 0 ? 'worker.courses.continueCourse' : 'worker.courses.startCourse')}
    </Button>
  );
  if (picture)
    return (
      <div className="grid gap-2">
        <div className="relative">
          <PictureFace src={picture} onBroken={onBroken} icon={HardHat} title={course.title} meta={course.classroom ? t('worker.classroom.label') : progressText(course.lessonsDone, course.lessonsTotal)} progress={course.classroom ? undefined : { done: course.lessonsDone, total: course.lessonsTotal }} />
          {open(CORNER_BUTTON)}
        </div>
        {extras}
      </div>
    );
  return (
    <div className="bg-card border-l-primary grid gap-4 border border-l-4 px-3 py-4">
      <h3 className="text-2xl leading-tight font-semibold break-words">{course.title}</h3>
      {course.classroom ? (
        <p className="text-lg">{t('worker.classroom.label')}</p>
      ) : (
        <div className="grid gap-2">
          <p className="text-lg">{progressText(course.lessonsDone, course.lessonsTotal)}</p>
          <ProgressBar done={course.lessonsDone} total={course.lessonsTotal} />
        </div>
      )}
      {extras}
      {open('h-14 text-lg font-semibold')}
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
function WorkerCatalog({ rows, disabled, onSignUp }: { rows: WorkerCatalogRow[]; disabled: boolean; onSignUp: (courseId: string) => void }) {
  const { t } = useTranslation();
  if (rows.length === 0) return null;
  return (
    <section className="grid gap-3">
      <SectionHeading icon={Wrench}>{t('worker.courses.available')}</SectionHeading>
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.courseId}>
            <CatalogCard course={row} disabled={disabled} onSignUp={() => onSignUp(row.courseId)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const CORNER_BUTTON = 'absolute top-2 right-2 h-11! min-h-11! rounded-[10px] px-3 text-base!';

/** A course the worker may take up, as a card with its sign-up button. */
function CatalogCard({ course, disabled, onSignUp }: { course: WorkerCatalogRow; disabled: boolean; onSignUp: () => void }) {
  const { t } = useTranslation();
  const { picture, onBroken } = usePicture(course.coverUrl);
  const label = t('worker.courses.lessons', { count: course.lessonsTotal }) + (course.hasQuiz ? t('worker.courses.withQuiz') : '');
  const waiting = course.prerequisites.length > 0 && (
    <Chip icon={Lock} tone="warn" className="justify-self-start">
      {t('worker.courses.doFirst', { items: course.prerequisites.join(', ') })}
    </Chip>
  );
  const signUp = (className: string) => (
    <Button className={className} disabled={disabled || course.prerequisites.length > 0} onClick={onSignUp}>
      {t('worker.courses.signUp')}
    </Button>
  );
  if (picture)
    return (
      <article className="grid gap-2">
        <div className="relative">
          <PictureFace src={picture} onBroken={onBroken} icon={Wrench} warn={course.prerequisites.length > 0 ? t('worker.courses.doFirst', { items: course.prerequisites.join(', ') }) : undefined} title={course.title} meta={label} />
          {course.prerequisites.length === 0 && signUp(CORNER_BUTTON)}
        </div>
      </article>
    );
  return (
    <article className="bg-card border-border border">
      <CardBand icon={Wrench} look="open" label={label} />
      <div className="grid gap-3 px-3 py-3">
        <h4 className="text-xl leading-snug font-semibold break-words">{course.title}</h4>
        {waiting}
        {signUp('h-14 w-full text-lg')}
      </div>
    </article>
  );
}

/** The course player: lessons in order, each opened and marked done by the worker. */
export function WorkerCoursePlayer({ enrolmentId, onBack }: { enrolmentId: string; onBack: () => void }) {
  const { t } = useTranslation();
  const course = useWorkerCourse(enrolmentId);
  const [openId, setOpenId] = useState<string | null>(null);
  const [taking, setTaking] = useState(false);
  const [takingPre, setTakingPre] = useState(false);
  const data = course.data;
  if (course.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return <ErrorBox error={course.error} />;
  const done = data.lessons.filter((l) => l.completed).length;
  const lesson = data.lessons.find((l) => l.id === openId) ?? null;
  const next = data.lessons.find((l) => !l.completed) ?? null;
  const preTestFirst = data.preTest?.required === true && data.waitingFor.length === 0;

  return (
    <div className="grid gap-6">
      <div className={taking || takingPre ? 'hidden' : 'contents'}>
      <Button variant="ghost" size="lg" className="h-14 justify-self-start text-lg" onClick={lesson ? () => setOpenId(null) : onBack}>
        <ArrowLeft className="size-4" aria-hidden /> {lesson ? t('worker.courses.lessonList') : t('worker.courses.back')}
      </Button>
      <div className="grid gap-2">
        <h2 className="text-2xl font-semibold">{data.title}</h2>
        <p className="text-muted-foreground text-lg">{data.completedOn ? t('worker.courses.completedOn', { date: formatDay(data.completedOn) }) : data.classroom ? t('worker.classroom.label') : progressText(done, data.lessons.length)}</p>
        {!data.completedOn && !data.classroom && <ProgressBar done={done} total={data.lessons.length} />}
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
      {COMPETENCIES_ENABLED && data.completedOn && !lesson && <WorkerFeedback enrolmentId={enrolmentId} />}
      {(data.scores.pre !== null || (data.classroom && data.scores.post !== null)) && !lesson && <Scores scores={data.scores} />}
      {data.classroom && !data.completedOn && !lesson && <ClassroomStatus course={data} />}
      {!lesson && next && data.waitingFor.length === 0 && !preTestFirst && !data.classroom && (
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
                locked={(data.waitingFor.length > 0 || preTestFirst) && !l.completed}
              />
            </li>
          ))}
        </ol>
      )}
      </div>
      {preTestFirst && <WorkerPreTest enrolmentId={enrolmentId} onTakingChange={setTaking} />}
      {/* Kept while an attempt is on screen, so the instructor closing the test does not take the questions away. */}
      {data.classroom && !lesson && !taking && (takingPre || (data.preTest && data.classroom.preTestOpen && data.scores.pre === null && !data.completedOn && !data.quiz?.open && !data.quiz?.attempts.length)) && (
        <WorkerPreTest enrolmentId={enrolmentId} onTakingChange={setTakingPre} />
      )}
      {data.classroom && !lesson && !takingPre && data.quiz && (taking || data.classroom.postTestOpen || data.quiz.open || data.quiz.attempts.length > 0) && (
        <WorkerQuiz enrolmentId={enrolmentId} quiz={data.quiz} lessonsDone completed={data.completedOn !== null} closed={!data.classroom.postTestOpen && !data.quiz.open} onTakingChange={setTaking} />
      )}
      {!data.classroom && !lesson && !preTestFirst && data.quiz && (
        <WorkerQuiz enrolmentId={enrolmentId} quiz={data.quiz} lessonsDone={done === data.lessons.length} completed={data.completedOn !== null} onTakingChange={setTaking} />
      )}
    </div>
  );
}

/** Where a classroom attendee stands: what the instructor has opened, and the practical result. */
function ClassroomStatus({ course }: { course: WorkerCourse }) {
  const { t } = useTranslation();
  const room = course.classroom!;
  const preWaits = course.preTest !== null && course.scores.pre === null && !room.preTestOpen && !course.quiz?.attempts.length && !room.postTestOpen;
  const postWaits = course.quiz !== null && !room.postTestOpen && !course.quiz.open && course.quiz.attempts.length === 0 && !preWaits && !(course.preTest && room.preTestOpen && course.scores.pre === null);
  return (
    <>
      {room.practical && <Callout icon={room.practical === 'C' ? CircleCheck : Wrench} tone={room.practical === 'C' ? 'ok' : 'warn'} title={t(`worker.classroom.practical.${room.practical}`)} />}
      {(preWaits || postWaits) && <ItemCard icon={Lock} tone="neutral" title={t(preWaits ? 'worker.classroom.preWaits' : 'worker.classroom.postWaits')} meta={t('worker.classroom.waitsHint')} />}
    </>
  );
}

/** How the worker scored before and after the course. */
function Scores({ scores }: { scores: { pre: number | null; post: number | null; effectiveness: number | null } }) {
  const { t } = useTranslation();
  const items = [
    [t('worker.scores.pre'), scores.pre === null ? '–' : String(scores.pre)],
    [t('worker.scores.post'), scores.post === null ? '–' : String(scores.post)],
    [t('worker.scores.effectiveness'), effectivenessText(scores.effectiveness)],
  ];
  return (
    <section className="bg-card border px-3 py-3" aria-label={t('worker.scores.heading')}>
      <dl className="grid gap-2">
        {items.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 text-lg">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A thin bar under a course title; the words carry the number, the bar only helps the eye. */
function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <span className="bg-muted block h-2 w-full overflow-hidden" aria-hidden>
      <span className="bg-primary block h-full" style={{ width: `${total === 0 ? 0 : Math.round((done / total) * 100)}%` }} />
    </span>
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
