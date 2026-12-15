import type { ReactNode } from 'react';

/** Centered column with the app's mark above, for the signed-out pages. */
export function AuthLayout({ children, title = 'LMS' }: { children: ReactNode; title?: string }) {
  return (
    <div className="grid min-h-svh items-center justify-center p-4">
      <div className="mx-auto flex w-full max-w-sm flex-col justify-center space-y-2 py-8">
        <div className="mb-4 flex items-center justify-center gap-2">
          <img src="/icon.svg?v=2" alt="" className="size-10" />
          {title && <h1 className="text-xl font-medium">{title}</h1>}
        </div>
        {children}
      </div>
    </div>
  );
}
