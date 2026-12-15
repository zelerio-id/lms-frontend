import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useReasonedDispensation, type Dispensation } from '@/api/dispensations';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from 'react-i18next';

export type DecisionKind = 'reject' | 'withdraw';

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
  const { t } = useTranslation();
  const reject = useReasonedDispensation(tenantId, 'reject');
  const withdraw = useReasonedDispensation(tenantId, 'withdraw');
  const action = kind === 'reject' ? reject : withdraw;
  const text = {
    title: t(`dispensations.decision.${kind}.title`),
    hint: t(`dispensations.decision.${kind}.hint`),
    confirm: t(`dispensations.decision.${kind}.confirm`),
    busy: t(`dispensations.decision.${kind}.busy`),
    done: t(`dispensations.decision.${kind}.done`),
  };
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
            {dispensation && `${t('dispensations.decision.of', { credential: dispensation.requirement.credentialType.name, name: dispensation.person.name })} `}
            {text.hint}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="decision-reason">{t('dispensations.decision.reason')}</Label>
          <Textarea id="decision-reason" value={reason} maxLength={500} placeholder={t('dispensations.decision.placeholder')} onChange={(event) => setReason(event.target.value)} />
          {reason.length > 0 && trimmed.length < 3 && <p className="text-destructive text-sm">{t('dispensations.decision.tooShort')}</p>}
        </div>
        <ErrorBox error={action.error} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t('common.actions.cancel')}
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
