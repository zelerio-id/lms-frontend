import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRevokeRole, type RoleAssignment } from '@/api/access';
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
import { roleLabel } from '@/lib/access';
import { errorMessage } from '@/lib/errors';
import { useTranslation } from 'react-i18next';

/** Platform admin: removes one role, after a confirmation. */
export function RevokeRoleButton({ tenantId, assignment }: { tenantId: string; assignment: RoleAssignment }) {
  const { t } = useTranslation();
  const revoke = useRevokeRole(tenantId);
  const who = assignment.user.name ?? assignment.user.email;
  const role = roleLabel(assignment.role);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('tenants.revoke.label', { role, who })}>
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('tenants.revoke.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('tenants.revoke.body', { who, role })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.actions.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              revoke.mutate(assignment.id, {
                onSuccess: () => toast.success(t('tenants.revoke.done', { role, who })),
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            {t('tenants.revoke.action')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
