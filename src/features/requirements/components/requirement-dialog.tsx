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
import { useTranslation } from 'react-i18next';

const ALL = 'all';

/** Adds one line to the Competency matrix. Area and Unit class are optional narrowing. */
export function RequirementDialog({ tenantId, open, onClose }: { tenantId: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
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
          toast.success(t('requirements.matrix.dialog.added'));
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
          <SelectValue placeholder={t('requirements.matrix.dialog.choose')} />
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
          <DialogTitle>{t('requirements.matrix.dialog.title')}</DialogTitle>
          <DialogDescription>{t('requirements.matrix.dialog.description')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {pick(t('common.fields.position'), positionId, setPositionId, (positions.data ?? []).filter((item) => item.active))}
          {pick(t('common.fields.site'), siteId, (value) => { setSiteId(value); setAreaId(ALL); }, (sites.data ?? []).filter((item) => item.active))}
          {pick(t('requirements.matrix.dialog.area'), areaId, setAreaId, siteAreas, t('requirements.narrowing.allAreas'))}
          {pick(t('requirements.matrix.dialog.unitClass'), unitClassId, setUnitClassId, (unitClasses.data ?? []).filter((item) => item.active), t('requirements.matrix.dialog.allUnitClasses'))}
          {(areaId !== ALL || unitClassId !== ALL) && (
            <p className="text-muted-foreground text-sm">
              {t('requirements.matrix.dialog.narrowed')}
            </p>
          )}
          {pick(t('requirements.matrix.dialog.credentialType'), credentialTypeId, setCredentialTypeId, (types.data ?? []).filter((item) => item.active))}
          <div className="grid gap-2">
            <Label htmlFor="requirement-date">{t('requirements.matrix.effectiveFrom')}</Label>
            <Input id="requirement-date" type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} />
          </div>
          <ErrorBox error={create.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.actions.cancel')}
            </Button>
            <Button type="submit" disabled={!ready || create.isPending}>
              {t('common.actions.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
