import { useMutation, useQuery } from '@tanstack/react-query';
import { MonitorSmartphone } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ErrorBox } from '@/components/error-box';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clearKioskKey, kioskMe, kioskSignIn, loadKioskKey, saveKioskKey } from '@/lib/kiosk-device';
import { useWorkerSession } from '@/lib/use-worker-session';
import { clearWorkerSession } from '@/lib/worker-session';
import { workerLogout } from '@/lib/worker-api';
import { WorkerHome } from '../worker/home';
import '../worker/font';
import { useWorkerTheme } from '../worker/theme';

/** Without a touch for this long, the screen signs the worker out (ADR 0009). */
const IDLE_MS = 2 * 60 * 1000;

const shell = 'font-worker font-medium [--radius:0px] mx-auto min-h-svh w-full max-w-md px-3 py-4 [&_button:not([role=checkbox])]:min-h-14 [&_button]:text-lg [&_input:not([type=checkbox]):not([type=radio])]:min-h-14 [&_input]:text-lg';

/** A shared device at a gate or training room: scan the card, type the PIN, do one thing, and the screen resets. */
export function KioskScreen() {
  useWorkerTheme();
  const [key, setKey] = useState(loadKioskKey);
  const session = useWorkerSession();

  // A session left on this screen (a reload, a crash) does not carry over to the next person.
  useEffect(() => {
    clearWorkerSession();
  }, []);

  if (!key) return <Setup onDone={setKey} />;
  if (session && session.refreshToken === '') return <KioskSession name={session.person.name} />;
  return <Scan deviceKey={key} onForget={() => { clearKioskKey(); setKey(null); }} />;
}

function Setup({ onDone }: { onDone: (key: string) => void }) {
  const [value, setValue] = useState('');
  const check = useMutation({
    mutationFn: async (key: string) => {
      await kioskMe(key);
      saveKioskKey(key);
      return key;
    },
    onSuccess: onDone,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    check.mutate(value.trim());
  };
  return (
    <div className={shell}>
      <form onSubmit={submit} className="grid gap-4 pt-16">
        <MonitorSmartphone className="size-10" aria-hidden />
        <h1 className="text-2xl font-semibold">Pasang perangkat kiosk</h1>
        <p className="text-muted-foreground text-lg">Tempel kunci perangkat dari admin (menu Kiosk). Kunci ini hanya diketik sekali di perangkat ini.</p>
        <div className="grid gap-2">
          <Label htmlFor="kiosk-key">Kunci perangkat</Label>
          <Input id="kiosk-key" autoFocus autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
        <ErrorBox error={check.error} />
        <Button type="submit" disabled={check.isPending || value.trim() === ''}>
          Pasang
        </Button>
      </form>
    </div>
  );
}

function Scan({ deviceKey, onForget }: { deviceKey: string; onForget: () => void }) {
  const device = useQuery({ queryKey: ['kiosk', 'me', deviceKey], queryFn: () => kioskMe(deviceKey), retry: false });
  const [card, setCard] = useState('');
  const [pin, setPin] = useState('');
  const pinRef = useRef<HTMLInputElement>(null);
  const signIn = useMutation({
    mutationFn: () => kioskSignIn(deviceKey, { card, pin }),
    onError: () => setPin(''),
    onSuccess: () => {
      setCard('');
      setPin('');
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    signIn.mutate();
  };

  return (
    <div className={shell}>
      <form onSubmit={submit} className="grid gap-4 pt-10">
        <div className="flex items-center gap-2">
          <img src="/icon.svg?v=2" alt="" className="size-10" />
          <h1 className="text-xl font-semibold">{device.data?.tenant.name ?? ""}</h1>
        </div>
        {device.data && (
          <p className="text-muted-foreground text-lg">
            {device.data.tenant.name} · {device.data.site.name} · {device.data.name}
          </p>
        )}
        <h2 className="text-2xl font-semibold">Pindai kartu, lalu ketik PIN</h2>
        <div className="grid gap-2">
          <Label htmlFor="kiosk-card">Kartu</Label>
          <Input
            id="kiosk-card"
            autoFocus
            autoComplete="off"
            placeholder="Arahkan pemindai ke QR di kartu"
            value={card}
            onChange={(e) => setCard(e.target.value)}
            onKeyDown={(e) => {
              // A scanner types the token and presses Enter: move on to the PIN.
              if (e.key === 'Enter' && card.trim() !== '') {
                e.preventDefault();
                pinRef.current?.focus();
              }
            }}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="kiosk-pin">PIN</Label>
          <PasswordInput id="kiosk-pin" ref={pinRef} inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value)} />
        </div>
        <ErrorBox error={device.error ?? signIn.error} />
        <Button type="submit" disabled={signIn.isPending || card.trim() === '' || pin === ''}>
          {signIn.isPending ? 'Masuk…' : 'Masuk'}
        </Button>
        <Button type="button" variant="ghost" className="text-muted-foreground" onClick={onForget}>
          Lepas perangkat ini
        </Button>
      </form>
    </div>
  );
}

/** The worker's page with a clock: two idle minutes, or the end of the ten, and the screen resets. */
function KioskSession({ name }: { name: string }) {
  const [idleAt, setIdleAt] = useState(() => Date.now() + IDLE_MS);

  useEffect(() => {
    const touch = () => setIdleAt(Date.now() + IDLE_MS);
    const events = ['pointerdown', 'keydown', 'scroll'] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const timer = window.setInterval(() => {
      if (Date.now() >= idleAt) void workerLogout();
    }, 1000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, touch));
      window.clearInterval(timer);
    };
  }, [idleAt]);

  return (
    <div className={shell}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-lg">
          Masuk sebagai <strong>{name}</strong>
        </p>
        <Button variant="outline" onClick={() => void workerLogout()}>
          Selesai
        </Button>
      </div>
      <WorkerHome />
    </div>
  );
}
