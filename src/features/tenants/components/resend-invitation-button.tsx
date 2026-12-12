import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { useResendInvitation, type Invitation } from '@/api/invitations';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/errors';

/** Sends a pending or expired invitation again: a new link and expiry, and the old link stops working. */
export function ResendInvitationButton({ tenantId, invitation }: { tenantId: string; invitation: Invitation }) {
  const resend = useResendInvitation(tenantId);

  return (
    <Button
      variant="ghost"
      size="icon"
      disabled={resend.isPending}
      aria-label={`Kirim ulang undangan untuk ${invitation.email}`}
      title="Kirim ulang"
      onClick={() =>
        resend.mutate(invitation.id, {
          onSuccess: () => toast.success(`Undangan dikirim ulang ke ${invitation.email}.`),
          onError: (error) => toast.error(errorMessage(error)),
        })
      }
    >
      <Send />
    </Button>
  );
}
