import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useAddPolicy, type CredentialType } from '@/api/credential-types';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { applyApiErrors } from '@/lib/errors';
import {
  EMPTY_POLICY_FIELDS,
  PolicyFields,
  policyFieldsSchema,
  readPolicyFields,
  type PolicyFieldValues,
} from './policy-fields';

/**
 * Adds the next version of a type's Validity policy. The form starts from the
 * latest version, and the earlier versions are never touched: credentials
 * issued under them keep their rule.
 */
export function PolicyDialog({
  tenantId,
  type,
  open,
  onClose,
}: {
  tenantId: string;
  type: CredentialType;
  open: boolean;
  onClose: () => void;
}) {
  const add = useAddPolicy(tenantId, type.id);
  const [serverError, setServerError] = useState<unknown>(null);
  const form = useForm<PolicyFieldValues>({ resolver: zodResolver(policyFieldsSchema), defaultValues: EMPTY_POLICY_FIELDS });
  const latest = type.policies.at(-1);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    form.reset(
      latest
        ? {
            noExpiry: latest.durationMonths === null,
            durationMonths: latest.durationMonths?.toString() ?? '',
            reminderDays: latest.reminderDays.join(', '),
            graceDays: String(latest.graceDays),
            regulationReference: latest.regulationReference ?? '',
            effectiveDate: '',
          }
        : EMPTY_POLICY_FIELDS,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type.id, latest?.version]);

  function submit(values: PolicyFieldValues) {
    const { errors, input } = readPolicyFields(values);
    if (!input) {
      for (const [name, message] of Object.entries(errors)) form.setError(name as keyof PolicyFieldValues, { message });
      return;
    }
    setServerError(null);
    add.mutate(input, {
      onSuccess: (updated) => {
        toast.success(`Versi ${updated.policies.at(-1)?.version ?? ''} ditambahkan.`);
        onClose();
      },
      onError: (error) => {
        if (!applyApiErrors(form, error)) setServerError(error);
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{latest ? 'Versi aturan baru' : 'Atur masa berlaku'}</DialogTitle>
          <DialogDescription>
            {latest
              ? `Mengubah aturan membuat versi ${latest.version + 1}. Versi lama tetap tersimpan dan tidak mengubah kredensial yang sudah terbit.`
              : `${type.name} belum punya aturan masa berlaku, jadi belum bisa dipakai.`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <PolicyFields form={form} />
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={add.isPending}>
                {add.isPending ? 'Menyimpan…' : 'Simpan versi'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
