import type { ReactNode } from 'react';
import { t } from '@/i18n';
import { formatDay, todayInJakarta } from '@/lib/credentials';

/** A section heading: heavy rule, the title, and the count in a solid block. */
export function SectionTitle({ title, count, action }: { title: ReactNode; count?: number; action?: ReactNode }) {
  return (
    <div className="border-foreground mb-2 flex flex-wrap items-center justify-between gap-2 border-b-2 pb-2">
      <h3 className="flex items-center gap-3 text-xl font-semibold">
        {title}
        {count !== undefined && <span className="bg-foreground text-background px-2.5 py-0.5 text-base font-medium tabular-nums">{count}</span>}
      </h3>
      {action}
    </div>
  );
}

/** A zero is noise: leave a quiet dash so only the figures that matter stand out. */
export function Figure({ value, alert }: { value: number; alert?: boolean }) {
  if (value === 0) return <span className="text-muted-foreground">–</span>;
  return <span className={alert ? 'text-destructive font-semibold' : 'font-medium'}>{value}</span>;
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** Days left (or past), then the date: "13 hari lagi" reads faster than "28 Des 2026". */
export function Deadline({ date }: { date: string }) {
  const days = daysBetween(todayInJakarta(), date);
  const text = days < 0 ? t('common.deadline.overdue', { count: -days }) : days === 0 ? t('common.deadline.today') : t('common.deadline.left', { count: days });
  return (
    <span className="whitespace-nowrap">
      <span className={days < 0 ? 'text-destructive font-medium' : 'font-medium'}>{text}</span>
      <span className="text-muted-foreground"> · {formatDay(date)}</span>
    </span>
  );
}
