import { Link } from '@tanstack/react-router';
import { useVerificationDetails, usePublicVerification } from '@/api/cards';
import { ApiError } from '@/lib/api';
import { COMPLIANCE_STATE_LABELS, reasonText } from '@/lib/compliance';
import { formatDay } from '@/lib/credentials';
import { initialsOf } from '@/lib/initials';
import { useSession } from '@/lib/use-session';
import { VERIFICATION_CLASSES, VERIFICATION_LABELS, verifyPath } from '@/lib/verification';
import { StatusBadge } from '@/features/compliance/components/status-badge';
import { intlLocale } from '@/i18n';
import { Trans, useTranslation } from 'react-i18next';

/**
 * The page a card's QR opens. Without signing in it shows a name, company,
 * photo and a colour, nothing more; a signed-in verifier or admin also sees
 * the Credentials, dates, Dispensations and reasons. Kept light for weak
 * mobile connections: no layout, no charts, one small request.
 */
export function Verification({ token }: { token: string }) {
  const { t } = useTranslation();
  const signedIn = useSession() !== null;
  const scan = usePublicVerification(token);
  const details = useVerificationDetails(token, signedIn && scan.isSuccess && !scan.data.visitor);
  const view = details.data ?? scan.data;

  if (scan.isPending) {
    return (
      <main className="mx-auto grid min-h-svh max-w-md place-items-center p-6">
        <p className="text-muted-foreground" role="status">
          {t('worker.verify.checking')}
        </p>
      </main>
    );
  }
  if (scan.isError || !view) {
    const offline = scan.error instanceof ApiError && scan.error.status === 0;
    return (
      <main className="mx-auto grid min-h-svh max-w-md place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-bold">{offline ? t('worker.verify.offline') : t('worker.verify.invalid')}</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            {offline ? t('worker.verify.offlineHint') : t('worker.verify.invalidHint')}
          </p>
        </div>
      </main>
    );
  }

  const label = view.visitor ? { title: t('worker.verify.visitor.title'), hint: t('worker.verify.visitor.hint') } : VERIFICATION_LABELS[view.colour];
  return (
    <main className="mx-auto min-h-svh max-w-md pb-10">
      <section aria-live="polite" className={`${VERIFICATION_CLASSES[view.colour]} px-6 py-8 text-center`}>
        <p className="text-sm font-medium opacity-90">{view.visitor ? t('worker.verify.visitor.label') : t('worker.verify.complianceStatus')}</p>
        <h1 className="mt-1 text-3xl font-bold">{label.title}</h1>
        <p className="mt-2 text-sm">{label.hint}</p>
      </section>
      <section className="flex items-center gap-4 p-6">
        {view.photoUrl ? (
          <img src={view.photoUrl} alt={t('worker.verify.photoOf', { name: view.name })} width={96} height={128} className="h-32 w-24 rounded-md border object-cover" />
        ) : (
          <div className="bg-muted text-muted-foreground grid h-32 w-24 place-items-center rounded-md border">
            <span className="grid justify-items-center gap-1">
              <span className="text-foreground text-3xl font-semibold" aria-hidden>
                {initialsOf(view.name)}
              </span>
              <span className="text-xs">{t('worker.verify.noPhoto')}</span>
            </span>
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-xl font-semibold break-words">{view.name}</h2>
          <p className="text-muted-foreground break-words">{view.company}</p>
          {details.data && <p className="text-muted-foreground font-mono text-xs">{details.data.workerId}</p>}
        </div>
      </section>

      {!signedIn && !view.visitor && (
        <p className="text-muted-foreground px-6 text-center text-sm">
          <Trans
            i18nKey="worker.verify.verifier"
            components={{ link: <Link to="/sign-in" search={{ redirect: verifyPath(token) }} className="text-foreground underline" /> }}
          />
        </p>
      )}
      {signedIn && details.isError && (
        <p className="text-muted-foreground px-6 text-center text-sm">{t('worker.verify.noAccess')}</p>
      )}

      {details.data && (
        <div className="grid gap-6 px-6">
          <section>
            <h3 className="mb-2 font-semibold">{t('worker.verify.placements')}</h3>
            <ul className="grid gap-3">
              {details.data.engagements.length === 0 && <li className="text-muted-foreground text-sm">{t('worker.verify.noPlacements')}</li>}
              {details.data.engagements.map((row) => (
                <li key={`${row.site.id}-${row.position.id}-${row.organisation.id}`} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge state={row.state} />
                    <span className="text-sm font-medium">
                      {row.position.name} · {row.site.name}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-xs">{row.organisation.name}</p>
                  {row.reasons.length > 0 && (
                    <ul className="text-muted-foreground mt-2 list-disc pl-5 text-sm">
                      {row.reasons.map((reason) => (
                        <li key={`${reason.credentialType.id}-${reason.kind}`}>{reasonText(reason)}</li>
                      ))}
                    </ul>
                  )}
                  <span className="sr-only">{COMPLIANCE_STATE_LABELS[row.state]}</span>
                </li>
              ))}
            </ul>
          </section>
          {details.data.dispensations.length > 0 && (
            <section>
              <h3 className="mb-2 font-semibold">{t('worker.verify.dispensations')}</h3>
              <ul className="grid gap-2 text-sm">
                {details.data.dispensations.map((row) => (
                  <li key={row.id} className="rounded-md border border-amber-400 p-3">
                    <div className="font-medium">
                      {row.credentialType.name} · {row.site.name}
                    </div>
                    <div className="text-muted-foreground">
                      {formatDay(row.startDate)} – {formatDay(row.endDate)}
                    </div>
                    <div>{row.reason}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h3 className="mb-2 font-semibold">{t('worker.verify.credentials')}</h3>
            {details.data.credentials.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t('worker.verify.noCredentials')}</p>
            ) : (
              <ul className="grid gap-2 text-sm">
                {details.data.credentials.map((row) => (
                  <li key={row.id} className="flex flex-wrap justify-between gap-x-3 rounded-md border p-3">
                    <span className="font-medium">{row.credentialType.name}</span>
                    <span className="text-muted-foreground">{row.expiryDate ? t('worker.verify.until', { date: formatDay(row.expiryDate) }) : t('credentials.duration.never')}</span>
                    {row.status !== 'ACTIVE' && <span className="text-muted-foreground w-full text-xs">{row.status === 'PENDING' ? t('credentials.statuses.PENDING') : t('credentials.statuses.SUSPENDED')}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      <p className="text-muted-foreground mt-8 px-6 text-center text-xs">
        {t('worker.verify.checkedAt', { time: new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(view.checkedAt)) })}
      </p>
    </main>
  );
}
