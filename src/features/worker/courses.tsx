import { ArrowLeft, BookOpen, CheckCircle2, CircleCheck, Circle, FileText, Film, Lock, SquarePlay, Type, ListChecks, GraduationCap } from 'lucide-react';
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

const LESSON_LABELS = { TEXT: 'Bacaan', PDF: 'Dokumen PDF', VIDEO: 'Video', YOUTUBE: 'Video YouTube' } as const;
const icons = { TEXT: Type, PDF: FileText, VIDEO: Film, YOUTUBE: SquarePlay } as const;

/** "Kursusku" on a worker's page: what was assigned, how far along they are, and what they may sign up for. */
export function WorkerCourseList({ onOpen }: { onOpen: (enrolmentId: string) => void }) {
  const list = useWorkerCourses();
  const rows = list.data ?? [];
  if (list.isLoading) return <Skeleton className="h-16 w-full" />;
  if (list.error) return <ErrorBox error={list.error} />;
  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <SectionHeading icon={BookOpen} count={rows.length}>
          Kursusku
        </SectionHeading>
        {rows.length === 0 ? (
          <p className="text-muted-foreground text-base">Belum ada kursus. Pilih dari daftar di bawah, atau tunggu penugasan admin.</p>
        ) : (
          <ul className="grid gap-3">
            {rows.map((row) => (
              <li key={row.enrolmentId}>
                <ItemCard
                  icon={row.completedOn ? CheckCircle2 : BookOpen}
                  tone={row.completedOn ? 'ok' : row.waitingFor.length > 0 ? 'neutral' : 'info'}
                  title={row.title}
                  meta={row.completedOn ? `Selesai ${formatDay(row.completedOn)}` : progressText(row.lessonsDone, row.lessonsTotal)}
                  onClick={() => onOpen(row.enrolmentId)}
                >
                  {!row.completedOn && <ProgressBar done={row.lessonsDone} total={row.lessonsTotal} />}
                  {row.waitingFor.length > 0 && (
                    <Chip icon={Lock} tone="warn">
                      Selesaikan dulu: {row.waitingFor.join(', ')}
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

/** Courses the worker may take up on their own. */
function WorkerCatalog({ onOpen }: { onOpen: (enrolmentId: string) => void }) {
  const catalog = useWorkerCatalog();
  const signUp = useSignUpForCourse();
  const rows = catalog.data ?? [];
  if (catalog.isLoading) return <Skeleton className="h-16 w-full" />;
  if (catalog.error) return <ErrorBox error={catalog.error} />;
  if (rows.length === 0) return null;
  return (
    <section className="grid gap-3">
      <SectionHeading icon={GraduationCap}>Kursus tersedia</SectionHeading>
      {signUp.error && <ErrorBox error={signUp.error} />}
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.courseId}>
            <ItemCard icon={GraduationCap} title={row.title}>
              {row.description && <p className="text-muted-foreground line-clamp-2 w-full text-sm">{row.description}</p>}
              <Chip icon={BookOpen}>{row.lessonsTotal} pelajaran</Chip>
              {row.hasQuiz && <Chip icon={ListChecks}>Ada kuis</Chip>}
              {row.prerequisites.length > 0 && (
                <Chip icon={Lock} tone="warn">
                  Setelah: {row.prerequisites.join(', ')}
                </Chip>
              )}
              <Button
                size="lg"
                className="h-12 w-full text-base"
                disabled={signUp.isPending}
                onClick={() => signUp.mutate(row.courseId, { onSuccess: (done) => onOpen(done.enrolmentId) })}
              >
                Ikuti kursus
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
      <Button variant="ghost" size="lg" className="h-12 justify-self-start text-base" onClick={lesson ? () => setOpenId(null) : onBack}>
        <ArrowLeft className="size-4" aria-hidden /> {lesson ? 'Daftar pelajaran' : 'Kembali'}
      </Button>
      <div className="grid gap-2">
        <h2 className="text-xl font-bold">{data.title}</h2>
        {data.description && <p className="text-muted-foreground text-base">{data.description}</p>}
        <p className="text-muted-foreground text-base">{data.completedOn ? `Selesai ${formatDay(data.completedOn)}` : progressText(done, data.lessons.length)}</p>
        {!data.completedOn && <ProgressBar done={done} total={data.lessons.length} />}
      </div>
      {data.waitingFor.length > 0 && (
        <p className="bg-muted rounded-xl p-4 text-base" role="status">
          Kursus ini terbuka setelah kamu menyelesaikan: {data.waitingFor.join(', ')}.
        </p>
      )}
      {data.completedOn && (
        <Callout icon={CircleCheck} tone="ok" title="Kamu sudah menyelesaikan kursus ini" />
      )}
      {!lesson && next && data.waitingFor.length === 0 && (
        <Button size="lg" className="h-12 text-base" onClick={() => setOpenId(next.id)}>
          {done === 0 ? 'Mulai' : 'Lanjut'}: {next.title}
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
                meta={l.completed ? 'Selesai' : LESSON_LABELS[l.type]}
                onClick={() => setOpenId(l.id)}
                trailing={l.completed ? <CheckCircle2 className="size-6 shrink-0 text-emerald-700 dark:text-emerald-400" aria-label="Selesai" /> : <Circle className="text-muted-foreground size-6 shrink-0" aria-label="Belum" />}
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
    <div className="bg-muted h-2 w-full overflow-hidden rounded-full" aria-hidden>
      <div className="bg-primary h-full" style={{ width: `${total === 0 ? 0 : Math.round((done / total) * 100)}%` }} />
    </div>
  );
}

function LessonView({ enrolmentId, lesson, onDone }: { enrolmentId: string; lesson: { id: string; title: string; type: LessonType; body: string | null; completed: boolean }; onDone: () => void }) {
  const file = useLessonFile(enrolmentId);
  const complete = useCompleteLesson(enrolmentId);
  return (
    <div className="grid gap-4">
      <h3 className="text-xl font-bold">{lesson.title}</h3>
      <ErrorBox error={file.error ?? complete.error} />
      {lesson.type === 'TEXT' && <p className="text-base whitespace-pre-wrap">{lesson.body}</p>}
      {lesson.type === 'PDF' && (
        <Button
          variant="outline"
          disabled={file.isPending}
          onClick={() => file.mutate(lesson.id, { onSuccess: (link) => window.open(link.url, '_blank', 'noopener') })}
        >
          Buka PDF
        </Button>
      )}
      {lesson.type === 'YOUTUBE' && lesson.body && (
        <div className="grid gap-2">
          <iframe
            src={youtubeEmbedUrl(lesson.body)}
            title={lesson.title}
            className="aspect-video w-full rounded-md bg-black"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
          />
          <a className="text-muted-foreground text-base underline" href={youtubeWatchUrl(lesson.body)} target="_blank" rel="noopener noreferrer">
            Tidak tampil? Buka di YouTube
          </a>
        </div>
      )}
      {lesson.type === 'VIDEO' &&
        (file.data ? (
          // A link that lives a few minutes; no download button, and a refresh asks for a new one.
          <video src={file.data.url} controls controlsList="nodownload" playsInline className="w-full rounded-md bg-black" />
        ) : (
          <Button variant="outline" disabled={file.isPending} onClick={() => file.mutate(lesson.id)}>
            Putar video
          </Button>
        ))}
      <Button
        disabled={complete.isPending || lesson.completed}
        onClick={() => complete.mutate(lesson.id, { onSuccess: onDone })}
      >
        {lesson.completed ? 'Sudah selesai' : 'Tandai selesai'}
      </Button>
    </div>
  );
}
