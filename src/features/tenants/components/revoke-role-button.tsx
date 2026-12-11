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

/** Platform admin: removes one role, after a confirmation. */
export function RevokeRoleButton({ tenantId, assignment }: { tenantId: string; assignment: RoleAssignment }) {
  const revoke = useRevokeRole(tenantId);
  const who = assignment.user.name ?? assignment.user.email;
  const role = roleLabel(assignment.role);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Cabut peran ${role} dari ${who}`}>
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cabut akses?</AlertDialogTitle>
          <AlertDialogDescription>
            {who} tidak lagi menjadi {role} di tenant ini. Pencabutan tercatat di riwayat aktivitas dan berlaku paling
            lambat 15 menit.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              revoke.mutate(assignment.id, {
                onSuccess: () => toast.success(`Peran ${role} dicabut dari ${who}.`),
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            Cabut akses
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
