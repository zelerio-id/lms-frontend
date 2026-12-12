import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useGrantRole } from '@/api/access';
import { useOrganisations } from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { invitableRoles, roleLabel } from '@/lib/access';
import { ApiError } from '@/lib/api';
import { ERROR_MESSAGES } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';
import { useSession } from '@/lib/use-session';
import {
  OFFER_FIELD_ERRORS,
  offerSchema,
  RoleOfferFields,
  scopeChoices,
  toOffer,
  type OfferValues,
} from './role-offer-fields';

/** Platform admin: gives an existing account a role in this tenant. */
export function GrantRoleDialog({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const user = useSession()?.user;
  const [open, setOpen] = useState(false);
  const form = useForm<OfferValues>({ resolver: zodResolver(offerSchema), defaultValues: { email: '' } });
  const grant = useGrantRole(tenantId);
  const organisations = useOrganisations(tenantId);

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      grant.reset();
    }
  }

  function submit(values: OfferValues) {
    grant.mutate(toOffer(values), {
      onSuccess: (assignment) => {
        const where = assignment.organisation ? ` ${assignment.organisation.name}` : '';
        toast.success(`${assignment.user.email} sekarang ${roleLabel(assignment.role)}${where}.`);
        reset(false);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.code in OFFER_FIELD_ERRORS) {
          const code = error.code as keyof typeof OFFER_FIELD_ERRORS;
          form.setError(OFFER_FIELD_ERRORS[code], { message: ERROR_MESSAGES[code] });
          return;
        }
        applyApiErrors(form, error);
      },
    });
  }

  const boxError =
    grant.error instanceof ApiError &&
    (grant.error.code in OFFER_FIELD_ERRORS || !!grant.error.details?.length)
      ? null
      : grant.error;

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus />
          Beri akses
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Beri akses ke {tenantName}</DialogTitle>
          <DialogDescription>
            Untuk akun yang sudah terdaftar. Perubahan berlaku saat pengguna masuk lagi, paling lambat 15 menit.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <RoleOfferFields
              form={form}
              roles={invitableRoles(user, tenantId)}
              organisations={scopeChoices(organisations.data)}
            />
            <ErrorBox error={boxError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => reset(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={grant.isPending}>
                {grant.isPending ? 'Menyimpan…' : 'Beri akses'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
