import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronDown, Copy, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  useAssignCourse,
  useCourse,
  useCourseEnrolments,
  useCourseVersion,
  useDeleteCourse,
  useDiscardDraft,
  useDuplicateCourse,
  usePublishVersion,
  useSetCourseActive,
  useSetCourseCover,
  useSetCourseDueOn,
  useStartVersion,
  useUpdateVersion,
  type CourseDetail as CourseRecord,
  type CourseVersion,
  type Lesson,
  type LessonType,
} from '@/api/courses';
import { useUploadAttachment } from '@/api/attachments';
import { usePersons } from '@/api/persons';
import { CompetenciesPanel } from './competencies-panel';
import { CourseInfo } from './course-info';
import { COMPETENCIES_ENABLED } from '@/lib/features';
import { FeedbackPanel } from './feedback-panel';
import { Setting, SETTING_ACTION } from './setting';
import { SectionTitle } from '@/components/data-parts';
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
import { effectivenessText, LESSON_TYPE_LABELS, progressText } from '@/lib/courses';
import { formatDay, todayInJakarta } from '@/lib/credentials';
import { useSession } from '@/lib/use-session';
import { useTranslation } from 'react-i18next';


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
            {(!published || !course.data.active) && (
              <div className="mb-3 flex flex-wrap gap-2">
                {!published && <Badge variant="secondary">{t('courses.admin.notPublished')}</Badge>}
                {!course.data.active && <Badge variant="outline">{t('credentialTypes.list.inactive')}</Badge>}
              </div>
            )}
            {version.data && (
              <VersionPanel
                tenantId={tenantId}
                courseId={courseId}
                version={version.data}
                canManage={canManage}
                published={published !== undefined}
                headline={published && <Progress tenantId={tenantId} courseId={courseId} dueOn={course.data.dueOn} />}
                edit={
                  canManage && (
                    <>
                      <Duplicate tenantId={tenantId} courseId={courseId} title={(published ?? version.data).title} />
                      {latest?.status === 'PUBLISHED' && (
                        <Button size="sm" variant="outline" disabled={start.isPending} onClick={() => start.mutate()}>
                          <Pencil className="size-4" aria-hidden />
                          {t('courses.admin.edit')}
                        </Button>
                      )}
                    </>
                  )
                }
                settings={
                  <>
                    <Cover tenantId={tenantId} courseId={courseId} url={course.data.coverUrl} canManage={canManage} />
                    {published && <DueDate tenantId={tenantId} courseId={courseId} dueOn={course.data.dueOn} canManage={canManage} />}
                    {canManage && <RulesSummary tenantId={tenantId} course={course.data} />}
                    {COMPETENCIES_ENABLED && <CourseInfo tenantId={tenantId} course={course.data} canManage={canManage} />}
                    {canManage && (
                      <div className="flex flex-wrap items-center gap-2 py-3">
                        <Button size="sm" variant="ghost" className="px-0" disabled={setActive.isPending} onClick={() => setActive.mutate(!course.data.active)}>
                          {course.data.active ? t('courses.admin.deactivateCourse') : t('courses.admin.activateCourse')}
                        </Button>
                        {!published && <DeleteCourse tenantId={tenantId} courseId={courseId} title={latest?.title ?? ''} />}
                      </div>
                    )}
                  </>
                }
              >
                <Enrolments
                  tenantId={tenantId}
                  courseId={courseId}
                  assignTo={course.data.active && version.data.status !== 'DRAFT' ? version.data : null}
                />
                {COMPETENCIES_ENABLED && canManage && published && <FeedbackPanel tenantId={tenantId} courseId={courseId} />}
              </VersionPanel>
            )}
          </>
        )}
      </Main>
    </>
  );
}

/** The one thing to take from the page: how far the workers are. */
function Progress({ tenantId, courseId, dueOn }: { tenantId: string; courseId: string; dueOn: string | null }) {
  const { t } = useTranslation();
  const list = useCourseEnrolments(tenantId, courseId);
  if (!list.data) return null;
  const total = list.data.length;
  const done = list.data.filter((row) => row.completedOn).length;
  const overdue = dueOn && dueOn < todayInJakarta() ? total - done : 0;
  return (
    <div className="mb-2">
      <p className="text-[1.75rem] leading-tight font-semibold">
        {total === 0 ? t('courses.admin.headline.none') : done === total ? t('courses.admin.headline.all', { count: total }) : t('courses.admin.headline.some', { done, count: total })}
      </p>
      {overdue > 0 && <p className="text-destructive text-lg">{t('courses.admin.headline.overdue', { count: overdue })}</p>}
    </div>
  );
}

