import { FileText, Loader2, Paperclip, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useOpenAttachment, useUploadAttachment, type Attachment } from '@/api/attachments';
import { ErrorBox } from '@/components/error-box';
import { Button } from '@/components/ui/button';
import { ATTACHMENT_ACCEPT, attachmentProblem, formatBytes } from '@/lib/attachments';
import { useTranslation } from 'react-i18next';

/**
 * Picks a file, uploads it at once and reports the stored Attachment through
 * `onChange` (null when removed). Forms keep only the Attachment's id; the
 * bytes are opened through an audited, short-lived link ("Buka").
 */
export function AttachmentUpload({
  tenantId,
  value,
  onChange,
  label,
  disabled,
}: {
  tenantId: string;
  value: Attachment | null;
  onChange: (attachment: Attachment | null) => void;
  label?: string;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadAttachment(tenantId);
  const open = useOpenAttachment(tenantId);
  const [problem, setProblem] = useState<string | null>(null);

  function pick(file: File | undefined) {
    if (!file) return;
    upload.reset();
    open.reset();
    const reason = attachmentProblem(file);
    setProblem(reason);
    if (reason) return;
    upload.mutate(file, { onSuccess: (attachment) => onChange(attachment) });
  }

  return (
    <div className="grid gap-2">
      <span className="text-sm leading-none font-medium">{label ?? t('ui.attachment.label')}</span>
      <input
        ref={input}
        type="file"
        accept={ATTACHMENT_ACCEPT}
        className="sr-only"
        aria-label={label ?? t('ui.attachment.label')}
        tabIndex={-1}
        onChange={(event) => {
          pick(event.target.files?.[0]);
          // Picking the same file again must fire a change.
          event.target.value = '';
        }}
      />
      {value ? (
        <div className="flex items-center gap-2 border-2 px-3 py-2 text-sm">
          <FileText className="text-muted-foreground size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 break-words">
            {value.name} <span className="text-muted-foreground">· {formatBytes(value.sizeBytes)}</span>
          </span>
          <Button type="button" variant="outline" size="sm" disabled={open.isPending} onClick={() => open.mutate(value.id)}>
            {t('ui.attachment.open')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('ui.attachment.remove')}
            disabled={disabled}
            onClick={() => {
              setProblem(null);
              onChange(null);
            }}
          >
            <X />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="justify-start"
          disabled={disabled || upload.isPending}
          onClick={() => input.current?.click()}
        >
          {upload.isPending ? <Loader2 className="animate-spin" /> : <Paperclip />}
          {upload.isPending ? t('ui.attachment.uploading') : t('ui.attachment.choose')}
        </Button>
      )}
      <p className="text-muted-foreground text-sm">{t('ui.attachment.hint')}</p>
      {problem && (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <ErrorBox error={upload.error ?? open.error} />
    </div>
  );
}
