import { QrCode } from 'lucide-react';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useWorkerHome, useWorkerPass } from '@/api/worker-home';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_LABELS, reasonText } from '@/lib/compliance';
import { credentialBadge, credentialChains, formatDay } from '@/lib/credentials';
import { svgDataUrl } from '@/lib/verification';
import { bannerText, nextStep } from '@/lib/worker-guidance';
import { workerLogout } from '@/lib/worker-api';
import { useState } from 'react';
import { WorkerCourseList, WorkerCoursePlayer } from './courses';
import { WorkerSopList } from './sops';

/** "Halaman saya" (release 2, ticket 02): may I work, why not, my Credentials, and my QR. For a phone. */
export function WorkerHome() {
  const home = useWorkerHome();
  const data = home.data;
  const pass = useWorkerPass(Boolean(data?.card.active));
  const [course, setCourse] = useState<string | null>(null);

  if (home.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return <ErrorBox error={home.error} />;
  if (course) return <WorkerCoursePlayer enrolmentId={course} onBack={() => setCourse(null)} />;

  const banner = bannerText(data.state);

  return (
    <div className="grid gap-4">
      <div>
        <h2 className="text-lg font-semibold">{data.person.name}</h2>
        <p className="text-muted-foreground text-sm">
          {data.person.organisation.name} · ID {data.person.workerId}
        </p>
      </div>

      <div
        className={
          data.state
            ? `rounded-lg p-4 ${COMPLIANCE_STATE_CLASSES[data.state]}`
            : 'bg-muted text-foreground rounded-lg p-4'
        }
        role="status"
      >
        <p className="text-base font-semibold">{banner.title}</p>
        <p className="text-sm opacity-90">{banner.detail}</p>
        {data.state && <p className="mt-1 text-xs opacity-80">Status: {COMPLIANCE_STATE_LABELS[data.state]}</p>}
      </div>

      {data.statuses.map((status) => (
        <section key={status.engagementId} className="rounded-md border p-3">
          <p className="text-sm font-medium">
            {status.position.name} · {status.site.name}
          </p>
          <p className="text-muted-foreground mb-2 text-xs">{status.organisation.name}</p>
          {status.reasons.length === 0 ? (
            <p className="text-muted-foreground text-sm">Tidak ada yang perlu diurus.</p>
          ) : (
            <ul className="grid gap-2">
              {status.reasons.map((reason) => (
                <li key={`${reason.credentialType.id}-${reason.kind}`} className="text-sm">
                  <span className="font-medium">{reasonText(reason)}</span>
                  <span className="text-muted-foreground block text-xs">{nextStep(reason.kind)}</span>
                  {reason.course &&
                    (reason.course.enrolmentId ? (
                      <Button size="sm" variant="secondary" className="mt-1" onClick={() => setCourse(reason.course!.enrolmentId)}>
                        Buka kursus: {reason.course.title}
                      </Button>
                    ) : (
                      <span className="text-muted-foreground block text-xs">Kursus: {reason.course.title} (minta admin menugaskan)</span>
                    ))}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section>
        <h3 className="mb-2 text-sm font-semibold">Kredensialku</h3>
        {data.credentials.length === 0 ? (
          <p className="text-muted-foreground text-sm">Belum ada kredensial tercatat.</p>
        ) : (
          <ul className="grid gap-2">
            {credentialChains(data.credentials).map((chain) => {
              const [latest] = chain;
              if (!latest) return null;
              const badge = credentialBadge(latest.status, latest.expiryDate, latest.awaiting);
              return (
                <li key={latest.id} className="flex items-start justify-between gap-2 rounded-md border p-3">
                  <div>
                    <p className="text-sm font-medium">{latest.credentialType.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {latest.number ? `No. ${latest.number} · ` : ''}
                      {latest.expiryDate ? `berlaku sampai ${formatDay(latest.expiryDate)}` : 'tanpa batas waktu'}
                    </p>
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <WorkerSopList />

      <WorkerCourseList onOpen={setCourse} />

      <section className="rounded-md border p-3">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <QrCode className="size-4" aria-hidden />
          QR untuk gerbang
        </h3>
        {!data.card.active ? (
          <p className="text-muted-foreground text-sm">Kamu belum punya kartu QR. Hubungi admin kontraktormu.</p>
        ) : pass.data ? (
          <div className="grid justify-items-center gap-2">
            <img src={svgDataUrl(pass.data.qrSvg)} alt="Kode QR untuk dipindai di gerbang" width={224} height={224} className="rounded-md border bg-white" />
            <p className="text-muted-foreground text-center text-xs">Tunjukkan ke petugas. Kode ini diperbarui otomatis, jadi tangkapan layar lama tidak berlaku.</p>
          </div>
        ) : (
          <ErrorBox error={pass.error} />
        )}
      </section>

      <Button variant="outline" onClick={() => void workerLogout()}>
        Keluar
      </Button>
    </div>
  );
}
