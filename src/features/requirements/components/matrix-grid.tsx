import { Check, Clock, Minus, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { REQUIREMENT_STATE_LABELS, type RequirementState } from '@/lib/requirements';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { cellKey, type SiteGrid } from '../grid';

const LOOK: Record<RequirementState, { icon: LucideIcon; className: string }> = {
  IN_FORCE: { icon: Check, className: 'bg-primary text-primary-foreground' },
  UPCOMING: { icon: Clock, className: 'border-primary text-primary border-2' },
  INACTIVE: { icon: Minus, className: 'bg-muted text-muted-foreground' },
};

function Mark({ state, narrowed, label }: { state: RequirementState; narrowed?: boolean; label?: string }) {
  const { icon: Icon, className } = LOOK[state];
  return (
    <span className={cn('relative inline-flex size-9 items-center justify-center', className)} role={label ? 'img' : undefined} aria-label={label} title={label}>
      <Icon className="size-5" aria-hidden />
      {narrowed && <span className="border-b-background absolute right-0 bottom-0 border-b-[12px] border-l-[12px] border-l-transparent" aria-hidden />}
    </span>
  );
}

/** The Competency matrix as a matrix: Positions down, Credential types across, one Site at a time. */
export function MatrixGrid({ grids, pending }: { grids: SiteGrid[]; pending: boolean }) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<string>();
  if (pending) return <Skeleton className="h-64 w-full" />;
  const grid = grids.find((site) => site.id === chosen) ?? grids[0];
  if (!grid) return <p className="text-muted-foreground border-2 p-4">{t('requirements.matrix.none')}</p>;
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t('common.fields.site')}>
        {grids.map((site) => (
          <button
            key={site.id}
            type="button"
            aria-pressed={site.id === grid.id}
            onClick={() => setChosen(site.id)}
            className={cn('min-h-11 border-2 px-4 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring', site.id === grid.id ? 'bg-foreground text-background border-foreground' : 'bg-card hover:bg-muted')}
          >
            {site.name}
          </button>
        ))}
      </div>
      <div className="bg-card overflow-x-auto border-2">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th scope="col" className="bg-card sticky left-0 z-10 min-w-36 border-r-2 border-b-2 p-3 text-left align-bottom text-sm font-semibold sm:min-w-52">
                {t('common.fields.position')}
              </th>
              {grid.credentialTypes.map((type) => (
                <th key={type.id} scope="col" className="min-w-32 border-b-2 px-2 py-3 align-bottom">
                  <span className="mx-auto block max-w-40 text-center text-sm leading-snug font-medium text-balance">{type.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.positions.map((position) => (
              <tr key={position.id} className="group">
                <th scope="row" className="bg-card group-hover:bg-muted sticky left-0 z-10 border-r-2 border-b p-3 text-left font-medium">
                  {position.name}
                </th>
                {grid.credentialTypes.map((type) => {
                  const cell = grid.cells.get(cellKey(position.id, type.id));
                  return (
                    <td key={type.id} className="group-hover:bg-muted border-b p-1 text-center">
                      {cell ? (
                        <Mark state={cell.state} narrowed={cell.narrowed} label={`${position.name}, ${type.name}: ${REQUIREMENT_STATE_LABELS[cell.state]}${cell.narrowed ? `. ${t('requirements.matrix.narrowedOnly')}` : ''}`} />
                      ) : (
                        <span className="sr-only">{t('requirements.matrix.notRequired')}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {(Object.keys(LOOK) as RequirementState[]).map((state) => (
          <li key={state} className="flex items-center gap-2">
            <Mark state={state} />
            {REQUIREMENT_STATE_LABELS[state]}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <Mark state="IN_FORCE" narrowed />
          {t('requirements.matrix.narrowedOnly')}
        </li>
      </ul>
    </>
  );
}
