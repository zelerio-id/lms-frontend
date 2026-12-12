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
  const update = useUpdateOrganisation(tenantId);

  return (
    <AlertDialog open={organisation !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Nonaktifkan {organisation?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Organisasi nonaktif tetap tercatat beserta riwayatnya, tapi tidak bisa diberi subkontraktor baru. Bisa
            diaktifkan lagi kapan saja.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Kembali</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (!organisation) return;
              update.mutate(
                { id: organisation.id, active: false },
                {
                  onSuccess: () => toast.success(`${organisation.name} dinonaktifkan.`),
                  onError: (error) => toast.error(errorMessage(error)),
                },
              );
            }}
          >
            Nonaktifkan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
