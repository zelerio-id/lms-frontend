import { useNavigate } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, CalendarClock, Copy, FileText, Film, ImagePlus, Pencil, SquarePlay, Trash2, Type } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  useAddLesson,
  useAssignCourse,
  useCourse,
  useCourseEnrolments,
  useCourseVersion,
  useDeleteCourse,
  useDiscardDraft,
  useDuplicateCourse,
  usePublishVersion,
  useReorderLessons,
  useRemoveLesson,
  useSetCourseActive,
  useSetCourseCover,
  useSetCourseDueOn,
  useStartVersion,
  useUpdateLesson,
  useUpdateVersion,
  useUploadLessonFile,
  type CourseVersion,
  type Lesson,
  type LessonType,
} from '@/api/courses';
import { useUploadAttachment } from '@/api/attachments';
import { usePersons } from '@/api/persons';
import { RulesPanel } from './rules-panel';
import { PreQuizPanel, QuizPanel } from './quiz-panel';
import { CompetenciesPanel } from './competencies-panel';
import { CourseInfo } from './course-info';
import { COMPETENCIES_ENABLED } from '@/lib/features';
import { FeedbackPanel } from './feedback-panel';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { canManageCourses } from '@/lib/access';
import { formatBytes } from '@/lib/attachments';
import { effectivenessText, LESSON_FILE_ACCEPT, LESSON_TYPE_LABELS, moved, progressText, youtubeWatchUrl } from '@/lib/courses';
import { formatDay, todayInJakarta } from '@/lib/credentials';
import { useSession } from '@/lib/use-session';
import { useTranslation } from 'react-i18next';

const typeIcon: Record<LessonType, typeof Type> = { TEXT: Type, PDF: FileText, VIDEO: Film, YOUTUBE: SquarePlay };

/**
 * One course: its lessons and quiz, assigning, and who is taking it. To the
 * admin a published course is edited and saved; underneath, the edit is the
 * next version's draft and saving publishes it.
 */
export function CourseDetail({ tenantId, courseId }: { tenantId: string; courseId: string }) {
  const user = useSession()?.user;
  const canManage = canManageCourses(user, tenantId);
  const { t } = useTranslation();
  const course = useCourse(tenantId, courseId);
  const versions = course.data?.versions ?? [];
  // Newest first. Whoever may author sees the unsaved edit if there is one; everyone else sees what workers see.
  const published = versions.find((v) => v.status === 'PUBLISHED');
  const shown = canManage ? versions[0] : (published ?? versions[0]);
  const selectedId = shown?.id ?? null;
  const version = useCourseVersion(tenantId, courseId, selectedId);
  const setActive = useSetCourseActive(tenantId, courseId);
  const start = useStartVersion(tenantId, courseId);
  const latest = versions[0];

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{version.data?.title ?? t('nav.pages.courses')}</h1>
      </Header>
      <Main>
        <ErrorBox error={course.error ?? version.error ?? setActive.error ?? start.error} />
        {course.isLoading && <Skeleton className="h-40 w-full" />}
        {course.data && (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {!published && <Badge variant="secondary">{t('courses.admin.notPublished')}</Badge>}
              {canManage && latest?.status === 'PUBLISHED' && (
                <Button
                  size="sm"
                  disabled={start.isPending}
                  onClick={() => start.mutate()}
                >
                  <Pencil className="size-4" aria-hidden />
                  {t('courses.admin.edit')}
                </Button>
              )}
              {canManage && version.data && <Duplicate tenantId={tenantId} courseId={courseId} title={(published ?? version.data).title} />}
              {canManage && (
                <Button size="sm" variant="ghost" disabled={setActive.isPending} onClick={() => setActive.mutate(!course.data.active)}>
                  {course.data.active ? t('courses.admin.deactivateCourse') : t('courses.admin.activateCourse')}
                </Button>
              )}
              {canManage && !published && <DeleteCourse tenantId={tenantId} courseId={courseId} title={latest?.title ?? ''} />}
              {!course.data.active && <Badge variant="outline">{t('credentialTypes.list.inactive')}</Badge>}
            </div>
            <Cover tenantId={tenantId} courseId={courseId} url={course.data.coverUrl} canManage={canManage} />
            {COMPETENCIES_ENABLED && <CourseInfo tenantId={tenantId} course={course.data} canManage={canManage} />}
            {published && <DueDate tenantId={tenantId} courseId={courseId} dueOn={course.data.dueOn} canManage={canManage} />}
            {version.data && <VersionPanel tenantId={tenantId} courseId={courseId} version={version.data} canManage={canManage} active={course.data.active} published={published !== undefined} />}
            {canManage && <RulesPanel key={JSON.stringify([course.data.prerequisites, course.data.targets, course.data.visitorBriefing, course.data.selfEnrolment])} tenantId={tenantId} course={course.data} />}
            {COMPETENCIES_ENABLED && canManage && published && <FeedbackPanel tenantId={tenantId} courseId={courseId} />}
            <Enrolments tenantId={tenantId} courseId={courseId} />
          </>
        )}
      </Main>
    </>
  );
}

