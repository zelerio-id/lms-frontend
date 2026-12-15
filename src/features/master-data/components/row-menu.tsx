import { MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from 'react-i18next';

/** The "…" menu of a master data row: extra actions, then rename and (de)activate. */
export function RowMenu({
  label,
  active,
  extra,
  onRename,
  onToggleActive,
}: {
  /** Names the row for screen readers. */
  label: string;
  active: boolean;
  extra?: ReactNode;
  onRename: () => void;
  onToggleActive: () => void;
}) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('common.actions.menuFor', { name: label })}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {extra}
        <DropdownMenuItem onSelect={onRename}>{t('common.actions.edit')}</DropdownMenuItem>
        <DropdownMenuSeparator />
        {active ? (
          <DropdownMenuItem variant="destructive" onSelect={onToggleActive}>
            {t('common.actions.deactivate')}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={onToggleActive}>{t('common.actions.reactivate')}</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
