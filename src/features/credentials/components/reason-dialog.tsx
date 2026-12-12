import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useHoldCredential, useRejectCredential, type Credential } from '@/api/credentials';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type ReasonKind = 'reject' | 'suspend' | 'revoke';

const TEXT: Record<ReasonKind, { title: string; who: string; confirm: string; busy: string; done: string }> = {
  reject: {
    title: 'Tolak kredensial',
    who: 'Alasan ini terlihat oleh admin kontraktor yang menginput.',
    confirm: 'Tolak',
    busy: 'Menolak…',
    done: 'Kredensial ditolak.',
  },
  suspend: {
    title: 'Tangguhkan kredensial',
    who: 'Penangguhan bisa dibatalkan. Pekerja dianggap tidak memenuhi syarat selama ditangguhkan.',
    confirm: 'Tangguhkan',
    busy: 'Menangguhkan…',
    done: 'Kredensial ditangguhkan.',
  },
  revoke: {
    title: 'Cabut kredensial',
    who: 'Pencabutan bersifat final dan tidak bisa dibatalkan.',
    confirm: 'Cabut',
    busy: 'Mencabut…',
    done: 'Kredensial dicabut.',
  },
};

/** Asks for the mandatory reason of a rejection, suspension or revocation, then does it. */
export function ReasonDialog({
  tenantId,
  kind,
  credential,
  onClose,
}: {
  tenantId: string;
  kind: ReasonKind;
  credential: Credential | null;
  onClose: () => void;
}) {
  const reject = useRejectCredential(tenantId);
  const suspend = useHoldCredential(tenantId, 'suspend');
  const revoke = useHoldCredential(tenantId, 'revoke');
  const action = kind === 'reject' ? reject : kind === 'suspend' ? suspend : revoke;
  const text = TEXT[kind];
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();

  useEffect(() => {
    setReason('');
    action.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credential?.id, kind]);

  return (
    <Dialog open={credential !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{text.title}</DialogTitle>
          <DialogDescription>
            {credential && `${credential.credentialType.name} milik ${credential.person.name}. `}
            {text.who}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="reason">Alasan</Label>
          <Textarea
            id="reason"
            value={reason}
            maxLength={500}
            placeholder="Tulis alasannya"
            onChange={(event) => setReason(event.target.value)}
          />
          {reason.length > 0 && trimmed.length < 3 && <p className="text-destructive text-sm">Alasan minimal 3 karakter.</p>}
        </div>
        <ErrorBox error={action.error} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={action.isPending || trimmed.length < 3}
            onClick={() =>
              credential &&
              action.mutate(
                { credentialId: credential.id, reason: trimmed },
                {
                  onSuccess: () => {
                    toast.success(text.done);
                    onClose();
                  },
                },
              )
            }
          >
            {action.isPending ? text.busy : text.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