/** The course's participant rules in one line; they are changed on their own page. */
function RulesSummary({ tenantId, course }: { tenantId: string; course: CourseRecord }) {
  const { t } = useTranslation();
  const parts = [
    course.prerequisites.length > 0 ? t('courses.admin.rules.prerequisiteCount', { count: course.prerequisites.length }) : t('courses.admin.rules.noPrerequisite'),
    course.targets.length > 0 ? t('courses.admin.rules.targetCount', { count: course.targets.length }) : t('courses.admin.rules.noTarget'),
    course.selfEnrolment ? t('courses.admin.rules.selfOn') : t('courses.admin.rules.selfOff'),
  ];
  return (
    <Setting
      label={t('courses.admin.rules.title')}
      action={
        <Button variant="link" className={SETTING_ACTION} asChild>
          <Link to="/tenants/$tenantId/courses/$courseId/rules" params={{ tenantId, courseId: course.id }}>
            {t('courses.admin.rules.manage')}
          </Link>
        </Button>
      }
    >
      <ul>
        {parts.map((part) => (
          <li key={part}>{part}</li>
        ))}
      </ul>
    </Setting>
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
    <Setting
      label={t('courses.admin.cover.title')}
      action={
        canManage && (
          <>
            <Button variant="link" className={SETTING_ACTION} disabled={busy} onClick={() => input.current?.click()}>
              {busy ? t('courses.admin.uploading') : url ? t('courses.admin.cover.change') : t('courses.admin.cover.add')}
            </Button>
            {url && (
              <Button variant="link" className={SETTING_ACTION} disabled={busy} onClick={() => save.mutate(null)}>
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
          </>
        )
      }
    >
      {url && <img src={url} alt="" className="mt-1 aspect-[856/540] w-48 border object-cover" />}
      <ErrorBox error={upload.error ?? save.error} />
    </Setting>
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
    <>
      <Setting
        label={t('courses.admin.due.title')}
        action={
          canManage && (
            <Button
              variant="link"
              className={SETTING_ACTION}
              onClick={() => {
                setValue(dueOn ?? '');
                save.reset();
                setOpen(true);
              }}
            >
              {dueOn ? t('courses.admin.due.change') : t('courses.admin.due.add')}
            </Button>
          )
        }
      >
        {dueOn ? t('courses.admin.due.set', { date: formatDay(dueOn) }) : t('courses.admin.due.none')}
        {dueOn && dueOn < todayInJakarta() && <span className="text-destructive block text-sm">{t('courses.admin.due.passed')}</span>}
      </Setting>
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
    </>
  );
}

/** "PDF 2 · Video 1": what the lessons are made of. */
function lessonTypes(lessons: Lesson[]) {
  return (Object.keys(LESSON_TYPE_LABELS) as LessonType[])
    .map((type) => [type, lessons.filter((l) => l.type === type).length] as const)
    .filter(([, count]) => count > 0)
    .map(([type, count]) => `${LESSON_TYPE_LABELS[type]} ${count}`)
    .join(' · ');
}

/** A part of what the worker goes through, with the way into its own page. */
function ContentRow({ title, action, children }: { title: string; action: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-3">
      <div className="min-w-48 flex-1">
        <h4 className="font-semibold">{title}</h4>
        <p className="text-muted-foreground text-sm">{children}</p>
      </div>
      {action}
    </div>
  );
}

function VersionPanel({ tenantId, courseId, version, canManage, published, headline, edit, settings, children }: {
  tenantId: string;
  courseId: string;
  version: CourseVersion;
  canManage: boolean;
  published: boolean;
  headline: ReactNode;
  edit: ReactNode;
  settings: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const draft = version.status === 'DRAFT';
  const publish = usePublishVersion(tenantId, courseId, version.id);
  const discard = useDiscardDraft(tenantId, courseId);
  const [confirming, setConfirming] = useState<'save' | 'discard' | null>(null);
  const editingPublished = draft && published;

  return (
    <section className="mb-8">
      {canManage && editingPublished && (
        <p role="status" className="bg-muted mb-4 border-2 p-3">{t('courses.admin.editing')}</p>
      )}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-64 flex-1">
          {headline}
          <p className="text-muted-foreground max-w-2xl">{version.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {edit}
          {canManage && draft && <VersionDetails tenantId={tenantId} courseId={courseId} version={version} />}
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
        </div>
      </div>
      <ErrorBox error={publish.error} />
      <div className="grid items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <SectionTitle title={t('courses.admin.contents')} />
          <div className="divide-y-2 border-2">
            <ContentRow
              title={t('courses.admin.columns.lessons')}
              action={
                (draft ? canManage : version.lessons.length > 0 || canManage) && (
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/tenants/$tenantId/courses/$courseId/lessons" params={{ tenantId, courseId }}>
                      {canManage ? t('courses.admin.manageLessons') : t('courses.admin.viewLessons')}
                    </Link>
                  </Button>
                )
              }
            >
              {version.lessons.length === 0 ? t('courses.admin.noLessons') : `${t('courses.admin.lessonCount', { count: version.lessons.length })} · ${lessonTypes(version.lessons)}`}
            </ContentRow>
            {(version.quiz || version.preQuiz || (canManage && draft)) && (
              <ContentRow
                title={t('courses.admin.quiz.heading')}
                action={
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/tenants/$tenantId/courses/$courseId/quiz" params={{ tenantId, courseId }}>
                      {canManage ? t('courses.admin.manageQuiz') : t('courses.admin.viewQuiz')}
                    </Link>
                  </Button>
                }
              >
                {version.quiz ? t('courses.admin.questionCount', { count: version.quiz.questions.length }) : t('courses.admin.noQuiz')}
                {version.preQuiz && ` · ${t('courses.admin.preQuiz.heading')} ${t('courses.admin.questionCount', { count: version.preQuiz.questions.length })}`}
              </ContentRow>
            )}
          </div>
          {COMPETENCIES_ENABLED && <CompetenciesPanel tenantId={tenantId} courseId={courseId} version={version} canManage={canManage} />}
        </div>
        <aside className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <SectionTitle title={t('courses.admin.settings')} />
          <div className="divide-y">{settings}</div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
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

const PARTICIPANTS_SHOWN = 5;

function Enrolments({
  tenantId,
  courseId,
  assignTo,
}: {
  tenantId: string;
  courseId: string;
  /** The published version workers can be assigned to; null while the course cannot take any. */
  assignTo: CourseVersion | null;
}) {
  const { t } = useTranslation();
  const list = useCourseEnrolments(tenantId, courseId);
  const scored = (list.data ?? []).some((row) => row.preScore !== null || row.postScore !== null);
  const rows = list.data ?? [];
  const [all, setAll] = useState(false);
  const [assigning, setAssigning] = useState(false);
  return (
    <section>
      <SectionTitle
        title={t('courses.admin.columns.participants')}
        count={rows.length}
        action={
          assignTo && (
            <Button size="sm" onClick={() => setAssigning(true)}>
              {t('courses.admin.assignToWorkers')}
            </Button>
          )
        }
      />
      <ErrorBox error={list.error} />
      <div className="overflow-x-auto border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.fields.name')}</TableHead>
              <TableHead>{t('courses.admin.enrolmentColumns.progress')}</TableHead>
              <TableHead>{t('courses.admin.enrolmentColumns.done')}</TableHead>
              {scored && <TableHead>{t('courses.admin.enrolmentColumns.scores')}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={scored ? 4 : 3} className="text-muted-foreground text-center">
                  {list.isLoading ? t('courses.admin.loading') : t('courses.admin.noParticipants')}
                </TableCell>
              </TableRow>
            ) : (
              (all ? rows : rows.slice(0, PARTICIPANTS_SHOWN)).map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-normal">
                    {row.person.name}
                    <span className="text-muted-foreground block text-sm">
                      <span className="font-mono">{row.person.workerId}</span> · {row.organisation.name}
                    </span>
                  </TableCell>
                  <TableCell>
                    {row.classroom ? <Badge variant="secondary">{t('courses.admin.classroomRow')}</Badge> : progressText(row.lessonsDone, row.lessonsTotal)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{row.completedOn ? formatDay(row.completedOn) : '-'}</TableCell>
                  {scored && (
                    <TableCell className="whitespace-nowrap tabular-nums">
                      <span className="block">{t('courses.admin.enrolmentColumns.pre')} {row.preScore ?? '–'}</span>
                      <span className="block">{t('courses.admin.enrolmentColumns.post')} {row.postScore ?? '–'}</span>
                      {row.effectiveness !== null && (
                        <span className="text-muted-foreground block text-sm">
                          {t('courses.admin.enrolmentColumns.effectiveness')} {effectivenessText(row.effectiveness)}
                        </span>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {!all && rows.length > PARTICIPANTS_SHOWN && (
        <Button variant="outline" className="mt-2 w-full" onClick={() => setAll(true)}>
          {t('courses.admin.showAllParticipants', { count: rows.length })}
          <ChevronDown className="size-4" aria-hidden />
        </Button>
      )}
      {assigning && assignTo && <AssignDialog tenantId={tenantId} courseId={courseId} version={assignTo} onClose={() => setAssigning(false)} />}
    </section>
  );
}
