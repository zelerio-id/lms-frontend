import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useCreateDispensation, useDispensationSettings } from '@/api/dispensations';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { todayInJakarta } from '@/lib/credentials';
import { dispensationDays } from '@/lib/dispensations';

export interface DispensationTarget {
  personId: string;
  personName: string;
  requirementId: string;
  credentialTypeName: string;
}

/** Asks for a temporary Dispensation for one unmet Requirement; an approver decides. */
export function DispensationRequestDialog({
  tenantId,
  target,
  onClose,
}: {
  tenantId: string;
  target: DispensationTarget | null;
  onClose: () => void;
}) {
  const create = useCreateDispensation(tenantId);
  const settings = useDispensationSettings(tenantId);
  const [reason, setReason] = useState('');
  const [startDate, setStartDate] = useState(todayInJakarta());
  const [endDate, setEndDate] = useState('');
  const maxDays = settings.data?.maxDays;
  const days = endDate && startDate ? dispensationDays(startDate, endDate) : null;
  const tooLong = days !== null && maxDays !== undefined && days > maxDays;
  const invalid = reason.trim().length < 3 || !endDate || !startDate || (days !== null && days < 1) || tooLong;

  useEffect(() => {
    setReason('');
    setStartDate(todayInJakarta());
    setEndDate('');
    create.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.requirementId, target?.personId]);

  return (
    <Dialog open={target !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajukan dispensasi</DialogTitle>
          <DialogDescription>
            {target && `${target.credentialTypeName} milik ${target.personName}. `}
            Selama berlaku, pekerja tampil kuning (Dispensasi) dan bukan hijau. Penyetuju yang memutuskan.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="dispensation-reason">Alasan</Label>
            <Textarea id="dispensation-reason" value={reason} maxLength={500} placeholder="Mis. sertifikat sedang diperpanjang" onChange={(event) => setReason(event.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="dispensation-start">Mulai</Label>
              <Input id="dispensation-start" type="date" value={startDate} min={todayInJakarta()} onChange={(event) => setStartDate(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dispensation-end">Berakhir</Label>
              <Input id="dispensation-end" type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} />
            </div>
          </div>
          {maxDays !== undefined && (
            <p className={tooLong ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'}>
              Paling lama {maxDays} hari{days !== null && days > 0 ? `, pengajuan ini ${days} hari` : ''}.
            </p>
          )}
        </div>
        <ErrorBox error={create.error} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            disabled={create.isPending || invalid}
            onClick={() =>
              target &&
              create.mutate(
                { personId: target.personId, requirementId: target.requirementId, reason: reason.trim(), startDate, endDate },
                {
                  onSuccess: () => {
                    toast.success('Dispensasi diajukan. Menunggu penyetuju.');
                    onClose();
                  },
                },
              )
            }
          >
            {create.isPending ? 'Mengajukan…' : 'Ajukan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
