import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initialsOf } from '@/lib/initials';

/**
 * A worker's face photo, or their initials until there is one (or while it
 * loads, or when it fails). The photo is an audited Attachment, so callers pass
 * a link only where one worker is shown, never for a whole list. It is
 * decoration: the name is always written beside it.
 */
export function PersonAvatar({ name, photoUrl, className }: { name: string; photoUrl?: string | null; className?: string }) {
  return (
    <Avatar className={className} aria-hidden>
      {photoUrl && <AvatarImage src={photoUrl} alt="" className="object-cover" />}
      <AvatarFallback className="bg-secondary text-secondary-foreground font-medium">{initialsOf(name)}</AvatarFallback>
    </Avatar>
  );
}
