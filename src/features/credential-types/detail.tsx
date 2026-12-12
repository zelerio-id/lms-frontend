import { Link } from '@tanstack/react-router';
import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { POLICY_STATUS_LABELS, useCredentialType, useUpdateCredentialType } from '@/api/credential-types';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { categoryLabel, durationText, remindersText } from '@/lib/credential-types';
import { FlagBadges } from './components/flag-badges';
import { PolicyDialog } from './components/policy-dialog';
import { TypeDialog } from './components/type-dialog';

/** One Credential type and the full history of its Validity policy versions. */
export function CredentialTypeDetail({ tenantId, typeId }: { tenantId: string; typeId: string }) {
  const query = useCredentialType(tenantId, typeId);
  const update = useUpdateCredentialType(tenantId, typeId);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const type = query.data;

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Jenis kredensial</h1>
      </Header>
      <Main>
        <Link
          to="/tenants/$tenantId/credential-types"
          params={{ tenantId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Jenis kredensial
        </Link>
        <ErrorBox error={query.error ?? update.error} />
        {query.isPending && <Skeleton className="h-24 w-full" />}
        {type && (
          <>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-2xl font-bold tracking-tight break-words">{type.name}</h2>
                <p className="text-muted-foreground break-words">
                  {categoryLabel(type.category)}
                  {type.issuer && ` · ${type.issuer}`}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <FlagBadges {...type} />
                  {!type.active && <Badge variant="outline">Nonaktif</Badge>}
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  <Pencil />
                  Ubah
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={update.isPending}
                  onClick={() =>
                    update.mutate(
                      { active: !type.active },
                      { onSuccess: () => toast.success(type.active ? 'Dinonaktifkan.' : 'Diaktifkan.') },
                    )
                  }
                >
                  {type.active ? 'Nonaktifkan' : 'Aktifkan'}
                </Button>
              </div>
            </div>

            {!type.currentPolicy && (
              <div className="border-destructive/50 bg-destructive/10 mb-4 rounded-md border p-3 text-sm">
                Jenis ini belum punya aturan masa berlaku yang berlaku, jadi belum bisa dipakai.
              </div>
            )}

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">Riwayat aturan masa berlaku</h3>
              {type.active && (
                <Button size="sm" onClick={() => setAdding(true)}>
                  <Plus />
                  {type.policies.length ? 'Versi baru' : 'Atur masa berlaku'}
                </Button>
              )}
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Versi</TableHead>
                    <TableHead>Berlaku mulai</TableHead>
                    <TableHead>Masa berlaku</TableHead>
                    <TableHead>Pengingat</TableHead>
                    <TableHead>Tenggang</TableHead>
                    <TableHead>Regulasi</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {type.policies.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-muted-foreground h-20 text-center">
                        Belum ada versi.
                      </TableCell>
                    </TableRow>
                  )}
                  {[...type.policies].reverse().map((policy) => (
                    <TableRow key={policy.id}>
                      <TableCell className="font-medium">{policy.version}</TableCell>
                      <TableCell>{policy.effectiveDate}</TableCell>
                      <TableCell>{durationText(policy.durationMonths)}</TableCell>
                      <TableCell className="whitespace-normal">{remindersText(policy.reminderDays)}</TableCell>
                      <TableCell>{policy.graceDays} hari</TableCell>
                      <TableCell className="max-w-48 break-words whitespace-normal">{policy.regulationReference ?? '–'}</TableCell>
                      <TableCell>
                        <Badge variant={policy.status === 'CURRENT' ? 'default' : 'outline'}>
                          {POLICY_STATUS_LABELS[policy.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-muted-foreground mt-2 text-sm">
              Versi lama tidak pernah berubah: kredensial yang terbit di bawahnya tetap memakai aturannya.
            </p>
            <TypeDialog tenantId={tenantId} type={type} open={editing} onClose={() => setEditing(false)} />
            <PolicyDialog tenantId={tenantId} type={type} open={adding} onClose={() => setAdding(false)} />
          </>
        )}
      </Main>
    </>
  );
}
