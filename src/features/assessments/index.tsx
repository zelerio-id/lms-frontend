import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useRoleAssignments } from '@/api/access';
import {
  useAssessments,
  useAuthorisations,
  useAuthorise,
  useDeauthorise,
  useSetTemplate,
  useSignAssessment,
  useTemplate,
  type Assessment,
  type ChecklistItem,
} from '@/api/assessments';
import { useUploadAttachment } from '@/api/attachments';
import { useCredentialTypes } from '@/api/credential-types';
import { useMasterData } from '@/api/master-data';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { hasRoleIn } from '@/lib/access';
import { useSession } from '@/lib/use-session';
import { SignaturePad } from './signature-pad';

const selectClass = 'border-input bg-background h-9 rounded-md border px-2 text-sm';
const when = (iso: string) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

/** Practical assessment (VOC): admins keep checklists and authorisations; assessors sign. */
export function Assessments({ tenantId }: { tenantId: string }) {
  const user = useSession()?.user;
  const isAssessor = hasRoleIn(user, tenantId, ['ASSESSOR']);
  const list = useAssessments(tenantId);
  return (
    <>
      <Header>
        <h1 className="text-lg font-semibold">Asesmen praktik (VOC)</h1>
      </Header>
      <Main>
        <div className="grid gap-8">
          {isAssessor && <SignForm tenantId={tenantId} />}
          {!isAssessor && <AdminPanels tenantId={tenantId} />}
          <section className="grid gap-2">
            <h2 className="text-base font-semibold">Riwayat asesmen</h2>
            <ErrorBox error={list.error} />
            {(list.data ?? []).length === 0 && <p className="text-muted-foreground text-sm">Belum ada asesmen.</p>}
            <ul className="grid gap-2">
              {(list.data ?? []).map((a) => (
                <Row key={a.id} a={a} />
              ))}
            </ul>
          </section>
        </div>
      </Main>
    </>
  );
}

