import { Link } from '@tanstack/react-router';
import { ArrowLeft, Pencil, Plus, Power, Search, Upload, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useCompetencies, useCompetencyGroups, useUpdateCompetency, type Competency } from '@/api/competencies';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { isPlatformAdmin } from '@/lib/access';
import { errorMessage } from '@/lib/errors';
import { useSession } from '@/lib/use-session';
import { CompetencyDialog } from './competency-dialog';
import { CompetencyWorkersDialog } from './workers-dialog';

/** Radix Select has no empty value; this stands for "no group filter". */
const ALL = '__all__';

/** Waits `ms` after the last change, so typing does not fire a request per key. */
function useDebounced(value: string, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** A Tenant's Competencies: searched by code or name, filtered by group, switched off and never deleted. */
export function Competencies({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const [group, setGroup] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{ row?: Competency } | null>(null);
  const [workersOf, setWorkersOf] = useState<Competency | null>(null);
  const list = useCompetencies(tenantId, { page, q, group });
  const groups = useCompetencyGroups(tenantId);
  const update = useUpdateCompetency(tenantId);
  const meta = list.data?.meta;
  const rows = list.data?.data ?? [];

  useEffect(() => setPage(1), [q, group]);

  function toggle(row: Competency) {
    update.mutate(
      { id: row.id, active: !row.active },
      {
        onSuccess: () => toast.success(t(row.active ? 'masterData.toggled.off' : 'masterData.toggled.on', { name: row.name })),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.competencies')}</h1>
      </Header>
      <Main>
        {isPlatformAdmin(user) && (
          <Link
            to="/tenants/$tenantId"
            params={{ tenantId }}
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t('persons.list.tenantOverview')}
          </Link>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <p className="text-muted-foreground max-w-prose">{t('competencies.description')}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/tenants/$tenantId/competencies-import" params={{ tenantId }}>
                <Upload />
                {t('competencies.import')}
              </Link>
            </Button>
            <Button size="sm" onClick={() => setDialog({})}>
              <Plus />
              {t('competencies.add')}
            </Button>
          </div>
        </div>
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative sm:w-96">
            <Search className="text-muted-foreground absolute top-3.5 left-2.5 size-4" aria-hidden />
            <Input
              type="search"
              className="pl-8"
              placeholder={t('competencies.search')}
              aria-label={t('competencies.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select value={group || ALL} onValueChange={(value) => setGroup(value === ALL ? '' : value)}>
            <SelectTrigger className="w-full sm:w-72" aria-label={t('competencies.fields.group')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('competencies.allGroups')}</SelectItem>
              {(groups.data ?? []).map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ErrorBox error={list.error} />
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('competencies.fields.code')}</TableHead>
              <TableHead>{t('common.fields.name')}</TableHead>
              <TableHead>{t('competencies.fields.group')}</TableHead>
              <TableHead>{t('competencies.fields.level')}</TableHead>
              <TableHead>
                <span className="sr-only">{t('competencies.actions')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.isPending &&
              Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!list.isPending && !list.error && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground h-20 text-center">
                  {q.trim() || group ? t('competencies.noMatch') : t('competencies.none')}
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="max-w-48 font-mono text-sm break-all whitespace-normal">{row.code}</TableCell>
                <TableCell className="max-w-72 break-words whitespace-normal">
                  <span className={row.active ? 'font-medium' : 'text-muted-foreground'}>{row.name}</span>
                  {!row.active && (
                    <Badge variant="outline" className="ml-2">
                      {t('competencies.inactive')}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="max-w-48 break-words whitespace-normal">{row.group}</TableCell>
                <TableCell>{row.level ?? '–'}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="icon" aria-label={t('competencies.trained.workersRow', { name: row.name })} title={t('competencies.trained.workersTitle')} onClick={() => setWorkersOf(row)}>
                      <Users />
                    </Button>
                    <Button variant="outline" size="icon" aria-label={t('competencies.editRow', { name: row.name })} title={t('competencies.edit')} onClick={() => setDialog({ row })}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={t(row.active ? 'competencies.deactivateRow' : 'competencies.activateRow', { name: row.name })}
                      title={t(row.active ? 'competencies.deactivate' : 'competencies.activate')}
                      disabled={update.isPending}
                      onClick={() => toggle(row)}
                    >
                      <Power />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
      </Main>
      <CompetencyWorkersDialog tenantId={tenantId} competency={workersOf} onClose={() => setWorkersOf(null)} />
      <CompetencyDialog tenantId={tenantId} open={dialog !== null} current={dialog?.row} groups={groups.data ?? []} onClose={() => setDialog(null)} />
    </>
  );
}
