import { ClipboardList, HardHat, Search, Users, Wrench, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { SectionTitle } from '@/components/data-parts';
import { Input } from '@/components/ui/input';
import { matchesSearch } from '@/lib/search';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { POSITION_FAMILIES, positionFamily, type PositionFamily } from '../kinds';

const FAMILY_LOOK: Record<PositionFamily, { icon: LucideIcon; tone: number }> = {
  operators: { icon: HardHat, tone: 2 },
  technical: { icon: Wrench, tone: 1 },
  supervision: { icon: ClipboardList, tone: 0 },
  other: { icon: Users, tone: 3 },
};

interface Row {
  id: string;
  name: string;
  active: boolean;
}

/** Positions by job family, with a search box. */
export function PositionGroups<T extends Row>({ rows, menu }: { rows: readonly T[]; menu: (row: T) => ReactNode }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const found = rows.filter((row) => matchesSearch(query, [row.name]));
  const groups = POSITION_FAMILIES.map((family) => ({ family, rows: found.filter((row) => positionFamily(row.name) === family) })).filter((group) => group.rows.length > 0);
  return (
    <>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" aria-hidden />
        <Input type="search" className="bg-card pl-10" aria-label={t('masterData.positions.search')} placeholder={t('masterData.positions.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {groups.length === 0 && (
        <p className="text-muted-foreground mt-6 border-2 p-4" role="status">{t('common.search.none')}</p>
      )}
      {groups.map(({ family, rows: inside }) => {
        const { icon: Icon, tone } = FAMILY_LOOK[family];
        return (
          <section key={family} data-tone={tone} className="mt-8 [&>h3]:border-(--cat-solid)">
            <SectionTitle
              title={
                <>
                  <span className="flex size-10 shrink-0 items-center justify-center bg-(--cat-solid) text-(--cat-on-solid)">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  {t(`masterData.positions.families.${family}`)}
                </>
              }
              count={inside.length}
            />
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {inside.map((row) => (
                <li key={row.id} className={cn('flex min-h-14 items-center gap-2 border-l-4 py-1 pr-1 pl-3', row.active ? 'border-(--cat-solid) bg-(--cat-bg) text-(--cat-fg)' : 'bg-muted text-muted-foreground')}>
                  <span className="min-w-0 flex-1 break-words">
                    <span className="font-medium">{row.name}</span>
                    {!row.active && <span className="block text-sm">{t('common.status.inactive')}</span>}
                  </span>
                  {menu(row)}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
