import { useState } from 'react';
import { useTenants } from '@/api/tenants';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CreateTenantDialog } from './components/create-tenant-dialog';

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' });

/** Platform admin: every client of the platform. */
export function Tenants() {
  const [page, setPage] = useState(1);
  const tenants = useTenants(page);
  const meta = tenants.data?.meta;
  const rows = tenants.data?.data ?? [];

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Tenant</h1>
      </Header>
      <Main>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Tenant</h2>
            <p className="text-muted-foreground">Klien platform. Data tiap tenant terpisah dari tenant lain.</p>
          </div>
          <CreateTenantDialog />
        </div>
        <ErrorBox error={tenants.error} />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Dibuat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.isPending &&
                Array.from({ length: 3 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!tenants.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground h-24 text-center">
                    Belum ada tenant.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableCell className="font-medium">{tenant.name}</TableCell>
                  <TableCell className="text-muted-foreground font-mono text-sm">{tenant.slug}</TableCell>
                  <TableCell>
                    <Badge variant={tenant.active ? 'secondary' : 'outline'}>
                      {tenant.active ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </TableCell>
                  <TableCell>{dateFormat.format(new Date(tenant.createdAt))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {meta && meta.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-end gap-2">
            <span className="text-muted-foreground text-sm">
              Halaman {meta.page} dari {meta.totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Sebelumnya
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Berikutnya
            </Button>
          </div>
        )}
      </Main>
    </>
  );
}
