import { Badge } from '@/components/ui/badge';
import { useTranslation } from 'react-i18next';

/** The three flags of a Credential type, shown only when they depart from the common case. */
export function FlagBadges({
  needsVerification,
  needsEndorsement,
  employerBound,
}: {
  needsVerification: boolean;
  needsEndorsement: boolean;
  employerBound: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap gap-1">
      {needsVerification ? <Badge variant="secondary">{t('credentialTypes.flags.verified')}</Badge> : <Badge variant="outline">{t('credentialTypes.flags.unverified')}</Badge>}
      {needsEndorsement && <Badge variant="secondary">{t('credentialTypes.flags.endorsed')}</Badge>}
      {employerBound && <Badge variant="secondary">{t('credentialTypes.flags.employerBound')}</Badge>}
    </div>
  );
}
