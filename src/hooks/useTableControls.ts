import { useState, useMemo } from "react";

interface UseTableControlsOptions<T> {
  data: T[];
  searchFields: (keyof T)[];
  pageSize?: number;
}

export function useTableControls<T>({ data, searchFields, pageSize = 20 }: UseTableControlsOptions<T>) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const searched = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((item) =>
      searchFields.some((field) => {
        const val = item[field];
        return typeof val === "string" && val.toLowerCase().includes(q);
      })
    );
  }, [data, search, searchFields]);

  const totalPages = Math.max(1, Math.ceil(searched.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return searched.slice(start, start + pageSize);
  }, [searched, safePage, pageSize]);

  // Reset page when search changes
  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  return {
    search,
    setSearch: handleSearch,
    page: safePage,
    setPage,
    totalPages,
    totalFiltered: searched.length,
    paged,
  };
}
