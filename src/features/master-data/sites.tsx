import { MapPin, MapPinned, Plus } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/skeleton';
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

  // By age, not by name: a new Site must not repaint the ones already there.
  const byAge = [...(sites.data ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((site) => site.id);
  const toneOf = (siteId: string) => byAge.indexOf(siteId) % 6;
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
      {sites.isPending || areas.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : (sites.data ?? []).length === 0 ? (
        !sites.error && <p className="text-muted-foreground border-2 p-4">{t('masterData.sites.none')}</p>
      ) : (
        <ul className="grid gap-6">
          {(sites.data ?? []).map((site) => {
            const inside = areasOf(site.id);
            return (
              <li key={site.id} data-tone={toneOf(site.id)} className={cn('bg-card border-2 border-t-[6px] border-t-(--cat-solid)', !site.active && 'border-t-border')}>
                <div className="flex items-center gap-3 p-4">
                  <span className={cn('flex size-12 shrink-0 items-center justify-center', site.active ? 'bg-(--cat-solid) text-(--cat-on-solid)' : 'bg-muted text-muted-foreground')}>
                    <MapPinned className="size-7" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-semibold break-words">
                      {site.name}
                      {!site.active && <Badge variant="outline" className="ml-2 align-middle">{t('common.status.inactive')}</Badge>}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                      {[t('masterData.sites.areaCount', { count: inside.length }), `${SITE_TIME_ZONES[site.timeZone]} (${site.timeZone})`].join(' · ')}
                    </p>
                  </div>
                  <RowMenu label={site.name} active={site.active} onRename={() => setDialog({ kind: 'site', site })} onToggleActive={() => toggle(site, 'site')} />
                </div>
                {(inside.length > 0 || site.active) && (
                  <ul className="grid gap-2 px-4 pb-4 sm:grid-cols-2 xl:grid-cols-3">
                    {inside.map((area) => (
                      <li key={area.id} className={cn('flex min-h-14 items-center gap-2 py-1 pr-1 pl-3', area.active && site.active ? 'bg-(--cat-bg) text-(--cat-fg)' : 'bg-muted text-muted-foreground')}>
                        <MapPin className="size-5 shrink-0" aria-hidden />
                        <span className="min-w-0 flex-1 break-words">
                          <span className="font-medium">{area.name}</span>
                          {!area.active && <span className="block text-sm">{t('common.status.inactive')}</span>}
                        </span>
                        <RowMenu label={t('masterData.sites.areaIn', { area: area.name, site: site.name })} active={area.active} onRename={() => setDialog({ kind: 'area', site, area })} onToggleActive={() => toggle(area, 'area')} />
                      </li>
                    ))}
                    {site.active && (
                      <li>
                        <button
                          type="button"
                          onClick={() => setDialog({ kind: 'area', site })}
                          className="text-muted-foreground hover:bg-muted hover:text-foreground border-input flex min-h-14 w-full items-center gap-2 border-2 border-dashed px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Plus className="size-5 shrink-0" aria-hidden />
                          {t('masterData.sites.addArea')}
                          <span className="sr-only"> ({site.name})</span>
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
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
