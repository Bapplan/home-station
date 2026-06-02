/**
 * Agents API hooks.
 *
 * `/agents` lists the local agents that DO work — Hermes, Claude Code,
 * Codex, Windsurf, Cursor, etc. (per Q6a, models are split into
 * lib/api/models-usage.ts so cost lives separately.)
 */
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type Agent = {
  id: string;
  slug: string;
  name: string;
  agent_type: string;
  description: string;
  metadata: Record<string, unknown>;
};

export type AgentSession = {
  id: string;
  agent: string;
  project: string | null;
  summary: string;
  started_at: string;
  ended_at: string | null;
};

const SESSIONS_POLL_MS = 30_000;

export function useAgents() {
  return useQuery({
    queryKey: queryKeys.agents.list(),
    queryFn: async () => {
      const raw = (await api.get("/api/agents/" as never)) as
        | Agent[]
        | { results?: Agent[] };
      return Array.isArray(raw) ? raw : (raw.results ?? []);
    },
  });
}

export function useAgentSessions() {
  return useQuery({
    queryKey: queryKeys.agents.sessions(),
    queryFn: async () => {
      const raw = (await api.get("/api/agents/sessions/" as never)) as
        | AgentSession[]
        | { results?: AgentSession[] };
      return Array.isArray(raw) ? raw : (raw.results ?? []);
    },
    refetchInterval: SESSIONS_POLL_MS,
  });
}
