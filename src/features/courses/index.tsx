import { Link, useNavigate } from '@tanstack/react-router';
import { Upload } from 'lucide-react';
import { COMPETENCIES_ENABLED } from '@/lib/features';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCourses, useCreateCourse, useOverdue } from '@/api/courses';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useSession } from '@/lib/use-session';
import { canManageCourses } from '@/lib/access';
import { CourseBrowser } from './course-browser';
import { useTranslation } from 'react-i18next';

/** The tenant's courses: authored by its admins, handed out to workers by them and by contractor admins. */
export function Courses({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const list = useCourses(tenantId);
  const overdue = useOverdue(tenantId, {});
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
          {canManage && (
            <div className="flex flex-wrap justify-end gap-2">
              {COMPETENCIES_ENABLED && (
                <Button variant="outline" asChild>
                  <Link to="/tenants/$tenantId/course-competencies-import" params={{ tenantId }}>
                    <Upload aria-hidden />
                    {t('courses.admin.competencies.import')}
                  </Link>
                </Button>
              )}
              <NewCourse tenantId={tenantId} />
            </div>
          )}
        </div>
        <ErrorBox error={list.error ?? overdue.error} />
        {list.isLoading || overdue.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          !list.error && <p className="text-muted-foreground border-2 p-4">{t('courses.admin.none')}</p>
        ) : (
          <CourseBrowser tenantId={tenantId} courses={rows} overdue={overdue.data ?? []} />
        )}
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
