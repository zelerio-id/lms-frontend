import { toast } from 'sonner';
import { useEndEngagement, type Engagement } from '@/api/persons';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from 'react-i18next';

/** Confirms ending a placement, saying what goes with it: this cannot be undone. */
export function EndEngagementDialog({
  tenantId,
  personId,
  engagement,
  onClose,
}: {
  tenantId: string;
  personId: string;
  engagement: Engagement | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const end = useEndEngagement(tenantId, personId);
  const close = () => {
    end.reset();
    onClose();
  };
  return (
    <Dialog open={engagement !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('persons.end.title')}</DialogTitle>
          <DialogDescription>
            {engagement && `${t('persons.end.where', { position: engagement.position.name, site: engagement.site.name, organisation: engagement.organisation.name })} `}
            {t('persons.end.effects')}
          </DialogDescription>
        </DialogHeader>
        <ErrorBox error={end.error} />
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t('common.actions.cancel')}
          </Button>
          <Button
            variant="destructive"
            disabled={end.isPending}
            onClick={() =>
              engagement &&
              end.mutate(engagement.id, {
                onSuccess: ({ effects }) => {
                  toast.success(t(effects.cardRevoked ? 'persons.end.doneCard' : 'persons.end.done', { count: effects.revokedCredentials }));
                  close();
                },
              })
            }
          >
            {t('persons.end.action')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
