import { intlLocale } from '@/i18n';
/** `Hendra Saputra` is HS, `Hendra` is HE, a name with no letters is `?`. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  if (!first) return '?';
  const last = words.length > 1 ? words[words.length - 1]! : undefined;
  const letters = last ? `${[...first][0]}${[...last][0]}` : [...first].slice(0, 2).join('');
  return letters.toLocaleUpperCase(intlLocale);
}
