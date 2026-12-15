import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { useResendInvitation, type Invitation } from '@/api/invitations';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/errors';
import { useTranslation } from 'react-i18next';

/** Sends a pending or expired invitation again: a new link and expiry, and the old link stops working. */
export function ResendInvitationButton({ tenantId, invitation }: { tenantId: string; invitation: Invitation }) {
  const { t } = useTranslation();
  const resend = useResendInvitation(tenantId);

  return (
    <Button
      variant="ghost"
      size="icon"
      disabled={resend.isPending}
      aria-label={t('tenants.resend.label', { email: invitation.email })}
      title={t('tenants.resend.title')}
      onClick={() =>
        resend.mutate(invitation.id, {
          onSuccess: () => toast.success(t('tenants.resend.done', { email: invitation.email })),
          onError: (error) => toast.error(errorMessage(error)),
        })
      }
    >
      <Send />
    </Button>
  );
}
