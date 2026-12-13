import { Link } from '@tanstack/react-router';
import { ArrowLeft, Check, FileText, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useOpenAttachment } from '@/api/attachments';
import { useCredentialList, useVerifyCredential, type Credential } from '@/api/credentials';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';
import { ReasonDialog } from './components/reason-dialog';

/** The tenant admin's queue: Credentials entered by contractors, waiting to be checked against their scan. */
export function CredentialVerification({ tenantId }: { tenantId: string }) {
  const [page, setPage] = useState(1);
  const queue = useCredentialList(tenantId, { awaiting: 'VERIFICATION', page });
  const verify = useVerifyCredential(tenantId);
  const open = useOpenAttachment(tenantId);
  const [rejecting, setRejecting] = useState<Credential | null>(null);
  const rows = queue.data?.data ?? [];
  const meta = queue.data?.meta;

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Verifikasi kredensial</h1>
      </Header>
      <Main>
        <Link
          to="/tenants/$tenantId"
          params={{ tenantId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Ringkasan tenant
        </Link>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Verifikasi kredensial</h2>
          <p className="text-muted-foreground">
            Cocokkan data dengan scan dokumen, lalu setujui atau tolak dengan alasan.
            {meta ? ` ${meta.total} menunggu.` : ''}
          </p>
        </div>
        <ErrorBox error={queue.error ?? verify.error ?? open.error} />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pekerja</TableHead>
                <TableHead>Kredensial</TableHead>
                <TableHead className="hidden xl:table-cell">Terbit</TableHead>
                <TableHead>Kedaluwarsa</TableHead>
                <TableHead className="hidden xl:table-cell">Diinput oleh</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.isPending && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!queue.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                    Tidak ada yang menunggu verifikasi.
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
                  <TableCell className="hidden whitespace-nowrap xl:table-cell">{formatDay(row.issueDate)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.expiryDate ? formatDay(row.expiryDate) : 'Tanpa kedaluwarsa'}
                    {row.expiryOverridden && <div className="text-muted-foreground text-xs">sesuai dokumen</div>}
                  </TableCell>
                  <TableCell className="hidden max-w-32 break-words whitespace-normal xl:table-cell">{row.enteredBy?.name ?? 'Sistem (kursus)'}</TableCell>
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
                        disabled={verify.isPending}
                        aria-label={`Setujui ${row.credentialType.name} ${row.person.name}`}
                        onClick={() =>
                          verify.mutate(row.id, { onSuccess: () => toast.success('Kredensial disetujui.') })
                        }
                      >
                        <Check />
                        Setujui
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Tolak ${row.credentialType.name} ${row.person.name}`}
                        onClick={() => setRejecting(row)}
                      >
                        <X />
                        Tolak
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
      <ReasonDialog tenantId={tenantId} kind="reject" credential={rejecting} onClose={() => setRejecting(null)} />
    </>
  );
}
