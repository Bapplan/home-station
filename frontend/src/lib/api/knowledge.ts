/**
 * Knowledge / Wiki API hooks.
 *
 * Pages list / content / backlinks / inbox / health — one file so the
 * Wiki route imports a single namespace and TanStack Query keys stay
 * derived from `queryKeys.knowledge.*`.
 */
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type KnowledgePage = {
  id: string;
  title: string;
  slug: string;
  path: string;
  status: string;
  project: string | null;
  frontmatter: Record<string, unknown>;
  summary: string;
  tags: string[];
  file_modified_at: string | null;
  last_indexed_at: string | null;
};

export type PageContent = {
  path: string;
  content: string;
  frontmatter: Record<string, unknown>;
  file_modified_at: string | null;
};

export type Backlink = {
  id: string;
  title: string;
  path: string;
};

export type InboxItem = {
  name: string;
  path: string;
  size: number;
  modified_at: string;
};

export type WikiHealth = {
  total: number;
  missing_frontmatter: number;
  stale: number;
  orphan: number;
  draft: number;
};

// ─────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────

export function usePages() {
  return useQuery({
    queryKey: queryKeys.knowledge.pages(),
    queryFn: async () => {
      const raw = (await api.get("/api/knowledge/pages/" as never)) as
        | KnowledgePage[]
        | { results?: KnowledgePage[] }
        | null;
      if (Array.isArray(raw)) return raw;
      return raw?.results ?? [];
    },
  });
}

export function usePageContent(pageId: string | null) {
  return useQuery({
    queryKey: ["knowledge", "content", pageId],
    enabled: Boolean(pageId),
    queryFn: () =>
      api.get(
        `/api/knowledge/pages/${pageId}/content/` as never,
      ) as Promise<PageContent>,
  });
}

export function useBacklinks(pageId: string | null) {
  return useQuery({
    queryKey: ["knowledge", "backlinks", pageId],
    enabled: Boolean(pageId),
    queryFn: async () => {
      const raw = (await api.get(
        `/api/knowledge/pages/${pageId}/backlinks/` as never,
      )) as { results?: Backlink[] };
      return raw.results ?? [];
    },
  });
}

export function useInbox() {
  return useQuery({
    queryKey: ["knowledge", "inbox"],
    queryFn: async () => {
      const raw = (await api.get("/api/knowledge/inbox/" as never)) as {
        results?: InboxItem[];
      };
      return raw.results ?? [];
    },
  });
}

export function useWikiHealth() {
  return useQuery({
    queryKey: queryKeys.knowledge.health(),
    queryFn: () =>
      api.get("/api/knowledge/health/" as never) as Promise<WikiHealth>,
  });
}
