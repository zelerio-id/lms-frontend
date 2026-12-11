import type { HTMLAttributes } from 'react';
import { cn } from 'cn';

type MainProps = HTMLAttributes<HTMLElement> & {
  /** Fills the full width instead of stopping at max-w-7xl. */
  fluid?: boolean;
};

/** The content area of a page, under its `Header`. */
export function Main({ className, fluid, ...props }: MainProps) {
  return (
    <main
      id="content"
      className={cn('px-4 py-6', !fluid && 'mx-auto w-full max-w-7xl', className)}
      {...props}
    />
  );
}
