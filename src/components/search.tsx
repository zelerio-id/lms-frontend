import { SearchIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { useSearch } from '@/context/search-provider';
import { useTranslation } from 'react-i18next';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Search box look-alike in the header; opens the command menu. */
export function Search({
  className,
  placeholder,
  ...props
}: ComponentProps<'button'> & { placeholder?: string }) {
  const { setOpen } = useSearch();
  const { t } = useTranslation();
  return (
    <Button
      {...props}
      variant="outline"
      className={cn(
        'group bg-muted/25 text-muted-foreground hover:bg-accent relative h-8 w-full flex-1 justify-start text-sm font-normal shadow-none sm:w-40 sm:pe-12 md:flex-none lg:w-52 xl:w-64',
        className,
      )}
      aria-keyshortcuts="Meta+K Control+K"
      onClick={() => setOpen(true)}
    >
      <SearchIcon aria-hidden="true" className="absolute start-1.5 top-1/2 -translate-y-1/2" />
      <span className="ms-4">{placeholder ?? t('ui.search.placeholder')}</span>
      <kbd className="bg-muted group-hover:bg-accent pointer-events-none absolute end-[0.3rem] top-[0.3rem] hidden h-5 items-center gap-1 rounded border px-1.5 font-mono text-[10px] font-medium select-none sm:flex">
        {isMac ? <span className="text-sm">⌘</span> : 'Ctrl'}K
      </kbd>
    </Button>
  );
}
