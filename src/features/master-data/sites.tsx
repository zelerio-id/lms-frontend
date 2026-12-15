import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  SITE_TIME_ZONES,
  useCreateMasterData,
  useMasterData,
  useUpdateMasterData,
  type Area,
  type Site,
} from '@/api/master-data';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { NameDialog } from './components/name-dialog';
import { PageShell } from './components/page-shell';
import { RowMenu } from './components/row-menu';
import { useTranslation } from 'react-i18next';

/** What the dialog is doing: a new Site, a Site's changes, a new Area in a Site, or an Area's changes. */
type Dialog =
  | { kind: 'site'; site?: Site }
  | { kind: 'area'; site: Site; area?: Area };

/** Sites with their time zone, and each Site's Areas beneath it. */
export function Sites({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const sites = useMasterData(tenantId, 'sites');
  const areas = useMasterData(tenantId, 'areas');
  const createSite = useCreateMasterData(tenantId, 'sites');
  const updateSite = useUpdateMasterData(tenantId, 'sites');
  const createArea = useCreateMasterData(tenantId, 'areas');
  const updateArea = useUpdateMasterData(tenantId, 'areas');
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const areasOf = (siteId: string) => (areas.data ?? []).filter((area) => area.siteId === siteId);

  function toggle(row: Site | Area, kind: 'site' | 'area') {
    const done = {
      onSuccess: () => toast.success(t(row.active ? 'masterData.toggled.off' : 'masterData.toggled.on', { name: row.name })),
      onError: (error: unknown) => toast.error(errorMessage(error)),
    };
    if (kind === 'site') updateSite.mutate({ id: row.id, active: !row.active }, done);
    else updateArea.mutate({ id: row.id, active: !row.active }, done);
  }

  const dialogCopy = (() => {
    if (!dialog) return { title: '', description: '', placeholder: '', current: undefined };
    if (dialog.kind === 'site') {
      return {
        title: dialog.site ? t('masterData.sites.editSite') : t('masterData.sites.add'),
        description: t('masterData.sites.siteHint'),
        placeholder: t('masterData.sites.sitePlaceholder'),
        current: dialog.site,
      };
    }
    return {
      title: dialog.area ? t('masterData.sites.editArea') : t('masterData.sites.addArea'),
      description: t('masterData.sites.areaHint', { site: dialog.site.name }),
      placeholder: t('masterData.sites.areaPlaceholder'),
      current: dialog.area,
    };
  })();

  return (
    <PageShell
      tenantId={tenantId}
      title={t('nav.pages.sites')}
      description={t('masterData.sites.description')}
      action={
        <Button size="sm" onClick={() => setDialog({ kind: 'site' })}>
          <Plus />
          {t('masterData.sites.add')}
        </Button>
      }
    >
      <ErrorBox error={sites.error ?? areas.error} />
      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.fields.name')}</TableHead>
              <TableHead>{t('masterData.sites.timeZone')}</TableHead>
              <TableHead>{t('common.fields.status')}</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">{t('common.actions.menu')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sites.isPending &&
              Array.from({ length: 3 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!sites.isPending && (sites.data ?? []).length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground h-20 text-center">
                  {t('masterData.sites.none')}
                </TableCell>
              </TableRow>
            )}
            {(sites.data ?? []).flatMap((site) => [
              <TableRow key={site.id} className={cn(!site.active && 'text-muted-foreground')}>
                <TableCell className="max-w-40 font-semibold break-words whitespace-normal sm:max-w-sm">{site.name}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {SITE_TIME_ZONES[site.timeZone]} <span className="text-muted-foreground">· {site.timeZone}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={site.active ? 'secondary' : 'outline'}>{site.active ? t('common.status.active') : t('common.status.inactive')}</Badge>
                </TableCell>
                <TableCell>
                  <RowMenu
                    label={site.name}
                    active={site.active}
                    extra={
                      site.active && (
                        <DropdownMenuItem onSelect={() => setDialog({ kind: 'area', site })}>
                          {t('masterData.sites.addArea')}
                        </DropdownMenuItem>
                      )
                    }
                    onRename={() => setDialog({ kind: 'site', site })}
                    onToggleActive={() => toggle(site, 'site')}
                  />
                </TableCell>
              </TableRow>,
              ...areasOf(site.id).map((area) => (
                <TableRow key={area.id} className={cn(!area.active && 'text-muted-foreground')}>
                  <TableCell className="max-w-40 break-words whitespace-normal sm:max-w-sm">
                    <div className="flex items-start gap-2 pl-5">
                      <span className="text-muted-foreground" aria-hidden>
                        └
                      </span>
                      <span className="font-medium">{area.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{t('masterData.sites.area')}</TableCell>
                  <TableCell>
                    <Badge variant={area.active ? 'secondary' : 'outline'}>
                      {area.active ? t('common.status.active') : t('common.status.inactive')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <RowMenu
                      label={t('masterData.sites.areaIn', { area: area.name, site: site.name })}
                      active={area.active}
                      onRename={() => setDialog({ kind: 'area', site, area })}
                      onToggleActive={() => toggle(area, 'area')}
                    />
                  </TableCell>
                </TableRow>
              )),
            ])}
          </TableBody>
        </Table>
      </div>
      <p className="text-muted-foreground mt-3 text-sm">
        {t('masterData.sites.footnote')}
      </p>

      <NameDialog
        open={dialog !== null}
        title={dialogCopy.title}
        description={dialogCopy.description}
        placeholder={dialogCopy.placeholder}
        current={dialogCopy.current}
        withTimeZone={dialog?.kind === 'site'}
        nameTakenCode={dialog?.kind === 'area' ? 'AREA_NAME_TAKEN' : 'SITE_NAME_TAKEN'}
        onClose={() => setDialog(null)}
        save={async ({ name, timeZone }) => {
          if (!dialog) throw new Error('No dialog');
          if (dialog.kind === 'site') {
            if (dialog.site) {
              await updateSite.mutateAsync({ id: dialog.site.id, name, timeZone });
              return t('masterData.sites.saved', { name });
            }
            await createSite.mutateAsync({ name, timeZone: timeZone! });
            return t('masterData.dialog.added', { name });
          }
          if (dialog.area) {
            await updateArea.mutateAsync({ id: dialog.area.id, name });
            return t('masterData.dialog.renamed', { name });
          }
          await createArea.mutateAsync({ siteId: dialog.site.id, name });
          return t('masterData.dialog.added', { name });
        }}
      />
    </PageShell>
  );
}
