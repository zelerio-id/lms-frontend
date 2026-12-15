import { CircleCheck, Clock, OctagonX, TriangleAlert, UserRoundX, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ComplianceState } from '@/lib/compliance';
import { COMPLIANCE_STATE_LABELS } from '@/lib/compliance';
import { bannerText } from '@/lib/worker-guidance';
import { cn } from '@/lib/utils';

/**
 * A solid block like a signal board: white ink on an 800-level fill (7:1 or
 * better), black on amber. The state is also carried by an icon and its
 * words, never by colour alone.
 */
const LOOK: Record<ComplianceState | 'NONE', { icon: LucideIcon; box: string; button: string }> = {
  COMPLIANT: { icon: CircleCheck, box: 'bg-emerald-800 text-white', button: 'bg-white text-black hover:bg-white/90' },
  EXPIRING: { icon: TriangleAlert, box: 'bg-amber-400 text-black', button: 'bg-black text-white hover:bg-black/90' },
  DISPENSED: { icon: Clock, box: 'bg-sky-800 text-white', button: 'bg-white text-black hover:bg-white/90' },
  NON_COMPLIANT: { icon: OctagonX, box: 'bg-red-800 text-white', button: 'bg-white text-black hover:bg-white/90' },
  NONE: { icon: UserRoundX, box: 'bg-muted text-foreground', button: '' },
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
  const { icon: Icon, box, button } = LOOK[state ?? 'NONE'];
  return (
    <div role="status" className={cn('border-foreground grid gap-3 border-4 p-4', box)}>
      <div className="flex items-start gap-3">
        <Icon className="size-14 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-3xl leading-tight font-extrabold uppercase">{text.title}</p>
          <p className="mt-1 text-lg font-medium">{text.detail}</p>
        </div>
      </div>
      {state && <p className="border-t-2 border-current pt-2 text-lg font-bold">Status: {COMPLIANCE_STATE_LABELS[state]}</p>}
      {course && (
        <Button size="lg" className={cn('h-14 text-lg font-bold', button)} onClick={() => onOpenCourse(course.enrolmentId)}>
          Buka kursus: {course.title}
        </Button>
      )}
    </div>
  );
}
