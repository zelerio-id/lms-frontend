import { isPlatformAdmin } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Award, ChevronRight, ClipboardCheck, DoorOpen, HeartPulse, IdCard, ListPlus, Plus, Presentation, Search, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useCredentialTypes, type CredentialTypeItem, type ValidityPolicy } from '@/api/credential-types';
import { SectionTitle } from '@/components/data-parts';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { categoryLabel } from '@/lib/credential-types';
import { matchesSearch } from '@/lib/search';
import { FlagBadges } from './components/flag-badges';
import { TemplatesDialog } from './components/templates-dialog';
import { TypeDialog } from './components/type-dialog';
import { groupTypes, type GroupKey } from './groups';
import { useTranslation } from 'react-i18next';

const GROUP_ICONS: Record<GroupKey, LucideIcon> = {
  induction: DoorOpen,
  training: Presentation,
  voc: ClipboardCheck,
  permits: IdCard,
  external: Award,
  medical: HeartPulse,
};

/** A Tenant's Credential types by category, with the Validity policy in force today. */
export function CredentialTypes({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const user = useSession()?.user;
  const types = useCredentialTypes(tenantId);
  const [creating, setCreating] = useState(false);
  const [templates, setTemplates] = useState(false);
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<GroupKey | null>(null);
  const rows = types.data ?? [];
  const found = rows.filter((type) => matchesSearch(query, [type.name, type.issuer, categoryLabel(type.category)]));
  const groups = groupTypes(found);
  // Chips come from all types, so the chosen one stays in place while the search leaves it empty.
  const chips = groupTypes(rows).map(({ key }) => ({ key, count: groups.find((g) => g.key === key)?.types.length ?? 0 }));
  const shown = chosen ? groups.filter((g) => g.key === chosen) : groups;
  const chipClass = (on: boolean) =>
    `min-h-11 border-2 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring ${on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`;

  return (
    <>
      <Header fixed>
        <h1 className="text-xl font-semibold">{t('nav.pages.credentialTypes')}</h1>
      </Header>
      <Main>
        {isPlatformAdmin(user) && (
          <Link
            to="/tenants/$tenantId"
            params={{ tenantId }}
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t('credentials.queue.backOverview')}
          </Link>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <p className="text-muted-foreground">{t('credentialTypes.list.description')}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setTemplates(true)}>
              <ListPlus />
              {t('credentialTypes.list.fromTemplate')}
            </Button>
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus />
              {t('credentialTypes.list.add')}
            </Button>
          </div>
        </div>
        <ErrorBox error={types.error} />
        {types.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          !types.error && <p className="text-muted-foreground border-2 p-4">{t('credentialTypes.list.none')}</p>
        ) : (
          <>
            <div className="relative">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" aria-hidden />
              <Input type="search" className="bg-card pl-10" aria-label={t('credentialTypes.list.search')} placeholder={t('credentialTypes.list.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" aria-pressed={chosen === null} className={chipClass(chosen === null)} onClick={() => setChosen(null)}>
                {t('common.actions.all')} <span className="ml-1 tabular-nums">{found.length}</span>
              </button>
              {chips.map(({ key, count }) => (
                <button
                  key={key}
                  type="button"
                  data-category={key}
                  aria-pressed={chosen === key}
                  className={`min-h-11 border-2 border-b-4 border-b-(--cat-solid) px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring ${chosen === key ? 'border-(--cat-solid) bg-(--cat-solid) text-(--cat-on-solid)' : 'bg-card hover:bg-(--cat-bg)'}`}
                  onClick={() => setChosen(key)}
                >
                  {t(`credentialTypes.list.groups.${key}`)} <span className="ml-1 tabular-nums">{count}</span>
                </button>
              ))}
            </div>
            {shown.length === 0 && (
              <p className="text-muted-foreground mt-6 border-2 p-4" role="status">{t('common.search.none')}</p>
            )}
            {shown.map((group) => {
              const Icon = GROUP_ICONS[group.key];
              return (
                <section key={group.key} data-category={group.key} className="mt-8 [&>h3]:border-(--cat-solid)">
                  <SectionTitle
                    title={
                      <>
                        <span className="flex size-10 shrink-0 items-center justify-center bg-(--cat-solid) text-(--cat-on-solid)">
                          <Icon className="size-6" aria-hidden />
                        </span>
                        {t(`credentialTypes.list.groups.${group.key}`)}
                      </>
                    }
                    count={group.types.length}
                  />
                  <ul className="divide-y">
                    {group.types.map((type) => (
                      <li key={type.id}>
                        <TypeRow tenantId={tenantId} type={type} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}
      </Main>
      <TypeDialog tenantId={tenantId} open={creating} onClose={() => setCreating(false)} />
      <TemplatesDialog tenantId={tenantId} open={templates} onClose={() => setTemplates(false)} />
    </>
  );
}

function TypeRow({ tenantId, type }: { tenantId: string; type: CredentialTypeItem }) {
  const { t } = useTranslation();
  const details = [type.issuer, type.currentPolicy && t('credentialTypes.list.versionShort', { version: type.currentPolicy.version })].filter(Boolean);
  return (
    <Link
      to="/tenants/$tenantId/credential-types/$typeId"
      params={{ tenantId, typeId: type.id }}
      className="hover:bg-muted/60 flex items-center gap-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <Validity policy={type.currentPolicy} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center">
        <div className="min-w-0 flex-1 break-words">
          <span className="font-medium">{type.name}</span>
          {!type.active && <Badge variant="outline" className="ml-2">{t('credentialTypes.list.inactive')}</Badge>}
          {details.length > 0 && <span className="text-muted-foreground block text-sm">{details.join(' · ')}</span>}
          {!type.currentPolicy && <span className="text-destructive block text-sm">{t('credentialTypes.list.noPolicy')}</span>}
        </div>
        <FlagBadges {...type} />
      </div>
      <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden />
    </Link>
  );
}

/** How long the Credential lasts, as a number to scan down the list. */
function Validity({ policy }: { policy: ValidityPolicy | null }) {
  const { t } = useTranslation();
  const months = policy?.durationMonths;
  const years = months && months % 12 === 0 ? months / 12 : null;
  const [figure, unit] = !policy
    ? ['!', null]
    : !months
      ? ['∞', t('credentialTypes.list.units.none')]
      : years
        ? [years, t('credentialTypes.list.units.year', { count: years })]
        : [months, t('credentialTypes.list.units.month', { count: months })];
  return (
    <span className={`flex min-h-14 w-[4.5rem] shrink-0 flex-col items-center justify-center py-1.5 text-center ${policy ? 'border-l-4 border-(--cat-solid) bg-(--cat-bg) text-(--cat-fg)' : 'bg-destructive/10 text-destructive'}`}>
      <span className="text-2xl leading-none font-semibold tabular-nums">{figure}</span>
      {unit && <span className="mt-1 text-sm leading-tight">{unit}</span>}
    </span>
  );
}