function Duplicate({ tenantId, courseId, title }: { tenantId: string; courseId: string; title: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const duplicate = useDuplicateCourse(tenantId, courseId);
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setValue(t('courses.admin.duplicate.defaultTitle', { title }).slice(0, 200));
          duplicate.reset();
          setOpen(true);
        }}
      >
        <Copy className="size-4" aria-hidden />
        {t('courses.admin.duplicate.action')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              duplicate.mutate(value.trim(), {
                onSuccess: (copy) => {
                  setOpen(false);
                  toast.success(t('courses.admin.duplicate.done'));
                  void navigate({ to: '/tenants/$tenantId/courses/$courseId', params: { tenantId, courseId: copy.courseId } });
                },
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>{t('courses.admin.duplicate.title')}</DialogTitle>
              <DialogDescription>{t('courses.admin.duplicate.hint')}</DialogDescription>
            </DialogHeader>
            <ErrorBox error={duplicate.error} />
            <div className="grid gap-2">
              <Label htmlFor="duplicate-title">{t('courses.admin.duplicate.label')}</Label>
              <Input id="duplicate-title" value={value} onChange={(e) => setValue(e.target.value)} required minLength={2} maxLength={200} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={duplicate.isPending || value.trim().length < 2}>
                {t('courses.admin.duplicate.submit')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function DeleteCourse({ tenantId, courseId, title }: { tenantId: string; courseId: string; title: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const remove = useDeleteCourse(tenantId, courseId);
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        onClick={() => {
          remove.reset();
          setOpen(true);
        }}
      >
        <Trash2 className="size-4" aria-hidden />
        {t('courses.admin.remove.action')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('courses.admin.remove.title')}</DialogTitle>
            <DialogDescription>{t('courses.admin.remove.body', { title })}</DialogDescription>
          </DialogHeader>
          <ErrorBox error={remove.error} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.actions.cancel')}
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending || remove.isSuccess}
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: () => {
                    toast.success(t('courses.admin.remove.done'));
                    void navigate({ to: '/tenants/$tenantId/courses', params: { tenantId }, replace: true });
                  },
                })
              }
            >
              {t('courses.admin.remove.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The picture on the course's card in the worker app. Like the deadline, it is not part of an edit: it applies at once. */
function Cover({ tenantId, courseId, url, canManage }: { tenantId: string; courseId: string; url: string | null; canManage: boolean }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadAttachment(tenantId);
  const save = useSetCourseCover(tenantId, courseId);
  const busy = upload.isPending || save.isPending;
  if (!url && !canManage) return null;
  return (
    <section className="mb-6 flex flex-wrap items-center gap-3 border-2 p-3">
      {url ? (
        <img src={url} alt="" className="aspect-[856/540] w-40 border object-cover" />
      ) : (
        <span className="bg-muted text-muted-foreground flex aspect-[856/540] w-40 items-center justify-center border">
          <ImagePlus className="size-8" aria-hidden />
        </span>
      )}
      <div className="min-w-48 flex-1">
        <p className="font-medium">{t('courses.admin.cover.title')}</p>
        <p className="text-muted-foreground text-sm">{t('courses.admin.cover.hint')}</p>
        {canManage && (
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? t('courses.admin.uploading') : url ? t('courses.admin.cover.change') : t('courses.admin.cover.add')}
            </Button>
            {url && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => save.mutate(null)}>
                {t('courses.admin.cover.remove')}
              </Button>
            )}
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => {
                const picked = event.target.files?.[0];
                event.target.value = '';
                if (!picked) return;
                save.reset();
                upload.mutate(picked, { onSuccess: (file) => save.mutate(file.id, { onSuccess: () => toast.success(t('courses.admin.cover.saved')) }) });
              }}
            />
          </div>
        )}
        <ErrorBox error={upload.error ?? save.error} />
      </div>
    </section>
  );
}

