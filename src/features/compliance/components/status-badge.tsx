import { Badge } from '@/components/ui/badge';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_ICONS, COMPLIANCE_STATE_LABELS, type ComplianceState } from '@/lib/compliance';

/** A Compliance status as a colour, an icon and the word. */
export function StatusBadge({ state }: { state: ComplianceState }) {
  const Icon = COMPLIANCE_STATE_ICONS[state];
  return (
    <Badge className={`border-transparent ${COMPLIANCE_STATE_CLASSES[state]}`}>
      <Icon aria-hidden />
      {COMPLIANCE_STATE_LABELS[state]}
    </Badge>
  );
}
