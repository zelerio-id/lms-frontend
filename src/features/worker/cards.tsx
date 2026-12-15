import { ChevronRight, Lock, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/**
 * Card styles for the worker's pages: a clean work-order look. Square corners,
 * flat, hairline outlines and a 4px bar of the tone down the side. A tone is
 * carried by a tinted icon block and the bar, never by colour alone: every card
 * also has an icon and words. Pale tint with dark ink in light mode, deep tint
 * with pale ink in dark mode, for 7:1 text contrast.
 */
export type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'info';

const TONES: Record<Tone, { bar: string; tile: string; chip: string }> = {
  neutral: { bar: 'border-l-stone-300 dark:border-l-stone-600', tile: 'bg-muted text-foreground', chip: 'bg-muted text-foreground border-border' },
  ok: {
    bar: 'border-l-emerald-600 dark:border-l-emerald-400',
    tile: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100',
    chip: 'bg-emerald-50 text-emerald-950 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-50 dark:border-emerald-800',
  },
  warn: {
    bar: 'border-l-amber-500 dark:border-l-amber-400',
    tile: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100',
    chip: 'bg-amber-50 text-amber-950 border-amber-300 dark:bg-amber-950 dark:text-amber-50 dark:border-amber-800',
  },
  bad: {
    bar: 'border-l-red-600 dark:border-l-red-400',
    tile: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100',
    chip: 'bg-red-50 text-red-950 border-red-300 dark:bg-red-950 dark:text-red-50 dark:border-red-800',
  },
  info: {
    bar: 'border-l-stone-800 dark:border-l-stone-300',
    tile: 'bg-stone-800 text-stone-50 dark:bg-stone-200 dark:text-stone-900',
    chip: 'bg-stone-100 text-stone-950 border-stone-400 dark:bg-stone-900 dark:text-stone-50 dark:border-stone-600',
  },
};

/** A short label with an icon: a fact or a state, one line. */
export function Chip({ icon: Icon, tone = 'neutral', children, className }: { icon?: LucideIcon; tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 border px-3 py-1 text-base font-semibold', TONES[tone].chip, className)}>
      {Icon && <Icon className="size-5 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

/** A section title with an optional count: a bar of ink over the list, so a long page has landmarks. */
export function SectionHeading({ icon: Icon, children, count }: { icon?: LucideIcon; children: ReactNode; count?: number }) {
  return (
    <h3 className="border-border flex items-center gap-2 border-b pb-2 text-xl font-semibold">
      {Icon && <Icon className="size-6" aria-hidden />}
      {children}
      {count !== undefined && <span className="bg-muted text-foreground ml-auto min-w-8 px-2 text-center text-lg font-semibold">{count}</span>}
    </h3>
  );
}

type CardProps = {
  icon: LucideIcon;
  tone?: Tone;
  title: ReactNode;
  /** One short line under the title. */
  meta?: ReactNode;
  /** Chips or a button under the header row. */
  children?: ReactNode;
  /** Makes the whole card a button with a chevron. */
  onClick?: () => void;
  trailing?: ReactNode;
  /** Not open yet: dimmed, a lock instead of the chevron, and it cannot be pressed. */
  locked?: boolean;
};

/** Icon block, title, one line of meta, optional chips and actions. The one card for lists. */
export function ItemCard({ icon: Icon, tone = 'neutral', title, meta, children, onClick, trailing, locked }: CardProps) {
  const { t } = useTranslation();
  const body = (
    <>
      <span className={cn('flex size-12 shrink-0 items-center justify-center', TONES[tone].tile)}>
        <Icon className="size-7" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-snug font-semibold break-words">{title}</span>
        {meta && <span className="text-muted-foreground block text-lg">{meta}</span>}
      </span>
      {!locked && trailing}
      {locked ? <Lock className="text-muted-foreground size-6 shrink-0" aria-label={t('worker.home.locked')} /> : onClick && <ChevronRight className="size-7 shrink-0" aria-hidden />}
    </>
  );
  const frame = cn('bg-card border-border border border-l-4 px-3 py-3', TONES[tone].bar);
  return (
    <div className={frame}>
      {onClick && !locked ? (
        <button type="button" onClick={onClick} className="flex w-full items-center gap-3 text-left">
          {body}
        </button>
      ) : (
        <div className={cn('flex items-center gap-3', locked && 'opacity-60')}>{body}</div>
      )}
      {children && <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** A boxed message with an icon, for a result or a confirmation. Role "status" so a screen reader says it. */
export function Callout({ icon: Icon, tone = 'neutral', title, children }: { icon: LucideIcon; tone?: Tone; title: ReactNode; children?: ReactNode }) {
  return (
    <div role="status" className={cn('flex items-start gap-3 border border-l-4 px-3 py-3', TONES[tone].chip, TONES[tone].bar)}>
      <Icon className="size-9 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="text-xl leading-snug font-semibold">{title}</p>
        {children && <div className="mt-1 grid gap-1 text-lg">{children}</div>}
      </div>
    </div>
  );
}
