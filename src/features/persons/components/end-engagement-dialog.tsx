import { toast } from 'sonner';
import { useEndEngagement, type Engagement } from '@/api/persons';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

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
  const end = useEndEngagement(tenantId, personId);
  const close = () => {
    end.reset();
    onClose();
  };
  return (
    <Dialog open={engagement !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Akhiri penempatan?</DialogTitle>
          <DialogDescription>
            {engagement && `${engagement.position.name} di ${engagement.site.name} (${engagement.organisation.name}). `}
            Kredensial yang terikat pemberi kerja dari penempatan ini dicabut dengan alasan "engagement berakhir", dan kartu QR
            dinonaktifkan bila tidak ada penempatan lain yang berjalan. Kredensial lain dan riwayat tetap. Tidak bisa dibatalkan.
          </DialogDescription>
        </DialogHeader>
        <ErrorBox error={end.error} />
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Batal
          </Button>
          <Button
            variant="destructive"
            disabled={end.isPending}
            onClick={() =>
              engagement &&
              end.mutate(engagement.id, {
                onSuccess: ({ effects }) => {
                  toast.success(
                    `Penempatan diakhiri. ${effects.revokedCredentials} kredensial dicabut${effects.cardRevoked ? ', kartu QR dinonaktifkan' : ''}.`,
                  );
                  close();
                },
              })
            }
          >
            Akhiri penempatan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
