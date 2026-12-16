import { Link } from '@tanstack/react-router';
import { ArrowLeft, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAllRequirements, useRequirements, useUpdateRequirement, type Requirement } from '@/api/requirements';
import { MatrixGrid } from './components/matrix-grid';
import { siteGrids } from './grid';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { isPlatformAdmin, canViewTenant } from '@/lib/access';
import { formatDay } from '@/lib/credentials';
import { narrowingText, REQUIREMENT_STATE_LABELS, requirementBadgeVariant } from '@/lib/requirements';
import { useSession } from '@/lib/use-session';
import { cn } from '@/lib/utils';
import { RequirementDialog } from './components/requirement-dialog';
import { useTranslation } from 'react-i18next';

/** The Competency matrix: what each Position at each Site must hold. */
export function CompetencyMatrix({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const canManage = canViewTenant(user, tenantId);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const all = useAllRequirements(tenantId, view === 'grid');
  const list = useRequirements(tenantId, { page });
  const update = useUpdateRequirement(tenantId);
  const rows = list.data?.data ?? [];

  function toggle(row: Requirement) {
    update.mutate(
      { id: row.id, active: !row.active },
      { onSuccess: () => toast.success(t(row.active ? 'requirements.matrix.deactivated' : 'requirements.matrix.activated')) },
    );
  }

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.matrix')}</h1>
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
            <p className="text-muted-foreground">{t('requirements.matrix.description')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/tenants/$tenantId/compliance" params={{ tenantId }} search={{ view: 'certificates' }}>
                {t('nav.pages.compliance')}
              </Link>
            </Button>
            {canManage && (
              <Button size="sm" variant="outline" asChild>
                <Link to="/tenants/$tenantId/matrix-import" params={{ tenantId }}>
                  {t('requirements.matrix.importExport')}
                </Link>
              </Button>
            )}
            {canManage && (
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus />
                {t('requirements.matrix.addRule')}
              </Button>
            )}
          </div>
        </div>
        <ErrorBox error={list.error ?? all.error ?? update.error} />
        <div className="mb-6 flex border-b-2" role="group" aria-label={t('requirements.matrix.views.label')}>
          {(['grid', 'list'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
              className={cn('-mb-0.5 min-h-11 border-b-4 px-4 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring', view === value ? 'border-b-primary' : 'text-muted-foreground hover:text-foreground border-b-transparent')}
            >
              {t(`requirements.matrix.views.${value}`)}
            </button>
          ))}
        </div>
        {view === 'grid' ? (
          !all.error && <MatrixGrid grids={siteGrids(all.data ?? [])} pending={all.isPending} />
        ) : (
        <>
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('common.fields.position')}</TableHead>
                <TableHead>{t('common.fields.site')}</TableHead>
                <TableHead>{t('common.fields.credential')}</TableHead>
                <TableHead>{t('requirements.matrix.effectiveFrom')}</TableHead>
                <TableHead>{t('common.fields.status')}</TableHead>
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
                    {t('requirements.matrix.none')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id} className={row.active ? undefined : 'opacity-60'}>
                  <TableCell className="whitespace-normal">
                    <div className="font-medium">{row.position.name}</div>
                    <div className="text-muted-foreground text-sm">{narrowingText(row)}</div>
                  </TableCell>
                  <TableCell>{row.site.name}</TableCell>
                  <TableCell>{row.credentialType.name}</TableCell>
                  <TableCell>{formatDay(row.effectiveDate)}</TableCell>
                  <TableCell className="space-x-1 whitespace-normal">
                    <Badge variant={requirementBadgeVariant(row.state)}>{REQUIREMENT_STATE_LABELS[row.state]}</Badge>
                    {!row.evaluated && <Badge variant="outline">{t('requirements.matrix.notEvaluated')}</Badge>}
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <Button size="sm" variant="ghost" disabled={update.isPending} onClick={() => toggle(row)}>
                        {row.active ? t('common.actions.deactivate') : t('common.actions.activate')}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Pager page={page} totalPages={list.data?.meta?.totalPages ?? 1} onPageChange={setPage} />
        </>
        )}
      </Main>
      {canManage && <RequirementDialog tenantId={tenantId} open={creating} onClose={() => setCreating(false)} />}
    </>
  );
}
