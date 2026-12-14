import { CircleCheck, Clock, OctagonX, TriangleAlert, UserRoundX, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ComplianceState } from '@/lib/compliance';
import { COMPLIANCE_STATE_LABELS } from '@/lib/compliance';
import { bannerText } from '@/lib/worker-guidance';
import { cn } from '@/lib/utils';

/**
 * Colours are chosen for 7:1 text contrast (WCAG AAA): dark ink on a pale
 * tint in light mode, pale ink on a deep tint in dark mode. The state is also
 * carried by an icon and its words, never by colour alone.
 */
const LOOK: Record<ComplianceState | 'NONE', { icon: LucideIcon; box: string }> = {
  COMPLIANT: { icon: CircleCheck, box: 'border-emerald-700 bg-emerald-100 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-50' },
  EXPIRING: { icon: TriangleAlert, box: 'border-amber-700 bg-amber-100 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50' },
  DISPENSED: { icon: Clock, box: 'border-sky-700 bg-sky-100 text-sky-950 dark:border-sky-400 dark:bg-sky-950 dark:text-sky-50' },
  NON_COMPLIANT: { icon: OctagonX, box: 'border-red-700 bg-red-100 text-red-950 dark:border-red-400 dark:bg-red-950 dark:text-red-50' },
  NONE: { icon: UserRoundX, box: 'border-border bg-muted text-foreground' },
};

type Props = {
  state: ComplianceState | null;
  /** The course that fixes the first unmet reason, when the worker is enrolled in it. */
  course: { title: string; enrolmentId: string } | null;
  onOpenCourse: (enrolmentId: string) => void;
};

/** The big answer to "may I work today?": icon, plain words, and the next action. */
export function StatusBanner({ state, course, onOpenCourse }: Props) {
  const text = bannerText(state);
  const { icon: Icon, box } = LOOK[state ?? 'NONE'];
  return (
    <div role="status" className={cn('grid gap-3 rounded-xl border-2 p-5', box)}>
      <div className="flex items-start gap-3">
        <Icon className="size-10 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-xl leading-tight font-bold">{text.title}</p>
          <p className="mt-1 text-base">{text.detail}</p>
        </div>
      </div>
      {state && <p className="text-base font-semibold">Status: {COMPLIANCE_STATE_LABELS[state]}</p>}
      {course && (
        <Button size="lg" className="h-12 text-base" onClick={() => onOpenCourse(course.enrolmentId)}>
          Buka kursus: {course.title}
        </Button>
      )}
    </div>
  );
}
