import { CREDENTIALS_ENABLED, COMPETENCIES_ENABLED } from '@/lib/features';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Plus, Search, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePersons } from '@/api/persons';
import { DetailCell } from '@/components/detail-button';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePersonPhotoUrls } from '@/api/attachments';
import { PersonAvatar } from '@/components/person-avatar';
import { canViewTenant, isPlatformAdmin, canManagePersons } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { PersonDialog } from './components/person-dialog';
import { useTranslation } from 'react-i18next';

/** Waits `ms` after the last change before reporting a value, so typing does not fire a request per key. */
function useDebounced(value: string, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** A Tenant's workers the user may see, searched by Worker ID or name (never by NIK). */
export function Persons({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const canManage = canManagePersons(user, tenantId);
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const persons = usePersons(tenantId, { page, q });
  const meta = persons.data?.meta;
  const rows = persons.data?.data ?? [];
  const photos = usePersonPhotoUrls(
    tenantId,
    rows.filter((person) => person.hasPhoto).map((person) => person.id),
  );

  // A new search starts on its first page.
  useEffect(() => setPage(1), [q]);

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.persons')}</h1>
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
          <div>
            <p className="text-muted-foreground">{t('persons.list.description')}</p>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" asChild>
                <Link to="/tenants/$tenantId/persons-import" params={{ tenantId }}>
                  <Upload />
                  {t('persons.list.importPersons')}
                </Link>
              </Button>
              {CREDENTIALS_ENABLED && (<Button size="sm" variant="outline" asChild>
                <Link to="/tenants/$tenantId/credentials-import" params={{ tenantId }}>
                  <Upload />
                  {t('persons.list.importCredentials')}
                </Link>
              </Button>)}
              {COMPETENCIES_ENABLED && canViewTenant(user, tenantId) && (
                <Button size="sm" variant="outline" asChild>
                  <Link to="/tenants/$tenantId/training-history-import" params={{ tenantId }}>
                    <Upload />
                    {t('persons.list.importTrainingHistory')}
                  </Link>
                </Button>
              )}
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus />
                {t('persons.list.register')}
              </Button>
            </div>
          )}
        </div>
        <div className="relative mb-4 max-w-sm">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" aria-hidden />
          <Input
            type="search"
            className="pl-8"
            placeholder={t('persons.list.search')}
            aria-label={t('persons.list.search')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <ErrorBox error={persons.error} />
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('common.fields.workerId')}</TableHead>
                <TableHead>{t('common.fields.name')}</TableHead>
                <TableHead>{t('common.fields.organisation')}</TableHead>
                <TableHead>{t('persons.list.currentPlacement')}</TableHead>
                <TableHead>{t('persons.list.badge')}</TableHead>
                <TableHead><span className="sr-only">{t('common.actions.viewDetail')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {persons.isPending &&
                Array.from({ length: 4 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!persons.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground h-20 text-center">
                    {q.trim() ? t('persons.list.noMatch') : t('persons.list.none')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((person) => (
                <TableRow key={person.id}>
                  <TableCell className="max-w-36 font-mono text-sm break-all whitespace-normal">{person.workerId}</TableCell>
                  <TableCell className="max-w-40 break-words whitespace-normal sm:max-w-xs">
                    <div className="flex items-center gap-2">
                      <PersonAvatar name={person.name} photoUrl={photos.data?.[person.id]} className="size-8 shrink-0 text-sm" />
                      <Link
                        to="/tenants/$tenantId/persons/$personId"
                        params={{ tenantId, personId: person.id }}
                        className="font-medium hover:underline"
                      >
                        {person.name}
                      </Link>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-40 break-words whitespace-normal">{person.organisation.name}</TableCell>
                  <TableCell className="max-w-48 whitespace-normal">
                    {person.current.length === 0 ? (
                      <span className="text-muted-foreground">–</span>
                    ) : (
                      person.current.map((place, index) => (
                        <div key={index} className="break-words">
                          {place.position} <span className="text-muted-foreground">· {place.site}</span>
                        </div>
                      ))
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-32 break-all whitespace-normal">{person.badgeNumber ?? '–'}</TableCell>
                  <DetailCell tenantId={tenantId} personId={person.id} name={person.name} />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {meta && <Pager page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />}
      </Main>
      {/* Its pickers need Organisation access a verifier lacks, so mount it only for those who register. */}
      {canManage && <PersonDialog tenantId={tenantId} open={creating} onClose={() => setCreating(false)} />}
    </>
  );
}
