import { toast } from 'sonner';
import { useUpdateOrganisation, type Organisation } from '@/api/organisations';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { errorMessage } from '@/lib/errors';
import { useTranslation } from 'react-i18next';

/** Confirms deactivating `organisation`; null keeps it closed. */
export function DeactivateDialog({
  tenantId,
  organisation,
  onClose,
}: {
  tenantId: string;
  organisation: Organisation | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const update = useUpdateOrganisation(tenantId);

  return (
    <AlertDialog open={organisation !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('organisations.deactivate.title', { name: organisation?.name })}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('organisations.deactivate.body')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.actions.back')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (!organisation) return;
              update.mutate(
                { id: organisation.id, active: false },
                {
                  onSuccess: () => toast.success(t('organisations.deactivate.done', { name: organisation.name })),
                  onError: (error) => toast.error(errorMessage(error)),
                },
              );
            }}
          >
            {t('common.actions.deactivate')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
