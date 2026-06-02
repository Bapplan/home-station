/**
 * Search API hook.
 *
 * Backend returns a flat list sorted by rank. Each result carries
 * `type`, `id`, `title`, `url`, `rank`, plus type-specific fields
 * (slug, path) that callers can read if useful.
 */
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type SearchResult = {
  type: "project" | "knowledge_page" | "document";
  id: string;
  title: string;
  url: string;
  rank: number;
  slug?: string;
  name?: string;
  path?: string;
};

export function useSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: queryKeys.search.query(trimmed),
    enabled: trimmed.length >= 2,
    queryFn: async () => {
      const raw = (await api.get(
        `/api/search/?q=${encodeURIComponent(trimmed)}` as never,
      )) as SearchResult[] | { results?: SearchResult[] };
      if (Array.isArray(raw)) return raw;
      return raw.results ?? [];
    },
    staleTime: 15_000,
  });
}

// ─────────────────────────────────────────────
// Debounced wrapper — for the search page input where each keystroke
// shouldn't fire a backend call. 250ms is a good balance for FTS.
// ─────────────────────────────────────────────
export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
