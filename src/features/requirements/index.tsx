import { Link } from '@tanstack/react-router';
import { ArrowLeft, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRequirements, useUpdateRequirement, type Requirement } from '@/api/requirements';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canViewTenant } from '@/lib/access';
import { formatDay } from '@/lib/credentials';
import { narrowingText, REQUIREMENT_STATE_LABELS, requirementBadgeVariant } from '@/lib/requirements';
import { useSession } from '@/lib/use-session';
import { RequirementDialog } from './components/requirement-dialog';

/** The Competency matrix: what each Position at each Site must hold. */
export function CompetencyMatrix({ tenantId }: { tenantId: string }) {
  const user = useSession()?.user;
  const canManage = canViewTenant(user, tenantId);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const list = useRequirements(tenantId, { page });
  const update = useUpdateRequirement(tenantId);
  const rows = list.data?.data ?? [];

  function toggle(row: Requirement) {
    update.mutate(
      { id: row.id, active: !row.active },
      { onSuccess: () => toast.success(row.active ? 'Aturan dinonaktifkan.' : 'Aturan diaktifkan.') },
    );
  }

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Matriks kompetensi</h1>
      </Header>
      <Main>
        {canManage && (
          <Link
            to="/tenants/$tenantId"
            params={{ tenantId }}
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Ringkasan tenant
          </Link>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Matriks kompetensi</h2>
            <p className="text-muted-foreground">Kredensial yang wajib dipegang tiap posisi di tiap site.</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/tenants/$tenantId/gap-report" params={{ tenantId }}>
                Laporan gap
              </Link>
            </Button>
            {canManage && (
              <Button size="sm" variant="outline" asChild>
                <Link to="/tenants/$tenantId/matrix-import" params={{ tenantId }}>
                  Impor / ekspor
                </Link>
              </Button>
            )}
            {canManage && (
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus />
                Tambah aturan
              </Button>
            )}
          </div>
        </div>
        <ErrorBox error={list.error ?? update.error} />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Posisi</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Kredensial</TableHead>
                <TableHead>Berlaku mulai</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead className="w-0" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.isPending && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              )}
              {!list.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                    Belum ada aturan di matriks.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id} className={row.active ? undefined : 'opacity-60'}>
                  <TableCell className="whitespace-normal">
                    <div className="font-medium">{row.position.name}</div>
                    <div className="text-muted-foreground text-xs">{narrowingText(row)}</div>
                  </TableCell>
                  <TableCell>{row.site.name}</TableCell>
                  <TableCell>{row.credentialType.name}</TableCell>
                  <TableCell>{formatDay(row.effectiveDate)}</TableCell>
                  <TableCell className="space-x-1 whitespace-normal">
                    <Badge variant={requirementBadgeVariant(row.state)}>{REQUIREMENT_STATE_LABELS[row.state]}</Badge>
                    {!row.evaluated && <Badge variant="outline">Belum bisa dievaluasi</Badge>}
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <Button size="sm" variant="ghost" disabled={update.isPending} onClick={() => toggle(row)}>
                        {row.active ? 'Nonaktifkan' : 'Aktifkan'}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Pager page={page} totalPages={list.data?.meta?.totalPages ?? 1} onPageChange={setPage} />
      </Main>
      <RequirementDialog tenantId={tenantId} open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
