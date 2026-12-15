import { Check, Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LANGUAGES, LANGUAGE_NAMES, changeLanguage, currentLanguage } from '@/i18n';

/** Globe button that opens the language choice; picking one reloads the page in it. */
export function LanguageSwitch() {
  const { t } = useTranslation();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="scale-95">
          <Languages className="size-[1.2rem]" />
          <span className="sr-only">{t('common.language.change')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LANGUAGES.map((language) => (
          <DropdownMenuItem
            key={language}
            onSelect={() => language !== currentLanguage && changeLanguage(language)}
          >
            {LANGUAGE_NAMES[language]}
            <Check className={cn('ms-auto size-3.5', language !== currentLanguage && 'invisible')} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
