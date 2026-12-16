import { VISITORS_ENABLED } from '@/lib/features';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCourses, useSetCourseRules, type CourseDetail } from '@/api/courses';
import { useMasterData } from '@/api/master-data';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';


type Target = { siteId: string; positionId: string };

/** Layers (what must be finished first), who gets the course on a new placement, and the visitor briefing. */
export function RulesPanel({ tenantId, course }: { tenantId: string; course: CourseDetail }) {
  const { t } = useTranslation();
  const courses = useCourses(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const save = useSetCourseRules(tenantId, course.id);
  const [required, setRequired] = useState<string[]>(course.prerequisites.map((p) => p.id));
  const [targets, setTargets] = useState<Target[]>(course.targets.map((target) => ({ siteId: target.site?.id ?? '', positionId: target.position?.id ?? '' })));
  const [briefing, setBriefing] = useState(course.visitorBriefing);
  const [selfEnrolment, setSelfEnrolment] = useState(course.selfEnrolment);
  const others = (courses.data ?? []).filter((c) => c.id !== course.id);

  const toggle = (id: string) => setRequired((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const change = (index: number, patch: Partial<Target>) => setTargets((cur) => cur.map((target, i) => (i === index ? { ...target, ...patch } : target)));

  return (
    <section className="mt-6 grid gap-4 border-2 p-4">
      <div>
        <h2 className="text-base font-semibold">{t('courses.admin.rules.title')}</h2>
        <p className="text-muted-foreground text-sm">{t('courses.admin.rules.allVersions')}</p>
      </div>
      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm font-medium">{t('courses.admin.rules.mustFirst')}</legend>
        {others.length === 0 && <p className="text-muted-foreground text-sm">{t('courses.admin.rules.noOther')}</p>}
        {others.map((c) => (
          <label key={c.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={required.includes(c.id)} onChange={() => toggle(c.id)} />
            {c.title}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-2">
        <p className="text-sm font-medium">{t('courses.admin.rules.autoAssign')}</p>
        <p className="text-muted-foreground text-sm">{t('courses.admin.rules.autoHint')}</p>
        {targets.map((target, index) => (
          <div key={index} className="flex flex-wrap items-center gap-2">
            <ChoiceSelect aria-label={t('common.fields.site')} className="w-48" value={target.siteId} onChange={(siteId) => change(index, { siteId })} emptyLabel={t('courses.admin.rules.allSites')} options={(sites.data ?? []).filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }))} />
            <ChoiceSelect aria-label={t('common.fields.position')} className="w-48" value={target.positionId} onChange={(positionId) => change(index, { positionId })} emptyLabel={t('courses.admin.rules.allPositions')} options={(positions.data ?? []).filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))} />
            <Button size="sm" variant="ghost" onClick={() => setTargets((cur) => cur.filter((_, i) => i !== index))}>
              {t('courses.admin.rules.remove')}
            </Button>
          </div>
        ))}
        <Button size="sm" variant="outline" className="justify-self-start" onClick={() => setTargets((cur) => [...cur, { siteId: '', positionId: '' }])}>
          {t('courses.admin.rules.addRule')}
        </Button>
      </div>
      {VISITORS_ENABLED && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={briefing} onChange={(e) => setBriefing(e.target.checked)} />
          {t('courses.admin.rules.briefing')}
        </label>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={selfEnrolment} onChange={(e) => setSelfEnrolment(e.target.checked)} />
        {t('courses.admin.rules.selfEnrol')}
      </label>
      <ErrorBox error={save.error} />
      <Button
        className="justify-self-start"
        disabled={save.isPending}
        onClick={() =>
          save.mutate(
            {
              prerequisiteIds: required,
              targets: targets.map((target) => ({ ...(target.siteId ? { siteId: target.siteId } : {}), ...(target.positionId ? { positionId: target.positionId } : {}) })),
              visitorBriefing: briefing,
              selfEnrolment,
            },
            { onSuccess: () => toast.success(t('courses.admin.rules.saved')) },
          )
        }
      >
        {t('courses.admin.rules.save')}
      </Button>
    </section>
  );
}
