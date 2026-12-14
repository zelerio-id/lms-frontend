import { ArrowLeft, CheckCircle2, Circle, FileText, Film, SquarePlay, Type } from 'lucide-react';
import { useState } from 'react';
import { useCompleteLesson, useLessonFile, useSignUpForCourse, useWorkerCatalog, useWorkerCourse, useWorkerCourses } from '@/api/worker-courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { LessonType } from '@/api/courses';
import { progressText, youtubeEmbedUrl, youtubeWatchUrl } from '@/lib/courses';
import { formatDay } from '@/lib/credentials';
import { WorkerQuiz } from './quiz';

const icons = { TEXT: Type, PDF: FileText, VIDEO: Film, YOUTUBE: SquarePlay } as const;

/** "Kursusku" on a worker's page: what was assigned, how far along they are, and what they may sign up for. */
export function WorkerCourseList({ onOpen }: { onOpen: (enrolmentId: string) => void }) {
  const list = useWorkerCourses();
  const rows = list.data ?? [];
  if (list.isLoading) return <Skeleton className="h-16 w-full" />;
  if (list.error) return <ErrorBox error={list.error} />;
  return (
    <div className="grid gap-6">
      <section>
        <h3 className="mb-2 text-base font-semibold">Kursusku</h3>
        {rows.length === 0 ? (
          <p className="text-muted-foreground text-base">Belum ada kursus yang kamu ikuti. Pilih dari daftar di bawah, atau tunggu penugasan dari admin.</p>
        ) : (
          <ul className="grid gap-2">
            {rows.map((row) => (
              <li key={row.enrolmentId}>
                <button type="button" className="hover:bg-muted w-full rounded-md border p-3 text-left" onClick={() => onOpen(row.enrolmentId)}>
                  <p className="text-base font-medium">{row.title}</p>
                  <p className="text-muted-foreground text-base">
                    {row.completedOn ? `Selesai ${formatDay(row.completedOn)}` : progressText(row.lessonsDone, row.lessonsTotal)}
                  </p>
                  {row.waitingFor.length > 0 && <p className="text-muted-foreground text-base">Selesaikan dulu: {row.waitingFor.join(', ')}</p>}
                </button>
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
    <section>
      <h3 className="mb-2 text-base font-semibold">Kursus tersedia</h3>
      {signUp.error && <ErrorBox error={signUp.error} />}
      <ul className="grid gap-2">
        {rows.map((row) => (
          <li key={row.courseId} className="rounded-md border p-3">
            <p className="text-base font-medium">{row.title}</p>
            {row.description && <p className="text-muted-foreground text-base">{row.description}</p>}
            <p className="text-muted-foreground mt-1 text-base">
              {row.lessonsTotal} pelajaran{row.hasQuiz ? ' + kuis' : ''}
            </p>
            {row.prerequisites.length > 0 && <p className="text-muted-foreground text-base">Selesaikan dulu: {row.prerequisites.join(', ')}</p>}
            <Button
              size="lg"
              className="mt-2 w-full"
              disabled={signUp.isPending}
              onClick={() => signUp.mutate(row.courseId, { onSuccess: (done) => onOpen(done.enrolmentId) })}
            >
              Ikuti kursus
            </Button>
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
  const data = course.data;
  if (course.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return <ErrorBox error={course.error} />;
  const done = data.lessons.filter((l) => l.completed).length;
  const lesson = data.lessons.find((l) => l.id === openId) ?? null;

  return (
    <div className="grid gap-4">
      <Button variant="ghost" size="lg" className="h-12 justify-self-start text-base" onClick={lesson ? () => setOpenId(null) : onBack}>
        <ArrowLeft className="size-4" aria-hidden /> {lesson ? 'Daftar pelajaran' : 'Kembali'}
      </Button>
      <div>
        <h2 className="text-lg font-semibold">{data.title}</h2>
        {data.description && <p className="text-muted-foreground text-base">{data.description}</p>}
        <p className="text-muted-foreground mt-1 text-base">{data.completedOn ? `Selesai ${formatDay(data.completedOn)}` : progressText(done, data.lessons.length)}</p>
      </div>
      {data.waitingFor.length > 0 && (
        <p className="bg-muted rounded-md p-3 text-base" role="status">
          Kursus ini terbuka setelah kamu menyelesaikan: {data.waitingFor.join(', ')}.
        </p>
      )}
      {data.completedOn && (
        <p className="rounded-md bg-emerald-600 p-3 text-base font-medium text-white" role="status">
          Kamu sudah menyelesaikan kursus ini.
        </p>
      )}
      {!lesson && data.quiz && (
        <WorkerQuiz enrolmentId={enrolmentId} quiz={data.quiz} lessonsDone={done === data.lessons.length} completed={data.completedOn !== null} />
      )}
      {lesson ? (
        <LessonView key={lesson.id} enrolmentId={enrolmentId} lesson={lesson} onDone={() => setOpenId(null)} />
      ) : (
        <ol className="grid gap-2">
          {data.lessons.map((l, index) => {
            const Icon = icons[l.type];
            return (
              <li key={l.id}>
                <button type="button" className="hover:bg-muted flex w-full items-center gap-3 rounded-md border p-3 text-left" onClick={() => setOpenId(l.id)}>
                  {l.completed ? <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-label="Selesai" /> : <Circle className="text-muted-foreground size-5 shrink-0" aria-label="Belum" />}
                  <span className="flex-1 text-base font-medium">
                    {index + 1}. {l.title}
                  </span>
                  <Icon className="text-muted-foreground size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function LessonView({ enrolmentId, lesson, onDone }: { enrolmentId: string; lesson: { id: string; title: string; type: LessonType; body: string | null; completed: boolean }; onDone: () => void }) {
  const file = useLessonFile(enrolmentId);
  const complete = useCompleteLesson(enrolmentId);
  return (
    <div className="grid gap-3">
      <h3 className="text-base font-semibold">{lesson.title}</h3>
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
