import { ArrowDown, ArrowUp, FileText, Film, Pencil, Plus, SquarePlay, Trash2, Type } from 'lucide-react';
import { useState } from 'react';
import {
  useAddLesson,
  useRemoveLesson,
  useReorderLessons,
  useUpdateLesson,
  useUploadLessonFile,
  type CourseVersion,
  type Lesson,
  type LessonType,
} from '@/api/courses';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatBytes } from '@/lib/attachments';
import { LESSON_FILE_ACCEPT, LESSON_TYPE_LABELS, moved, youtubeWatchUrl } from '@/lib/courses';
import { useTranslation } from 'react-i18next';
import { VersionPage } from './version-page';

const typeIcon: Record<LessonType, typeof Type> = { TEXT: Type, PDF: FileText, VIDEO: Film, YOUTUBE: SquarePlay };

export function CourseLessons({ tenantId, courseId }: { tenantId: string; courseId: string }) {
  const { t } = useTranslation();
  return (
    <VersionPage tenantId={tenantId} courseId={courseId} title={t('courses.admin.columns.lessons')}>
      {(version, canManage) => <LessonList tenantId={tenantId} courseId={courseId} version={version} canManage={canManage} />}
    </VersionPage>
  );
}

function LessonList({ tenantId, courseId, version, canManage }: { tenantId: string; courseId: string; version: CourseVersion; canManage: boolean }) {
  const { t } = useTranslation();
  const draft = version.status === 'DRAFT';
  const reorder = useReorderLessons(tenantId, courseId, version.id);
  const remove = useRemoveLesson(tenantId, courseId, version.id);
  const [editing, setEditing] = useState<Lesson | 'new' | null>(null);
  const ids = version.lessons.map((l) => l.id);

  return (
    <section>
      {canManage && draft && (
        <Button size="sm" className="mb-3" onClick={() => setEditing('new')}>
          <Plus className="size-4" aria-hidden />
          {t('courses.admin.addLesson')}
        </Button>
      )}
      <ErrorBox error={reorder.error ?? remove.error} />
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
      {editing && <LessonDialog tenantId={tenantId} courseId={courseId} versionId={version.id} lesson={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </section>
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
