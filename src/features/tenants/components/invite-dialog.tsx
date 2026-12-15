import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useCreateInvitation } from '@/api/invitations';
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
import { invitableRoles, ownOrganisationIds } from '@/lib/access';
import { ApiError } from '@/lib/api';
import { errorText } from '@/lib/error-messages';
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
import { useTranslation } from 'react-i18next';

/**
 * Emails a link that creates an account with the chosen role. Which roles and
 * Organisations it offers follows who is inviting (see `invitableRoles`).
 */
export function InviteDialog({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const [open, setOpen] = useState(false);
  const form = useForm<OfferValues>({ resolver: zodResolver(offerSchema), defaultValues: { email: '' } });
  const create = useCreateInvitation(tenantId);
  const organisations = useOrganisations(tenantId);
  const roles = invitableRoles(user, tenantId);
  // A contractor admin invites for Subcontractors below them, not their own Organisation.
  const choices = scopeChoices(organisations.data, roles.length === 1 ? ownOrganisationIds(user, tenantId) : []);

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      create.reset();
    }
  }

  function submit(values: OfferValues) {
    create.mutate(toOffer(values), {
      onSuccess: (invitation) => {
        toast.success(t('tenants.invite.sent', { email: invitation.email }));
        reset(false);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.code in OFFER_FIELD_ERRORS) {
          const code = error.code as keyof typeof OFFER_FIELD_ERRORS;
          form.setError(OFFER_FIELD_ERRORS[code], { message: errorText(code) });
          return;
        }
        applyApiErrors(form, error);
      },
    });
  }

  const boxError =
    create.error instanceof ApiError && (create.error.code in OFFER_FIELD_ERRORS || !!create.error.details?.length)
      ? null
      : create.error;

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Mail />
          {t('tenants.invite.open')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('tenants.invite.title', { tenant: tenantName })}</DialogTitle>
          <DialogDescription>
            {t('tenants.invite.description')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <RoleOfferFields form={form} roles={roles} organisations={choices} />
            <ErrorBox error={boxError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => reset(false)}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? t('tenants.invite.sending') : t('tenants.invite.send')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
