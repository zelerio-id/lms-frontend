import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useMasterData } from '@/api/master-data';
import { useCancelVisit, useCreateVisit, useVisitLink, useVisits, type Visit } from '@/api/visitors';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { ListDetail, PANEL_CLASS, StatusLine } from '@/components/list-detail';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { byAttention } from './by-attention';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDay, todayInJakarta } from '@/lib/credentials';
import { useTranslation } from 'react-i18next';


/** Visitors: register a visit, send the link, see who read the briefing. Details are deleted after the retention period. */
export function Visitors({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const visits = useVisits(tenantId);
  const [chosen, setChosen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Links are shown once, by the answer that made them; kept per visit.
  const [links, setLinks] = useState<Record<string, string>>({});
  const today = todayInJakarta();
  const rows = byAttention(visits.data ?? [], today);
  const keep = (id: string, link: string) => setLinks((current) => ({ ...current, [id]: link }));

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.visitors')}</h1>
      </Header>
      <Main>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <p className="text-muted-foreground max-w-2xl text-sm">{t('visitors.description')}</p>
          <Button onClick={() => setCreating(true)}>{t('visitors.register')}</Button>
        </div>
        <ErrorBox error={visits.error} />
        {visits.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          !visits.error && <p className="text-muted-foreground border-2 p-4">{t('visitors.none')}</p>
        ) : (
          <ListDetail
            label={t('nav.pages.visitors')}
            chosen={chosen}
            onChoose={setChosen}
            items={rows.map((v) => ({
              id: v.id,
              title: v.name,
              keywords: [v.company, v.hostName, v.site.name, formatDay(v.visitDate)],
              badge: v.cancelledAt ? t('visitors.status.cancelled') : undefined,
              status: (
                <>
                  <StatusLine tone="quiet">{[v.company, formatDay(v.visitDate)].join(' · ')}</StatusLine>
                  {!v.cancelledAt &&
                    (v.briefedAt ? (
                      <StatusLine tone="done">{t('visitors.status.briefed')}</StatusLine>
                    ) : (
                      <StatusLine tone={v.visitDate.slice(0, 10) >= today ? 'alert' : 'quiet'}>{t('visitors.status.notBriefed')}</StatusLine>
                    ))}
                </>
              ),
            }))}
          >
            {(id) => <VisitPanel key={id} tenantId={tenantId} visit={rows.find((v) => v.id === id)!} link={links[id]} onLink={(link) => keep(id, link)} />}
          </ListDetail>
        )}
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t('visitors.register')}</DialogTitle>
            </DialogHeader>
            <NewVisit
              tenantId={tenantId}
              onCreated={(id, link) => {
                keep(id, link);
                setChosen(id);
                setCreating(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </Main>
    </>
  );
}

function VisitPanel({ tenantId, visit, link, onLink }: { tenantId: string; visit: Visit; link: string | undefined; onLink: (link: string) => void }) {
  const { t } = useTranslation();
  const relink = useVisitLink(tenantId);
  const cancel = useCancelVisit(tenantId);
  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    toast.success(t('visitors.linkCopied'));
  };
  const facts = [
    [t('visitors.fields.company'), visit.company],
    [t('visitors.fields.host'), visit.hostName],
    [t('common.fields.site'), visit.site.name],
    [t('visitors.columns.date'), formatDay(visit.visitDate)],
  ];
  return (
    <section aria-label={visit.name} className={PANEL_CLASS}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-xl font-semibold">{visit.name}</h2>
        {visit.cancelledAt ? <Badge variant="outline">{t('visitors.status.cancelled')}</Badge> : visit.briefedAt ? <Badge variant="outline">{t('visitors.status.briefed')}</Badge> : <Badge variant="secondary">{t('visitors.status.notBriefed')}</Badge>}
      </div>
      <dl className="mt-3 divide-y">
        {facts.map(([term, value]) => (
          <div key={term} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ErrorBox error={relink.error ?? cancel.error} />
      {link && !visit.cancelledAt && (
        <div className="bg-muted mt-4 grid justify-items-start gap-2 p-3" role="status">
          <span>{t('visitors.sendLink')}</span>
          <code className="text-sm break-all">{link}</code>
          <Button variant="outline" onClick={() => void copy(link)}>
            {t('common.actions.copy')}
          </Button>
        </div>
      )}
      {!visit.cancelledAt && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={relink.isPending} onClick={() => relink.mutate(visit.id, { onSuccess: (r) => onLink(r.link) })}>
            {t('visitors.newLink')}
          </Button>
          <Button variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate(visit.id)}>
            {t('visitors.cancel')}
          </Button>
        </div>
      )}
    </section>
  );
}

function NewVisit({ tenantId, onCreated }: { tenantId: string; onCreated: (id: string, link: string) => void }) {
  const { t } = useTranslation();
  const sites = useMasterData(tenantId, 'sites');
  const create = useCreateVisit(tenantId);
  const [form, setForm] = useState({ siteId: '', name: '', company: '', hostName: '', visitDate: '' });
  const activeSites = (sites.data ?? []).filter((s) => s.active);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate(
      { ...form, siteId: form.siteId || activeSites[0]?.id || '', visitDate: form.visitDate || undefined },
      { onSuccess: (created) => onCreated(created.id, created.link) },
    );
  };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <div className="grid gap-1">
        <Label htmlFor="visit-name">{t('visitors.fields.name')}</Label>
        <Input id="visit-name" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="visit-company">{t('visitors.fields.company')}</Label>
        <Input id="visit-company" required minLength={2} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="visit-host">{t('visitors.fields.host')}</Label>
        <Input id="visit-host" required minLength={2} value={form.hostName} onChange={(e) => setForm({ ...form, hostName: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="visit-site">{t('common.fields.site')}</Label>
        <ChoiceSelect id="visit-site" value={form.siteId || activeSites[0]?.id || ''} onChange={(siteId) => setForm({ ...form, siteId })} options={activeSites.map((s) => ({ value: s.id, label: s.name }))} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="visit-date">{t('visitors.fields.date')}</Label>
        <Input id="visit-date" type="date" value={form.visitDate} onChange={(e) => setForm({ ...form, visitDate: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <ErrorBox error={create.error} />
        <Button type="submit" disabled={create.isPending}>
          {t('visitors.register')}
        </Button>
      </div>
    </form>
  );
}
