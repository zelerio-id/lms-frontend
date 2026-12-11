import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTenant, useTenantAuditEvents } from '@/api/tenants';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { auditActionLabel } from '@/lib/audit-actions';

const dateTimeFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

/** Platform admin: one Tenant and its audit log. */
export function TenantDetail({ tenantId }: { tenantId: string }) {
  const tenant = useTenant(tenantId);
  const [page, setPage] = useState(1);
  const events = useTenantAuditEvents(tenantId, page);
  const meta = events.data?.meta;
  const rows = events.data?.data ?? [];

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Tenant</h1>
      </Header>
      <Main>
        <Link
          to="/tenants"
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Semua tenant
        </Link>
        <ErrorBox error={tenant.error} />
        <div className="mb-6">
          {tenant.data ? (
            <>
              <h2 className="text-2xl font-bold tracking-tight">{tenant.data.name}</h2>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-muted-foreground font-mono text-sm">{tenant.data.slug}</span>
                <Badge variant={tenant.data.active ? 'secondary' : 'outline'}>
                  {tenant.data.active ? 'Aktif' : 'Nonaktif'}
                </Badge>
              </div>
            </>
          ) : (
            tenant.isPending && <Skeleton className="h-8 w-64" />
          )}
        </div>

        <h3 className="mb-1 text-lg font-semibold">Riwayat aktivitas</h3>
        <p className="text-muted-foreground mb-3 text-sm">
          Setiap perubahan tercatat permanen dan tidak bisa diubah atau dihapus.
        </p>
        <ErrorBox error={events.error} />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu</TableHead>
                <TableHead>Aktivitas</TableHead>
                <TableHead>Oleh</TableHead>
                <TableHead>Alamat IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.isPending &&
                Array.from({ length: 3 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!events.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground h-24 text-center">
                    Belum ada aktivitas tercatat.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="whitespace-nowrap">
                    {dateTimeFormat.format(new Date(event.occurredAt))}
                  </TableCell>
                  <TableCell>{auditActionLabel(event.action)}</TableCell>
                  <TableCell>
                    {event.actor ? (
                      <>
                        <div>{event.actor.name ?? event.actor.email}</div>
                        {event.actor.name && (
                          <div className="text-muted-foreground text-xs">{event.actor.email}</div>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground">Sistem</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-sm">{event.ip ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
      </Main>
    </>
  );
}
