/**
 * Public surface of the data layer.
 *
 * - `api`         — typed fetch wrapper (GET / POST).
 * - `queryKeys`   — stable queryKey factories for TanStack Query.
 * - Resource hooks live in sibling files (dashboard.ts, projects.ts, ...).
 *
 * Existing call sites that imported `{ api } from "@/lib/api"` continue
 * to work — this index re-exports from client.ts.
 */
export { api, type ApiPath } from "./client";
export { queryKeys } from "./query-keys";
