/**
 * /search — full-page search across projects, knowledge pages, documents.
 *
 * Layout: input on top, grouped results below (one section per type),
 * each section ordered by rank desc. The cmd+k palette covers most
 * everyday lookups; this page is for deep dives where the user wants
 * to see all hits side-by-side, copy paths, etc.
 *
 * URL state: ?q=<term> reflects the current query so links and refreshes
 * preserve context.
 */
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { EmptyState } from "@/components/primitives/EmptyState";
import {
  useDebouncedValue,
  useSearch,
  type SearchResult,
} from "@/lib/api/search";

const GROUP_LABELS: Record<SearchResult["type"], string> = {
  project: "Projects",
  knowledge_page: "Wiki pages",
  document: "Documents",
};

const GROUP_ORDER: Array<SearchResult["type"]> = [
  "project",
  "knowledge_page",
  "document",
];

export default function SearchRoute() {
  const [query, setQuery] = useState(() => initialQueryFromUrl());
  const debounced = useDebouncedValue(query, 250);
  const { data, isLoading, isFetching } = useSearch(debounced);

  // ─────────────────────────────────────────────
  // Mirror the typed query into ?q= without router params (lighter than
  // TanStack Router search params for a single string).
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (debounced.trim()) {
      url.searchParams.set("q", debounced);
    } else {
      url.searchParams.delete("q");
    }
    window.history.replaceState({}, "", url.toString());
  }, [debounced]);

  const grouped = useMemo(() => groupResults(data ?? []), [data]);
  const total = data?.length ?? 0;

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Search</h1>
        <p className="text-sm text-muted-foreground">
          Full-text across projects, wiki pages, and documents. The
          command palette (⌘K) covers quick jumps; this page is for
          digging in.
        </p>
      </header>

      <Card className="p-3">
        <div className="flex items-center gap-2">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Type at least 2 characters…"
            className="h-9"
          />
          {isFetching ? (
            <StatusBadge tone="info">searching…</StatusBadge>
          ) : debounced.trim().length >= 2 ? (
            <StatusBadge tone="idle">{total}</StatusBadge>
          ) : null}
        </div>
      </Card>

      {debounced.trim().length < 2 ? (
        <EmptyState
          variant="empty"
          title="Type to search"
          description="Two characters or more. Results group by kind and rank by relevance."
        />
      ) : isLoading ? (
        <Skeleton className="h-32" />
      ) : total === 0 ? (
        <EmptyState
          variant="empty"
          title="No matches"
          description={`Nothing matches "${debounced}". Try a different word or check spelling.`}
        />
      ) : (
        <div className="space-y-4">
          {GROUP_ORDER.map((type) => {
            const rows = grouped[type];
            if (!rows || rows.length === 0) return null;
            return <ResultGroup key={type} type={type} rows={rows} />;
          })}
        </div>
      )}
    </section>
  );
}

function ResultGroup({
  type,
  rows,
}: {
  type: SearchResult["type"];
  rows: SearchResult[];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm">{GROUP_LABELS[type]}</CardTitle>
        <StatusBadge tone="idle">{rows.length}</StatusBadge>
      </CardHeader>
      <CardContent className="space-y-1">
        {rows.map((row) => (
          <Link
            key={`${row.type}-${row.id}`}
            to={row.url}
            className="flex items-center gap-3 rounded px-2 py-1.5 text-sm hover:bg-accent/40"
          >
            <span className="truncate font-medium">{row.title}</span>
            {row.path ? (
              <code className="truncate text-xs text-muted-foreground">
                {row.path}
              </code>
            ) : row.slug ? (
              <code className="text-xs text-muted-foreground">{row.slug}</code>
            ) : null}
            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
              rank {row.rank.toFixed(2)}
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────
// helpers
// ─────────────────────────────────────────────

function initialQueryFromUrl(): string {
  if (typeof window === "undefined") return "";
  return new URL(window.location.href).searchParams.get("q") ?? "";
}

function groupResults(
  results: SearchResult[],
): Record<SearchResult["type"], SearchResult[]> {
  const out: Record<SearchResult["type"], SearchResult[]> = {
    project: [],
    knowledge_page: [],
    document: [],
  };
  for (const row of results) {
    if (out[row.type]) out[row.type].push(row);
  }
  return out;
}
