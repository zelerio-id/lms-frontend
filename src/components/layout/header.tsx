import { useEffect, useState, type HTMLAttributes } from 'react';
import { cn } from 'cn';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';

type HeaderProps = HTMLAttributes<HTMLElement> & {
  /** Sticks to the top and gains a shadow once the page scrolls. */
  fixed?: boolean;
};

/** Top bar of a page: the sidebar toggle, then whatever the page puts in it. */
export function Header({ className, fixed, children, ...props }: HeaderProps) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (!fixed) return;
    const onScroll = () => setOffset(document.documentElement.scrollTop);
    document.addEventListener('scroll', onScroll, { passive: true });
    return () => document.removeEventListener('scroll', onScroll);
  }, [fixed]);

  return (
    <header
      className={cn(
        'z-50 h-16',
        fixed && 'bg-background/90 sticky top-0 backdrop-blur',
        fixed && offset > 10 ? 'shadow-sm' : 'shadow-none',
        className,
      )}
      {...props}
    >
      <div className="flex h-full items-center gap-3 p-4 sm:gap-4">
        <SidebarTrigger variant="outline" className="max-md:scale-125" />
        <Separator orientation="vertical" className="h-6" />
        {children}
      </div>
    </header>
  );
}
