import { CircleCheck, Clock, OctagonX, TriangleAlert, UserRoundX, type LucideIcon } from 'lucide-react';
import type { ComplianceState } from '@/lib/compliance';
import { bannerText } from '@/lib/worker-guidance';
import { cn } from '@/lib/utils';

/**
 * A tinted panel with a thick bar of the state's colour: dark ink on a pale
 * tint in light mode, pale ink on a deep tint in dark mode (7:1). The state is
 * also carried by an icon and its words, never by colour alone.
 */
const LOOK: Record<ComplianceState | 'NONE', { icon: LucideIcon; box: string }> = {
  COMPLIANT: { icon: CircleCheck, box: 'border-emerald-300 border-l-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:border-l-emerald-400 dark:bg-emerald-950 dark:text-emerald-50' },
  EXPIRING: { icon: TriangleAlert, box: 'border-amber-300 border-l-amber-500 bg-amber-50 text-amber-950 dark:border-amber-800 dark:border-l-amber-400 dark:bg-amber-950 dark:text-amber-50' },
  DISPENSED: { icon: Clock, box: 'border-stone-400 border-l-stone-800 bg-stone-100 text-stone-950 dark:border-stone-600 dark:border-l-stone-300 dark:bg-stone-900 dark:text-stone-50' },
  NON_COMPLIANT: { icon: OctagonX, box: 'border-red-300 border-l-red-600 bg-red-50 text-red-950 dark:border-red-800 dark:border-l-red-400 dark:bg-red-950 dark:text-red-50' },
  NONE: { icon: UserRoundX, box: 'border-border border-l-stone-500 bg-muted text-foreground' },
};

/** "May I work today?" in one line, on the profile: icon and plain words. */
export function StatusBanner({ state }: { state: ComplianceState | null }) {
  const { icon: Icon, box } = LOOK[state ?? 'NONE'];
  return (
    <div role="status" className={cn('flex items-center gap-3 border border-l-8 px-3 py-3', box)}>
      <Icon className="size-8 shrink-0" aria-hidden />
      <p className="min-w-0 text-xl leading-tight font-semibold">{bannerText(state).title}</p>
    </div>
  );
}
