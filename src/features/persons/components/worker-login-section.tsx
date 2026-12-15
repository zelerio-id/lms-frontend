import { Copy, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useTenant } from '@/api/tenants';
import { useIssuePin, useUnlockWorker, useWorkerLogin, type IssuedPin } from '@/api/worker-logins';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { intlLocale } from '@/i18n';
import { Trans, useTranslation } from 'react-i18next';

const timeFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** A worker's own sign-in: the admins who keep the Person issue a PIN, reset it and unlock the login. */
export function WorkerLoginSection({ tenantId, personId, workerId }: { tenantId: string; personId: string; workerId: string }) {
  const { t } = useTranslation();
  const state = useWorkerLogin(tenantId, personId, true);
  const tenant = useTenant(tenantId);
  const issue = useIssuePin(tenantId, personId);
  const unlock = useUnlockWorker(tenantId, personId);
  const [issued, setIssued] = useState<IssuedPin | null>(null);
  const data = state.data;
  const link = tenant.data ? `${window.location.origin}/w/${tenant.data.slug}` : null;

  return (
    <section className="mb-8">
      <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
        <KeyRound className="size-5" aria-hidden />
        {t('persons.login.title')}
      </h3>
      <ErrorBox error={state.error ?? issue.error ?? unlock.error} />
      {data && (
        <div className="border-2 p-3">
          {data.exists ? (
            <div className="flex flex-wrap items-center gap-2">
              {data.locked ? <Badge variant="destructive">{t('persons.login.locked')}</Badge> : <Badge variant="outline">{t('persons.login.active')}</Badge>}
              {data.mustChangePin && <Badge variant="outline">{t('persons.login.mustChange')}</Badge>}
              <span className="text-muted-foreground text-sm">
                {data.lastLoginAt ? t('persons.login.lastLogin', { time: timeFormat.format(new Date(data.lastLoginAt)) }) : t('persons.login.neverLogin')}
              </span>
              {data.locked && data.lockedUntil && (
                <span className="text-muted-foreground text-sm">{t('persons.login.lockedUntil', { time: timeFormat.format(new Date(data.lockedUntil)) })}</span>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">{t('persons.login.noPin')}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={data.exists ? 'outline' : 'default'}
              disabled={issue.isPending}
              onClick={() => issue.mutate(undefined, { onSuccess: (result) => setIssued(result) })}
            >
              {data.exists ? t('persons.login.reset') : t('persons.login.issue')}
            </Button>
            {data.locked && (
              <Button
                size="sm"
                variant="outline"
                disabled={unlock.isPending}
                onClick={() => unlock.mutate(undefined, { onSuccess: () => toast.success(t('persons.login.unlocked')) })}
              >
                {t('persons.login.unlock')}
              </Button>
            )}
          </div>
        </div>
      )}

      <Dialog open={issued !== null} onOpenChange={(next) => !next && setIssued(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{issued?.reset ? t('persons.login.resetTitle') : t('persons.login.issuedTitle')}</DialogTitle>
            <DialogDescription>
              {t('persons.login.hint')}
              {issued?.reset && t('persons.login.oldSessionEnded')}
            </DialogDescription>
          </DialogHeader>
          {issued && (
            <div className="grid justify-items-center gap-3">
              <p className="border-2 px-6 py-3 font-mono text-3xl tracking-[0.4em]" aria-label={t('persons.login.pin')}>
                {issued.pin}
              </p>
              <p className="text-muted-foreground text-center text-sm">
                <Trans i18nKey="persons.login.workerId" values={{ workerId }} components={{ mono: <span className="font-mono" /> }} />
              </p>
              {link && <p className="text-muted-foreground text-center text-sm break-all">{t('persons.login.signInAt', { link })}</p>}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard?.writeText(issued.pin);
                  toast.success(t('persons.login.copied'));
                }}
              >
                <Copy /> {t('persons.login.copy')}
              </Button>
            </div>
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setIssued(null)}>
              {t('persons.login.done')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
