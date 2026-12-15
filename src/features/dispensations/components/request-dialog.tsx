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
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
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
          <DialogTitle>{t('dispensations.request.title')}</DialogTitle>
          <DialogDescription>
            {target && `${t('dispensations.decision.of', { credential: target.credentialTypeName, name: target.personName })} `}
            {t('dispensations.request.hint')}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="dispensation-reason">{t('dispensations.request.reason')}</Label>
            <Textarea id="dispensation-reason" value={reason} maxLength={500} placeholder={t('dispensations.request.reasonPlaceholder')} onChange={(event) => setReason(event.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="dispensation-start">{t('dispensations.request.start')}</Label>
              <Input id="dispensation-start" type="date" value={startDate} min={todayInJakarta()} onChange={(event) => setStartDate(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dispensation-end">{t('dispensations.request.end')}</Label>
              <Input id="dispensation-end" type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} />
            </div>
          </div>
          {maxDays !== undefined && (
            <p className={tooLong ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'}>
              {t('dispensations.request.maxDays', { max: maxDays })}{days !== null && days > 0 ? t('dispensations.request.thisRequest', { days }) : ''}.
            </p>
          )}
        </div>
        <ErrorBox error={create.error} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t('common.actions.cancel')}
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
                    toast.success(t('dispensations.request.done'));
                    onClose();
                  },
                },
              )
            }
          >
            {create.isPending ? t('dispensations.request.submitting') : t('dispensations.request.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
