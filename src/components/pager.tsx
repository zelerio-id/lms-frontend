import { Button } from '@/components/ui/button';

interface PagerProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Previous / next buttons under a paginated table; hidden when one page fits. */
export function Pager({ page, totalPages, onPageChange }: PagerProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-end gap-2">
      <span className="text-muted-foreground text-sm">
        Halaman {page} dari {totalPages}
      </span>
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Sebelumnya
      </Button>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Berikutnya
      </Button>
    </div>
  );
}
