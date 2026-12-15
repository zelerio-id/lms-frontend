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

const timeFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** A worker's own sign-in: the admins who keep the Person issue a PIN, reset it and unlock the login. */
export function WorkerLoginSection({ tenantId, personId, workerId }: { tenantId: string; personId: string; workerId: string }) {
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
        Login pekerja
      </h3>
      <ErrorBox error={state.error ?? issue.error ?? unlock.error} />
      {data && (
        <div className="border-2 p-3">
          {data.exists ? (
            <div className="flex flex-wrap items-center gap-2">
              {data.locked ? <Badge variant="destructive">Terkunci</Badge> : <Badge variant="outline">Aktif</Badge>}
              {data.mustChangePin && <Badge variant="outline">Belum ganti PIN</Badge>}
              <span className="text-muted-foreground text-sm">
                {data.lastLoginAt ? `Terakhir masuk ${timeFormat.format(new Date(data.lastLoginAt))}` : 'Belum pernah masuk'}
              </span>
              {data.locked && data.lockedUntil && (
                <span className="text-muted-foreground text-sm">Terkunci sampai {timeFormat.format(new Date(data.lockedUntil))}</span>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">Pekerja ini belum punya PIN untuk masuk.</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={data.exists ? 'outline' : 'default'}
              disabled={issue.isPending}
              onClick={() => issue.mutate(undefined, { onSuccess: (result) => setIssued(result) })}
            >
              {data.exists ? 'Atur ulang PIN' : 'Terbitkan PIN'}
            </Button>
            {data.locked && (
              <Button
                size="sm"
                variant="outline"
                disabled={unlock.isPending}
                onClick={() => unlock.mutate(undefined, { onSuccess: () => toast.success('Kunci dibuka.') })}
              >
                Buka kunci
              </Button>
            )}
          </div>
        </div>
      )}

      <Dialog open={issued !== null} onOpenChange={(next) => !next && setIssued(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{issued?.reset ? 'PIN diatur ulang' : 'PIN diterbitkan'}</DialogTitle>
            <DialogDescription>
              PIN hanya ditampilkan sekarang. Sampaikan langsung kepada pekerja; mereka akan memilih PIN sendiri saat masuk pertama kali.
              {issued?.reset && ' Sesi lama pekerja ini sudah diakhiri.'}
            </DialogDescription>
          </DialogHeader>
          {issued && (
            <div className="grid justify-items-center gap-3">
              <p className="border-2 px-6 py-3 font-mono text-3xl tracking-[0.4em]" aria-label="PIN">
                {issued.pin}
              </p>
              <p className="text-muted-foreground text-center text-sm">
                ID pekerja: <span className="font-mono">{workerId}</span>
              </p>
              {link && <p className="text-muted-foreground text-center text-sm break-all">Masuk lewat {link}</p>}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard?.writeText(issued.pin);
                  toast.success('PIN disalin.');
                }}
              >
                <Copy /> Salin PIN
              </Button>
            </div>
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setIssued(null)}>
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
