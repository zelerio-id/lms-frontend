import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useCourses } from '@/api/courses';
import {
  CATEGORY_LABELS,
  useCreateCredentialType,
  useUpdateCredentialType,
  type CredentialCategory,
  type CredentialType,
} from '@/api/credential-types';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError } from '@/lib/api';
import { errorText } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const schema = z.object({
  name: z.string().trim().min(2, t('credentialTypes.typeDialog.validation.nameMin')).max(120, t('credentialTypes.typeDialog.validation.nameMax')),
  category: z.string().min(1, t('credentialTypes.typeDialog.validation.category')),
  issuer: z.string().trim().max(120, t('credentialTypes.typeDialog.validation.max120')),
  needsVerification: z.boolean(),
  needsEndorsement: z.boolean(),
  employerBound: z.boolean(),
  earnedByCourseId: z.string(),
});
type Values = z.infer<typeof schema>;

const FLAGS = ['needsVerification', 'needsEndorsement', 'employerBound'] as const;

/** Adds a Credential type (`type` absent) or changes one. The validity rule is a separate step, with versions. */
export function TypeDialog({
  tenantId,
  type,
  open,
  onClose,
}: {
  tenantId: string;
  type?: CredentialType;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const create = useCreateCredentialType(tenantId);
  const update = useUpdateCredentialType(tenantId, type?.id ?? '');
  const [serverError, setServerError] = useState<unknown>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', category: '', issuer: '', needsVerification: true, needsEndorsement: false, employerBound: false, earnedByCourseId: '' },
  });
  const courses = useCourses(tenantId);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    form.reset({
      name: type?.name ?? '',
      category: type?.category ?? '',
      issuer: type?.issuer ?? '',
      needsVerification: type?.needsVerification ?? true,
      needsEndorsement: type?.needsEndorsement ?? false,
      employerBound: type?.employerBound ?? false,
      earnedByCourseId: type?.earnedByCourse?.id ?? '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type?.id]);

  function onError(error: unknown) {
    if (error instanceof ApiError && error.code === 'CREDENTIAL_TYPE_NAME_TAKEN') {
      form.setError('name', { message: errorText('CREDENTIAL_TYPE_NAME_TAKEN') });
    } else if (!applyApiErrors(form, error)) {
      setServerError(error);
    }
  }

  function submit(values: Values) {
    setServerError(null);
    const category = values.category as CredentialCategory;
    if (!type) {
      create.mutate(
        {
          name: values.name,
          category,
          issuer: values.issuer || undefined,
          needsVerification: values.needsVerification,
          needsEndorsement: values.needsEndorsement,
          employerBound: values.employerBound,
          earnedByCourseId: values.earnedByCourseId || null,
        },
        {
          onSuccess: (created) => {
            toast.success(t('credentialTypes.typeDialog.added', { name: created.name }));
            onClose();
            void navigate({ to: '/tenants/$tenantId/credential-types/$typeId', params: { tenantId, typeId: created.id } });
          },
          onError,
        },
      );
      return;
    }
    update.mutate(
      {
        name: values.name,
        category,
        issuer: values.issuer || null,
        needsVerification: values.needsVerification,
        needsEndorsement: values.needsEndorsement,
        employerBound: values.employerBound,
        earnedByCourseId: values.earnedByCourseId || null,
      },
      {
        onSuccess: () => {
          toast.success(t('credentialTypes.typeDialog.saved'));
          onClose();
        },
        onError,
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{type ? t('credentialTypes.typeDialog.editTitle') : t('credentialTypes.typeDialog.addTitle')}</DialogTitle>
          <DialogDescription>{t('credentialTypes.typeDialog.hint')}</DialogDescription>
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
                    <Input autoFocus placeholder={t('credentialTypes.typeDialog.namePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentialTypes.typeDialog.category')}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t('credentialTypes.typeDialog.chooseCategory')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="issuer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentialTypes.typeDialog.issuer')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('credentialTypes.typeDialog.issuerPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {FLAGS.map((name) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <input type="checkbox" checked={field.value} onChange={(event) => field.onChange(event.target.checked)} />
                      {t(`credentialTypes.typeDialog.flags.${name}.label`)}
                    </label>
                    <FormDescription>{t(`credentialTypes.typeDialog.flags.${name}.help`)}</FormDescription>
                  </FormItem>
                )}
              />
            ))}
            <FormField
              control={form.control}
              name="earnedByCourseId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('credentialTypes.typeDialog.earnedByCourse')}</FormLabel>
                  <ChoiceSelect
                    aria-label={t('credentialTypes.typeDialog.earnedByCourse')}
                    value={field.value}
                    onChange={field.onChange}
                    emptyLabel={t('credentialTypes.typeDialog.noCourse')}
                    options={(courses.data ?? []).map((course) => ({
                      value: course.id,
                      label: course.earns && course.earns.id !== type?.id ? t('credentialTypes.typeDialog.courseTaken', { title: course.title, name: course.earns.name }) : course.title,
                      disabled: course.earns !== null && course.earns.id !== type?.id,
                    }))}
                  />
                  <FormDescription>
                    {t('credentialTypes.typeDialog.earnedHint')}
                  </FormDescription>
                </FormItem>
              )}
            />
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {create.isPending || update.isPending ? t('common.actions.saving') : t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
