import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useReasonedDispensation, type Dispensation } from '@/api/dispensations';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type DecisionKind = 'reject' | 'withdraw';

const TEXT: Record<DecisionKind, { title: string; hint: string; confirm: string; busy: string; done: string }> = {
  reject: {
    title: 'Tolak dispensasi',
    hint: 'Alasan ini terlihat oleh pengaju.',
    confirm: 'Tolak',
    busy: 'Menolak…',
    done: 'Dispensasi ditolak.',
  },
  withdraw: {
    title: 'Cabut dispensasi',
    hint: 'Pekerja kembali ke status sebenarnya segera setelah dicabut.',
    confirm: 'Cabut',
    busy: 'Mencabut…',
    done: 'Dispensasi dicabut.',
  },
};

/** Asks for the mandatory reason of a rejection or an early withdrawal. */
export function DispensationDecisionDialog({
  tenantId,
  kind,
  dispensation,
  onClose,
}: {
  tenantId: string;
  kind: DecisionKind;
  dispensation: Dispensation | null;
  onClose: () => void;
}) {
  const reject = useReasonedDispensation(tenantId, 'reject');
  const withdraw = useReasonedDispensation(tenantId, 'withdraw');
  const action = kind === 'reject' ? reject : withdraw;
  const text = TEXT[kind];
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();

  useEffect(() => {
    setReason('');
    action.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispensation?.id, kind]);

  return (
    <Dialog open={dispensation !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{text.title}</DialogTitle>
          <DialogDescription>
            {dispensation && `${dispensation.requirement.credentialType.name} milik ${dispensation.person.name}. `}
            {text.hint}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="decision-reason">Alasan</Label>
          <Textarea id="decision-reason" value={reason} maxLength={500} placeholder="Tulis alasannya" onChange={(event) => setReason(event.target.value)} />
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
              dispensation &&
              action.mutate(
                { id: dispensation.id, reason: trimmed },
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
