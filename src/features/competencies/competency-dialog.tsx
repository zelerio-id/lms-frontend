import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { useCreateCompetency, useUpdateCompetency, type Competency } from '@/api/competencies';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { t } from '@/i18n';
import { ApiError } from '@/lib/api';
import { errorText } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';

const schema = z.object({
  code: z.string().trim().min(1, t('competencies.validation.code')).max(60, t('competencies.validation.tooLong')),
  name: z.string().trim().min(2, t('common.validation.nameMin')).max(200, t('competencies.validation.tooLong')),
  group: z.string().trim().min(1, t('competencies.validation.group')).max(120, t('competencies.validation.tooLong')),
  level: z.string().trim().max(20, t('competencies.validation.tooLong')),
});
type Values = z.infer<typeof schema>;

/** Adds a Competency, or edits `current`. The groups in use are suggested, a new one can be typed. */
export function CompetencyDialog({
  tenantId,
  open,
  current,
  groups,
  onClose,
}: {
  tenantId: string;
  open: boolean;
  current?: Competency;
  groups: string[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const create = useCreateCompetency(tenantId);
  const update = useUpdateCompetency(tenantId);
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const [serverError, setServerError] = useState<unknown>(null);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    form.reset({
      code: current?.code ?? '',
      name: current?.name ?? '',
      group: current?.group ?? '',
      level: current?.level ?? '',
    });
  }, [open, current, form]);

  async function submit(values: Values) {
    const input = { ...values, level: values.level || null };
    try {
      if (current) await update.mutateAsync({ id: current.id, ...input });
      else await create.mutateAsync(input);
      toast.success(t(current ? 'competencies.saved' : 'competencies.added', { name: values.name }));
      onClose();
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === 'COMPETENCY_CODE_TAKEN') {
        form.setError('code', { message: errorText('COMPETENCY_CODE_TAKEN') });
      } else if (!applyApiErrors(form, caught)) {
        setServerError(caught);
      }
    }
  }

  const field = (name: keyof Values, placeholder: string, suggestions?: string[]) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t(`competencies.fields.${name}`)}</FormLabel>
          <FormControl>
            {suggestions ? (
              <SuggestInput placeholder={placeholder} suggestions={suggestions} {...field} value={field.value ?? ''} />
            ) : (
              <Input autoFocus={name === 'code'} placeholder={placeholder} {...field} value={field.value ?? ''} />
            )}
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(current ? 'competencies.edit' : 'competencies.add')}</DialogTitle>
          <DialogDescription>{t('competencies.dialogHint')}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="grid gap-4">
            {field('code', '030.04-1.A-EX-K')}
            {field('name', 'Remove & Install Radiator')}
            {field('group', 'Excavator Komatsu', groups)}
            {field('level', 'C')}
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

/**
 * A text field that suggests the values in use. Not the browser's datalist: it hides every option
 * but the typed one and does not open reliably inside a dialog. Anything typed is accepted.
 */
function SuggestInput({
  suggestions,
  value,
  onChange,
  onBlur,
  ...rest
}: { suggestions: string[]; value: string; onChange: (value: string) => void; onBlur: () => void } & Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'onBlur'>) {
  const [open, setOpen] = useState(false);
  // Narrow the list only once the user types: a stored value must not hide the other groups.
  const [typing, setTyping] = useState(false);
  const typed = typing ? value.trim().toLowerCase() : '';
  const shown = suggestions.filter((item) => !typed || item.toLowerCase().includes(typed));
  const pick = (item: string) => {
    onChange(item);
    setTyping(false);
    setOpen(false);
  };
  return (
    <div className="relative">
      <Input
        {...rest}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        className="pr-12"
        onChange={(event) => {
          onChange(event.target.value);
          setTyping(true);
          setOpen(true);
        }}
        onFocus={() => {
          setTyping(false);
          setOpen(true);
        }}
        onBlur={() => {
          setOpen(false);
          onBlur();
        }}
        onKeyDown={(event) => event.key === 'Escape' && open && (event.stopPropagation(), setOpen(false))}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={t('competencies.suggest.toggle')}
        className="text-muted-foreground absolute inset-y-0 right-0 flex w-12 items-center justify-center"
        onMouseDown={(event) => {
          event.preventDefault();
          setTyping(false);
          setOpen((now) => !now);
        }}
      >
        <ChevronDown className="size-5" aria-hidden />
      </button>
      {open && shown.length > 0 && (
        <ul role="listbox" className="bg-popover border-border absolute inset-x-0 top-full z-50 mt-1 max-h-56 overflow-y-auto border-2 shadow-none">
          {shown.map((item) => (
            <li key={item} role="option" aria-selected={item === value}>
              <button type="button" className="hover:bg-muted w-full px-3 py-2.5 text-left" onMouseDown={(event) => (event.preventDefault(), pick(item))}>
                {item}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
