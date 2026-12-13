import { FileText, MoreHorizontal, Plus } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { useOpenAttachment } from '@/api/attachments';
import {
  useCredentialValidity,
  usePersonCredentials,
  useReinstateCredential,
  type Credential,
} from '@/api/credentials';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { credentialBadge, credentialChains, formatDay } from '@/lib/credentials';
import { CredentialDialog } from './credential-dialog';
import { ReasonDialog, type ReasonKind } from './reason-dialog';

/** Names the Credential a renewal replaces: by number, else by its issue date. */
function previousLabel(previous: Credential | undefined): string {
  if (!previous) return 'kredensial sebelumnya';
  return previous.number ?? `kredensial terbit ${formatDay(previous.issueDate)}`;
}

/** A worker's Credentials with status badges; a rejection shows its reason to whoever entered it. */
export function CredentialsSection({
  tenantId,
  personId,
  canManage,
  canHold = false,
}: {
  tenantId: string;
  personId: string;
  canManage: boolean;
  /** Approvers and tenant admins can suspend, reinstate and revoke. */
  canHold?: boolean;
}) {
  const credentials = usePersonCredentials(tenantId, personId);
  const open = useOpenAttachment(tenantId);
  const reinstate = useReinstateCredential(tenantId);
  const [adding, setAdding] = useState(false);
  const [renewing, setRenewing] = useState<Credential | null>(null);
  const [onDate, setOnDate] = useState('');
  const validity = useCredentialValidity(tenantId, personId, onDate);
  const [holding, setHolding] = useState<{ kind: ReasonKind; credential: Credential } | null>(null);
  const rows = credentialChains(credentials.data ?? []).flat();
  const byId = new Map(rows.map((row) => [row.id, row]));

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">Kredensial</h3>
        {canManage && (
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus />
            Tambah kredensial
          </Button>
        )}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="valid-on" className="text-muted-foreground">
          Berlaku pada tanggal
        </label>
        <Input id="valid-on" type="date" className="w-40" value={onDate} onChange={(event) => setOnDate(event.target.value)} />
        {onDate && validity.data && (
          <span>
            {validity.data.credentials.length === 0
              ? 'Tidak ada kredensial yang berlaku.'
              : validity.data.credentials
                  .map((row) => `${row.credentialType.name}${row.number ? ` (${row.number})` : ''}`)
                  .join(', ')}
          </span>
        )}
      </div>
      <ErrorBox error={credentials.error ?? open.error ?? reinstate.error ?? validity.error} />
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Jenis</TableHead>
              <TableHead>Nomor</TableHead>
              <TableHead>Terbit</TableHead>
              <TableHead>Kedaluwarsa</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Scan</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {credentials.isPending && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            )}
            {!credentials.isPending && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                  Belum ada kredensial.
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => {
              const badge = credentialBadge(row.status, row.expiryDate, row.awaiting);
              return (
                <TableRow key={row.id}>
                  <TableCell className="max-w-40 break-words whitespace-normal">
                    <span className="font-medium">{row.credentialType.name}</span>
                    <div className="text-muted-foreground text-xs">aturan versi {row.policyVersion}</div>
                    {row.supersedesId && (
                      <div className="text-muted-foreground text-xs">
                        memperpanjang {previousLabel(byId.get(row.supersedesId))}
                      </div>
                    )}
                    {row.origin && (
                      <div className="text-muted-foreground text-xs">
                        diselesaikan lewat kursus{' '}
                        <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: row.origin.courseId }} className="underline">
                          {row.origin.courseTitle}
                        </Link>{' '}
                        (v{row.origin.version})
                      </div>
                    )}
                    {row.sopOrigin && (
                      <div className="text-muted-foreground text-xs">
                        diakui lewat SOP {row.sopOrigin.title} (v{row.sopOrigin.version})
                      </div>
                    )}
                    {row.renewedById && row.status !== 'SUPERSEDED' && (
                      <div className="text-muted-foreground text-xs">perpanjangan menunggu</div>
                    )}
                  </TableCell>
                  <TableCell className="max-w-32 break-all whitespace-normal">{row.number ?? '–'}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDay(row.issueDate)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.expiryDate ? formatDay(row.expiryDate) : 'Tanpa kedaluwarsa'}
                    {row.expiryOverridden && <div className="text-muted-foreground text-xs">sesuai dokumen</div>}
                  </TableCell>
                  <TableCell className="max-w-48 whitespace-normal">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    {row.status === 'REJECTED' && row.rejectionReason && (
                      <div className="text-destructive mt-1 text-sm break-words">Alasan: {row.rejectionReason}</div>
                    )}
                    {(row.status === 'SUSPENDED' || row.status === 'REVOKED') && row.statusReason && (
                      <div className="text-muted-foreground mt-1 text-sm break-words">
                        Alasan: {row.statusReason}
                        {row.statusChangedBy && ` (${row.statusChangedBy.name})`}
                      </div>
                    )}
                    {row.endorsedBy && (
                      <div className="text-muted-foreground mt-1 text-xs">Disahkan oleh {row.endorsedBy.name}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                    {((canHold && ['ACTIVE', 'SUSPENDED'].includes(row.status)) ||
                      (canManage && row.status === 'ACTIVE' && !row.renewedById)) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Aksi untuk ${row.credentialType.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {canManage && row.status === 'ACTIVE' && !row.renewedById && (
                            <DropdownMenuItem onSelect={() => setRenewing(row)}>Perpanjang</DropdownMenuItem>
                          )}
                          {!canHold ? null : row.status === 'ACTIVE' ? (
                            <DropdownMenuItem onSelect={() => setHolding({ kind: 'suspend', credential: row })}>
                              Tangguhkan
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onSelect={() =>
                                reinstate.mutate(row.id, { onSuccess: () => toast.success('Kredensial diaktifkan kembali.') })
                              }
                            >
                              Aktifkan kembali
                            </DropdownMenuItem>
                          )}
                          {canHold && (
                            <DropdownMenuItem variant="destructive" onSelect={() => setHolding({ kind: 'revoke', credential: row })}>
                              Cabut
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    {row.attachment && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Buka scan ${row.credentialType.name}`}
                        disabled={open.isPending}
                        onClick={() => open.mutate(row.attachment!.id)}
                      >
                        <FileText />
                      </Button>
                    )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {holding && (
        <ReasonDialog
          tenantId={tenantId}
          kind={holding.kind}
          credential={holding.credential}
          onClose={() => setHolding(null)}
        />
      )}
      {canManage && (
        <>
          <CredentialDialog tenantId={tenantId} personId={personId} open={adding} onClose={() => setAdding(false)} />
          <CredentialDialog
            tenantId={tenantId}
            personId={personId}
            open={renewing !== null}
            renewing={renewing}
            onClose={() => setRenewing(null)}
          />
        </>
      )}
    </section>
  );
}
