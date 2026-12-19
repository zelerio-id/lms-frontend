import { useState } from 'react';
import { toast } from 'sonner';
import { Setting, SETTING_ACTION } from './setting';
import { useTranslation } from 'react-i18next';
import { useSetCourseInfo, type CourseDetail } from '@/api/courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const TEXT_FIELDS = ['code', 'category', 'track'] as const;

/** Code, hours, category and track of the course. Like the deadline, it is not part of an edit: saving applies at once. */
export function CourseInfo({ tenantId, course, canManage }: { tenantId: string; course: CourseDetail; canManage: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', hours: '', category: '', track: '' });
  const save = useSetCourseInfo(tenantId, course.id);
  const parts = [
    course.code,
    course.hours !== null && t('courses.admin.info.hoursValue', { count: course.hours }),
    course.category,
    course.track,
  ].filter(Boolean);
  if (parts.length === 0 && !canManage) return null;
  return (
    <>
      <Setting
        label={t('courses.admin.info.title')}
        action={
          canManage && (
            <Button
              variant="link"
              className={SETTING_ACTION}
              onClick={() => {
                setForm({ code: course.code ?? '', hours: course.hours === null ? '' : String(course.hours), category: course.category ?? '', track: course.track ?? '' });
                save.reset();
                setOpen(true);
              }}
            >
              {t('courses.admin.info.edit')}
            </Button>
          )
        }
      >
        {parts.length > 0 ? parts.join(' · ') : t('courses.admin.info.none')}
      </Setting>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate(
                { code: form.code.trim() || null, hours: form.hours ? Number(form.hours) : null, category: form.category.trim() || null, track: form.track.trim() || null },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success(t('courses.admin.info.saved'));
                  },
                },
              );
            }}
          >
            <DialogHeader>
              <DialogTitle>{t('courses.admin.info.title')}</DialogTitle>
              <DialogDescription>{t('courses.admin.info.hint')}</DialogDescription>
            </DialogHeader>
            <ErrorBox error={save.error} />
            {TEXT_FIELDS.map((field) => (
              <div key={field} className="grid gap-2">
                <Label htmlFor={`course-${field}`}>{t(`courses.admin.info.${field}`)}</Label>
                <Input id={`course-${field}`} value={form[field]} maxLength={60} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
              </div>
            ))}
            <div className="grid gap-2">
              <Label htmlFor="course-hours">{t('courses.admin.info.hours')}</Label>
              <Input id="course-hours" type="number" min={1} max={10000} step={1} value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
