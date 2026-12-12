import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useApplyTemplates, useCredentialTypeTemplates } from '@/api/credential-types';
import { ErrorBox } from '@/components/error-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { categoryLabel, durationText } from '@/lib/credential-types';

/** Adds Credential types from the PRD templates, in one step. Ones the tenant already has are shown and skipped. */
export function TemplatesDialog({ tenantId, open, onClose }: { tenantId: string; open: boolean; onClose: () => void }) {
  const templates = useCredentialTypeTemplates(tenantId, open);
  const apply = useApplyTemplates(tenantId);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const rows = templates.data ?? [];

  useEffect(() => {
    if (open) setChosen(new Set((templates.data ?? []).filter((row) => !row.added).map((row) => row.key)));
    // Reselect when the dialog opens or the list arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, templates.data]);

  function toggle(key: string) {
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function submit() {
    apply.mutate([...chosen], {
      onSuccess: ({ created }) => {
        const unset = created.filter((row) => !row.currentPolicy).length;
        toast.success(
          `${created.length} jenis kredensial ditambahkan.${unset ? ` ${unset} perlu diatur masa berlakunya.` : ''}`,
        );
        onClose();
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah dari template</DialogTitle>
          <DialogDescription>
            Masa berlaku POP/POM/POU, KPO, SIO dan KPP/KIM belum ditetapkan sumber resmi, jadi dikosongkan: isi dulu
            sebelum dipakai. Angka 1 tahun pada yang lain hanya titik awal; sesuaikan dengan klien.
          </DialogDescription>
        </DialogHeader>
        <ErrorBox error={templates.error ?? apply.error} />
        <ul className="grid gap-2">
          {rows.map((row) => (
            <li key={row.key}>
              <label className="flex items-start gap-3 rounded-md border p-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  disabled={row.added}
                  checked={!row.added && chosen.has(row.key)}
                  onChange={() => toggle(row.key)}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{row.name}</span>
                  <span className="text-muted-foreground block">
                    {categoryLabel(row.category)} · {row.hasPolicy ? durationText(row.durationMonths) : 'masa berlaku wajib diisi'}
                  </span>
                </span>
                {row.added && <Badge variant="outline">Sudah ada</Badge>}
              </label>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="button" onClick={submit} disabled={apply.isPending || chosen.size === 0}>
            {apply.isPending ? 'Menambahkan…' : `Tambahkan ${chosen.size}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
