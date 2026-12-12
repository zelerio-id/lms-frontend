import { Badge } from '@/components/ui/badge';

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
  return (
    <div className="flex flex-wrap gap-1">
      {needsVerification ? <Badge variant="secondary">Diverifikasi</Badge> : <Badge variant="outline">Tanpa verifikasi</Badge>}
      {needsEndorsement && <Badge variant="secondary">Disahkan</Badge>}
      {employerBound && <Badge variant="secondary">Terikat pemberi kerja</Badge>}
    </div>
  );
}
