import { useState } from 'react';
import { toast } from 'sonner';
import { useCourses, useSetCourseRules, type CourseDetail } from '@/api/courses';
import { useMasterData } from '@/api/master-data';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';

const selectClass = 'border-input bg-background h-9 rounded-md border px-2 text-sm';

type Target = { siteId: string; positionId: string };

/** Layers (what must be finished first), who gets the course on a new placement, and the visitor briefing. */
export function RulesPanel({ tenantId, course }: { tenantId: string; course: CourseDetail }) {
  const courses = useCourses(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const positions = useMasterData(tenantId, 'positions');
  const save = useSetCourseRules(tenantId, course.id);
  const [required, setRequired] = useState<string[]>(course.prerequisites.map((p) => p.id));
  const [targets, setTargets] = useState<Target[]>(course.targets.map((t) => ({ siteId: t.site?.id ?? '', positionId: t.position?.id ?? '' })));
  const [briefing, setBriefing] = useState(course.visitorBriefing);
  const [selfEnrolment, setSelfEnrolment] = useState(course.selfEnrolment);
  const others = (courses.data ?? []).filter((c) => c.id !== course.id);

  const toggle = (id: string) => setRequired((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const change = (index: number, patch: Partial<Target>) => setTargets((cur) => cur.map((t, i) => (i === index ? { ...t, ...patch } : t)));

  return (
    <section className="mt-6 grid gap-4 rounded-md border p-4">
      <div>
        <h2 className="text-base font-semibold">Lapisan, penugasan otomatis, dan tamu</h2>
        <p className="text-muted-foreground text-sm">Berlaku untuk seluruh versi kursus ini.</p>
      </div>
      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm font-medium">Harus selesai dulu</legend>
        {others.length === 0 && <p className="text-muted-foreground text-sm">Belum ada kursus lain.</p>}
        {others.map((c) => (
          <label key={c.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={required.includes(c.id)} onChange={() => toggle(c.id)} />
            {c.title}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-2">
        <p className="text-sm font-medium">Tugaskan otomatis saat penempatan baru</p>
        <p className="text-muted-foreground text-xs">Kosongkan Site atau Posisi untuk "semua". Satu baris kosong berarti semua pekerja.</p>
        {targets.map((t, index) => (
          <div key={index} className="flex flex-wrap items-center gap-2">
            <select aria-label="Site" className={selectClass} value={t.siteId} onChange={(e) => change(index, { siteId: e.target.value })}>
              <option value="">Semua Site</option>
              {(sites.data ?? []).filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select aria-label="Posisi" className={selectClass} value={t.positionId} onChange={(e) => change(index, { positionId: e.target.value })}>
              <option value="">Semua Posisi</option>
              {(positions.data ?? []).filter((p) => p.active).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <Button size="sm" variant="ghost" onClick={() => setTargets((cur) => cur.filter((_, i) => i !== index))}>
              Hapus
            </Button>
          </div>
        ))}
        <Button size="sm" variant="outline" className="justify-self-start" onClick={() => setTargets((cur) => [...cur, { siteId: '', positionId: '' }])}>
          Tambah aturan
        </Button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={briefing} onChange={(e) => setBriefing(e.target.checked)} />
        Pakai sebagai briefing tamu (hanya satu per tenant; versi terbit berisi teks saja, tanpa kuis)
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={selfEnrolment} onChange={(e) => setSelfEnrolment(e.target.checked)} />
        Pekerja boleh mendaftar sendiri (jika dimatikan, hanya lewat penugasan admin)
      </label>
      <ErrorBox error={save.error} />
      <Button
        className="justify-self-start"
        disabled={save.isPending}
        onClick={() =>
          save.mutate(
            {
              prerequisiteIds: required,
              targets: targets.map((t) => ({ ...(t.siteId ? { siteId: t.siteId } : {}), ...(t.positionId ? { positionId: t.positionId } : {}) })),
              visitorBriefing: briefing,
              selfEnrolment,
            },
            { onSuccess: () => toast.success('Aturan kursus disimpan.') },
          )
        }
      >
        Simpan aturan
      </Button>
    </section>
  );
}
