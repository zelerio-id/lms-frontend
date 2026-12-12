import { Link } from '@tanstack/react-router';
import { ArrowLeft, FileText, Stamp } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useOpenAttachment } from '@/api/attachments';
import { useCredentialList, useEndorseCredential } from '@/api/credentials';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';

/** The approver's queue: Credentials already checked (where the type needs it) and waiting for a sign-off. */
export function CredentialEndorsement({ tenantId }: { tenantId: string }) {
  const [page, setPage] = useState(1);
  const queue = useCredentialList(tenantId, { awaiting: 'ENDORSEMENT', page });
  const endorse = useEndorseCredential(tenantId);
  const open = useOpenAttachment(tenantId);
  const rows = queue.data?.data ?? [];
  const meta = queue.data?.meta;

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Pengesahan kredensial</h1>
      </Header>
      <Main>
        <Link
          to="/tenants/$tenantId/persons"
          params={{ tenantId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Pekerja
        </Link>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Pengesahan kredensial</h2>
          <p className="text-muted-foreground">
            Kredensial jenis tertentu baru berlaku setelah disahkan penyetuju.
            {meta ? ` ${meta.total} menunggu.` : ''}
          </p>
        </div>
        <ErrorBox error={queue.error ?? endorse.error ?? open.error} />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pekerja</TableHead>
                <TableHead>Kredensial</TableHead>
                <TableHead>Kedaluwarsa</TableHead>
                <TableHead>Diverifikasi oleh</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.isPending && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!queue.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground h-20 text-center">
                    Tidak ada yang menunggu pengesahan.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-40 break-words whitespace-normal">
                    <Link
                      to="/tenants/$tenantId/persons/$personId"
                      params={{ tenantId, personId: row.person.id }}
                      className="font-medium hover:underline"
                    >
                      {row.person.name}
                    </Link>
                    <div className="text-muted-foreground font-mono text-xs break-all">{row.person.workerId}</div>
                  </TableCell>
                  <TableCell className="max-w-40 break-words whitespace-normal">
                    {row.credentialType.name}
                    <div className="text-muted-foreground text-xs break-all">{row.number ?? 'tanpa nomor'}</div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.expiryDate ? formatDay(row.expiryDate) : 'Tanpa kedaluwarsa'}
                  </TableCell>
                  <TableCell className="max-w-32 break-words whitespace-normal">{row.verifiedBy?.name ?? '–'}</TableCell>
                  <TableCell>
                    <div className="flex min-w-36 flex-wrap justify-end gap-1">
                      {row.attachment && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Buka scan ${row.person.name}`}
                          disabled={open.isPending}
                          onClick={() => open.mutate(row.attachment!.id)}
                        >
                          <FileText />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        disabled={endorse.isPending}
                        aria-label={`Sahkan ${row.credentialType.name} ${row.person.name}`}
                        onClick={() => endorse.mutate(row.id, { onSuccess: () => toast.success('Kredensial disahkan.') })}
                      >
                        <Stamp />
                        Sahkan
                      </Button>
                    </div>
                  </TableCell>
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
