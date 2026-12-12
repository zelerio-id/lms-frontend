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
import { ERROR_MESSAGES } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';

const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120, 'Nama maksimal 120 karakter.'),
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
      form.setError('name', { message: ERROR_MESSAGES.ORGANISATION_NAME_TAKEN });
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
            toast.success(`${created.name} ditambahkan.`);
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
            toast.success(`Nama diubah menjadi ${updated.name}.`);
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
            {mode?.kind === 'create' ? `Tambah ${ORGANISATION_TYPE_LABELS[mode.type].toLowerCase()}` : 'Ubah nama'}
          </DialogTitle>
          <DialogDescription>
            {mode?.kind === 'create'
              ? `Di bawah ${mode.parent.name}.`
              : mode?.kind === 'rename' && `${ORGANISATION_TYPE_LABELS[mode.organisation.type]}.`}{' '}
            Nama harus unik di tenant ini.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama</FormLabel>
                  <FormControl>
                    <Input autoFocus placeholder="PT Contoh Kontraktor" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <ErrorBox error={boxError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
