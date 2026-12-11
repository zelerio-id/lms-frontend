import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { slugify, useCreateTenant } from '@/api/tenants';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { ERROR_MESSAGES } from '@/lib/error-messages';
import { applyApiErrors } from '@/lib/errors';

// Same rules as the API, so most mistakes are caught before a request.
const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120, 'Nama maksimal 120 karakter.'),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/,
      'Slug 3–40 karakter: huruf kecil, angka, dan tanda hubung, tidak diawali atau diakhiri tanda hubung.',
    ),
});
type Values = z.infer<typeof schema>;

export function CreateTenantDialog() {
  const [open, setOpen] = useState(false);
  // The slug follows the name until the admin edits it by hand.
  const [slugTouched, setSlugTouched] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', slug: '' },
  });
  const create = useCreateTenant();

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      create.reset();
      setSlugTouched(false);
    }
  }

  function submit(values: Values) {
    create.mutate(values, {
      onSuccess: (tenant) => {
        toast.success(`Tenant ${tenant.name} dibuat.`);
        reset(false);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.code === 'TENANT_SLUG_TAKEN') {
          form.setError('slug', { message: ERROR_MESSAGES.TENANT_SLUG_TAKEN });
          return;
        }
        applyApiErrors(form, error);
      },
    });
  }

  const boxError =
    create.error instanceof ApiError &&
    (create.error.code === 'TENANT_SLUG_TAKEN' || !!create.error.details?.length)
      ? null
      : create.error;

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Tambah tenant
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah tenant</DialogTitle>
          <DialogDescription>Satu tenant untuk satu klien, biasanya pemegang IUP.</DialogDescription>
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
                    <Input
                      autoFocus
                      placeholder="PT Tambang Contoh"
                      {...field}
                      onChange={(event) => {
                        field.onChange(event);
                        if (!slugTouched) {
                          form.setValue('slug', slugify(event.target.value), { shouldValidate: false });
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="tambang-contoh"
                      {...field}
                      onChange={(event) => {
                        setSlugTouched(true);
                        // Slugs are lowercase; fold as the admin types instead of rejecting.
                        field.onChange(event.target.value.toLowerCase());
                      }}
                    />
                  </FormControl>
                  <FormDescription>Pengenal unik tenant, tidak bisa sama dengan tenant lain.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <ErrorBox error={boxError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => reset(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