function Row({ a }: { a: Assessment }) {
  return (
    <li className="rounded-md border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          {a.person.name} <span className="text-muted-foreground text-xs">{a.person.workerId}</span> · {a.credentialType.name} · {a.site.name}
        </span>
        <Badge variant={a.outcome === 'PASSED' ? 'default' : 'destructive'}>{a.outcome === 'PASSED' ? 'Lulus' : 'Belum lulus'}</Badge>
      </div>
      <p className="text-muted-foreground text-xs">
        {when(a.assessedAt)} · asesor {a.assessor.name}
      </p>
      {a.toRedo.length > 0 && (
        <div className="mt-2">
          <p className="font-medium">Perlu diulang:</p>
          <ul className="list-disc pl-5">
            {a.toRedo.map((r) => (
              <li key={r.text}>
                {r.text}
                {r.critical && ' (kritis)'}
                {r.comment && <span className="text-muted-foreground"> — {r.comment}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

function SignForm({ tenantId }: { tenantId: string }) {
  const auths = useAuthorisations(tenantId);
  const sites = useMasterData(tenantId, 'sites');
  const upload = useUploadAttachment(tenantId);
  const sign = useSignAssessment(tenantId);
  const [typeId, setTypeId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [marks, setMarks] = useState<Record<number, { passed: boolean; comment: string }>>({});
  const [workerSig, setWorkerSig] = useState<File | null>(null);
  const [assessorSig, setAssessorSig] = useState<File | null>(null);
  const [evidence, setEvidence] = useState<File[]>([]);
  const [padKey, setPadKey] = useState(0);

  const authorised = auths.data ?? [];
  const types = [...new Map(authorised.map((a) => [a.credentialType.id, a.credentialType])).values()];
  const activeType = typeId || types[0]?.id || '';
  const allowedSites = authorised.some((a) => a.credentialType.id === activeType && a.site === null)
    ? (sites.data ?? []).filter((s) => s.active)
    : authorised.filter((a) => a.credentialType.id === activeType && a.site).map((a) => ({ id: a.site!.id, name: a.site!.name }));
  const activeSite = siteId && allowedSites.some((s) => s.id === siteId) ? siteId : allowedSites[0]?.id || '';
  const template = useTemplate(tenantId, activeType);
  const items: ChecklistItem[] = template.data?.items ?? [];
  const markOf = (i: number) => marks[i] ?? { passed: true, comment: '' };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!workerSig || !assessorSig) return;
    try {
      const [w, a] = await Promise.all([upload.mutateAsync(workerSig), upload.mutateAsync(assessorSig)]);
      const files = await Promise.all(evidence.map((f) => upload.mutateAsync(f)));
      const result = await sign.mutateAsync({
        workerId: workerId.trim(),
        credentialTypeId: activeType,
        siteId: activeSite,
        results: items.map((_, i) => ({ passed: markOf(i).passed, ...(markOf(i).comment ? { comment: markOf(i).comment } : {}) })),
        workerSignatureId: w.id,
        assessorSignatureId: a.id,
        evidenceIds: files.map((f) => f.id),
      });
      toast.success(result.outcome === 'PASSED' ? 'Lulus. Kredensial dicatat.' : 'Belum lulus. Lihat butir yang perlu diulang.');
      setWorkerId('');
      setMarks({});
      setEvidence([]);
      setWorkerSig(null);
      setAssessorSig(null);
      setPadKey((k) => k + 1);
    } catch {
      /* shown by ErrorBox */
    }
  };

  if (auths.isSuccess && authorised.length === 0) {
    return <p className="text-muted-foreground text-sm">Anda belum diberi wewenang menilai. Minta admin tenant menambahkannya.</p>;
  }
  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-4 rounded-md border p-4">
      <h2 className="text-base font-semibold">Nilai pekerja</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <Label htmlFor="as-worker">ID pekerja</Label>
          <Input id="as-worker" required value={workerId} onChange={(e) => setWorkerId(e.target.value)} />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="as-type">Kredensial</Label>
          <select id="as-type" className={selectClass} value={activeType} onChange={(e) => setTypeId(e.target.value)}>
            {types.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-1">
          <Label htmlFor="as-site">Site</Label>
          <select id="as-site" className={selectClass} value={activeSite} onChange={(e) => setSiteId(e.target.value)}>
            {allowedSites.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>
      {template.isSuccess && template.data === null && <p className="text-muted-foreground text-sm">Kredensial ini belum punya daftar periksa.</p>}
      <ul className="grid gap-3">
        {items.map((item, i) => (
          <li key={item.text} className="grid gap-1 rounded-md border p-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-5" checked={markOf(i).passed} onChange={(e) => setMarks({ ...marks, [i]: { ...markOf(i), passed: e.target.checked } })} />
              <span>
                {item.text}
                {item.critical && <Badge variant="outline" className="ml-2">Kritis</Badge>}
              </span>
            </label>
            {!markOf(i).passed && (
              <Input aria-label="Catatan" placeholder="Catatan: apa yang kurang" value={markOf(i).comment} onChange={(e) => setMarks({ ...marks, [i]: { ...markOf(i), comment: e.target.value } })} />
            )}
          </li>
        ))}
      </ul>
      <div className="grid gap-1">
        <Label htmlFor="as-evidence">Bukti (foto, opsional)</Label>
        <Input id="as-evidence" type="file" accept="image/*,application/pdf" multiple onChange={(e) => setEvidence([...(e.target.files ?? [])].slice(0, 10))} />
      </div>
      <SignaturePad key={`w${padKey}`} label="Tanda tangan pekerja" onChange={setWorkerSig} />
      <SignaturePad key={`a${padKey}`} label="Tanda tangan asesor" onChange={setAssessorSig} />
      <ErrorBox error={upload.error ?? sign.error} />
      <div>
        <Button type="submit" disabled={sign.isPending || upload.isPending || !workerSig || !assessorSig || items.length === 0}>
          Simpan hasil
        </Button>
      </div>
    </form>
  );
}

function AdminPanels({ tenantId }: { tenantId: string }) {
  const types = useCredentialTypes(tenantId);
  const access = useRoleAssignments(tenantId, 1);
  const sites = useMasterData(tenantId, 'sites');
  const auths = useAuthorisations(tenantId);
  const authorise = useAuthorise(tenantId);
  const deauthorise = useDeauthorise(tenantId);
  const setTemplate = useSetTemplate(tenantId);
  const [typeId, setTypeId] = useState('');
  const activeType = typeId || (types.data ?? []).find((t) => t.category === 'VOC')?.id || types.data?.[0]?.id || '';
  const template = useTemplate(tenantId, activeType);
  const [draft, setDraft] = useState<{ key: string; text: string; passMark: string } | null>(null);
  const key = `${activeType}:${template.data ? template.dataUpdatedAt : 'none'}`;
  const text = draft?.key === key ? draft.text : (template.data?.items ?? []).map((i) => `${i.critical ? '!' : ''}${i.text}`).join('\n');
  const passMark = draft?.key === key ? draft.passMark : String(template.data?.passMark ?? 100);
  const assessors = (access.data?.data ?? []).filter((r) => r.role === 'ASSESSOR');
  const [who, setWho] = useState('');
  const [site, setSite] = useState('');

  const save = (event: FormEvent) => {
    event.preventDefault();
    const items = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => (l.startsWith('!') ? { text: l.slice(1).trim(), critical: true } : { text: l, critical: false }));
    setTemplate.mutate({ typeId: activeType, items, passMark: Number(passMark) }, { onSuccess: () => toast.success('Daftar periksa disimpan.') });
  };

  return (
    <>
      <section className="grid max-w-2xl gap-3">
        <h2 className="text-base font-semibold">Daftar periksa</h2>
        <form onSubmit={save} className="grid gap-3 rounded-md border p-4">
          <div className="grid gap-1">
            <Label htmlFor="tpl-type">Kredensial</Label>
            <select id="tpl-type" className={selectClass} value={activeType} onChange={(e) => setTypeId(e.target.value)}>
              {(types.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="tpl-items">Butir (satu per baris; awali dengan ! bila kritis)</Label>
            <textarea id="tpl-items" rows={6} className="border-input bg-background rounded-md border p-2 text-sm" value={text} onChange={(e) => setDraft({ key, text: e.target.value, passMark })} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="tpl-mark">Nilai lulus (%)</Label>
            <Input id="tpl-mark" type="number" min={1} max={100} className="w-28" value={passMark} onChange={(e) => setDraft({ key, text, passMark: e.target.value })} />
          </div>
          <ErrorBox error={setTemplate.error} />
          <div>
            <Button type="submit" disabled={setTemplate.isPending || !activeType}>
              Simpan daftar periksa
            </Button>
          </div>
        </form>
      </section>
      <section className="grid max-w-2xl gap-3">
        <h2 className="text-base font-semibold">Wewenang asesor</h2>
        <div className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1">
            <Label htmlFor="au-who">Asesor</Label>
            <select id="au-who" className={selectClass} value={who || assessors[0]?.user.id || ''} onChange={(e) => setWho(e.target.value)}>
              {assessors.length === 0 && <option value="">Belum ada (undang dengan peran Asesor)</option>}
              {assessors.map((r) => (
                <option key={r.id} value={r.user.id}>{r.user.name ?? r.user.email}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="au-site">Site</Label>
            <select id="au-site" className={selectClass} value={site} onChange={(e) => setSite(e.target.value)}>
              <option value="">Semua Site</option>
              {(sites.data ?? []).filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <Button
            disabled={authorise.isPending || !(who || assessors[0]?.user.id)}
            onClick={() => authorise.mutate({ userId: who || assessors[0]!.user.id, credentialTypeId: activeType, ...(site ? { siteId: site } : {}) })}
          >
            Beri wewenang untuk kredensial di atas
          </Button>
        </div>
        <ErrorBox error={authorise.error ?? deauthorise.error ?? auths.error} />
        <ul className="grid gap-1 text-sm">
          {(auths.data ?? []).map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
              <span>{a.assessor.name} · {a.credentialType.name} · {a.site?.name ?? 'Semua Site'}</span>
              <Button size="sm" variant="ghost" onClick={() => deauthorise.mutate(a.id)}>Cabut</Button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
