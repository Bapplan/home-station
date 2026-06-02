/**
 * Services / health API hooks.
 *
 * - useServices polls every 10s — the services page is "live", and 10s
 *   matches the worker's typical check cadence.
 * - useServiceHistory pulls a per-service check log with a configurable
 *   limit; 30s poll is enough since history rows are append-only.
 * - useFlakyServices hits the /flaky/ leaderboard. The default 24h
 *   window lines up with the History tab's overview.
 */
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

const SERVICES_POLL_MS = 10_000;
const HISTORY_POLL_MS = 30_000;

export type Service = {
  id: string;
  slug: string;
  name: string;
  service_type: string;
  current_status: string;
  url: string;
  last_checked_at: string | null;
  metadata: Record<string, unknown>;
};

export type ServiceCheck = {
  id: number;
  status: string;
  latency_ms: number | null;
  error: string;
  checked_at: string;
};

export type FlakyRow = {
  slug: string;
  name: string;
  current_status: string;
  transitions: number;
  checks: number;
  uptime_pct: number;
};

// ─────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────

export function useServices() {
  return useQuery({
    queryKey: queryKeys.services.current(),
    queryFn: async () => {
      const raw = (await api.get("/api/services/" as never)) as
        | Service[]
        | { results?: Service[] };
      return Array.isArray(raw) ? raw : (raw.results ?? []);
    },
    refetchInterval: SERVICES_POLL_MS,
  });
}

export function useServiceHistory(slug: string | null, limit = 200) {
  return useQuery({
    queryKey: slug
      ? [...queryKeys.services.history(slug), { limit }]
      : ["services", "history", null],
    enabled: Boolean(slug),
    queryFn: () =>
      api.get(
        `/api/services/${slug}/history/?limit=${limit}` as never,
      ) as Promise<ServiceCheck[]>,
    refetchInterval: HISTORY_POLL_MS,
  });
}

export function useFlakyServices(hours = 24) {
  return useQuery({
    queryKey: ["services", "flaky", { hours }],
    queryFn: async () => {
      const raw = (await api.get(
        `/api/services/flaky/?hours=${hours}` as never,
      )) as { results?: FlakyRow[]; window_hours: number };
      return raw.results ?? [];
    },
    refetchInterval: HISTORY_POLL_MS,
  });
}
