import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import type { Attachment } from '@/api/attachments';
import { useOrganisations } from '@/api/organisations';
import { useCreatePerson, useUpdatePerson, type Person } from '@/api/persons';
import { AttachmentUpload } from '@/components/attachment-upload';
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
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError } from '@/lib/api';
import { COMPETENCIES_ENABLED } from '@/lib/features';
import { errorText } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const schema = z.object({
  workerId: z
    .string()
    .trim()
    .max(40, t('persons.dialog.validation.max40'))
    .refine((value) => value === '' || /^[A-Za-z0-9][A-Za-z0-9._\-/]{1,}$/.test(value), t('persons.dialog.validation.workerIdFormat')),
  name: z.string().trim().min(2, t('persons.dialog.validation.nameMin')).max(120, t('persons.dialog.validation.nameMax')),
  badgeNumber: z.string().trim().max(40, t('persons.dialog.validation.max40')),
  grade: z.string().trim().max(40, t('persons.dialog.validation.max40')),
  nik: z.string().trim().refine((value) => value === '' || /^\d{16}$/.test(value), t('persons.dialog.validation.nik')),
  organisationId: z.string().min(1, t('persons.dialog.validation.organisation')),
});
type Values = z.infer<typeof schema>;

/**
 * Registers a Person (`person` absent) or changes one. The Worker ID is chosen
 * only at registration; left empty, the system numbers the Person. The NIK is
 * never shown back: an empty field on change keeps the stored one.
 */
export function PersonDialog({
  tenantId,
  person,
  open,
  onClose,
}: {
  tenantId: string;
  person?: Person;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const organisations = useOrganisations(tenantId);
  const create = useCreatePerson(tenantId);
  const update = useUpdatePerson(tenantId, person?.id ?? '');
  const [photo, setPhoto] = useState<Attachment | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [clearNik, setClearNik] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { workerId: '', name: '', badgeNumber: '', grade: '', nik: '', organisationId: '' },
  });

  // The API narrows what the user may register under; the list is already their scope.
  const choices = (organisations.data ?? []).filter((organisation) => organisation.active);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    setPhoto(null);
    setPhotoChanged(false);
    setClearNik(false);
    form.reset({
      workerId: person?.workerId ?? '',
      name: person?.name ?? '',
      badgeNumber: person?.badgeNumber ?? '',
      grade: person?.grade ?? '',
      nik: '',
      organisationId: person?.organisation.id ?? (choices.length === 1 ? choices[0]!.id : ''),
    });
    // Reset when the dialog opens, or when the choices first arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, person?.id, choices.length]);

  const pending = create.isPending || update.isPending;

  function onError(error: unknown) {
    if (error instanceof ApiError && error.code === 'WORKER_ID_TAKEN') {
      form.setError('workerId', { message: errorText('WORKER_ID_TAKEN') });
    } else if (!applyApiErrors(form, error)) {
      setServerError(error);
    }
  }

  function submit(values: Values) {
    setServerError(null);
    if (!person) {
      create.mutate(
        {
          workerId: values.workerId || undefined,
          name: values.name,
          badgeNumber: values.badgeNumber || undefined,
          grade: values.grade || undefined,
          nik: values.nik || undefined,
          organisationId: values.organisationId,
          photoId: photo?.id,
        },
        {
          onSuccess: (created) => {
            toast.success(t('persons.dialog.registered', { name: created.name, workerId: created.workerId }));
            onClose();
            void navigate({
              to: '/tenants/$tenantId/persons/$personId',
              params: { tenantId, personId: created.id },
            });
          },
          onError,
        },
      );
      return;
    }
    update.mutate(
      {
        name: values.name,
        badgeNumber: values.badgeNumber || null,
        ...(COMPETENCIES_ENABLED ? { grade: values.grade || null } : {}),
        ...(values.nik ? { nik: values.nik } : clearNik ? { nik: null } : {}),
        ...(photoChanged ? { photoId: photo?.id ?? null } : {}),
      },
      {
        onSuccess: () => {
          toast.success(t('persons.dialog.saved'));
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
          <DialogTitle>{person ? t('persons.dialog.editTitle') : t('persons.dialog.registerTitle')}</DialogTitle>
          <DialogDescription>
            {person
              ? t('persons.dialog.editHint')
              : t('persons.dialog.registerHint')}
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
                    <Input autoFocus placeholder={t('persons.dialog.namePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!person && (
              <>
                <FormField
                  control={form.control}
                  name="organisationId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('common.fields.organisation')}</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder={t('persons.dialog.chooseOrganisation')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {choices.map((organisation) => (
                            <SelectItem key={organisation.id} value={organisation.id}>
                              {organisation.name}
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
                  name="workerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('persons.dialog.workerIdOptional')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('persons.dialog.workerIdPlaceholder')} {...field} />
                      </FormControl>
                      <FormDescription>
                        {t('persons.dialog.workerIdHint')}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
            <FormField
              control={form.control}
              name="badgeNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('persons.dialog.badgeOptional')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {COMPETENCIES_ENABLED && (
              <FormField
                control={form.control}
                name="grade"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('persons.dialog.gradeOptional')}</FormLabel>
                    <FormControl>
                      <Input placeholder="M2" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="nik"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('persons.dialog.nikOptional')}</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder={person?.hasNik ? t('persons.dialog.nikStored', { last4: person.nikLast4 ?? '••••' }) : t('persons.dialog.nikPlaceholder')}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('persons.dialog.nikHint')}
                    {person?.hasNik && t('persons.dialog.nikUnchanged')}
                  </FormDescription>
                  <FormMessage />
                  {person?.hasNik && (
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={clearNik} onChange={(event) => setClearNik(event.target.checked)} />
                      {t('persons.dialog.nikClear')}
                    </label>
                  )}
                </FormItem>
              )}
            />
            <div className="grid gap-1">
              <AttachmentUpload
                tenantId={tenantId}
                label={person?.photo ? t('persons.dialog.changePhoto') : t('persons.dialog.photo')}
                value={photo}
                onChange={(next) => {
                  setPhoto(next);
                  setPhotoChanged(true);
                }}
              />
              <p className="text-muted-foreground text-sm">{t('persons.dialog.photoHint')}</p>
            </div>
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? t('common.actions.saving') : person ? t('common.actions.save') : t('common.actions.register')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
