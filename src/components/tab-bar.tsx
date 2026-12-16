import { cn } from '@/lib/utils';

interface Tab<T extends string> {
  id: T;
  label: string;
  count?: number;
  /** The count is a problem: it is the one thing drawn in red. */
  alert?: boolean;
}

/** Buttons that pick which one of several sections is on screen. */
export function TabBar<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: readonly Tab<T>[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="mb-6 flex flex-wrap border-b-2" role="group" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={tab.id === value}
          onClick={() => onChange(tab.id)}
          className={cn('-mb-0.5 flex min-h-11 items-center gap-2 border-b-4 px-3 text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring', tab.id === value ? 'border-b-primary' : 'text-muted-foreground hover:text-foreground border-b-transparent')}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className={cn('min-w-7 px-1.5 text-center text-sm tabular-nums', tab.alert && tab.count > 0 ? 'bg-destructive text-white dark:text-black' : 'bg-muted text-foreground')}>{tab.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
