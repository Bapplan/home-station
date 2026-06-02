/**
 * Documents API hooks.
 *
 * Documents are metadata-only records in the dashboard: title, type,
 * path, summary, tags, project link. Full content stays on disk (and
 * eventually pgvector chunks). The /summary/ endpoint feeds the
 * "By Type" tab and any future cards.
 */
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type Document = {
  id: string;
  title: string;
  path: string;
  path_hash: string;
  content_hash: string;
  document_type: string;
  summary: string;
  tags: string[];
  project: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type DocumentsSummary = {
  total: number;
  by_type: Array<{ type: string; count: number }>;
  by_project: Array<{ project: string; count: number }>;
};

export function useDocuments() {
  return useQuery({
    queryKey: queryKeys.documents.list(),
    queryFn: async () => {
      const raw = (await api.get("/api/documents/" as never)) as
        | Document[]
        | { results?: Document[] };
      return Array.isArray(raw) ? raw : (raw.results ?? []);
    },
  });
}

export function useDocumentsSummary() {
  return useQuery({
    queryKey: ["documents", "summary"],
    queryFn: () =>
      api.get("/api/documents/summary/" as never) as Promise<DocumentsSummary>,
  });
}
