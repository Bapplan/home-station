/**
 * Hermes API hooks.
 *
 * Reads:
 *  - useHermesStatus     /api/hermes/status/    (10s poll)
 *  - useHermesSessions   /api/hermes/sessions/  (30s poll)
 *  - useHermesSkills     /api/hermes/skills/
 *  - useHermesMemory     /api/hermes/memory/    (30s poll)
 *
 * Mutation:
 *  - useSendToHermes  POSTs the payload to /api/hermes/send/ and invalidates
 *    the dashboard summary so the hero's Hermes tile picks up state changes.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type HermesStatus = {
  online?: boolean;
  state?: string;
  reason?: string;
  lastSeenAt?: string | null;
  [key: string]: unknown;
};

export type HermesSession = {
  id?: string;
  title?: string;
  started_at?: string;
  project?: string | null;
  [key: string]: unknown;
};

export type HermesSkill = {
  id?: string;
  name?: string;
  description?: string;
  [key: string]: unknown;
};

export type HermesMemory = Record<string, unknown>;

export type SendPayload = {
  prompt: string;
  kind?: "task" | "ask";
  tags?: string[];
};

export type SendResult = {
  queued: boolean;
  path: string;
  payload: Record<string, unknown>;
};

// ─────────────────────────────────────────────
// Reads
// ─────────────────────────────────────────────

const STATUS_POLL_MS = 10_000;
const SLOW_POLL_MS = 30_000;

export function useHermesStatus() {
  return useQuery({
    queryKey: queryKeys.hermes.status(),
    queryFn: () => api.get("/api/hermes/status/" as never) as Promise<HermesStatus>,
    refetchInterval: STATUS_POLL_MS,
  });
}

export function useHermesSessions() {
  return useQuery({
    queryKey: queryKeys.hermes.sessions(),
    queryFn: () =>
      api.get("/api/hermes/sessions/" as never) as Promise<HermesSession[]>,
    refetchInterval: SLOW_POLL_MS,
  });
}

export function useHermesSkills() {
  return useQuery({
    queryKey: ["hermes", "skills"],
    queryFn: () =>
      api.get("/api/hermes/skills/" as never) as Promise<HermesSkill[]>,
  });
}

export function useHermesMemory() {
  return useQuery({
    queryKey: queryKeys.hermes.memory(),
    queryFn: () =>
      api.get("/api/hermes/memory/" as never) as Promise<HermesMemory>,
    refetchInterval: SLOW_POLL_MS,
  });
}

// ─────────────────────────────────────────────
// Write — the only one-way write path from dashboard to Hermes
// ─────────────────────────────────────────────

export function useSendToHermes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SendPayload) =>
      api.post("/api/hermes/send/" as never, payload) as Promise<SendResult>,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary() });
    },
  });
}
