import { X } from 'lucide-react';
import { toast } from 'sonner';
import { useCancelInvitation, type Invitation } from '@/api/invitations';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/errors';

/** Platform admin: stops a pending invitation's link from working, after a confirmation. */
export function CancelInvitationButton({ tenantId, invitation }: { tenantId: string; invitation: Invitation }) {
  const cancel = useCancelInvitation(tenantId);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Batalkan undangan untuk ${invitation.email}`}>
          <X />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Batalkan undangan?</AlertDialogTitle>
          <AlertDialogDescription>
            Tautan yang dikirim ke {invitation.email} tidak bisa dipakai lagi. Pembatalan tercatat di riwayat
            aktivitas.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Kembali</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              cancel.mutate(invitation.id, {
                onSuccess: () => toast.success(`Undangan untuk ${invitation.email} dibatalkan.`),
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            Batalkan undangan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
