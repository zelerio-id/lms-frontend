import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { useCreateRequirement } from '@/api/requirements';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { todayInJakarta } from '@/lib/credentials';

const ALL = 'all';

/** Adds one line to the Competency matrix. Area and Unit class are optional narrowing. */
export function RequirementDialog({ tenantId, open, onClose }: { tenantId: string; open: boolean; onClose: () => void }) {
  const create = useCreateRequirement(tenantId);
  const positions = useMasterData(tenantId, 'positions');
  const sites = useMasterData(tenantId, 'sites');
  const areas = useMasterData(tenantId, 'areas');
  const unitClasses = useMasterData(tenantId, 'unit-classes');
  const types = useCredentialTypes(tenantId);
  const [positionId, setPositionId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [areaId, setAreaId] = useState(ALL);
  const [unitClassId, setUnitClassId] = useState(ALL);
  const [credentialTypeId, setCredentialTypeId] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(todayInJakarta());

  useEffect(() => {
    if (!open) return;
    create.reset();
    setPositionId('');
    setSiteId('');
    setAreaId(ALL);
    setUnitClassId(ALL);
    setCredentialTypeId('');
    setEffectiveDate(todayInJakarta());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const ready = positionId && siteId && credentialTypeId && effectiveDate;
  const siteAreas = (areas.data ?? []).filter((area) => area.siteId === siteId && area.active);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    create.mutate(
      {
        positionId,
        siteId,
        credentialTypeId,
        effectiveDate,
        areaId: areaId === ALL ? undefined : areaId,
        unitClassId: unitClassId === ALL ? undefined : unitClassId,
      },
      {
        onSuccess: () => {
          toast.success('Aturan ditambahkan ke matriks.');
          onClose();
        },
      },
    );
  }

  const pick = (label: string, value: string, onChange: (value: string) => void, items: { id: string; name: string }[], any?: string) => (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder="Pilih" />
        </SelectTrigger>
        <SelectContent>
          {any && <SelectItem value={ALL}>{any}</SelectItem>}
          {items.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah aturan matriks</DialogTitle>
          <DialogDescription>Posisi di site ini wajib memegang kredensial berikut mulai tanggal berlaku.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {pick('Posisi', positionId, setPositionId, (positions.data ?? []).filter((item) => item.active))}
          {pick('Site', siteId, (value) => { setSiteId(value); setAreaId(ALL); }, (sites.data ?? []).filter((item) => item.active))}
          {pick('Area', areaId, setAreaId, siteAreas, 'Semua area')}
          {pick('Kelas unit', unitClassId, setUnitClassId, (unitClasses.data ?? []).filter((item) => item.active), 'Semua kelas unit')}
          {(areaId !== ALL || unitClassId !== ALL) && (
            <p className="text-muted-foreground text-sm">
              Aturan yang dipersempit ke area atau kelas unit tersimpan dan tampil di matriks, tetapi belum dihitung di laporan gap.
            </p>
          )}
          {pick('Jenis kredensial', credentialTypeId, setCredentialTypeId, (types.data ?? []).filter((item) => item.active))}
          <div className="grid gap-2">
            <Label htmlFor="requirement-date">Berlaku mulai</Label>
            <Input id="requirement-date" type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} />
          </div>
          <ErrorBox error={create.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={!ready || create.isPending}>
              Tambah
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
