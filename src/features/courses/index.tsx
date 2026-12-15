import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCourses, useCreateCourse } from '@/api/courses';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useSession } from '@/lib/use-session';
import { canManageCourses } from '@/lib/access';
import { VERSION_STATUS_LABELS } from '@/lib/courses';
import { OverduePanel } from './overdue-panel';
import { useTranslation } from 'react-i18next';

/** The tenant's courses: authored by its admins, handed out to workers by them and by contractor admins. */
export function Courses({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const list = useCourses(tenantId);
  const user = useSession()?.user;
  const canManage = canManageCourses(user, tenantId);
  const rows = list.data ?? [];
  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.courses')}</h1>
      </Header>
      <Main>
        <div className="mb-4 flex items-start justify-between gap-4">
          <p className="text-muted-foreground max-w-2xl text-sm">
            {t('courses.admin.description')}
          </p>
          {canManage && <NewCourse tenantId={tenantId} />}
        </div>
        <ErrorBox error={list.error} />
        <div className="overflow-x-auto border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('courses.admin.columns.course')}</TableHead>
                <TableHead>{t('courses.admin.columns.version')}</TableHead>
                <TableHead className="text-right">{t('courses.admin.columns.lessons')}</TableHead>
                <TableHead className="w-[28%]">{t('courses.admin.columns.progress')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isLoading ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground text-center">
                    {t('courses.admin.none')}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell>
                      <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: course.id }} className="font-medium hover:underline">
                        {course.title}
                      </Link>
                      {!course.active && <Badge variant="outline" className="ml-2">{t('credentialTypes.list.inactive')}</Badge>}
                      {course.earns && <span className="text-muted-foreground block text-sm">{t('courses.admin.earns', { name: course.earns.name })}</span>}
                    </TableCell>
                    <TableCell>
                      {course.published ? t('courses.admin.publishedV', { version: course.published.version }) : t('courses.admin.notPublished')}
                      {course.latest.status === 'DRAFT' && course.published && (
                        <span className="text-muted-foreground block text-sm">
                          {t('courses.admin.draftV', { version: course.latest.version, status: VERSION_STATUS_LABELS.DRAFT.toLowerCase() })}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{course.lessonCount}</TableCell>
                    <TableCell>
                      {course.enrolments === 0 ? (
                        <span className="text-muted-foreground">{t('courses.admin.noParticipants')}</span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="bg-muted h-4 flex-1">
                            <div className="bg-foreground/70 h-4" style={{ width: `${(course.completed / course.enrolments) * 100}%` }} />
                          </div>
                          <span className="whitespace-nowrap tabular-nums">
                            {t('courses.admin.ofTotal', { done: course.completed, total: course.enrolments })}
                          </span>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <OverduePanel tenantId={tenantId} />
      </Main>
    </>
  );
}

function NewCourse({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const create = useCreateCourse(tenantId);
  const navigate = useNavigate();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setTitle('');
          setDescription('');
          create.reset();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button>{t('courses.admin.newCourse')}</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate(
              { title: title.trim(), ...(description.trim() ? { description: description.trim() } : {}) },
              {
                onSuccess: (version) => {
                  toast.success(t('courses.admin.created'));
                  void navigate({ to: '/tenants/$tenantId/courses/$courseId', params: { tenantId, courseId: version.courseId } });
                },
              },
            );
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('courses.admin.newCourse')}</DialogTitle>
          </DialogHeader>
          <ErrorBox error={create.error} />
          <div className="grid gap-2">
            <Label htmlFor="course-title">{t('courses.admin.title')}</Label>
            <Input id="course-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="course-description">{t('courses.admin.descriptionOptional')}</Label>
            <Textarea id="course-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={create.isPending || title.trim().length < 2}>
              {t('courses.admin.create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
