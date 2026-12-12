import { Link } from '@tanstack/react-router';
import { ArrowLeft, MoreHorizontal, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  depths,
  ORGANISATION_TYPE_LABELS,
  useOrganisations,
  useUpdateOrganisation,
  type Organisation,
} from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { canManageAllOrganisations, canViewTenant } from '@/lib/access';
import { errorMessage } from '@/lib/errors';
import { useSession } from '@/lib/use-session';
import { cn } from '@/lib/utils';
import { InvitationsSection } from '@/features/tenants/components/invitations-section';
import { DeactivateDialog } from './components/deactivate-dialog';
import { OrganisationDialog, type OrganisationDialogMode } from './components/organisation-dialog';

/**
 * A Tenant's Organisation tree: the IUP holder, its Contractors and their
 * Subcontractors. A contractor admin sees and changes only their subtree.
 */
export function Organisations({ tenantId }: { tenantId: string }) {
  const user = useSession()?.user;
  const manageAll = canManageAllOrganisations(user, tenantId);
  const organisations = useOrganisations(tenantId);
  const update = useUpdateOrganisation(tenantId);
  const [dialog, setDialog] = useState<OrganisationDialogMode | null>(null);
  const [deactivating, setDeactivating] = useState<Organisation | null>(null);

  const rows = organisations.data ?? [];
  const depth = depths(rows);
  const holder = rows.find((organisation) => organisation.type === 'IUP_HOLDER');
  // The roots of a contractor admin's subtrees: they may not deactivate those.
  const scopeRoots = new Set(
    (user?.roles ?? [])
      .filter((grant) => grant.role === 'CONTRACTOR_ADMIN' && grant.tenant?.id === tenantId)
      .map((grant) => grant.scopeId),
  );
  const tenantName =
    holder?.name ?? user?.roles.find((grant) => grant.tenant?.id === tenantId)?.tenant?.name ?? '';

  function reactivate(organisation: Organisation) {
    update.mutate(
      { id: organisation.id, active: true },
      {
        onSuccess: () => toast.success(`${organisation.name} diaktifkan lagi.`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Organisasi</h1>
      </Header>
      <Main>
        {canViewTenant(user, tenantId) && (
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
            <h2 className="text-2xl font-bold tracking-tight">Organisasi</h2>
            <p className="text-muted-foreground">
              {manageAll
                ? `Pemegang IUP ${tenantName}, kontraktornya, dan subkontraktor di bawahnya.`
                : 'Organisasimu dan subkontraktor di bawahnya.'}
            </p>
          </div>
          {manageAll && holder && (
            <Button size="sm" onClick={() => setDialog({ kind: 'create', parent: holder, type: 'CONTRACTOR' })}>
              <Plus />
              Tambah kontraktor
            </Button>
          )}
        </div>

        <ErrorBox error={organisations.error} />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Jenis</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organisations.isPending &&
                Array.from({ length: 3 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {rows.map((organisation) => {
                const canDeactivate = organisation.type !== 'IUP_HOLDER' && !scopeRoots.has(organisation.id);
                return (
                  <TableRow key={organisation.id} className={cn(!organisation.active && 'text-muted-foreground')}>
                    <TableCell>
                      <div
                        className="flex items-center gap-2"
                        // Indent by tree depth; capped so deep trees stay readable on phones.
                        style={{ paddingLeft: `${Math.min(depth.get(organisation.id) ?? 0, 6) * 1.25}rem` }}
                      >
                        {(depth.get(organisation.id) ?? 0) > 0 && (
                          <span className="text-muted-foreground" aria-hidden>
                            └
                          </span>
                        )}
                        <span className={cn('font-medium', organisation.type === 'IUP_HOLDER' && 'font-semibold')}>
                          {organisation.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{ORGANISATION_TYPE_LABELS[organisation.type]}</TableCell>
                    <TableCell>
                      <Badge variant={organisation.active ? 'secondary' : 'outline'}>
                        {organisation.active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Aksi untuk ${organisation.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {organisation.active && organisation.type === 'IUP_HOLDER' && (
                            <DropdownMenuItem
                              onSelect={() => setDialog({ kind: 'create', parent: organisation, type: 'CONTRACTOR' })}
                            >
                              Tambah kontraktor
                            </DropdownMenuItem>
                          )}
                          {organisation.active && organisation.type !== 'IUP_HOLDER' && (
                            <DropdownMenuItem
                              onSelect={() =>
                                setDialog({ kind: 'create', parent: organisation, type: 'SUBCONTRACTOR' })
                              }
                            >
                              Tambah subkontraktor
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onSelect={() => setDialog({ kind: 'rename', organisation })}>
                            Ubah nama
                          </DropdownMenuItem>
                          {canDeactivate && (
                            <>
                              <DropdownMenuSeparator />
                              {organisation.active ? (
                                <DropdownMenuItem variant="destructive" onSelect={() => setDeactivating(organisation)}>
                                  Nonaktifkan
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem onSelect={() => reactivate(organisation)}>Aktifkan lagi</DropdownMenuItem>
                              )}
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* A contractor admin invites for their subtree here; the tenant page is not theirs. */}
        {!manageAll && (
          <div className="mt-8">
            <InvitationsSection tenantId={tenantId} tenantName={tenantName} canManage />
          </div>
        )}
      </Main>

      <OrganisationDialog tenantId={tenantId} mode={dialog} onClose={() => setDialog(null)} />
      <DeactivateDialog tenantId={tenantId} organisation={deactivating} onClose={() => setDeactivating(null)} />
    </>
  );
}
