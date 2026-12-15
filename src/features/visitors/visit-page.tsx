import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAcknowledgeVisit, usePublicVisit } from '@/api/visitors';
import { formatDay } from '@/lib/credentials';
import { svgDataUrl } from '@/lib/verification';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

/** What a visitor opens from the link: the briefing, then the day's QR. Public, built for a phone. */
export function VisitPage({ token }: { token: string }) {
  const { t } = useTranslation();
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
            <h1 className="text-xl font-semibold">{t('worker.visit.welcome', { name: data.name })}</h1>
            <p className="text-muted-foreground text-sm">
              {data.company} · {data.siteName} · {formatDay(data.visitDate)} · {t('worker.visit.host', { host: data.hostName })}
            </p>
          </div>
          {!pass && (
            <>
              <section className="grid gap-3">
                <h2 className="text-base font-semibold">{data.briefing.title}</h2>
                {data.briefing.lessons.map((lesson) => (
                  <article key={lesson.title} className="border-2 p-3">
                    <h3 className="text-sm font-medium">{lesson.title}</h3>
                    <p className="text-sm whitespace-pre-wrap">{lesson.body}</p>
                  </article>
                ))}
              </section>
              <ErrorBox error={ack.error} />
              <Button disabled={ack.isPending} onClick={() => ack.mutate()}>
                {t('worker.visit.acknowledge')}
              </Button>
            </>
          )}
          {pass && (
            <section className="grid justify-items-center gap-2 text-center">
              <p className="text-sm font-medium">{t('worker.visit.showQr')}</p>
              <img src={svgDataUrl(pass.qrSvg)} alt={t('worker.visit.qrAlt')} className="size-56 bg-white p-2" />
              <p className="text-muted-foreground text-sm">{t('worker.visit.validUntil', { time: new Date(pass.expiresAt).toLocaleString(intlLocale) })}</p>
            </section>
          )}
        </>
      )}
    </main>
  );
}
