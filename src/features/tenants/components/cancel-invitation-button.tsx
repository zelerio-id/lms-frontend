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
import { useTranslation } from 'react-i18next';

/** Platform admin: stops a pending invitation's link from working, after a confirmation. */
export function CancelInvitationButton({ tenantId, invitation }: { tenantId: string; invitation: Invitation }) {
  const { t } = useTranslation();
  const cancel = useCancelInvitation(tenantId);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('tenants.cancelInvite.label', { email: invitation.email })}>
          <X />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('tenants.cancelInvite.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('tenants.cancelInvite.body', { email: invitation.email })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.actions.back')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              cancel.mutate(invitation.id, {
                onSuccess: () => toast.success(t('tenants.cancelInvite.done', { email: invitation.email })),
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            {t('tenants.cancelInvite.action')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
