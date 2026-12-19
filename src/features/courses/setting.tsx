import type { ReactNode } from 'react';

/** One setting in the course page's side column: a quiet label, the value, and how to change it. No box. */
export function Setting({ label, action, children }: { label: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 className="text-muted-foreground text-sm">{label}</h3>
        {action && <div className="flex gap-x-3">{action}</div>}
      </div>
      <div className="break-words">{children}</div>
    </section>
  );
}

/** Looks like a link, keeps a 44px target. */
export const SETTING_ACTION = 'text-foreground h-11 px-0 underline';
