import { useCallback, useEffect, useState } from "react";
import { useDebounce } from "./useDebounce";
import { usePagination } from "./usePagination";

interface UseEntityListOptions {
  endpoint: string;
  limit?: number;
}

interface ListResponse<T> {
  data: T[];
  total: number;
}

export function useEntityList<T>({ endpoint, limit = 20 }: UseEntityListOptions) {
  const { page, setPage } = usePagination(1, limit);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  // A stale page number combined with a new search term can otherwise land on an empty page,
  // reading as "no results" when matches exist on page 1.
  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    });

    fetch(`${endpoint}?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load (${res.status})`);
        return res.json() as Promise<ListResponse<T>>;
      })
      .then((body) => {
        setItems(body.data);
        setTotal(body.total);
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name !== "AbortError") setError(err.message);
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [endpoint, page, limit, debouncedSearch, reloadKey]);

  return { items, total, page, setPage, limit, search, setSearch, isLoading, error, reload };
}
