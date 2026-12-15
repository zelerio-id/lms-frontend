import { ExternalLink, QrCode } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCardPdf, useIssueCard, useReplaceCard, useRevokeCard, usePersonCard, type IssuedCard } from '@/api/cards';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { svgDataUrl, pdfBlobUrl } from '@/lib/verification';
import { intlLocale } from '@/i18n';
import { useTranslation } from 'react-i18next';

const timeFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' });

/** A Person's QR card: state, and for the admins who keep them, issue, replace and revoke. */
export function CardSection({ tenantId, personId, canManage }: { tenantId: string; personId: string; canManage: boolean }) {
  const { t } = useTranslation();
  const state = usePersonCard(tenantId, personId);
  const issue = useIssueCard(tenantId, personId);
  const replace = useReplaceCard(tenantId, personId);
  const revoke = useRevokeCard(tenantId, personId);
  const pdf = useCardPdf(tenantId, personId);
  const [issued, setIssued] = useState<IssuedCard | null>(null);
  const [asking, setAsking] = useState<'replace' | 'revoke' | null>(null);
  const [reason, setReason] = useState('');
  const data = state.data;
  const busy = issue.isPending || replace.isPending || revoke.isPending;

  const open = (token: string) =>
    pdf.mutate(token, {
      onSuccess: (file) => {
        const url = pdfBlobUrl(file.base64);
        const win = window.open(url, '_blank');
        // A blocked pop-up: fall back to a download.
        if (!win) {
          const link = document.createElement('a');
          link.href = url;
          link.download = file.filename;
          link.click();
        }
      },
    });

  return (
    <section className="mb-8">
      <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
        <QrCode className="size-5" aria-hidden />
        {t('cards.title')}
      </h3>
      <ErrorBox error={state.error ?? issue.error ?? replace.error ?? revoke.error ?? pdf.error} />
      {data && (
        <div className="border-2 p-3">
          {data.card ? (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{t('cards.active')}</Badge>
              <span className="text-muted-foreground text-sm">
                {t('cards.issuedAt', { time: timeFormat.format(new Date(data.card.issuedAt)), name: data.card.issuedBy.name })}
              </span>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">{t('cards.none')}</p>
          )}
          {!data.eligibility.eligible && (
            <ul className="text-muted-foreground mt-2 list-disc pl-5 text-sm">
              {!data.eligibility.hasPhoto && <li>{t('cards.noPhoto')}</li>}
              {!data.eligibility.hasCurrentEngagement && <li>{t('cards.noEngagement')}</li>}
            </ul>
          )}
          {canManage && (
            <div className="mt-3 flex flex-wrap gap-2">
              {!data.card && (
                <Button
                  size="sm"
                  disabled={busy || !data.eligibility.eligible}
                  onClick={() => issue.mutate(undefined, { onSuccess: (result) => setIssued(result) })}
                >
                  {t('cards.issue')}
                </Button>
              )}
              {data.card && (
                <>
                  <Button size="sm" variant="outline" disabled={busy || !data.eligibility.eligible} onClick={() => { setReason(''); setAsking('replace'); }}>
                    {t('cards.replace')}
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => { setReason(''); setAsking('revoke'); }}>
                    {t('cards.revoke')}
                  </Button>
                </>
              )}
            </div>
          )}
          {data.history.length > 0 && (
            <ul className="text-muted-foreground mt-3 grid gap-1 text-sm">
              {data.history.map((card) => (
                <li key={card.id}>
                  {card.revokedReason
                    ? t('cards.revokedAtReason', { time: card.revokedAt ? timeFormat.format(new Date(card.revokedAt)) : '', reason: card.revokedReason })
                    : t('cards.revokedAt', { time: card.revokedAt ? timeFormat.format(new Date(card.revokedAt)) : '' })}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Dialog open={issued !== null} onOpenChange={(next) => !next && setIssued(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('cards.issuedTitle')}</DialogTitle>
            <DialogDescription>
              {t('cards.issuedHint')}
            </DialogDescription>
          </DialogHeader>
          {issued && (
            <div className="grid justify-items-center gap-3">
              <img src={svgDataUrl(issued.qrSvg)} alt={t('cards.qrAlt')} width={192} height={192} className="border bg-white" />
              <a href={issued.verifyUrl} target="_blank" rel="noreferrer" className="text-muted-foreground inline-flex items-center gap-1 text-sm break-all underline">
                <ExternalLink className="size-3" aria-hidden />
                {t('cards.openVerify')}
              </a>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIssued(null)}>
              {t('cards.close')}
            </Button>
            <Button type="button" disabled={pdf.isPending} onClick={() => issued && open(issued.token)}>
              {pdf.isPending ? t('cards.preparing') : t('cards.printPdf')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={asking !== null} onOpenChange={(next) => !next && setAsking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{asking === 'replace' ? t('cards.replaceTitle') : t('cards.revokeTitle')}</DialogTitle>
            <DialogDescription>
              {asking === 'replace'
                ? t('cards.replaceHint')
                : t('cards.revokeHint')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="card-reason">{t('cards.reason')}</Label>
            <Textarea id="card-reason" value={reason} maxLength={500} placeholder={t('cards.reasonPlaceholder')} onChange={(event) => setReason(event.target.value)} />
            {reason.length > 0 && reason.trim().length < 3 && <p className="text-destructive text-sm">{t('cards.reasonTooShort')}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAsking(null)}>
              {t('common.actions.cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy || reason.trim().length < 3}
              onClick={() => {
                if (asking === 'replace') {
                  replace.mutate(reason.trim(), {
                    onSuccess: (result) => {
                      setAsking(null);
                      setIssued(result);
                    },
                  });
                } else {
                  revoke.mutate(reason.trim(), {
                    onSuccess: () => {
                      toast.success(t('cards.revoked'));
                      setAsking(null);
                    },
                  });
                }
              }}
            >
              {asking === 'replace' ? t('cards.replaceConfirm') : t('cards.revokeConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
