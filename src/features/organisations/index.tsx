import { Link } from '@tanstack/react-router';
import { ArrowLeft, MoreHorizontal, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  useOrganisations,
  useUpdateOrganisation,
  type Organisation,
} from '@/api/organisations';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { isPlatformAdmin, canManageAllOrganisations } from '@/lib/access';
import { errorMessage } from '@/lib/errors';
import { useSession } from '@/lib/use-session';
import { InvitationsSection } from '@/features/tenants/components/invitations-section';
import { DeactivateDialog } from './components/deactivate-dialog';
import { OrganisationChart } from './components/organisation-chart';
import { OrganisationDialog, type OrganisationDialogMode } from './components/organisation-dialog';
import { useTranslation } from 'react-i18next';

/**
 * A Tenant's Organisation tree: the IUP holder, its Contractors and their
 * Subcontractors. A contractor admin sees and changes only their subtree.
 */
export function Organisations({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const manageAll = canManageAllOrganisations(user, tenantId);
  const organisations = useOrganisations(tenantId);
  const update = useUpdateOrganisation(tenantId);
  const [dialog, setDialog] = useState<OrganisationDialogMode | null>(null);
  const [deactivating, setDeactivating] = useState<Organisation | null>(null);

  const rows = organisations.data ?? [];
  const holder = rows.find((organisation) => organisation.type === 'IUP_HOLDER');
  // The roots of a contractor admin's subtrees: they may not deactivate those.
  const scopeRoots = new Set(
    (user?.roles ?? [])
      .filter((grant) => grant.role === 'CONTRACTOR_ADMIN' && grant.tenant?.id === tenantId)
      .map((grant) => grant.scopeId),
  );
  const tenantName =
    holder?.name ?? user?.roles.find((grant) => grant.tenant?.id === tenantId)?.tenant?.name ?? '';

  const menu = (organisation: Organisation) => {
    const canDeactivate = organisation.type !== 'IUP_HOLDER' && !scopeRoots.has(organisation.id);
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t('common.actions.menuFor', { name: organisation.name })}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {organisation.active && organisation.type === 'IUP_HOLDER' && (
            <DropdownMenuItem onSelect={() => setDialog({ kind: 'create', parent: organisation, type: 'CONTRACTOR' })}>
              {t('organisations.addContractor')}
            </DropdownMenuItem>
          )}
          {organisation.active && organisation.type !== 'IUP_HOLDER' && (
            <DropdownMenuItem onSelect={() => setDialog({ kind: 'create', parent: organisation, type: 'SUBCONTRACTOR' })}>
              {t('organisations.addSubcontractor')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setDialog({ kind: 'rename', organisation })}>
            {t('organisations.rename')}
          </DropdownMenuItem>
          {canDeactivate && (
            <>
              <DropdownMenuSeparator />
              {organisation.active ? (
                <DropdownMenuItem variant="destructive" onSelect={() => setDeactivating(organisation)}>
                  {t('common.actions.deactivate')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => reactivate(organisation)}>{t('common.actions.reactivate')}</DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  function reactivate(organisation: Organisation) {
    update.mutate(
      { id: organisation.id, active: true },
      {
        onSuccess: () => toast.success(t('organisations.reactivated', { name: organisation.name })),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.organisations')}</h1>
      </Header>
      <Main>
        {isPlatformAdmin(user) && (
          <Link
            to="/tenants/$tenantId"
            params={{ tenantId }}
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t('tenants.overview')}
          </Link>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-muted-foreground">
              {manageAll
                ? t('organisations.descriptionAll', { tenant: tenantName })
                : t('organisations.descriptionOwn')}
            </p>
          </div>
          {manageAll && holder && (
            <Button size="sm" onClick={() => setDialog({ kind: 'create', parent: holder, type: 'CONTRACTOR' })}>
              <Plus />
              {t('organisations.addContractor')}
            </Button>
          )}
        </div>

        <ErrorBox error={organisations.error} />
        {organisations.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <OrganisationChart organisations={rows} menu={menu} onAddSubcontractor={(parent) => setDialog({ kind: 'create', parent, type: 'SUBCONTRACTOR' })} />
        )}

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
