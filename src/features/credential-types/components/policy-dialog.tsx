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
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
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
        toast.success(t('credentialTypes.policy.added', { version: updated.policies.at(-1)?.version ?? '' }));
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
          <DialogTitle>{latest ? t('credentialTypes.policy.newTitle') : t('credentialTypes.policy.setTitle')}</DialogTitle>
          <DialogDescription>
            {latest
              ? t('credentialTypes.policy.newHint', { version: latest.version + 1 })
              : t('credentialTypes.policy.setHint', { name: type.name })}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <PolicyFields form={form} />
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={add.isPending}>
                {add.isPending ? t('common.actions.saving') : t('credentialTypes.policy.saveVersion')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
