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
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Aksi untuk ${label}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {extra}
        <DropdownMenuItem onSelect={onRename}>Ubah</DropdownMenuItem>
        <DropdownMenuSeparator />
        {active ? (
          <DropdownMenuItem variant="destructive" onSelect={onToggleActive}>
            Nonaktifkan
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={onToggleActive}>Aktifkan lagi</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
