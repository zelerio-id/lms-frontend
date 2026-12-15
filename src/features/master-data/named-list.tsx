import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCreateMasterData, useMasterData, useUpdateMasterData } from '@/api/master-data';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ErrorCode } from '@/lib/error-messages';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { NameDialog } from './components/name-dialog';
import { PageShell } from './components/page-shell';
import { RowMenu } from './components/row-menu';
import { useTranslation } from 'react-i18next';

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
}: {
  tenantId: string;
  kind: 'positions' | 'unit-classes';
}) {
  const { t } = useTranslation();
  const copy = kind === 'positions' ? 'masterData.positions' : 'masterData.unitClasses';
  const nameTakenCode: ErrorCode = kind === 'positions' ? 'POSITION_NAME_TAKEN' : 'UNIT_CLASS_NAME_TAKEN';
  const list = useMasterData(tenantId, kind);
  const create = useCreateMasterData(tenantId, kind);
  const update = useUpdateMasterData(tenantId, kind);
  const [dialog, setDialog] = useState<{ row?: Row } | null>(null);
  const rows: Row[] = list.data ?? [];

  function toggle(row: Row) {
    update.mutate(
      { id: row.id, active: !row.active },
      {
        onSuccess: () => toast.success(t(row.active ? 'masterData.toggled.off' : 'masterData.toggled.on', { name: row.name })),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <PageShell
      tenantId={tenantId}
      title={t(kind === 'positions' ? 'nav.pages.positions' : 'nav.pages.unitClasses')}
      description={t(`${copy}.description`)}
      action={
        <Button size="sm" onClick={() => setDialog({})}>
          <Plus />
          {t(`${copy}.add`)}
        </Button>
      }
    >
      <ErrorBox error={list.error} />
      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.fields.name')}</TableHead>
              <TableHead>{t('common.fields.status')}</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">{t('common.actions.menu')}</span>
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
                  {t(`${copy}.none`)}
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.id} className={cn(!row.active && 'text-muted-foreground')}>
                <TableCell className="max-w-48 font-medium break-words whitespace-normal sm:max-w-md">{row.name}</TableCell>
                <TableCell>
                  <Badge variant={row.active ? 'secondary' : 'outline'}>{row.active ? t('common.status.active') : t('common.status.inactive')}</Badge>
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
        {t(`${copy}.footnote`)}
      </p>

      <NameDialog
        open={dialog !== null}
        title={dialog?.row ? t(`${copy}.edit`) : t(`${copy}.add`)}
        description={t('masterData.dialog.unique')}
        placeholder={t(`${copy}.placeholder`)}
        current={dialog?.row}
        nameTakenCode={nameTakenCode}
        onClose={() => setDialog(null)}
        save={async ({ name }) => {
          const row = dialog?.row;
          if (row) {
            await update.mutateAsync({ id: row.id, name });
            return t('masterData.dialog.renamed', { name });
          }
          await create.mutateAsync({ name });
          return t('masterData.dialog.added', { name });
        }}
      />
    </PageShell>
  );
}
