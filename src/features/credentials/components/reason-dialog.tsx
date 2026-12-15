import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useHoldCredential, useRejectCredential, type Credential } from '@/api/credentials';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from 'react-i18next';

export type ReasonKind = 'reject' | 'suspend' | 'revoke';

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
  const { t } = useTranslation();
  const reject = useRejectCredential(tenantId);
  const suspend = useHoldCredential(tenantId, 'suspend');
  const revoke = useHoldCredential(tenantId, 'revoke');
  const action = kind === 'reject' ? reject : kind === 'suspend' ? suspend : revoke;
  const text = {
    title: t(`credentials.reason.${kind}.title`),
    who: t(`credentials.reason.${kind}.who`),
    confirm: t(`credentials.reason.${kind}.confirm`),
    busy: t(`credentials.reason.${kind}.busy`),
    done: t(`credentials.reason.${kind}.done`),
  };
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
            {credential && `${t('credentials.reason.of', { credential: credential.credentialType.name, name: credential.person.name })} `}
            {text.who}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="reason">{t('credentials.reason.label')}</Label>
          <Textarea
            id="reason"
            value={reason}
            maxLength={500}
            placeholder={t('credentials.reason.placeholder')}
            onChange={(event) => setReason(event.target.value)}
          />
          {reason.length > 0 && trimmed.length < 3 && <p className="text-destructive text-sm">{t('credentials.reason.tooShort')}</p>}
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
