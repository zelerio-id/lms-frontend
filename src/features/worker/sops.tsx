import { ArrowLeft, CircleCheck, Clock, FileText, OctagonX } from 'lucide-react';
import { useState } from 'react';
import { useAcknowledgeSop, useSopFile, useWorkerSops, type WorkerSop } from '@/api/sops';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDay } from '@/lib/credentials';
import { Callout, Chip, ItemCard, SectionHeading } from './cards';

/** "Dokumen yang harus dibaca" on a worker's page. */
export function WorkerSopList() {
  const list = useWorkerSops();
  const [open, setOpen] = useState<WorkerSop | null>(null);
  const rows = list.data ?? [];
  if (list.isLoading) return <Skeleton className="h-16 w-full" />;
  if (list.error) return <ErrorBox error={list.error} />;
  if (open) return <SopReader sop={rows.find((r) => r.id === open.id) ?? open} onBack={() => setOpen(null)} />;
  if (rows.length === 0) {
    return (
      <section className="grid gap-3">
        <SectionHeading icon={FileText}>Dokumen yang harus dibaca</SectionHeading>
        <p className="text-muted-foreground text-base">Tidak ada SOP yang perlu kamu baca.</p>
      </section>
    );
  }
  return (
    <section className="grid gap-3">
      <SectionHeading icon={FileText}>Dokumen yang harus dibaca</SectionHeading>
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.id}>
            <ItemCard
              icon={row.acknowledgedAt ? CircleCheck : FileText}
              tone={row.acknowledgedAt ? 'ok' : row.overdue ? 'bad' : 'warn'}
              title={row.title}
              onClick={() => setOpen(row)}
            >
              <Chip>v{row.version}</Chip>
              {row.acknowledgedAt ? (
                <Chip icon={CircleCheck} tone="ok">
                  Diakui {new Date(row.acknowledgedAt).toLocaleDateString('id-ID')}
                </Chip>
              ) : row.overdue ? (
                <Chip icon={OctagonX} tone="bad">
                  Terlambat, batas {formatDay(row.dueDate)}
                </Chip>
              ) : (
                <Chip icon={Clock} tone="warn">
                  Batas {formatDay(row.dueDate)}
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
  const file = useSopFile();
  const ack = useAcknowledgeSop();
  const [read, setRead] = useState(false);
  return (
    <div className="grid gap-6">
      <Button variant="ghost" size="lg" className="h-12 justify-self-start text-base" onClick={onBack}>
        <ArrowLeft className="size-4" aria-hidden /> Kembali
      </Button>
      <ItemCard icon={FileText} tone={sop.acknowledgedAt ? 'ok' : sop.overdue ? 'bad' : 'warn'} title={sop.title}>
        <Chip>Versi {sop.version}</Chip>
        <Chip icon={Clock} tone={sop.overdue ? 'bad' : 'neutral'}>
          Batas {formatDay(sop.dueDate)}
        </Chip>
      </ItemCard>
      <Button size="lg" variant="secondary" className="h-12 text-base" disabled={file.isPending} onClick={() => file.mutate(sop.id, { onSuccess: (link) => window.open(link.url, '_blank', 'noopener') })}>
        <FileText className="size-5" aria-hidden /> Buka dokumen
      </Button>
      <ErrorBox error={file.error ?? ack.error} />
      {sop.acknowledgedAt ? (
        <Callout icon={CircleCheck} tone="ok" title="Sudah kamu akui">
          <p>Pada {new Date(sop.acknowledgedAt).toLocaleDateString('id-ID')}.</p>
        </Callout>
      ) : (
        <div className="bg-card grid gap-3 rounded-xl border p-4 shadow-xs">
          <label className={`flex min-h-12 items-start gap-3 rounded-lg border-2 p-3 text-base ${read ? 'border-primary bg-primary/10' : 'border-border'}`}>
            <input type="checkbox" className="mt-0.5 size-6 shrink-0" checked={read} onChange={(e) => setRead(e.target.checked)} />
            Saya sudah membaca dokumen ini sampai selesai dan memahaminya.
          </label>
          <Button size="lg" className="h-12 text-base" disabled={!read || ack.isPending} onClick={() => ack.mutate(sop.id)}>
            Saya mengakui
          </Button>
        </div>
      )}
    </div>
  );
}
