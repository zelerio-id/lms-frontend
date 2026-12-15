import { useAcceptPrivacyNotice, usePrivacyNotice } from '@/api/privacy';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from 'react-i18next';

/**
 * Shows the privacy notice over the app until the signed-in user accepts the
 * version in force (PRD R14). It cannot be dismissed; the user may only accept.
 */
export function PrivacyNoticeGate() {
  const { t } = useTranslation();
  const notice = usePrivacyNotice();
  const accept = useAcceptPrivacyNotice();
  const current = notice.data;
  return (
    <Dialog open={current?.required === true}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto sm:max-w-xl"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{current?.title}</DialogTitle>
          <DialogDescription>{t('ui.privacy.intro')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 text-sm">
          {current?.sections.map((section) => (
            <section key={section.heading}>
              <h3 className="font-semibold">{section.heading}</h3>
              <p className="text-muted-foreground mt-1">{section.body}</p>
            </section>
          ))}
        </div>
        <ErrorBox error={accept.error} />
        <DialogFooter>
          <Button disabled={accept.isPending || !current} onClick={() => current && accept.mutate(current.version)}>
            {t('ui.privacy.accept')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
