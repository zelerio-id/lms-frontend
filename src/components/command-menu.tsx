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
import { sidebarData } from '@/components/layout/data/sidebar-data';
import { navTargets, visibleGroups } from '@/components/layout/nav-links';
import { useSearch } from '@/context/search-provider';
import { useTheme } from '@/context/theme-provider';
import { useSession } from '@/lib/use-session';

/** Jump to any page in the sidebar, or change the theme, from the keyboard. */
export function CommandMenu() {
  const navigate = useNavigate();
  const { setTheme } = useTheme();
  const { open, setOpen } = useSearch();
  const session = useSession();
  const groups = navTargets(visibleGroups(sidebarData.navGroups, session?.user.role));

  function run(command: () => unknown) {
    setOpen(false);
    command();
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Cari"
      description="Cari halaman atau perintah."
    >
      <CommandInput placeholder="Ketik halaman atau perintah…" />
      <CommandList>
        <CommandEmpty>Tidak ada hasil.</CommandEmpty>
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
        <CommandGroup heading="Tema">
          <CommandItem value="Tema terang" onSelect={() => run(() => setTheme('light'))}>
            <Sun />
            Terang
          </CommandItem>
          <CommandItem value="Tema gelap" onSelect={() => run(() => setTheme('dark'))}>
            <Moon />
            Gelap
          </CommandItem>
          <CommandItem value="Tema ikuti sistem" onSelect={() => run(() => setTheme('system'))}>
            <Laptop />
            Ikuti sistem
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
