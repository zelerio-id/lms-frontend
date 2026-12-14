import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Card styles for the worker's phone pages. A tone is carried by an icon tile
 * and a coloured stripe, never by colour alone: every card also has an icon
 * and words. Pale tint with dark ink in light mode, deep tint with pale ink in
 * dark mode, for 7:1 text contrast.
 */
export type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'info';

const TONES: Record<Tone, { stripe: string; tile: string; chip: string }> = {
  neutral: { stripe: 'border-l-border', tile: 'bg-muted text-foreground', chip: 'bg-muted text-foreground' },
  ok: {
    stripe: 'border-l-emerald-600 dark:border-l-emerald-400',
    tile: 'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50',
    chip: 'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50',
  },
  warn: {
    stripe: 'border-l-amber-600 dark:border-l-amber-400',
    tile: 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-50',
    chip: 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-50',
  },
  bad: {
    stripe: 'border-l-red-600 dark:border-l-red-400',
    tile: 'bg-red-100 text-red-950 dark:bg-red-950 dark:text-red-50',
    chip: 'bg-red-100 text-red-950 dark:bg-red-950 dark:text-red-50',
  },
  info: {
    stripe: 'border-l-sky-600 dark:border-l-sky-400',
    tile: 'bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-50',
    chip: 'bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-50',
  },
};

/** A short label with an icon: a fact or a state, one line. */
export function Chip({ icon: Icon, tone = 'neutral', children, className }: { icon?: LucideIcon; tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium', TONES[tone].chip, className)}>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

/** A section title with an optional count, bigger than body text so a long page has landmarks. */
export function SectionHeading({ icon: Icon, children, count }: { icon?: LucideIcon; children: ReactNode; count?: number }) {
  return (
    <h3 className="flex items-center gap-2 text-lg font-semibold">
      {Icon && <Icon className="size-5" aria-hidden />}
      {children}
      {count !== undefined && <span className="bg-muted rounded-full px-2 text-sm font-medium">{count}</span>}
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
};

/** Icon tile, title, one line of meta, optional chips and actions. The one card for lists. */
export function ItemCard({ icon: Icon, tone = 'neutral', title, meta, children, onClick, trailing }: CardProps) {
  const body = (
    <>
      <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl', TONES[tone].tile)}>
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base leading-snug font-semibold break-words">{title}</span>
        {meta && <span className="text-muted-foreground block text-base">{meta}</span>}
      </span>
      {trailing}
      {onClick && <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden />}
    </>
  );
  const frame = cn('bg-card rounded-xl border border-l-4 p-4 shadow-xs', TONES[tone].stripe);
  return (
    <div className={frame}>
      {onClick ? (
        <button type="button" onClick={onClick} className="flex w-full items-center gap-3 text-left">
          {body}
        </button>
      ) : (
        <div className="flex items-center gap-3">{body}</div>
      )}
      {children && <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** A boxed message with an icon, for a result or a confirmation. Role "status" so a screen reader says it. */
export function Callout({ icon: Icon, tone = 'neutral', title, children }: { icon: LucideIcon; tone?: Tone; title: ReactNode; children?: ReactNode }) {
  return (
    <div role="status" className={cn('flex items-start gap-3 rounded-xl border-2 p-4', TONES[tone].chip, TONES[tone].stripe.replace('border-l-', 'border-'))}>
      <Icon className="size-8 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="text-lg leading-snug font-bold">{title}</p>
        {children && <div className="mt-1 grid gap-1 text-base">{children}</div>}
      </div>
    </div>
  );
}
