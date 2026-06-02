/**
 * Review queue API hooks.
 *
 * The review queue is the ONLY write path into the Knowledge Vault — so
 * every mutation here invalidates the open/approved/rejected lists and
 * the dashboard summary (open count drives the home hero tile).
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type ReviewItem = {
  id: string;
  item_type: string;
  title: string;
  body: string;
  status: "open" | "approved" | "rejected" | "merged";
  priority: "low" | "normal" | "high" | "urgent";
  dedupe_key: string;
  source_agent: string | null;
  source_path: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

// ─────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────

export function useReviewItems(status?: ReviewItem["status"]) {
  return useQuery({
    queryKey: queryKeys.review.list(status),
    queryFn: async () => {
      const raw = (await api.get("/api/review-items/" as never)) as
        | ReviewItem[]
        | { results?: ReviewItem[] };
      const all = Array.isArray(raw) ? raw : (raw.results ?? []);
      return status ? all.filter((item) => item.status === status) : all;
    },
  });
}

export function useApproveReviewItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(
        `/api/review-items/${id}/approve/` as never,
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.review.all });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary() });
    },
  });
}

export function useRejectReviewItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(
        `/api/review-items/${id}/reject/` as never,
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.review.all });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary() });
    },
  });
}
