import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import type { Attachment } from '@/api/attachments';
import { useCreateCredential, type Credential } from '@/api/credentials';
import { useCredentialTypes } from '@/api/credential-types';
import { AttachmentUpload } from '@/components/attachment-upload';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { categoryLabel, durationText } from '@/lib/credential-types';
import { applyApiErrors } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t('credentials.dialog.validation.date'));
const schema = z.object({
  credentialTypeId: z.string().min(1, t('credentials.dialog.validation.type')),
  number: z.string().trim().max(80, t('credentials.dialog.validation.max80')),
  issuer: z.string().trim().max(120, t('credentials.dialog.validation.max120')),
  issueDate: date,
  expiryDate: z.union([date, z.literal('')]),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = { credentialTypeId: '', number: '', issuer: '', issueDate: '', expiryDate: '' };

/**
 * Records a worker's Credential with its scan. A type needing verification
 * waits for a tenant admin. With `renewing` it renews that Credential: the
 * type is fixed, and the old one is superseded once this one takes effect.
 */
export function CredentialDialog({
  tenantId,
  personId,
  open,
  renewing = null,
  onClose,
}: {
  tenantId: string;
  personId: string;
  open: boolean;
  renewing?: Credential | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const types = useCredentialTypes(tenantId);
  const create = useCreateCredential(tenantId, personId);
  const [scan, setScan] = useState<Attachment | null>(null);
  const [scanMissing, setScanMissing] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  // Only types that can be used: active, with a rule in force.
  const usable = (types.data ?? []).filter(
    (type) => (type.active && type.currentPolicy) || type.id === renewing?.credentialType.id,
  );
  const chosen = usable.find((type) => type.id === form.watch('credentialTypeId'));

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    setScan(null);
    setScanMissing(false);
    form.reset(
      renewing
        ? { ...EMPTY, credentialTypeId: renewing.credentialType.id, number: renewing.number ?? '', issuer: renewing.issuer ?? '' }
        : EMPTY,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, renewing?.id]);

  function submit(values: Values) {
    setServerError(null);
    if (chosen?.needsVerification && !scan) {
      setScanMissing(true);
      return;
    }
    create.mutate(
      {
        credentialTypeId: values.credentialTypeId,
        number: values.number || undefined,
        issuer: values.issuer || undefined,
        issueDate: values.issueDate,
        expiryDate: values.expiryDate || undefined,
        attachmentId: scan?.id,
        supersedesId: renewing?.id,
      },
      {
        onSuccess: (credential) => {
          toast.success(
            credential.status === 'PENDING'
              ? t('credentials.dialog.savedWaiting', { what: credential.awaiting === 'ENDORSEMENT' ? t('credentials.dialog.waitEndorsement') : t('credentials.dialog.waitVerification') }) +
                  (renewing ? t('credentials.dialog.oldStays') : '')
              : renewing
                ? t('credentials.dialog.renewed')
                : t('credentials.dialog.saved'),
          );
          onClose();
        },
        onError: (error) => {
          if (!applyApiErrors(form, error)) setServerError(error);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{renewing ? t('credentials.dialog.renewTitle') : t('credentials.dialog.addTitle')}</DialogTitle>
          <DialogDescription>
            {renewing
              ? t('credentials.dialog.renewHint', { name: renewing.credentialType.name })
              : t('credentials.dialog.addHint')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="credentialTypeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentials.dialog.type')}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={!!renewing}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={types.isPending ? t('credentials.dialog.loading') : t('credentials.dialog.chooseType')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {usable.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {chosen?.currentPolicy && (
                    <FormDescription>
                      {t('credentials.dialog.typeInfo', { category: categoryLabel(chosen.category), duration: durationText(chosen.currentPolicy.durationMonths) })}
                      {chosen.needsVerification ? t('credentials.dialog.typeChecked') : ''}
                    </FormDescription>
                  )}
                  {!types.isPending && usable.length === 0 && (
                    <FormDescription>{t('credentials.dialog.noUsable')}</FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentials.dialog.number')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="issuer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentials.dialog.issuer')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="issueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentials.dialog.issueDate')}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="expiryDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentials.dialog.expiryDate')}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormDescription>
                    {t('credentials.dialog.expiryHint')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-1">
              <AttachmentUpload
                tenantId={tenantId}
                label={t('credentials.dialog.scan')}
                value={scan}
                onChange={(next) => {
                  setScan(next);
                  setScanMissing(false);
                }}
              />
              {scanMissing && <p className="text-destructive text-sm">{t('credentials.dialog.scanMissing')}</p>}
            </div>
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? t('common.actions.saving') : t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
