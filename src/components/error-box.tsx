import { errorMessage } from '@/lib/errors';

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      className="border-destructive/30 bg-destructive/10 text-destructive border-2 px-3 py-2 text-sm"
    >
      {errorMessage(error)}
    </p>
  );
}
