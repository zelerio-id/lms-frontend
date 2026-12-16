import { Bus, Car, Construction, Droplets, Forklift, Fuel, Plus, Shovel, Tractor, Truck, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { unitKind, type UnitKind } from '../kinds';

const UNIT_LOOK: Record<UnitKind, { icon: LucideIcon; tone: number }> = {
  truck: { icon: Truck, tone: 1 },
  excavator: { icon: Shovel, tone: 2 },
  dozer: { icon: Tractor, tone: 4 },
  light: { icon: Car, tone: 0 },
  water: { icon: Droplets, tone: 0 },
  fuel: { icon: Fuel, tone: 3 },
  forklift: { icon: Forklift, tone: 2 },
  bus: { icon: Bus, tone: 5 },
  crane: { icon: Construction, tone: 3 },
};

interface Row {
  id: string;
  name: string;
  active: boolean;
}

/** Unit classes as equipment cards: the machine first, then its name. The last card adds one. */
export function UnitCards<T extends Row>({ rows, menu, onAdd }: { rows: readonly T[]; menu: (row: T) => ReactNode; onAdd: () => void }) {
  const { t } = useTranslation();
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {rows.map((row) => {
        const { icon: Icon, tone } = UNIT_LOOK[unitKind(row.name)];
        return (
          <li key={row.id} data-tone={tone} className="bg-card flex flex-col border-2">
            <div className={cn('flex h-28 items-center justify-center', row.active ? 'bg-(--cat-bg) text-(--cat-fg)' : 'bg-muted text-muted-foreground')}>
              <Icon className="size-16" strokeWidth={1.5} aria-hidden />
            </div>
            <div className={cn('flex min-h-14 flex-1 items-center gap-1 border-t-4 py-1 pr-1 pl-3', row.active ? 'border-(--cat-solid)' : 'text-muted-foreground')}>
              <span className="min-w-0 flex-1 break-words">
                <span className="font-medium">{row.name}</span>
                {!row.active && <span className="block text-sm">{t('common.status.inactive')}</span>}
              </span>
              {menu(row)}
            </div>
          </li>
        );
      })}
      <li className="flex">
        <button
          type="button"
          onClick={onAdd}
          className="text-muted-foreground hover:bg-muted hover:text-foreground border-input flex min-h-44 w-full flex-col items-center justify-center gap-2 border-2 border-dashed p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-10" strokeWidth={1.5} aria-hidden />
          {t('masterData.unitClasses.add')}
        </button>
      </li>
    </ul>
  );
}
