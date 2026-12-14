import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface Choice {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Radix items cannot have an empty value, so "no choice" travels as this. */
const NONE = '__none__';

/**
 * The app's one dropdown for a list of choices, built on the shadcn Select (the
 * same look as the dashboard filters). `value` is the chosen id, or `''` for
 * none; `emptyLabel` adds a first row that means none (for example "Semua Site").
 */
export function ChoiceSelect({
  id,
  value,
  onChange,
  options,
  emptyLabel,
  placeholder,
  disabled,
  className = 'w-full',
  'aria-label': ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: Choice[];
  emptyLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}) {
  const shown = value === '' && emptyLabel !== undefined ? NONE : value;
  return (
    <Select value={shown} onValueChange={(next) => onChange(next === NONE ? '' : next)} disabled={disabled}>
      <SelectTrigger id={id} className={className} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {emptyLabel !== undefined && <SelectItem value={NONE}>{emptyLabel}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
