import { ArrowLeft, FileText } from 'lucide-react';
import { useState } from 'react';
import { useAcknowledgeSop, useSopFile, useWorkerSops, type WorkerSop } from '@/api/sops';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDay } from '@/lib/credentials';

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
      <section>
        <h3 className="mb-2 text-base font-semibold">Dokumen yang harus dibaca</h3>
        <p className="text-muted-foreground text-base">Tidak ada SOP yang perlu kamu baca.</p>
      </section>
    );
  }
  return (
    <section>
      <h3 className="mb-2 text-base font-semibold">Dokumen yang harus dibaca</h3>
      <ul className="grid gap-2">
        {rows.map((row) => (
          <li key={row.id}>
            <button type="button" className="hover:bg-muted w-full rounded-md border p-3 text-left" onClick={() => setOpen(row)}>
              <p className="text-base font-medium">
                {row.title} <span className="text-muted-foreground text-base">v{row.version}</span>
              </p>
              <p className="text-muted-foreground text-base">
                {row.acknowledgedAt ? `Sudah diakui ${new Date(row.acknowledgedAt).toLocaleDateString('id-ID')}` : `Batas ${formatDay(row.dueDate)}`}
                {row.overdue && <Badge variant="destructive" className="ml-2">Terlambat</Badge>}
              </p>
            </button>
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
    <div className="grid gap-4">
      <Button variant="ghost" size="lg" className="h-12 justify-self-start text-base" onClick={onBack}>
        <ArrowLeft className="size-4" aria-hidden /> Kembali
      </Button>
      <div>
        <h2 className="text-lg font-semibold">{sop.title}</h2>
        <p className="text-muted-foreground text-base">Versi {sop.version} · batas {formatDay(sop.dueDate)}</p>
      </div>
      <Button variant="secondary" disabled={file.isPending} onClick={() => file.mutate(sop.id, { onSuccess: (link) => window.open(link.url, '_blank', 'noopener') })}>
        <FileText className="size-4" aria-hidden /> Buka dokumen
      </Button>
      <ErrorBox error={file.error ?? ack.error} />
      {sop.acknowledgedAt ? (
        <p className="rounded-md bg-emerald-600 p-3 text-base font-medium text-white" role="status">
          Sudah kamu akui pada {new Date(sop.acknowledgedAt).toLocaleDateString('id-ID')}.
        </p>
      ) : (
        <>
          <label className="flex min-h-12 items-start gap-3 text-base">
            <input type="checkbox" className="mt-0.5 size-6 shrink-0" checked={read} onChange={(e) => setRead(e.target.checked)} />
            Saya sudah membaca dokumen ini sampai selesai dan memahaminya.
          </label>
          <Button size="lg" className="h-12 text-base" disabled={!read || ack.isPending} onClick={() => ack.mutate(sop.id)}>
            Saya mengakui
          </Button>
        </>
      )}
    </div>
  );
}
