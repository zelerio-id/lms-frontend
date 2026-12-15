import { useNavigate } from '@tanstack/react-router';
import { ArrowRight, Laptop, Moon, Sun } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { navGroupsFor, navTargets } from '@/components/layout/nav-links';
import { useSearch } from '@/context/search-provider';
import { useTheme } from '@/context/theme-provider';
import { useSession } from '@/lib/use-session';
import { useTranslation } from 'react-i18next';

/** Jump to any page in the sidebar, or change the theme, from the keyboard. */
export function CommandMenu() {
  const navigate = useNavigate();
  const { setTheme } = useTheme();
  const { open, setOpen } = useSearch();
  const session = useSession();
  const { t } = useTranslation();
  const groups = navTargets(navGroupsFor(session?.user));

  function run(command: () => unknown) {
    setOpen(false);
    command();
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t('ui.search.title')}
      description={t('ui.search.description')}
    >
      <CommandInput placeholder={t('ui.search.input')} />
      <CommandList>
        <CommandEmpty>{t('ui.search.empty')}</CommandEmpty>
        {groups.map((group) => (
          <CommandGroup key={group.title} heading={group.title}>
            {group.targets.map((target) => (
              <CommandItem
                key={`${target.label}-${String(target.url)}`}
                value={target.label}
                onSelect={() => run(() => navigate({ to: target.url }))}
              >
                <ArrowRight className="text-muted-foreground" />
                {target.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        <CommandSeparator />
        <CommandGroup heading={t('ui.theme.heading')}>
          <CommandItem value={t('ui.theme.light')} onSelect={() => run(() => setTheme('light'))}>
            <Sun />
            {t('common.theme.light')}
          </CommandItem>
          <CommandItem value={t('ui.theme.dark')} onSelect={() => run(() => setTheme('dark'))}>
            <Moon />
            {t('common.theme.dark')}
          </CommandItem>
          <CommandItem value={t('ui.theme.system')} onSelect={() => run(() => setTheme('system'))}>
            <Laptop />
            {t('common.theme.system')}
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
