import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAcknowledgeVisit, usePublicVisit } from '@/api/visitors';
import { formatDay } from '@/lib/credentials';
import { svgDataUrl } from '@/lib/verification';

/** What a visitor opens from the link: the briefing, then the day's QR. Public, built for a phone. */
export function VisitPage({ token }: { token: string }) {
  const visit = usePublicVisit(token);
  const ack = useAcknowledgeVisit(token);
  const data = visit.data;
  const pass = ack.data;

  return (
    <main className="mx-auto grid min-h-svh max-w-md content-start gap-4 p-6">
      {visit.isLoading && <Skeleton className="h-48 w-full" />}
      {!data && !visit.isLoading && <ErrorBox error={visit.error} />}
      {data && (
        <>
          <div>
            <h1 className="text-lg font-semibold">Selamat datang, {data.name}</h1>
            <p className="text-muted-foreground text-sm">
              {data.company} · {data.siteName} · {formatDay(data.visitDate)} · tamu {data.hostName}
            </p>
          </div>
          {!pass && (
            <>
              <section className="grid gap-3">
                <h2 className="text-base font-semibold">{data.briefing.title}</h2>
                {data.briefing.lessons.map((lesson) => (
                  <article key={lesson.title} className="rounded-md border p-3">
                    <h3 className="text-sm font-medium">{lesson.title}</h3>
                    <p className="text-sm whitespace-pre-wrap">{lesson.body}</p>
                  </article>
                ))}
              </section>
              <ErrorBox error={ack.error} />
              <Button disabled={ack.isPending} onClick={() => ack.mutate()}>
                Saya sudah membaca dan memahami
              </Button>
            </>
          )}
          {pass && (
            <section className="grid justify-items-center gap-2 text-center">
              <p className="text-sm font-medium">Tunjukkan QR ini di gerbang.</p>
              <img src={svgDataUrl(pass.qrSvg)} alt="QR tamu" className="size-56 rounded-md bg-white p-2" />
              <p className="text-muted-foreground text-xs">Berlaku sampai {new Date(pass.expiresAt).toLocaleString('id-ID')}</p>
            </section>
          )}
        </>
      )}
    </main>
  );
}
