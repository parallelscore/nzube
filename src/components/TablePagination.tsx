import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

interface Props {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  page: number;
  totalPages: number;
  totalFiltered: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export function TablePagination({
  search, onSearchChange, searchPlaceholder = "Search...",
  page, totalPages, totalFiltered, totalItems, onPageChange,
}: Props) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="pl-9 bg-secondary"
        />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>
          {totalFiltered === totalItems
            ? `${totalItems} items`
            : `${totalFiltered} of ${totalItems}`}
        </span>
        {totalPages > 1 && (
          <>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[60px] text-center">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
