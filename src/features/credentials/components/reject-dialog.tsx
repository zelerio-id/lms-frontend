import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useRejectCredential, type Credential } from '@/api/credentials';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

/** A tenant admin rejects a Credential; the reason is shown to the contractor admin who entered it. */
export function RejectDialog({
  tenantId,
  credential,
  onClose,
}: {
  tenantId: string;
  credential: Credential | null;
  onClose: () => void;
}) {
  const reject = useRejectCredential(tenantId);
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();

  useEffect(() => {
    setReason('');
    reject.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credential?.id]);

  return (
    <Dialog open={credential !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tolak kredensial</DialogTitle>
          <DialogDescription>
            {credential && `${credential.credentialType.name} milik ${credential.person.name}. `}
            Alasan ini terlihat oleh admin kontraktor yang menginput.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="reject-reason">Alasan</Label>
          <Textarea
            id="reject-reason"
            value={reason}
            maxLength={500}
            placeholder="Mis. nomor tidak cocok dengan scan"
            onChange={(event) => setReason(event.target.value)}
          />
          {reason.length > 0 && trimmed.length < 3 && <p className="text-destructive text-sm">Alasan minimal 3 karakter.</p>}
        </div>
        <ErrorBox error={reject.error} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={reject.isPending || trimmed.length < 3}
            onClick={() =>
              credential &&
              reject.mutate(
                { credentialId: credential.id, reason: trimmed },
                {
                  onSuccess: () => {
                    toast.success('Kredensial ditolak.');
                    onClose();
                  },
                },
              )
            }
          >
            {reject.isPending ? 'Menolak…' : 'Tolak'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
