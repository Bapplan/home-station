/**
 * Model usage hooks.
 *
 * Per Q6a, models = LLM endpoints (OpenAI, Anthropic, OpenRouter, local).
 * /api/model-usage/summary/ powers the Cost + Providers tabs; the raw
 * list is for the Usage tab.
 */
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export type ModelUsage = {
  id: string;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost_usd: string;
  period_date: string | null;
  external_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type ModelsSummary = {
  window_days: number;
  total_usd: string;
  total_input_tokens: number;
  total_output_tokens: number;
  by_provider: Array<{
    provider: string;
    cost_usd: number;
    input_tokens: number;
    output_tokens: number;
  }>;
  by_model: Array<{
    provider: string;
    model: string;
    cost_usd: number;
    input_tokens: number;
    output_tokens: number;
  }>;
  daily: Array<{ date: string; cost_usd: number }>;
};

export function useModelUsage() {
  return useQuery({
    queryKey: queryKeys.modelsUsage.list(),
    queryFn: async () => {
      const raw = (await api.get("/api/model-usage/" as never)) as
        | ModelUsage[]
        | { results?: ModelUsage[] };
      return Array.isArray(raw) ? raw : (raw.results ?? []);
    },
  });
}

export function useModelsSummary(days = 30) {
  return useQuery({
    queryKey: ["models-usage", "summary", { days }],
    queryFn: () =>
      api.get(
        `/api/model-usage/summary/?days=${days}` as never,
      ) as Promise<ModelsSummary>,
  });
}
