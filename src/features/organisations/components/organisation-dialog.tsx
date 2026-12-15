import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  ORGANISATION_TYPE_LABELS,
  useCreateOrganisation,
  useUpdateOrganisation,
  type Organisation,
  type OrganisationType,
} from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { errorText } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const schema = z.object({
  name: z.string().trim().min(2, t('common.validation.nameMin')).max(120, t('common.validation.nameMax')),
});
type Values = z.infer<typeof schema>;

/** What the dialog does: add a child under `parent`, or rename `organisation`. */
export type OrganisationDialogMode =
  | { kind: 'create'; parent: Organisation; type: Exclude<OrganisationType, 'IUP_HOLDER'> }
  | { kind: 'rename'; organisation: Organisation };

export function OrganisationDialog({
  tenantId,
  mode,
  onClose,
}: {
  tenantId: string;
  mode: OrganisationDialogMode | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '' } });
  const create = useCreateOrganisation(tenantId);
  const update = useUpdateOrganisation(tenantId);
  const mutation = mode?.kind === 'rename' ? update : create;

  useEffect(() => {
    form.reset({ name: mode?.kind === 'rename' ? mode.organisation.name : '' });
    create.reset();
    update.reset();
    // Reset whenever the dialog opens for something else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  function onError(error: unknown) {
    if (error instanceof ApiError && error.code === 'ORGANISATION_NAME_TAKEN') {
      form.setError('name', { message: errorText('ORGANISATION_NAME_TAKEN') });
      return;
    }
    applyApiErrors(form, error);
  }

  function submit({ name }: Values) {
    if (!mode) return;
    if (mode.kind === 'create') {
      create.mutate(
        { name, type: mode.type, parentId: mode.parent.id },
        {
          onSuccess: (created) => {
            toast.success(t('organisations.dialog.added', { name: created.name }));
            onClose();
          },
          onError,
        },
      );
    } else {
      update.mutate(
        { id: mode.organisation.id, name },
        {
          onSuccess: (updated) => {
            toast.success(t('organisations.dialog.renamed', { name: updated.name }));
            onClose();
          },
          onError,
        },
      );
    }
  }

  const boxError =
    mutation.error instanceof ApiError &&
    (mutation.error.code === 'ORGANISATION_NAME_TAKEN' || !!mutation.error.details?.length)
      ? null
      : mutation.error;

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode?.kind === 'create' ? t('organisations.dialog.addTitle', { type: ORGANISATION_TYPE_LABELS[mode.type].toLowerCase() }) : t('organisations.rename')}
          </DialogTitle>
          <DialogDescription>
            {mode?.kind === 'create'
              ? t('organisations.dialog.under', { parent: mode.parent.name })
              : mode?.kind === 'rename' && `${ORGANISATION_TYPE_LABELS[mode.organisation.type]}.`}{' '}
            {t('organisations.dialog.unique')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('common.fields.name')}</FormLabel>
                  <FormControl>
                    <Input autoFocus placeholder={t('organisations.dialog.placeholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <ErrorBox error={boxError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? t('common.actions.saving') : t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
