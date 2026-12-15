import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useMasterData } from '@/api/master-data';
import { useOrganisations } from '@/api/organisations';
import { useCreateEngagement, useUpdateEngagement, type Engagement } from '@/api/persons';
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
import { applyApiErrors } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t('persons.placement.validation.date'));
const schema = z
  .object({
    organisationId: z.string().min(1, t('persons.placement.validation.organisation')),
    siteId: z.string().min(1, t('persons.placement.validation.site')),
    positionId: z.string().min(1, t('persons.placement.validation.position')),
    startDate: date,
    endDate: z.string().refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), t('persons.placement.validation.dateInvalid')),
  })
  .refine((values) => values.endDate === '' || values.endDate >= values.startDate, {
    path: ['endDate'],
    message: t('persons.placement.validation.endBeforeStart'),
  });
type Values = z.infer<typeof schema>;

/**
 * Places a Person (no `engagement`), or changes an Engagement's Position and
 * dates: its Organisation and Site stay. Leave the end date empty for an
 * open-ended placement.
 */
export function EngagementDialog({
  tenantId,
  personId,
  engagement,
  open,
  onClose,
}: {
  tenantId: string;
  personId: string;
  engagement?: Engagement;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const organisations = useOrganisations(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const create = useCreateEngagement(tenantId, personId);
  const update = useUpdateEngagement(tenantId, personId);
  const [serverError, setServerError] = useState<unknown>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { organisationId: '', siteId: '', positionId: '', startDate: '', endDate: '' },
  });

  const activeOrganisations = (organisations.data ?? []).filter((organisation) => organisation.active);
  const activeSites = (sites.data ?? []).filter((site) => site.active);
  // An inactive Position stays visible while it is the one being changed.
  const positionChoices = (positions.data ?? []).filter(
    (position) => position.active || position.id === engagement?.position.id,
  );

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    form.reset({
      organisationId: engagement?.organisation.id ?? '',
      siteId: engagement?.site.id ?? '',
      positionId: engagement?.position.id ?? '',
      startDate: engagement?.startDate ?? '',
      endDate: engagement?.endDate ?? '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, engagement?.id]);

  const pending = create.isPending || update.isPending;

  function done(message: string) {
    return {
      onSuccess: () => {
        toast.success(message);
        onClose();
      },
      onError: (error: unknown) => {
        if (!applyApiErrors(form, error)) setServerError(error);
      },
    };
  }

  function submit(values: Values) {
    setServerError(null);
    const endDate = values.endDate || null;
    if (engagement) {
      update.mutate(
        { id: engagement.id, positionId: values.positionId, startDate: values.startDate, endDate },
        done(t('persons.placement.changed')),
      );
    } else {
      create.mutate(
        {
          organisationId: values.organisationId,
          siteId: values.siteId,
          positionId: values.positionId,
          startDate: values.startDate,
          endDate,
        },
        done(t('persons.placement.added')),
      );
    }
  }

  const select = (
    name: 'organisationId' | 'siteId' | 'positionId',
    label: string,
    placeholder: string,
    options: { id: string; name: string; active?: boolean }[],
    disabled = false,
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.name}
                  {option.active === false && ` ${t('common.inactive')}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{engagement ? t('persons.placement.editTitle') : t('persons.placement.addTitle')}</DialogTitle>
          <DialogDescription>
            {engagement
              ? t('persons.placement.editHint')
              : t('persons.placement.addHint')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            {select(
              'organisationId',
              t('common.fields.organisation'),
              t('persons.placement.chooseOrganisation'),
              engagement ? [{ ...engagement.organisation }] : activeOrganisations,
              !!engagement,
            )}
            {select('siteId', t('common.fields.site'), t('persons.placement.chooseSite'), engagement ? [{ ...engagement.site }] : activeSites, !!engagement)}
            {select('positionId', t('common.fields.position'), t('persons.placement.choosePosition'), positionChoices)}
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('persons.placement.start')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('persons.placement.endOptional')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormDescription>{t('persons.placement.datesHint')}</FormDescription>
            <ErrorBox error={serverError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.actions.cancel')}
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? t('common.actions.saving') : t('common.actions.save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
