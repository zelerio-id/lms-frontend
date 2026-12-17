import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCompetencies, type Competency } from '@/api/competencies';
import { useRemoveCourseCompetency, useSaveCourseCompetency, type CourseCompetency, type CourseVersion } from '@/api/courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** "M0; M1" or "EX, DZ" as the separate values, the way the client's sheet writes them. */
const values = (text: string) => text.split(/[,;]/).map((value) => value.trim()).filter(Boolean);

/** What a course version teaches: authored on a draft, read-only once published. */
export function CompetenciesPanel({ tenantId, courseId, version, canManage }: { tenantId: string; courseId: string; version: CourseVersion; canManage: boolean }) {
  const { t } = useTranslation();
  const editable = canManage && version.status === 'DRAFT';
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CourseCompetency | null>(null);
  const remove = useRemoveCourseCompetency(tenantId, courseId, version.id);
  const rows = version.competencies;
  if (rows.length === 0 && !editable) return null;

  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">
            {t('courses.admin.competencies.heading')}
            {rows.length > 0 && <span className="text-muted-foreground font-normal"> ({rows.length})</span>}
          </h3>
          {editable && <p className="text-muted-foreground text-sm">{t('courses.admin.competencies.hint')}</p>}
        </div>
        {editable && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden />
            {t('courses.admin.competencies.add')}
          </Button>
        )}
      </div>
      <ErrorBox error={remove.error} />
      {rows.length > 0 && (
        <ul className="grid gap-2">
          {rows.map((row) => (
            <li key={row.competencyId} className="flex items-center gap-3 border-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{row.name}</p>
                <p className="text-muted-foreground text-sm">
                  {[
                    row.code,
                    (row.level ?? row.competencyLevel) && t('courses.admin.competencies.levelValue', { level: row.level ?? row.competencyLevel }),
                    row.units.length > 0 && t('courses.admin.competencies.unitsValue', { units: row.units.join(', ') }),
                    row.targetGrades.length > 0 && t('courses.admin.competencies.gradesValue', { grades: row.targetGrades.join(', ') }),
                    !row.active && t('courses.admin.competencies.inactive'),
                  ].filter(Boolean).join(' · ')}
                </p>
              </div>
              {editable && (
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" aria-label={t('courses.admin.competencies.editName', { code: row.code })} onClick={() => setEditing(row)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={t('courses.admin.competencies.removeName', { code: row.code })} disabled={remove.isPending} onClick={() => remove.mutate(row.competencyId)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {(adding || editing) && (
        <LinkDialog
          tenantId={tenantId}
          version={version}
          link={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}

/** Adds a Competency (search first, then its details) or changes the details of one already linked. */
function LinkDialog({ tenantId, version, link, onClose }: { tenantId: string; version: CourseVersion; link: CourseCompetency | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<Pick<Competency, 'id' | 'code' | 'name' | 'level'> | null>(
    link ? { id: link.competencyId, code: link.code, name: link.name, level: link.competencyLevel } : null,
  );
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [units, setUnits] = useState(link?.units.join(', ') ?? '');
  const [grades, setGrades] = useState(link?.targetGrades.join(', ') ?? '');
  const [level, setLevel] = useState(link?.level ?? '');
  const save = useSaveCourseCompetency(tenantId, version.courseId, version.id);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const search = useCompetencies(tenantId, { page: 1, q: debounced, group: '' });
  const taken = new Set(version.competencies.map((row) => row.competencyId));
  const options = (search.data?.data ?? []).filter((c) => c.active && !taken.has(c.id));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          className="grid min-w-0 gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!picked) return;
            save.mutate(
              { competencyId: picked.id, add: !link, units: values(units), targetGrades: values(grades), level: level.trim() || null },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogHeader>
            <DialogTitle>{link ? t('courses.admin.competencies.editTitle') : t('courses.admin.competencies.add')}</DialogTitle>
            {picked && <DialogDescription>{picked.code} · {picked.name}</DialogDescription>}
          </DialogHeader>
          <ErrorBox error={save.error ?? search.error} />
          {picked ? (
            <>
              <div className="grid gap-2">
                <Label htmlFor="link-units">{t('courses.admin.competencies.units')}</Label>
                <Input id="link-units" value={units} onChange={(e) => setUnits(e.target.value)} placeholder="EX, DZ, MG" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="link-grades">{t('courses.admin.competencies.grades')}</Label>
                <Input id="link-grades" value={grades} onChange={(e) => setGrades(e.target.value)} placeholder="M0, M1" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="link-level">{t('courses.admin.competencies.level')}</Label>
                <Input id="link-level" value={level} onChange={(e) => setLevel(e.target.value)} maxLength={20} placeholder={picked.level ?? ''} />
                <p className="text-muted-foreground text-sm">{t('courses.admin.competencies.levelHint')}</p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={link ? onClose : () => setPicked(null)}>
                  {t(link ? 'common.actions.cancel' : 'courses.admin.competencies.back')}
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  {t('common.actions.save')}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('courses.admin.competencies.search')} aria-label={t('courses.admin.competencies.search')} />
              <ul className="max-h-72 overflow-y-auto border">
                {options.map((c) => (
                  <li key={c.id}>
                    <button type="button" className="hover:bg-muted block w-full px-3 py-2 text-left text-sm" onClick={() => setPicked(c)}>
                      {c.name}
                      <span className="text-muted-foreground block">{[c.code, c.group].join(' · ')}</span>
                    </button>
                  </li>
                ))}
                {options.length === 0 && <li className="text-muted-foreground p-3 text-sm">{t(search.isLoading ? 'courses.admin.loading' : 'courses.admin.competencies.none')}</li>}
              </ul>
            </>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
