import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { SITE_TIME_ZONES, type SiteTimeZone } from '@/api/master-data';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError } from '@/lib/api';
import { errorText, type ErrorCode } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const schema = z.object({
  name: z.string().trim().min(2, t('common.validation.nameMin')).max(120, t('common.validation.nameMax')),
  timeZone: z.string().optional(),
});
type Values = z.infer<typeof schema>;

/**
 * Adds or renames one row of master data by name; `withTimeZone` adds the
 * Site's time zone. The caller runs the request (`save`) and says which error
 * code means the name is taken.
 */
export function NameDialog({
  open,
  title,
  description,
  placeholder,
  current,
  withTimeZone = false,
  nameTakenCode,
  save,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  placeholder: string;
  current?: { name: string; timeZone?: SiteTimeZone };
  withTimeZone?: boolean;
  nameTakenCode: ErrorCode;
  /** Runs the request and resolves with a message to toast, or throws the API error. */
  save: (values: { name: string; timeZone?: SiteTimeZone }) => Promise<string>;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '' } });
  const [serverError, setServerError] = useState<unknown>(null);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    form.reset({
      name: current?.name ?? '',
      timeZone: current?.timeZone ?? (withTimeZone ? 'Asia/Jakarta' : undefined),
    });
    // Reset whenever the dialog opens for something else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, current?.name, current?.timeZone]);

  async function submit({ name, timeZone }: Values) {
    try {
      toast.success(await save({ name, timeZone: timeZone as SiteTimeZone | undefined }));
      onClose();
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === nameTakenCode) {
        form.setError('name', { message: errorText(nameTakenCode) });
      } else if (applyApiErrors(form, caught)) {
        // Shown next to the field it names.
      } else {
        setServerError(caught);
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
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
                    <Input autoFocus placeholder={placeholder} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {withTimeZone && (
              <FormField
                control={form.control}
                name="timeZone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('masterData.sites.timeZone')}</FormLabel>
                    <Select value={field.value ?? ''} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder={t('masterData.dialog.timeZonePlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(SITE_TIME_ZONES).map(([zone, label]) => (
                          <SelectItem key={zone} value={zone}>
                            {label} · {zone}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? t('common.actions.saving') : t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
