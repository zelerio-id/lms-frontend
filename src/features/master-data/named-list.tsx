import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCreateMasterData, useMasterData, useUpdateMasterData } from '@/api/master-data';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ErrorCode } from '@/lib/error-messages';
import { errorMessage } from '@/lib/errors';
import { NameDialog } from './components/name-dialog';
import { PageShell } from './components/page-shell';
import { PositionGroups } from './components/position-groups';
import { RowMenu } from './components/row-menu';
import { UnitCards } from './components/unit-cards';
import { useTranslation } from 'react-i18next';

interface Row {
  id: string;
  name: string;
  active: boolean;
}

/**
 * Positions and Unit classes share their data handling (names that can be added,
 * renamed and switched off, never deleted) and differ in how the list is drawn.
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

  const menu = (row: Row) => (
    <RowMenu label={row.name} active={row.active} onRename={() => setDialog({ row })} onToggleActive={() => toggle(row)} />
  );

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
      {list.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : list.error ? null : kind === 'unit-classes' ? (
        <UnitCards rows={rows} menu={menu} onAdd={() => setDialog({})} />
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground border-2 p-4">{t(`${copy}.none`)}</p>
      ) : (
        <PositionGroups rows={rows} menu={menu} />
      )}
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