/** The course's deadline, one day for every worker on it. It is not part of an edit: saving it applies at once. */
function DueDate({ tenantId, courseId, dueOn, canManage }: { tenantId: string; courseId: string; dueOn: string | null; canManage: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const save = useSetCourseDueOn(tenantId, courseId);
  const submit = (next: string | null) =>
    save.mutate(next, {
      onSuccess: () => {
        setOpen(false);
        toast.success(next ? t('courses.admin.due.saved') : t('courses.admin.due.removed'));
      },
    });
  if (!dueOn && !canManage) return null;
  return (
    <section className="mb-6 flex flex-wrap items-center gap-3 border-2 p-3">
      <CalendarClock className="text-muted-foreground size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">
        {dueOn ? t('courses.admin.due.set', { date: formatDay(dueOn) }) : t('courses.admin.due.none')}
        {dueOn && dueOn < todayInJakarta() && <span className="text-destructive block text-sm">{t('courses.admin.due.passed')}</span>}
      </p>
      {canManage && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setValue(dueOn ?? '');
            save.reset();
            setOpen(true);
          }}
        >
          {dueOn ? t('courses.admin.due.change') : t('courses.admin.due.add')}
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (value) submit(value);
            }}
          >
            <DialogHeader>
              <DialogTitle>{t('courses.admin.due.title')}</DialogTitle>
              <DialogDescription>{t('courses.admin.due.hint')}</DialogDescription>
            </DialogHeader>
            <ErrorBox error={save.error} />
            <div className="grid gap-2">
              <Label htmlFor="course-due">{t('courses.admin.due.label')}</Label>
              <Input id="course-due" type="date" value={value} onChange={(e) => setValue(e.target.value)} required />
            </div>
            <DialogFooter>
              {dueOn && (
                <Button type="button" variant="outline" disabled={save.isPending} onClick={() => submit(null)}>
                  {t('courses.admin.due.remove')}
                </Button>
              )}
              <Button type="submit" disabled={!value || save.isPending}>
                {t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function VersionPanel({ tenantId, courseId, version, canManage, active, published }: { tenantId: string; courseId: string; version: CourseVersion; canManage: boolean; active: boolean; published: boolean }) {
  const { t } = useTranslation();
  const draft = version.status === 'DRAFT';
  const publish = usePublishVersion(tenantId, courseId, version.id);
  const discard = useDiscardDraft(tenantId, courseId);
  const [confirming, setConfirming] = useState<'save' | 'discard' | null>(null);
  const editingPublished = draft && published;
  const reorder = useReorderLessons(tenantId, courseId, version.id);
  const remove = useRemoveLesson(tenantId, courseId, version.id);
  const [editing, setEditing] = useState<Lesson | 'new' | null>(null);
  const [assigning, setAssigning] = useState(false);
  const ids = version.lessons.map((l) => l.id);

  return (
    <section className="mb-8">
      {canManage && editingPublished && (
        <p role="status" className="bg-muted mb-4 border-2 p-3">{t('courses.admin.editing')}</p>
      )}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">{t('courses.admin.columns.lessons')}</h2>
          {version.description && <p className="text-muted-foreground mt-1 max-w-2xl text-sm">{version.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage && draft && <VersionDetails tenantId={tenantId} courseId={courseId} version={version} />}
          {canManage && draft && <Button size="sm" onClick={() => setEditing('new')}>{t('courses.admin.addLesson')}</Button>}
          {canManage && editingPublished && (
            <Button size="sm" variant="outline" disabled={discard.isPending || publish.isPending} onClick={() => setConfirming('discard')}>
              {t('common.actions.cancel')}
            </Button>
          )}
          {canManage && draft && (
            <Button
              size="sm"
              variant="default"
              disabled={publish.isPending || discard.isPending || (version.lessons.length === 0 && !version.quiz && version.competencies.length === 0)}
              onClick={() => (published ? setConfirming('save') : publish.mutate(undefined, { onSuccess: () => toast.success(t('courses.admin.published')) }))}
            >
              {published ? t('common.actions.save') : t('courses.admin.publish')}
            </Button>
          )}
          {!draft && active && (
            <Button size="sm" onClick={() => setAssigning(true)}>
              {t('courses.admin.assignToWorkers')}
            </Button>
          )}
        </div>
      </div>
      <ErrorBox error={publish.error ?? reorder.error ?? remove.error} />
      {version.lessons.length === 0 ? (
        <p className="text-muted-foreground border-2 p-4 text-sm">{t('courses.admin.noLessons')}</p>
      ) : (
        <ol className="grid gap-2">
          {version.lessons.map((lesson, index) => {
            const Icon = typeIcon[lesson.type];
            return (
              <li key={lesson.id} className="flex items-center gap-3 border-2 p-3">
                <span className="text-muted-foreground w-5 text-sm">{index + 1}</span>
                <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{lesson.title}</p>
                  <p className="text-muted-foreground text-sm">
                    {LESSON_TYPE_LABELS[lesson.type]}
                    {lesson.attachment && ` · ${lesson.attachment.name} · ${formatBytes(lesson.attachment.sizeBytes)}`}
                    {lesson.type === 'TEXT' && lesson.body && ` · ${t('courses.admin.characters', { count: lesson.body.length })}`}
                  </p>
                </div>
                {canManage && draft && (
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" aria-label={t('courses.admin.up')} disabled={index === 0 || reorder.isPending} onClick={() => reorder.mutate(moved(ids, index, -1))}>
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={t('courses.admin.down')} disabled={index === ids.length - 1 || reorder.isPending} onClick={() => reorder.mutate(moved(ids, index, 1))}>
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={t('courses.admin.editLesson')} onClick={() => setEditing(lesson)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={t('courses.admin.deleteLesson')} disabled={remove.isPending} onClick={() => remove.mutate(lesson.id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <PreQuizPanel tenantId={tenantId} courseId={courseId} version={version} canManage={canManage} />
      <QuizPanel tenantId={tenantId} courseId={courseId} version={version} canManage={canManage} />
      {COMPETENCIES_ENABLED && <CompetenciesPanel tenantId={tenantId} courseId={courseId} version={version} canManage={canManage} />}
      {editing && <LessonDialog tenantId={tenantId} courseId={courseId} versionId={version.id} lesson={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {assigning && <AssignDialog tenantId={tenantId} courseId={courseId} version={version} onClose={() => setAssigning(false)} />}
      {confirming && (
        <Dialog open onOpenChange={(open) => !open && setConfirming(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t(`courses.admin.confirm.${confirming}.title`)}</DialogTitle>
              <DialogDescription>{t(`courses.admin.confirm.${confirming}.body`)}</DialogDescription>
            </DialogHeader>
            <ErrorBox error={confirming === 'save' ? publish.error : discard.error} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirming(null)}>
                {t('courses.admin.confirm.keepEditing')}
              </Button>
              <Button
                variant={confirming === 'save' ? 'default' : 'destructive'}
                disabled={publish.isPending || discard.isPending}
                onClick={() => {
                  const done = (message: string) => () => {
                    setConfirming(null);
                    toast.success(message);
                  };
                  if (confirming === 'save') publish.mutate(undefined, { onSuccess: done(t('courses.admin.saved')) });
                  else discard.mutate(version.id, { onSuccess: done(t('courses.admin.discarded')) });
                }}
              >
                {confirming === 'save' ? t('common.actions.save') : t('courses.admin.confirm.discard.action')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

function VersionDetails({ tenantId, courseId, version }: { tenantId: string; courseId: string; version: CourseVersion }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(version.title);
  const [description, setDescription] = useState(version.description ?? '');
  const update = useUpdateVersion(tenantId, courseId, version.id);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {t('courses.admin.editTitle')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              update.mutate({ title: title.trim(), description: description.trim() || null }, { onSuccess: () => setOpen(false) });
            }}
          >
            <DialogHeader>
              <DialogTitle>{t('courses.admin.titleAndDescription')}</DialogTitle>
            </DialogHeader>
            <ErrorBox error={update.error} />
            <div className="grid gap-2">
              <Label htmlFor="version-title">{t('courses.admin.title')}</Label>
              <Input id="version-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="version-description">{t('courses.admin.description2')}</Label>
              <Textarea id="version-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={update.isPending || title.trim().length < 2}>
                {t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function LessonDialog({ tenantId, courseId, versionId, lesson, onClose }: { tenantId: string; courseId: string; versionId: string; lesson: Lesson | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [type, setType] = useState<LessonType>(lesson?.type ?? 'TEXT');
  const [body, setBody] = useState(lesson ? (lesson.type === 'YOUTUBE' && lesson.body ? youtubeWatchUrl(lesson.body) : (lesson.body ?? '')) : '');
  const [file, setFile] = useState<{ id: string; name: string } | null>(lesson?.attachment ? { id: lesson.attachment.id, name: lesson.attachment.name } : null);
  const add = useAddLesson(tenantId, courseId, versionId);
  const update = useUpdateLesson(tenantId, courseId, versionId);
  const upload = useUploadLessonFile(tenantId);
  const save = lesson ? update : add;
  const ready = title.trim().length >= 2 && (type === 'TEXT' || type === 'YOUTUBE' ? body.trim().length > 0 : file !== null);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const input = type === 'TEXT' || type === 'YOUTUBE' ? { title: title.trim(), type, body: body.trim() } : { title: title.trim(), type, attachmentId: file!.id };
            if (lesson) update.mutate({ lessonId: lesson.id, ...input }, { onSuccess: onClose });
            else add.mutate(input, { onSuccess: onClose });
          }}
        >
          <DialogHeader>
            <DialogTitle>{lesson ? t('courses.admin.lessonEditTitle') : t('courses.admin.lessonNewTitle')}</DialogTitle>
            <DialogDescription>{t('courses.admin.lessonHint')}</DialogDescription>
          </DialogHeader>
          <ErrorBox error={save.error ?? upload.error} />
          <div className="grid gap-2">
            <Label htmlFor="lesson-title">{t('courses.admin.title')}</Label>
            <Input id="lesson-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="lesson-type">{t('courses.admin.type')}</Label>
            <ChoiceSelect
              id="lesson-type"
              value={type}
              onChange={(next) => {
                setType(next as LessonType);
                setFile(null);
                setBody('');
              }}
              options={(Object.keys(LESSON_TYPE_LABELS) as LessonType[]).map((kind) => ({ value: kind, label: LESSON_TYPE_LABELS[kind] }))}
            />
          </div>
          {type === 'TEXT' ? (
            <div className="grid gap-2">
              <Label htmlFor="lesson-body">{t('courses.admin.body')}</Label>
              <Textarea id="lesson-body" rows={8} value={body} onChange={(e) => setBody(e.target.value)} maxLength={50000} />
            </div>
          ) : type === 'YOUTUBE' ? (
            <div className="grid gap-2">
              <Label htmlFor="lesson-youtube">{t('courses.admin.youtubeLink')}</Label>
              <Input
                id="lesson-youtube"
                type="url"
                inputMode="url"
                placeholder="https://www.youtube.com/watch?v=…"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={300}
              />
              <p className="text-muted-foreground text-sm">
                {t('courses.admin.youtubeHint')}
              </p>
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="lesson-file">{type === 'PDF' ? t('courses.admin.pdfFile') : t('courses.admin.videoFile')}</Label>
              <Input
                id="lesson-file"
                type="file"
                accept={LESSON_FILE_ACCEPT[type]}
                onChange={(event) => {
                  const picked = event.target.files?.[0];
                  if (!picked) return;
                  upload.mutate(picked, { onSuccess: (a) => setFile({ id: a.id, name: a.name }) });
                }}
              />
              {upload.isPending && <p className="text-muted-foreground text-sm">{t('courses.admin.uploading')}</p>}
              {file && !upload.isPending && <p className="text-sm">{t('courses.admin.file', { name: file.name })}</p>}
            </div>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!ready || save.isPending || upload.isPending}>
              {t('common.actions.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AssignDialog({ tenantId, courseId, version, onClose }: { tenantId: string; courseId: string; version: Pick<CourseVersion, 'id' | 'version'>; onClose: () => void }) {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [chosen, setChosen] = useState<Map<string, string>>(new Map());
  const assign = useAssignCourse(tenantId, courseId, version.id);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const people = usePersons(tenantId, { page: 1, q: debounced });
  const rows = people.data?.data ?? [];
  const toggle = (id: string, label: string) =>
    setChosen((current) => {
      const next = new Map(current);
      if (next.has(id)) next.delete(id);
      else next.set(id, label);
      return next;
    });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('courses.admin.assignTitle')}</DialogTitle>
          <DialogDescription>{t('courses.admin.assignHint')}</DialogDescription>
        </DialogHeader>
        <ErrorBox error={assign.error ?? people.error} />
        <Input placeholder={t('courses.admin.searchPlaceholder')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('courses.admin.searchWorker')} />
        <ul className="max-h-64 overflow-y-auto border">
          {rows.map((p) => (
            <li key={p.id}>
              <label className="hover:bg-muted flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                <input type="checkbox" checked={chosen.has(p.id)} onChange={() => toggle(p.id, `${p.name} (${p.workerId})`)} />
                <span className="font-mono text-sm">{p.workerId}</span>
                <span className="flex-1">{p.name}</span>
                <span className="text-muted-foreground text-sm">{p.organisation.name}</span>
              </label>
            </li>
          ))}
          {rows.length === 0 && <li className="text-muted-foreground p-3 text-sm">{people.isLoading ? t('courses.admin.loading') : t('courses.admin.noWorkers')}</li>}
        </ul>
        <p className="text-muted-foreground text-sm">{t('courses.admin.chosen', { count: chosen.size })}{chosen.size > 0 && `: ${[...chosen.values()].slice(0, 3).join(', ')}${chosen.size > 3 ? ', …' : ''}`}</p>
        <DialogFooter>
          <Button
            disabled={chosen.size === 0 || assign.isPending}
            onClick={() =>
              assign.mutate([...chosen.keys()], {
                onSuccess: (result) => {
                  toast.success(t('courses.admin.assigned', { created: result.created }) + (result.alreadyAssigned ? t('courses.admin.alreadyAssigned', { count: result.alreadyAssigned }) : '') + '.');
                  onClose();
                },
              })
            }
          >
            {t('courses.admin.assign')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Enrolments({ tenantId, courseId }: { tenantId: string; courseId: string }) {
  const { t } = useTranslation();
  const list = useCourseEnrolments(tenantId, courseId);
  const scored = (list.data ?? []).some((row) => row.preScore !== null || row.postScore !== null);
  const rows = list.data ?? [];
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold">{t('courses.admin.columns.participants')}</h2>
      <ErrorBox error={list.error} />
      <div className="overflow-x-auto border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.fields.workerId')}</TableHead>
              <TableHead>{t('common.fields.name')}</TableHead>
              <TableHead>{t('common.fields.organisation')}</TableHead>
              <TableHead>{t('courses.admin.enrolmentColumns.progress')}</TableHead>
              <TableHead>{t('courses.admin.enrolmentColumns.done')}</TableHead>
              {scored && (
                <>
                  <TableHead className="text-right">{t('courses.admin.enrolmentColumns.pre')}</TableHead>
                  <TableHead className="text-right">{t('courses.admin.enrolmentColumns.post')}</TableHead>
                  <TableHead className="text-right">{t('courses.admin.enrolmentColumns.effectiveness')}</TableHead>
                </>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-center">
                  {list.isLoading ? t('courses.admin.loading') : t('courses.admin.noParticipants')}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-sm">{row.person.workerId}</TableCell>
                  <TableCell>{row.person.name}</TableCell>
                  <TableCell>{row.organisation.name}</TableCell>
                  <TableCell>{progressText(row.lessonsDone, row.lessonsTotal)}</TableCell>
                  <TableCell>{row.completedOn ? formatDay(row.completedOn) : '-'}</TableCell>
                  {scored && (
                    <>
                      <TableCell className="text-right tabular-nums">{row.preScore ?? '–'}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.postScore ?? '–'}</TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">{effectivenessText(row.effectiveness)}</TableCell>
                    </>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
