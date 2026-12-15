import { t } from '@/i18n';

export type VerificationColour = 'GREEN' | 'YELLOW' | 'RED' | 'INACTIVE';

export const VERIFICATION_LABELS: Record<VerificationColour, { title: string; hint: string }> = {
  GREEN: { title: t('worker.verify.colours.GREEN.title'), hint: t('worker.verify.colours.GREEN.hint') },
  YELLOW: { title: t('worker.verify.colours.YELLOW.title'), hint: t('worker.verify.colours.YELLOW.hint') },
  RED: { title: t('worker.verify.colours.RED.title'), hint: t('worker.verify.colours.RED.hint') },
  INACTIVE: { title: t('worker.verify.colours.INACTIVE.title'), hint: t('worker.verify.colours.INACTIVE.hint') },
};

/** Solid colours with text that stays readable in sunlight; the label never relies on colour alone. */
export const VERIFICATION_CLASSES: Record<VerificationColour, string> = {
  GREEN: 'bg-emerald-600 text-white',
  YELLOW: 'bg-amber-400 text-black',
  RED: 'bg-red-600 text-white',
  INACTIVE: 'bg-slate-500 text-white',
};

/** The path a QR opens: the token goes last so it is the only secret in the link. */
export function verifyPath(token: string): string {
  return `/verify/${encodeURIComponent(token)}`;
}

/** An SVG document as an image source, so it is shown as a picture and never run as markup. */
export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Saves a base64 PDF: opens it in a new tab so it can be printed or downloaded from there. */
export function pdfBlobUrl(base64: string): string {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
}
