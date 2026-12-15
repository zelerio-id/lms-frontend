import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

/** A box to sign in with a finger or a pen; `onChange` gets the PNG, or null when cleared. */
export function SignaturePad({ label, onChange }: { label: string; onChange: (file: File | null) => void }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [signed, setSigned] = useState(false);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      // White paper, dark ink: the saved PNG reads the same in either theme.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 600, 220);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0f172a';
    }
  }, []);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * event.currentTarget.width, y: ((event.clientY - rect.top) / rect.height) * event.currentTarget.height };
  };
  const down = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = event.currentTarget.getContext('2d');
    if (!ctx) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    const { x, y } = point(event);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };
  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = event.currentTarget.getContext('2d');
    const { x, y } = point(event);
    ctx?.lineTo(x, y);
    ctx?.stroke();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    setSigned(true);
    canvas.current?.toBlob((blob) => blob && onChange(new File([blob], 'tanda-tangan.png', { type: 'image/png' })), 'image/png');
  };
  const clear = () => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (el && ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, el.width, el.height);
    }
    setSigned(false);
    onChange(null);
  };

  return (
    <div className="grid gap-1">
      <span className="text-sm font-medium">{label}</span>
      <canvas
        ref={canvas}
        width={600}
        height={220}
        aria-label={label}
        className="w-full max-w-md touch-none border bg-white"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
      />
      <div>
        <Button type="button" size="sm" variant="ghost" onClick={clear} disabled={!signed}>
          {t('assessments.sign.redo')}
        </Button>
      </div>
    </div>
  );
}
