import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCreateMasterData, useMasterData, useUpdateMasterData } from '@/api/master-data';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ERROR_MESSAGES } from '@/lib/error-messages';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { NameDialog } from './components/name-dialog';
import { PageShell } from './components/page-shell';
import { RowMenu } from './components/row-menu';

interface Row {
  id: string;
  name: string;
  active: boolean;
}

/**
 * Positions and Unit classes are the same page: a list of names that can be
 * added, renamed and switched off (never deleted).
 */
export function NamedList({
  tenantId,
  kind,
  title,
  description,
  noun,
  placeholder,
  nameTakenCode,
}: {
  tenantId: string;
  kind: 'positions' | 'unit-classes';
  title: string;
  description: string;
  /** Lower case, for sentences: "posisi", "kelas unit". */
  noun: string;
  placeholder: string;
  nameTakenCode: keyof typeof ERROR_MESSAGES;
}) {
  const list = useMasterData(tenantId, kind);
  const create = useCreateMasterData(tenantId, kind);
  const update = useUpdateMasterData(tenantId, kind);
  const [dialog, setDialog] = useState<{ row?: Row } | null>(null);
  const rows: Row[] = list.data ?? [];

  function toggle(row: Row) {
    update.mutate(
      { id: row.id, active: !row.active },
      {
        onSuccess: () => toast.success(`${row.name} ${row.active ? 'dinonaktifkan' : 'diaktifkan lagi'}.`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <PageShell
      tenantId={tenantId}
      title={title}
      description={description}
      action={
        <Button size="sm" onClick={() => setDialog({})}>
          <Plus />
          Tambah {noun}
        </Button>
      }
    >
      <ErrorBox error={list.error} />
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Aksi</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.isPending &&
              Array.from({ length: 3 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={3}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!list.isPending && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground h-20 text-center">
                  Belum ada {noun}.
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.id} className={cn(!row.active && 'text-muted-foreground')}>
                <TableCell className="max-w-48 font-medium break-words whitespace-normal sm:max-w-md">{row.name}</TableCell>
                <TableCell>
                  <Badge variant={row.active ? 'secondary' : 'outline'}>{row.active ? 'Aktif' : 'Nonaktif'}</Badge>
                </TableCell>
                <TableCell>
                  <RowMenu
                    label={row.name}
                    active={row.active}
                    onRename={() => setDialog({ row })}
                    onToggleActive={() => toggle(row)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-muted-foreground mt-3 text-sm">
        {title} tidak dihapus, hanya dinonaktifkan, supaya data lama tetap punya rujukan.
      </p>

      <NameDialog
        open={dialog !== null}
        title={dialog?.row ? `Ubah ${noun}` : `Tambah ${noun}`}
        description="Nama harus unik di tenant ini."
        placeholder={placeholder}
        current={dialog?.row}
        nameTakenCode={nameTakenCode}
        onClose={() => setDialog(null)}
        save={async ({ name }) => {
          const row = dialog?.row;
          if (row) {
            await update.mutateAsync({ id: row.id, name });
            return `Nama diubah menjadi ${name}.`;
          }
          await create.mutateAsync({ name });
          return `${name} ditambahkan.`;
        }}
      />
    </PageShell>
  );
}
