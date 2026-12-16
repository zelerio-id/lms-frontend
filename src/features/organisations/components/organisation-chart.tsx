import { Building2, Landmark, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { ORGANISATION_TYPE_LABELS, type Organisation } from '@/api/organisations';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/**
 * The Organisation tree as an org chart: the IUP holder on top, one card per
 * Contractor, and each card holds its Subcontractors, however deep. A contractor
 * admin's list has no holder; their own Organisations are then the cards.
 */
export function OrganisationChart({
  organisations,
  menu,
  onAddSubcontractor,
}: {
  organisations: readonly Organisation[];
  menu: (organisation: Organisation) => ReactNode;
  onAddSubcontractor: (parent: Organisation) => void;
}) {
  const { t } = useTranslation();
  const ids = new Set(organisations.map((organisation) => organisation.id));
  const children = (id: string) => organisations.filter((organisation) => organisation.parentId === id);
  const roots = organisations.filter((organisation) => !organisation.parentId || !ids.has(organisation.parentId));
  const holder = roots.find((organisation) => organisation.type === 'IUP_HOLDER');
  const cards = holder ? [...children(holder.id), ...roots.filter((root) => root.id !== holder.id)] : roots;

  const inactive = (organisation: Organisation) =>
    !organisation.active && <Badge variant="outline">{t('common.status.inactive')}</Badge>;

  const nested = (parentId: string): ReactNode => {
    const inside = children(parentId);
    if (inside.length === 0) return null;
    return (
      <ul className="border-border grid gap-2 border-l-2 pl-3">
        {inside.map((organisation) => (
          <li key={organisation.id} className="grid gap-2">
            <div className={cn('bg-muted flex min-h-12 items-center gap-2 py-1 pr-1 pl-3', !organisation.active && 'text-muted-foreground')}>
              <span className="min-w-0 flex-1">
                <span className="font-medium break-words">{organisation.name}</span>
                <span className="text-muted-foreground block text-sm">{ORGANISATION_TYPE_LABELS[organisation.type]}</span>
              </span>
              {inactive(organisation)}
              {menu(organisation)}
            </div>
            {nested(organisation.id)}
          </li>
        ))}
      </ul>
    );
  };

  const count = (id: string): number => children(id).reduce((sum, child) => sum + 1 + count(child.id), 0);

  return (
    <>
      {holder && (
        <>
          <div className="bg-primary text-primary-foreground flex items-center gap-4 p-4">
            <Landmark className="size-10 shrink-0" strokeWidth={1.5} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm opacity-80">{ORGANISATION_TYPE_LABELS[holder.type]}</p>
              <h2 className="text-xl font-semibold break-words">{holder.name}</h2>
            </div>
            {menu(holder)}
          </div>
          {cards.length > 0 && <div className="bg-border mx-auto h-6 w-0.5" aria-hidden />}
        </>
      )}
      <ul className={cn('grid items-start gap-4 lg:grid-cols-2', holder && cards.length > 0 && 'border-t-2 pt-4')}>
        {cards.map((organisation) => {
          const below = count(organisation.id);
          return (
            <li key={organisation.id} className={cn('bg-card border-2', !organisation.active && 'text-muted-foreground')}>
              <div className="flex items-center gap-3 p-3">
                <span className={cn('flex size-12 shrink-0 items-center justify-center', organisation.active ? 'bg-primary/10 text-primary' : 'bg-muted')}>
                  <Building2 className="size-7" strokeWidth={1.5} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold break-words">{organisation.name}</h3>
                  <p className="text-muted-foreground text-sm">
                    {[ORGANISATION_TYPE_LABELS[organisation.type], below > 0 && t('organisations.subcontractorCount', { count: below })].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {inactive(organisation)}
                {menu(organisation)}
              </div>
              {(below > 0 || organisation.active) && (
                <div className="grid gap-2 px-3 pb-3">
                  {nested(organisation.id)}
                  {organisation.active && (
                    <button
                      type="button"
                      onClick={() => onAddSubcontractor(organisation)}
                      className="text-muted-foreground hover:bg-muted hover:text-foreground border-input flex min-h-11 w-full items-center gap-2 border-2 border-dashed px-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Plus className="size-5 shrink-0" aria-hidden />
                      {t('organisations.addSubcontractor')}
                      <span className="sr-only"> ({organisation.name})</span>
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
