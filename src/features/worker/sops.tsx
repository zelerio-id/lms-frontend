import { ArrowLeft, CircleCheck, Clock, ClipboardCheck, OctagonX } from 'lucide-react';
import { useState } from 'react';
import { useAcknowledgeSop, useSopFile, useWorkerSops, type WorkerSop } from '@/api/sops';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDay } from '@/lib/credentials';
import { Callout, Chip, ItemCard, SectionHeading } from './cards';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

/** "Dokumen yang harus dibaca" on a worker's page. */
export function WorkerSopList() {
  const { t } = useTranslation();
  const list = useWorkerSops();
  const [open, setOpen] = useState<WorkerSop | null>(null);
  const rows = list.data ?? [];
  if (list.isLoading) return <Skeleton className="h-16 w-full" />;
  if (list.error) return <ErrorBox error={list.error} />;
  if (open) return <SopReader sop={rows.find((r) => r.id === open.id) ?? open} onBack={() => setOpen(null)} />;
  if (rows.length === 0) {
    return (
      <section className="grid gap-3">
        <SectionHeading icon={ClipboardCheck}>{t('worker.sops.title')}</SectionHeading>
        <p className="text-muted-foreground text-lg">{t('worker.sops.none')}</p>
      </section>
    );
  }
  return (
    <section className="grid gap-3">
      <SectionHeading icon={ClipboardCheck}>{t('worker.sops.title')}</SectionHeading>
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.id}>
            <ItemCard
              icon={row.acknowledgedAt ? CircleCheck : ClipboardCheck}
              tone={row.acknowledgedAt ? 'ok' : row.overdue ? 'bad' : 'warn'}
              title={row.title}
              onClick={() => setOpen(row)}
            >
              <Chip>v{row.version}</Chip>
              {row.acknowledgedAt ? (
                <Chip icon={CircleCheck} tone="ok">
                  {t('worker.sops.acknowledged', { date: new Date(row.acknowledgedAt).toLocaleDateString(intlLocale) })}
                </Chip>
              ) : row.overdue ? (
                <Chip icon={OctagonX} tone="bad">
                  {t('worker.sops.overdue', { date: formatDay(row.dueDate) })}
                </Chip>
              ) : (
                <Chip icon={Clock} tone="warn">
                  {t('worker.sops.due', { date: formatDay(row.dueDate) })}
                </Chip>
              )}
            </ItemCard>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SopReader({ sop, onBack }: { sop: WorkerSop; onBack: () => void }) {
  const { t } = useTranslation();
  const file = useSopFile();
  const ack = useAcknowledgeSop();
  const [read, setRead] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <div className="grid gap-6">
      <Button variant="ghost" size="lg" className="h-14 justify-self-start text-lg" onClick={onBack}>
        <ArrowLeft className="size-4" aria-hidden /> {t('worker.courses.back')}
      </Button>
      <ItemCard icon={ClipboardCheck} tone={sop.acknowledgedAt ? 'ok' : sop.overdue ? 'bad' : 'warn'} title={sop.title}>
        <Chip>{t('worker.sops.version', { version: sop.version })}</Chip>
        <Chip icon={Clock} tone={sop.overdue ? 'bad' : 'neutral'}>
          {t('worker.sops.due', { date: formatDay(sop.dueDate) })}
        </Chip>
      </ItemCard>
      <Button size="lg" variant="secondary" className="h-14 text-lg" disabled={file.isPending} onClick={() => file.mutate(sop.id, { onSuccess: (link) => { setOpened(true); window.open(link.url, '_blank', 'noopener'); } })}>
        <ClipboardCheck className="size-5" aria-hidden /> {t('worker.sops.openDocument')}
      </Button>
      <ErrorBox error={file.error ?? ack.error} />
      {sop.acknowledgedAt ? (
        <Callout icon={CircleCheck} tone="ok" title={t('worker.sops.alreadyAcknowledged')}>
          <p>{t('worker.sops.onDate', { date: new Date(sop.acknowledgedAt).toLocaleDateString(intlLocale) })}</p>
        </Callout>
      ) : (
        <div className="bg-card grid gap-3 border px-3 py-3">
          {!opened && <p className="text-muted-foreground text-lg">{t('worker.sops.openFirst')}</p>}
          <label className={`flex min-h-14 items-start gap-3 border px-2 py-3 text-lg ${read ? 'border-primary bg-primary/10' : 'border-border'}`}>
            <input type="checkbox" className="mt-0.5 size-6 shrink-0" checked={read} disabled={!opened} onChange={(e) => setRead(e.target.checked)} />
            {t('worker.sops.readConfirm')}
          </label>
          <Button size="lg" className="h-14 text-lg" disabled={!read || ack.isPending} onClick={() => ack.mutate(sop.id)}>
            {t('worker.sops.acknowledge')}
          </Button>
        </div>
      )}
    </div>
  );
}
