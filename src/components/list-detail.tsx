import { CircleAlert, CircleCheck, Search } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { matchesSearch } from '@/lib/search';

export interface ListDetailItem {
  id: string;
  title: string;
  /** More text the search box looks in, besides the title. */
  keywords?: readonly (string | null | undefined)[];
  badge?: ReactNode;
  status: ReactNode;
}

/**
 * A list beside the panel of its chosen row (the first until one is chosen).
 * On a narrow screen they stack, and choosing a row scrolls to the panel.
 * Searching narrows the list only: the open panel stays, so typing never throws away work in it.
 */
export function ListDetail({
  label,
  items,
  chosen,
  onChoose,
  children,
}: {
  label: string;
  items: readonly ListDetailItem[];
  chosen: string | null;
  onChoose: (id: string) => void;
  children: (id: string) => ReactNode;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const shown = items.filter((item) => matchesSearch(query, [item.title, ...(item.keywords ?? [])]));
  const panel = useRef<HTMLDivElement>(null);
  const selected = items.find((item) => item.id === chosen) ?? items[0];
  const choose = (id: string) => {
    onChoose(id);
    if (!window.matchMedia('(min-width: 64rem)').matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }));
  };
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,1.7fr)]">
      <div className="min-w-0">
      <div className="relative mb-2">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" aria-hidden />
        <Input type="search" className="bg-card pl-10" aria-label={t('common.search.label')} placeholder={t('common.search.placeholder')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {shown.length === 0 && (
        <p className="text-muted-foreground border-2 p-4" role="status">{t('common.search.none')}</p>
      )}
      <ul aria-label={label} className={shown.length === 0 ? 'hidden' : 'bg-card divide-y border-2'}>
        {shown.map((item) => {
          const current = item.id === selected?.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={current}
                onClick={() => choose(item.id)}
                className={`block min-h-11 w-full border-l-[6px] px-3 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${current ? 'border-l-primary bg-muted' : 'border-l-transparent hover:bg-muted/60'}`}
              >
                <span className="font-medium">{item.title}</span>
                {item.badge && <Badge variant="outline" className="ml-2">{item.badge}</Badge>}
                {item.status}
              </button>
            </li>
          );
        })}
      </ul>
      </div>
      <div ref={panel} className="min-w-0 scroll-mt-20">
        {selected && children(selected.id)}
      </div>
    </div>
  );
}

/** The line under a row's title. An icon goes with the colour, so the state is never colour alone. */
export function StatusLine({ tone, children }: { tone: 'alert' | 'done' | 'quiet'; children: ReactNode }) {
  if (tone === 'quiet') return <span className="text-muted-foreground mt-0.5 block text-sm">{children}</span>;
  const Icon = tone === 'alert' ? CircleAlert : CircleCheck;
  return (
    <span className={`mt-0.5 flex items-center gap-1.5 text-sm ${tone === 'alert' ? 'text-destructive' : 'text-muted-foreground'}`}>
      <Icon className="size-4 shrink-0" aria-hidden />
      {children}
    </span>
  );
}

export const PANEL_CLASS = 'bg-card border-2 p-4 sm:p-5';
