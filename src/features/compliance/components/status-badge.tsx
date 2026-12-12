import { Badge } from '@/components/ui/badge';
import { COMPLIANCE_STATE_CLASSES, COMPLIANCE_STATE_LABELS, type ComplianceState } from '@/lib/compliance';

/** A Compliance status in its colour: green, green with a warning, yellow or red. */
export function StatusBadge({ state }: { state: ComplianceState }) {
  return <Badge className={COMPLIANCE_STATE_CLASSES[state]}>{COMPLIANCE_STATE_LABELS[state]}</Badge>;
}
