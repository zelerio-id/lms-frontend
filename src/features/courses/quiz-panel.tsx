import { ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useUploadAttachment } from '@/api/attachments';
import { toast } from 'sonner';
import {
  useAddQuestion,
  useCopyPreQuiz,
  useQuizReport,
  useSetPreQuiz,
  type QuizKind,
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
import { ChoiceSelect } from '@/components/choice-select';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QUESTION_KIND_LABELS, quizRulesText } from '@/lib/courses';
import { useTranslation } from 'react-i18next';
import { t } from '@/i18n';
import { COMPETENCIES_ENABLED } from '@/lib/features';

const EMPTY: QuizSettings = {
  title: t('courses.admin.quiz.defaultTitle'),
  passMark: 70,
  timeLimitMinutes: null,
  maxAttempts: 3,
  cooldownMinutes: 0,
  drawCount: null,
  showWrongAnswers: false,
};

/** The quiz of a course version: authored on a draft, read-only (with its report) once published. */
export function QuizPanel({ tenantId, courseId, version, canManage }: { tenantId: string; courseId: string; version: CourseVersion; canManage: boolean }) {
  const { t } = useTranslation();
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
        <h3 className="text-base font-semibold">{t('courses.admin.quiz.heading')}</h3>
        <p className="text-muted-foreground mb-2 text-sm">{t('courses.admin.quiz.addHint')}</p>
        <Button size="sm" variant="outline" onClick={() => setSettingsOpen(true)}>
          {t('courses.admin.quiz.add')}
        </Button>
        {settingsOpen && <SettingsDialog tenantId={tenantId} courseId={courseId} versionId={version.id} initial={EMPTY} onClose={() => setSettingsOpen(false)} />}
      </section>
    );
  }

  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">{t('courses.admin.quiz.named', { title: quiz.title })}</h3>
          <p className="text-muted-foreground text-sm">
            {quizRulesText(quiz)}
            {quiz.cooldownMinutes > 0 && t('courses.admin.quiz.cooldown', { count: quiz.cooldownMinutes })}
            {quiz.drawCount !== null && t('courses.admin.quiz.draw', { draw: quiz.drawCount, total: quiz.questions.length })}
            {quiz.showWrongAnswers ? t('courses.admin.quiz.wrongShown') : t('courses.admin.quiz.wrongHidden')}
          </p>
        </div>
        {canManage && draft && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setSettingsOpen(true)}>
              {t('courses.admin.quiz.settings')}
            </Button>
            <Button size="sm" onClick={() => setEditing('new')}>
              {t('courses.admin.quiz.addQuestion')}
            </Button>
            <Button size="sm" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate()}>
              {t('courses.admin.quiz.remove')}
            </Button>
          </div>
        )}
      </div>
      <ErrorBox error={remove.error ?? removeQuestion.error} />
      {quiz.questions.length === 0 ? (
        <p className="text-muted-foreground border-2 p-4 text-sm">{t('courses.admin.quiz.noQuestions')}</p>
      ) : (
        <QuestionList questions={quiz.questions} editable={canManage && draft} removing={removeQuestion.isPending} onEdit={setEditing} onRemove={(id) => removeQuestion.mutate(id)} />
      )}
      {!draft && <Report tenantId={tenantId} courseId={courseId} versionId={version.id} />}
      {settingsOpen && <SettingsDialog tenantId={tenantId} courseId={courseId} versionId={version.id} initial={quiz} onClose={() => setSettingsOpen(false)} />}
      {editing && (
        <QuestionDialog tenantId={tenantId} courseId={courseId} versionId={version.id} question={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function QuestionList({ questions, editable, removing, onEdit, onRemove }: { questions: QuizQuestion[]; editable: boolean; removing: boolean; onEdit: (question: QuizQuestion) => void; onRemove: (id: string) => void }) {
  const { t } = useTranslation();
  return (
    <ol className="grid gap-2">
      {questions.map((q, index) => (
        <li key={q.id} className="border-2 p-3">
          <div className="flex items-start gap-2">
            <span className="text-muted-foreground w-5 text-sm">{index + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{q.text}</p>
              <p className="text-muted-foreground text-sm">{QUESTION_KIND_LABELS[q.kind]}</p>
              <ul className="mt-1 text-sm">
                {q.options.map((o) => (
                  <li key={o.id} className={o.correct ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}>
                    {o.correct ? '✓' : '•'} {o.text}
                    {o.imageUrl && <img src={o.imageUrl} alt={o.text} className="my-1 ml-4 size-20 border object-contain" />}
                  </li>
                ))}
              </ul>
            </div>
            {editable && (
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" aria-label={t('courses.admin.quiz.editQuestion')} onClick={() => onEdit(q)}>
                  <Pencil className="size-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label={t('courses.admin.quiz.deleteQuestion')} disabled={removing} onClick={() => onRemove(q.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The pre-test of a course version: asked once before the lessons, with no pass mark. */
export function PreQuizPanel({ tenantId, courseId, version, canManage }: { tenantId: string; courseId: string; version: CourseVersion; canManage: boolean }) {
  const { t } = useTranslation();
  const editable = canManage && version.status === 'DRAFT';
  const quiz = version.preQuiz;
  const create = useSetPreQuiz(tenantId, courseId, version.id);
  const copy = useCopyPreQuiz(tenantId, courseId, version.id);
  const remove = useRemoveQuiz(tenantId, courseId, version.id, 'PRE');
  const removeQuestion = useRemoveQuestion(tenantId, courseId, version.id, 'PRE');
  const [editing, setEditing] = useState<QuizQuestion | 'new' | null>(null);

  if (!quiz && (!editable || !COMPETENCIES_ENABLED)) return null;
  const canCopy = editable && (version.quiz?.questions.length ?? 0) > 0 && (quiz?.questions.length ?? 0) === 0;
  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">{t('courses.admin.preQuiz.heading')}</h3>
          <p className="text-muted-foreground text-sm">{t('courses.admin.preQuiz.hint')}</p>
        </div>
        {editable && (
          <div className="flex flex-wrap gap-2">
            {canCopy && (
              <Button size="sm" variant="outline" disabled={copy.isPending} onClick={() => copy.mutate()}>
                {t('courses.admin.preQuiz.copy')}
              </Button>
            )}
            {quiz ? (
              <>
                <Button size="sm" onClick={() => setEditing('new')}>
                  {t('courses.admin.quiz.addQuestion')}
                </Button>
                <Button size="sm" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate()}>
                  {t('courses.admin.preQuiz.remove')}
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" disabled={create.isPending} onClick={() => create.mutate(t('courses.admin.preQuiz.heading'))}>
                {t('courses.admin.preQuiz.add')}
              </Button>
            )}
          </div>
        )}
      </div>
      <ErrorBox error={create.error ?? copy.error ?? remove.error ?? removeQuestion.error} />
      {quiz &&
        (quiz.questions.length === 0 ? (
          <p className="text-muted-foreground border-2 p-4 text-sm">{t('courses.admin.quiz.noQuestions')}</p>
        ) : (
          <QuestionList questions={quiz.questions} editable={editable} removing={removeQuestion.isPending} onEdit={setEditing} onRemove={(id) => removeQuestion.mutate(id)} />
        ))}
      {editing && (
        <QuestionDialog tenantId={tenantId} courseId={courseId} versionId={version.id} quizKind="PRE" question={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function Report({ tenantId, courseId, versionId }: { tenantId: string; courseId: string; versionId: string }) {
  const { t } = useTranslation();
  const report = useQuizReport(tenantId, courseId, versionId, true);
  const data = report.data;
  if (!data) return <ErrorBox error={report.error} />;
  if (data.attempts === 0) return <p className="text-muted-foreground mt-3 text-sm">{t('courses.admin.quiz.noAttempts')}</p>;
  return (
    <div className="mt-4 border-2 p-3">
      <h4 className="text-sm font-semibold">{t('courses.admin.quiz.report')}</h4>
      <p className="text-sm">
        {t('courses.admin.quiz.reportSummary', { attempts: data.attempts, workers: data.workers, passed: data.passedWorkers, rate: data.passRate, avg: data.averageScore })}
      </p>
      <h5 className="mt-2 text-sm font-semibold">{t('courses.admin.quiz.hardest')}</h5>
      <ul className="text-sm">
        {data.hardest.map((q) => (
          <li key={q.questionId}>
            {q.text} <span className="text-muted-foreground">{t('courses.admin.quiz.hardestRow', { right: q.right, asked: q.asked, rate: q.rightRate })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const numberOrNull = (value: string) => (value.trim() === '' ? null : Number(value));

function SettingsDialog({ tenantId, courseId, versionId, initial, onClose }: { tenantId: string; courseId: string; versionId: string; initial: QuizSettings; onClose: () => void }) {
  const { t } = useTranslation();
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
          <DialogTitle>{t('courses.admin.quiz.settingsTitle')}</DialogTitle>
          <DialogDescription>{t('courses.admin.quiz.settingsHint')}</DialogDescription>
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
              { onSuccess: () => { toast.success(t('courses.admin.quiz.saved')); onClose(); } },
            );
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor="quiz-title">{t('courses.admin.title')}</Label>
            <Input id="quiz-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1">
              <Label htmlFor="quiz-pass">{t('courses.admin.quiz.passMark')}</Label>
              <Input id="quiz-pass" type="number" min={1} max={100} value={passMark} onChange={(e) => setPassMark(e.target.value)} required />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="quiz-time">{t('courses.admin.quiz.timeLimit')}</Label>
              <Input id="quiz-time" type="number" min={1} placeholder={t('courses.admin.quiz.noLimit')} value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="quiz-attempts">{t('courses.admin.quiz.attempts')}</Label>
              <Input id="quiz-attempts" type="number" min={1} placeholder={t('courses.admin.quiz.noLimit')} value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="quiz-cooldown">{t('courses.admin.quiz.cooldownLabel')}</Label>
              <Input id="quiz-cooldown" type="number" min={0} value={cooldown} onChange={(e) => setCooldown(e.target.value)} />
            </div>
            <div className="col-span-2 grid gap-1">
              <Label htmlFor="quiz-draw">{t('courses.admin.quiz.drawLabel')}</Label>
              <Input id="quiz-draw" type="number" min={1} placeholder={t('courses.admin.quiz.allQuestions')} value={drawCount} onChange={(e) => setDrawCount(e.target.value)} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showWrong} onChange={(e) => setShowWrong(e.target.checked)} />
            {t('courses.admin.quiz.showWrong')}
          </label>
          <ErrorBox error={set.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.actions.cancel')}
            </Button>
            <Button type="submit" disabled={set.isPending}>
              {t('common.actions.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type OptionDraft = { key: string; text: string; imageId: string | null; imageUrl: string | null; correct: boolean };

function QuestionDialog({ tenantId, courseId, versionId, quizKind = 'POST', question, onClose }: { tenantId: string; courseId: string; versionId: string; quizKind?: QuizKind; question: QuizQuestion | null; onClose: () => void }) {
  const { t } = useTranslation();
  const add = useAddQuestion(tenantId, courseId, versionId, quizKind);
  const update = useUpdateQuestion(tenantId, courseId, versionId, quizKind);
  const [kind, setKind] = useState<QuestionKind>(question?.kind ?? 'SINGLE');
  const [text, setText] = useState(question?.text ?? '');
  const nextKey = useRef(0);
  const blank = (correct: boolean): OptionDraft => ({ key: String(nextKey.current++), text: '', imageId: null, imageUrl: null, correct });
  const [options, setOptions] = useState<OptionDraft[]>(() =>
    question && question.kind !== 'TRUE_FALSE'
      ? question.options.map((o) => ({ key: o.id, text: o.text, imageId: o.imageId, imageUrl: o.imageUrl, correct: o.correct }))
      : [blank(true), blank(false)],
  );
  const upload = useUploadAttachment(tenantId);

  function addPicture(key: string, file: File) {
    upload.mutate(file, {
      onSuccess: (saved) => {
        const imageUrl = URL.createObjectURL(file);
        setOptions((current) => current.map((o) => (o.key === key ? { ...o, imageId: saved.id, imageUrl } : o)));
      },
    });
  }
  const [answer, setAnswer] = useState(question?.kind === 'TRUE_FALSE' ? (question.options.find((o) => o.correct)?.id === 'true') : true);
  const pending = add.isPending || update.isPending || upload.isPending;

  function setCorrect(index: number, correct: boolean) {
    setOptions((current) => current.map((o, i) => (kind === 'SINGLE' ? { ...o, correct: i === index } : i === index ? { ...o, correct } : o)));
  }

  function submit() {
    const input: QuestionInput = kind === 'TRUE_FALSE' ? { kind, text, answer } : { kind, text, options: options.map(({ text, imageId, correct }) => ({ text, imageId, correct })) };
    const done = { onSuccess: () => { toast.success(t('courses.admin.quiz.questionSaved')); onClose(); } };
    if (question) update.mutate({ questionId: question.id, ...input }, done);
    else add.mutate(input, done);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{question ? t('courses.admin.quiz.questionEdit') : t('courses.admin.quiz.questionAdd')}</DialogTitle>
          <DialogDescription>{t('courses.admin.quiz.keyHint')}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor="q-kind">{t('courses.admin.type')}</Label>
            <ChoiceSelect id="q-kind" value={kind} onChange={(next) => setKind(next as QuestionKind)} options={Object.entries(QUESTION_KIND_LABELS).map(([value, label]) => ({ value, label }))} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="q-text">{t('courses.admin.quiz.question')}</Label>
            <Input id="q-text" value={text} onChange={(e) => setText(e.target.value)} required minLength={2} />
          </div>
          {kind === 'TRUE_FALSE' ? (
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="q-answer" checked={answer} onChange={() => setAnswer(true)} /> {t('courses.admin.quiz.statementTrue')}
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="q-answer" checked={!answer} onChange={() => setAnswer(false)} /> {t('courses.admin.quiz.statementFalse')}
              </label>
            </div>
          ) : (
            <div className="grid gap-2">
              <Label>{t('courses.admin.quiz.options')}</Label>
              {options.map((o, index) => (
                <div key={o.key} className="grid gap-1">
                <div className="flex items-center gap-2">
                  <input
                    type={kind === 'SINGLE' ? 'radio' : 'checkbox'}
                    name="q-correct"
                    aria-label={t('courses.admin.quiz.optionCorrect', { number: index + 1 })}
                    checked={o.correct}
                    onChange={(e) => setCorrect(index, e.target.checked)}
                  />
                  <Input
                    aria-label={t('courses.admin.quiz.option', { number: index + 1 })}
                    value={o.text}
                    required={!o.imageId}
                    onChange={(e) => setOptions((current) => current.map((x, i) => (i === index ? { ...x, text: e.target.value } : x)))}
                  />
                  {!o.imageId && (
                    <Button type="button" size="icon" variant="outline" disabled={upload.isPending} asChild>
                      <label aria-label={t('courses.admin.quiz.addPicture', { number: index + 1 })} title={t('courses.admin.quiz.addPicture', { number: index + 1 })}>
                        <ImagePlus className="size-4" />
                        <input
                          type="file"
                          className="sr-only"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={upload.isPending}
                          onChange={(e) => {
                            const picked = e.target.files?.[0];
                            e.target.value = '';
                            if (picked) addPicture(o.key, picked);
                          }}
                        />
                      </label>
                    </Button>
                  )}
                  {options.length > 2 && (
                    <Button type="button" size="icon" variant="ghost" aria-label={t('courses.admin.quiz.removeOption')} onClick={() => setOptions((current) => current.filter((_, i) => i !== index))}>
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
                {o.imageId && (
                  <div className="ml-6 flex items-start gap-1">
                    {o.imageUrl && <img src={o.imageUrl} alt={t('courses.admin.quiz.picture', { number: index + 1 })} className="size-28 border object-contain" />}
                    <Button type="button" size="icon" variant="ghost" aria-label={t('courses.admin.quiz.removePicture', { number: index + 1 })} onClick={() => setOptions((current) => current.map((x) => (x.key === o.key ? { ...x, imageId: null, imageUrl: null } : x)))}>
                      <X className="size-4" />
                    </Button>
                  </div>
                )}
                </div>
              ))}
              {options.length < 8 && (
                <Button type="button" size="sm" variant="outline" className="justify-self-start" onClick={() => setOptions((current) => [...current, blank(false)])}>
                  {t('courses.admin.quiz.addOption')}
                </Button>
              )}
            </div>
          )}
          <ErrorBox error={add.error ?? update.error ?? upload.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.actions.cancel')}
            </Button>
            <Button type="submit" disabled={pending}>
              {t('common.actions.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
