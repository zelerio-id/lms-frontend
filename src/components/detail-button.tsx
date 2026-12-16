import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { TableCell } from '@/components/ui/table';

type Props = { tenantId: string; name: string } & ({ personId: string } | { personId?: undefined });

/** The "Lihat detail" button of a table row: opens the Person, or the Tenant when no Person is given. */
export function DetailButton({ tenantId, personId, name }: Props) {
  const { t } = useTranslation();
  return (
    <Button size="sm" variant="outline" asChild>
      {personId ? (
        <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId }} aria-label={t('common.actions.viewDetailFor', { name })}>
          <Label />
        </Link>
      ) : (
        <Link to="/tenants/$tenantId" params={{ tenantId }} aria-label={t('common.actions.viewDetailFor', { name })}>
          <Label />
        </Link>
      )}
    </Button>
  );
}

/** On a phone the button is a chevron, so the pinned column leaves room for the row. */
function Label() {
  const { t } = useTranslation();
  return (
    <>
      <span className="max-md:group-data-pinned/detail:hidden">{t('common.actions.viewDetail')}</span>
      <ChevronRight className="hidden max-md:group-data-pinned/detail:block" aria-hidden />
    </>
  );
}

/** The last cell of a row. Pinned to the right edge on a phone, where the table scrolls sideways. */
export function DetailCell(props: Props) {
  return (
    <TableCell data-pinned className="group/detail max-md:bg-background text-right max-md:sticky max-md:right-0 max-md:px-1">
      <DetailButton {...props} />
    </TableCell>
  );
}
