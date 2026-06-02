/**
 * Dashboard hooks.
 *
 * `useDashboardSummary` polls `/api/dashboard/summary/` at 5s and is the
 * single source for the home hero strip (Q8 / D3). Tiles `select` their
 * own slice so a change in one stat does not re-render the others.
 *
 * The summary endpoint is implemented in PR2 (T12). Until then this
 * hook returns a typed-but-empty default so the hero can mount without
 * crashing. Cards in `components/cards/` continue to use their own
 * per-card endpoints unchanged.
 */
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type DashboardSummary = {
  hermes: {
    state: "running" | "idle" | "down" | "unknown";
    lastSeenAt: string | null;
  };
  services: {
    up: number;
    total: number;
  };
  openReview: {
    count: number;
  };
  todayCost: {
    totalUsd: string;
    spark: Array<{ t: string; v: number }>;
  };
};

const SUMMARY_POLL_MS = 5_000;

export function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.dashboard.summary(),
    queryFn: async (): Promise<DashboardSummary> => {
      // Endpoint lands in PR2 (T12). Until then resolve to a safe empty
      // shape so the hero can render its idle state without errors.
      try {
        return (await api.get(
          "/api/dashboard/summary/" as never,
        )) as DashboardSummary;
      } catch {
        return EMPTY_SUMMARY;
      }
    },
    refetchInterval: SUMMARY_POLL_MS,
    refetchOnWindowFocus: false,
  });
}

const EMPTY_SUMMARY: DashboardSummary = {
  hermes: { state: "unknown", lastSeenAt: null },
  services: { up: 0, total: 0 },
  openReview: { count: 0 },
  todayCost: { totalUsd: "0.00", spark: [] },
};
