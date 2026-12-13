import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  useAddQuestion,
  useQuizReport,
  useRemoveQuestion,
  useRemoveQuiz,
  useSetQuiz,
  useUpdateQuestion,
  type CourseVersion,
  type QuestionInput,
  type QuestionKind,
  type QuizQuestion,
  type QuizSettings,
} from '@/api/courses';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QUESTION_KIND_LABELS, quizRulesText } from '@/lib/courses';

const EMPTY: QuizSettings = {
  title: 'Kuis',
  passMark: 70,
  timeLimitMinutes: null,
  maxAttempts: 3,
  cooldownMinutes: 0,
  drawCount: null,
  showWrongAnswers: false,
};

/** The quiz of a course version: authored on a draft, read-only (with its report) once published. */
export function QuizPanel({ tenantId, courseId, version, canManage }: { tenantId: string; courseId: string; version: CourseVersion; canManage: boolean }) {
  const draft = version.status === 'DRAFT';
  const quiz = version.quiz;
  const remove = useRemoveQuiz(tenantId, courseId, version.id);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editing, setEditing] = useState<QuizQuestion | 'new' | null>(null);
  const removeQuestion = useRemoveQuestion(tenantId, courseId, version.id);

  if (!quiz) {
    if (!canManage || !draft) return null;
    return (
      <section className="mt-6">
        <h3 className="text-base font-semibold">Kuis</h3>
        <p className="text-muted-foreground mb-2 text-sm">Tambahkan kuis agar pekerja harus lulus sebelum kursus dianggap selesai.</p>
        <Button size="sm" variant="outline" onClick={() => setSettingsOpen(true)}>
          Tambah kuis
        </Button>
        {settingsOpen && <SettingsDialog tenantId={tenantId} courseId={courseId} versionId={version.id} initial={EMPTY} onClose={() => setSettingsOpen(false)} />}
      </section>
    );
  }

  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">Kuis: {quiz.title}</h3>
          <p className="text-muted-foreground text-xs">
            {quizRulesText(quiz)}
            {quiz.cooldownMinutes > 0 && `, jeda ${quiz.cooldownMinutes} menit`}
            {quiz.drawCount !== null && `, ${quiz.drawCount} soal diundi dari ${quiz.questions.length}`}
            {quiz.showWrongAnswers ? ', jawaban yang salah ditampilkan' : ', jawaban yang salah disembunyikan'}
          </p>
        </div>
        {canManage && draft && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setSettingsOpen(true)}>
              Atur kuis
            </Button>
            <Button size="sm" onClick={() => setEditing('new')}>
              Tambah pertanyaan
            </Button>
            <Button size="sm" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate()}>
              Hapus kuis
            </Button>
          </div>
        )}
      </div>
      <ErrorBox error={remove.error ?? removeQuestion.error} />
      {quiz.questions.length === 0 ? (
        <p className="text-muted-foreground rounded-md border p-4 text-sm">Belum ada pertanyaan.</p>
      ) : (
        <ol className="grid gap-2">
          {quiz.questions.map((q, index) => (
            <li key={q.id} className="rounded-md border p-3">
              <div className="flex items-start gap-2">
                <span className="text-muted-foreground w-5 text-sm">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{q.text}</p>
                  <p className="text-muted-foreground text-xs">{QUESTION_KIND_LABELS[q.kind]}</p>
                  <ul className="mt-1 text-sm">
                    {q.options.map((o) => (
                      <li key={o.id} className={o.correct ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}>
                        {o.correct ? '✓' : '•'} {o.text}
                      </li>
                    ))}
                  </ul>
                </div>
                {canManage && draft && (
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" aria-label="Ubah pertanyaan" onClick={() => setEditing(q)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Hapus pertanyaan" disabled={removeQuestion.isPending} onClick={() => removeQuestion.mutate(q.id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {!draft && <Report tenantId={tenantId} courseId={courseId} versionId={version.id} />}
      {settingsOpen && <SettingsDialog tenantId={tenantId} courseId={courseId} versionId={version.id} initial={quiz} onClose={() => setSettingsOpen(false)} />}
      {editing && (
        <QuestionDialog tenantId={tenantId} courseId={courseId} versionId={version.id} question={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function Report({ tenantId, courseId, versionId }: { tenantId: string; courseId: string; versionId: string }) {
  const report = useQuizReport(tenantId, courseId, versionId, true);
  const data = report.data;
  if (!data) return <ErrorBox error={report.error} />;
  if (data.attempts === 0) return <p className="text-muted-foreground mt-3 text-sm">Belum ada yang mengerjakan kuis ini.</p>;
  return (
    <div className="mt-4 rounded-md border p-3">
      <h4 className="text-sm font-semibold">Laporan kuis</h4>
      <p className="text-sm">
        {data.attempts} percobaan oleh {data.workers} pekerja, {data.passedWorkers} lulus. Tingkat kelulusan {data.passRate}%, nilai rata-rata {data.averageScore}.
      </p>
      <h5 className="mt-2 text-xs font-semibold">Pertanyaan tersulit</h5>
      <ul className="text-sm">
        {data.hardest.map((q) => (
          <li key={q.questionId}>
            {q.text} <span className="text-muted-foreground">({q.right} dari {q.asked} benar, {q.rightRate}%)</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const numberOrNull = (value: string) => (value.trim() === '' ? null : Number(value));

function SettingsDialog({ tenantId, courseId, versionId, initial, onClose }: { tenantId: string; courseId: string; versionId: string; initial: QuizSettings; onClose: () => void }) {
  const set = useSetQuiz(tenantId, courseId, versionId);
  const [title, setTitle] = useState(initial.title);
  const [passMark, setPassMark] = useState(String(initial.passMark));
  const [timeLimit, setTimeLimit] = useState(initial.timeLimitMinutes === null ? '' : String(initial.timeLimitMinutes));
  const [maxAttempts, setMaxAttempts] = useState(initial.maxAttempts === null ? '' : String(initial.maxAttempts));
  const [cooldown, setCooldown] = useState(String(initial.cooldownMinutes));
  const [drawCount, setDrawCount] = useState(initial.drawCount === null ? '' : String(initial.drawCount));
  const [showWrong, setShowWrong] = useState(initial.showWrongAnswers);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pengaturan kuis</DialogTitle>
          <DialogDescription>Batas waktu dan jumlah kesempatan dijaga server.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            set.mutate(
              {
                title,
                passMark: Number(passMark),
                timeLimitMinutes: numberOrNull(timeLimit),
                maxAttempts: numberOrNull(maxAttempts),
                cooldownMinutes: Number(cooldown || 0),
                drawCount: numberOrNull(drawCount),
                showWrongAnswers: showWrong,
              },
              { onSuccess: () => { toast.success('Kuis disimpan.'); onClose(); } },
            );
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor="quiz-title">Judul</Label>
            <Input id="quiz-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1">
              <Label htmlFor="quiz-pass">Nilai lulus (%)</Label>
              <Input id="quiz-pass" type="number" min={1} max={100} value={passMark} onChange={(e) => setPassMark(e.target.value)} required />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="quiz-time">Batas waktu (menit)</Label>
              <Input id="quiz-time" type="number" min={1} placeholder="Tanpa batas" value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="quiz-attempts">Jumlah kesempatan</Label>
              <Input id="quiz-attempts" type="number" min={1} placeholder="Tanpa batas" value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="quiz-cooldown">Jeda antar percobaan (menit)</Label>
              <Input id="quiz-cooldown" type="number" min={0} value={cooldown} onChange={(e) => setCooldown(e.target.value)} />
            </div>
            <div className="col-span-2 grid gap-1">
              <Label htmlFor="quiz-draw">Soal yang diundi per percobaan</Label>
              <Input id="quiz-draw" type="number" min={1} placeholder="Semua soal" value={drawCount} onChange={(e) => setDrawCount(e.target.value)} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showWrong} onChange={(e) => setShowWrong(e.target.checked)} />
            Tampilkan jawaban yang salah setelah mengirim
          </label>
          <ErrorBox error={set.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={set.isPending}>
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function QuestionDialog({ tenantId, courseId, versionId, question, onClose }: { tenantId: string; courseId: string; versionId: string; question: QuizQuestion | null; onClose: () => void }) {
  const add = useAddQuestion(tenantId, courseId, versionId);
  const update = useUpdateQuestion(tenantId, courseId, versionId);
  const [kind, setKind] = useState<QuestionKind>(question?.kind ?? 'SINGLE');
  const [text, setText] = useState(question?.text ?? '');
  const [options, setOptions] = useState<{ text: string; correct: boolean }[]>(
    question && question.kind !== 'TRUE_FALSE' ? question.options.map((o) => ({ text: o.text, correct: o.correct })) : [{ text: '', correct: true }, { text: '', correct: false }],
  );
  const [answer, setAnswer] = useState(question?.kind === 'TRUE_FALSE' ? (question.options.find((o) => o.correct)?.id === 'true') : true);
  const pending = add.isPending || update.isPending;

  function setCorrect(index: number, correct: boolean) {
    setOptions((current) => current.map((o, i) => (kind === 'SINGLE' ? { ...o, correct: i === index } : i === index ? { ...o, correct } : o)));
  }

  function submit() {
    const input: QuestionInput = kind === 'TRUE_FALSE' ? { kind, text, answer } : { kind, text, options };
    const done = { onSuccess: () => { toast.success('Pertanyaan disimpan.'); onClose(); } };
    if (question) update.mutate({ questionId: question.id, ...input }, done);
    else add.mutate(input, done);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{question ? 'Ubah pertanyaan' : 'Tambah pertanyaan'}</DialogTitle>
          <DialogDescription>Kunci jawaban hanya terlihat oleh admin.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor="q-kind">Jenis</Label>
            <select id="q-kind" className="border-input bg-background h-9 rounded-md border px-3 text-sm" value={kind} onChange={(e) => setKind(e.target.value as QuestionKind)}>
              {Object.entries(QUESTION_KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="q-text">Pertanyaan</Label>
            <Input id="q-text" value={text} onChange={(e) => setText(e.target.value)} required minLength={2} />
          </div>
          {kind === 'TRUE_FALSE' ? (
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="q-answer" checked={answer} onChange={() => setAnswer(true)} /> Pernyataan benar
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="q-answer" checked={!answer} onChange={() => setAnswer(false)} /> Pernyataan salah
              </label>
            </div>
          ) : (
            <div className="grid gap-2">
              <Label>Pilihan (tandai yang benar)</Label>
              {options.map((o, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type={kind === 'SINGLE' ? 'radio' : 'checkbox'}
                    name="q-correct"
                    aria-label={`Pilihan ${index + 1} benar`}
                    checked={o.correct}
                    onChange={(e) => setCorrect(index, e.target.checked)}
                  />
                  <Input
                    aria-label={`Pilihan ${index + 1}`}
                    value={o.text}
                    required
                    onChange={(e) => setOptions((current) => current.map((x, i) => (i === index ? { ...x, text: e.target.value } : x)))}
                  />
                  {options.length > 2 && (
                    <Button type="button" size="icon" variant="ghost" aria-label="Hapus pilihan" onClick={() => setOptions((current) => current.filter((_, i) => i !== index))}>
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              ))}
              {options.length < 8 && (
                <Button type="button" size="sm" variant="outline" className="justify-self-start" onClick={() => setOptions((current) => [...current, { text: '', correct: false }])}>
                  Tambah pilihan
                </Button>
              )}
            </div>
          )}
          <ErrorBox error={add.error ?? update.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
