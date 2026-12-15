import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useMasterData } from '@/api/master-data';
import { useCancelVisit, useCreateVisit, useVisitLink, useVisits } from '@/api/visitors';
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';
import { useTranslation } from 'react-i18next';


/** Visitors: register a visit, send the link, see who read the briefing. Details are deleted after the retention period. */
export function Visitors({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const visits = useVisits(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const create = useCreateVisit(tenantId);
  const relink = useVisitLink(tenantId);
  const cancel = useCancelVisit(tenantId);
  const [form, setForm] = useState({ siteId: '', name: '', company: '', hostName: '', visitDate: '' });
  const [link, setLink] = useState<string | null>(null);
  const activeSites = (sites.data ?? []).filter((s) => s.active);

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    toast.success(t('visitors.linkCopied'));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate(
      { ...form, siteId: form.siteId || activeSites[0]?.id || '', visitDate: form.visitDate || undefined },
      {
        onSuccess: (created) => {
          setLink(created.link);
          setForm({ ...form, name: '', company: '', hostName: '' });
        },
      },
    );
  };

  return (
    <>
      <Header>
        <h1 className="text-xl font-semibold">{t('nav.pages.visitors')}</h1>
      </Header>
      <Main>
        <p className="text-muted-foreground mb-4 max-w-2xl text-sm">
          {t('visitors.description')}
        </p>
        <form onSubmit={submit} className="mb-4 grid max-w-2xl gap-3 border-2 p-4 sm:grid-cols-2">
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
          <div className="flex items-end">
            <Button type="submit" disabled={create.isPending}>
              {t('visitors.register')}
            </Button>
          </div>
        </form>
        <ErrorBox error={create.error ?? visits.error ?? relink.error ?? cancel.error} />
        {link && (
          <div className="bg-muted mb-4 flex flex-wrap items-center gap-2 p-3 text-sm" role="status">
            <span>{t('visitors.sendLink')}</span>
            <code className="break-all">{link}</code>
            <Button size="sm" variant="secondary" onClick={() => void copy(link)}>
              {t('common.actions.copy')}
            </Button>
          </div>
        )}
        <div className="overflow-x-auto border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('visitors.columns.guest')}</TableHead>
                <TableHead>{t('visitors.columns.host')}</TableHead>
                <TableHead>{t('common.fields.site')}</TableHead>
                <TableHead>{t('visitors.columns.date')}</TableHead>
                <TableHead>{t('common.fields.status')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visits.isLoading ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ) : (visits.data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground text-center">
                    {t('visitors.none')}
                  </TableCell>
                </TableRow>
              ) : (
                (visits.data ?? []).map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      {v.name}
                      <span className="text-muted-foreground block text-sm">{v.company}</span>
                    </TableCell>
                    <TableCell>{v.hostName}</TableCell>
                    <TableCell>{v.site.name}</TableCell>
                    <TableCell>{formatDay(v.visitDate)}</TableCell>
                    <TableCell>{v.cancelledAt ? <Badge variant="outline">{t('visitors.status.cancelled')}</Badge> : v.briefedAt ? <Badge>{t('visitors.status.briefed')}</Badge> : <Badge variant="secondary">{t('visitors.status.notBriefed')}</Badge>}</TableCell>
                    <TableCell className="text-right">
                      {!v.cancelledAt && (
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              relink.mutate(v.id, { onSuccess: (r) => setLink(r.link) })
                            }
                          >
                            {t('visitors.newLink')}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => cancel.mutate(v.id)}>
                            {t('visitors.cancel')}
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Main>
    </>
  );
}
