import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from 'react-i18next';

/** A password field with a button that shows or hides what was typed. */
export function PasswordInput({ className, disabled, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <div className={cn('relative', className)}>
      <Input
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        className="pe-10"
        {...props}
      />
      <Button
        type="button"
        size="icon"
        variant="ghost"
        disabled={disabled}
        className="text-muted-foreground absolute end-1 top-1/2 size-7 -translate-y-1/2"
        onClick={() => setVisible((shown) => !shown)}
      >
        {visible ? <EyeOff /> : <Eye />}
        <span className="sr-only">{visible ? t('ui.password.hide') : t('ui.password.show')}</span>
      </Button>
    </div>
  );
}
