import { CircleCheck, Clock, OctagonX, TriangleAlert, UserRoundX, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ComplianceState } from '@/lib/compliance';
import { COMPLIANCE_STATE_LABELS } from '@/lib/compliance';
import { bannerText } from '@/lib/worker-guidance';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/**
 * A tinted panel with a thick bar of the state's colour: dark ink on a pale
 * tint in light mode, pale ink on a deep tint in dark mode (7:1). The state is
 * also carried by an icon and its words, never by colour alone.
 */
const LOOK: Record<ComplianceState | 'NONE', { icon: LucideIcon; box: string; button: string }> = {
  COMPLIANT: { icon: CircleCheck, box: 'border-emerald-300 border-l-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:border-l-emerald-400 dark:bg-emerald-950 dark:text-emerald-50', button: '' },
  EXPIRING: { icon: TriangleAlert, box: 'border-amber-300 border-l-amber-500 bg-amber-50 text-amber-950 dark:border-amber-800 dark:border-l-amber-400 dark:bg-amber-950 dark:text-amber-50', button: '' },
  DISPENSED: { icon: Clock, box: 'border-stone-400 border-l-stone-800 bg-stone-100 text-stone-950 dark:border-stone-600 dark:border-l-stone-300 dark:bg-stone-900 dark:text-stone-50', button: '' },
  NON_COMPLIANT: { icon: OctagonX, box: 'border-red-300 border-l-red-600 bg-red-50 text-red-950 dark:border-red-800 dark:border-l-red-400 dark:bg-red-950 dark:text-red-50', button: '' },
  NONE: { icon: UserRoundX, box: 'border-border border-l-stone-500 bg-muted text-foreground', button: '' },
};

type Props = {
  state: ComplianceState | null;
  /** The course that fixes the first unmet reason, when the worker is enrolled in it. */
  course: { title: string; enrolmentId: string } | null;
  onOpenCourse: (enrolmentId: string) => void;
};

/** The big answer to "may I work today?": icon, plain words, and the next action. */
export function StatusBanner({ state, course, onOpenCourse }: Props) {
  const { t } = useTranslation();
  const text = bannerText(state);
  const { icon: Icon, box, button } = LOOK[state ?? 'NONE'];
  return (
    <div role="status" className={cn('grid gap-3 border border-l-8 px-3 py-3', box)}>
      <div className="flex items-start gap-3">
        <Icon className="size-12 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-2xl leading-tight font-semibold">{text.title}</p>
          <p className="mt-1 text-lg">{text.detail}</p>
        </div>
      </div>
      {state && <p className="text-lg font-semibold">{t('worker.banner.status', { state: COMPLIANCE_STATE_LABELS[state] })}</p>}
      {course && (
        <Button size="lg" className={cn('h-14 text-lg font-semibold', button)} onClick={() => onOpenCourse(course.enrolmentId)}>
          {t('worker.home.openCourse', { title: course.title })}
        </Button>
      )}
    </div>
  );
}
