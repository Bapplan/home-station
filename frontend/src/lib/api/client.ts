/**
 * Thin typed fetch wrapper.
 *
 * Returns parsed JSON typed against the OpenAPI `paths` map.
 * - credentials: include — keeps Django sessionid cookie.
 * - 401/403 → bounce to /admin/login/ (Task 26 wires the corresponding
 *   server-side auth gate; this client behavior matches the plan §26).
 * - Non-2xx → throw so TanStack Query surfaces an error state.
 */
import type { paths } from "@/types/api";

export type ApiPath = keyof paths;

// ─────────────────────────────────────────────
// Core request — handles auth bounce + error surface
// ─────────────────────────────────────────────
async function request(
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    ...init,
  });

  if (res.status === 401 || res.status === 403) {
    const next = encodeURIComponent(
      window.location.pathname + window.location.search,
    );
    window.location.href = `/admin/login/?next=${next}`;
    throw new Error("Not authenticated — redirecting to login");
  }

  if (!res.ok) {
    throw new Error(`API ${res.status}: ${res.statusText}`);
  }

  if (res.status === 204) return null;
  return res.json();
}

// ─────────────────────────────────────────────
// Public API surface — GET and POST helpers typed to OpenAPI paths
// ─────────────────────────────────────────────
export const api = {
  get: <P extends ApiPath>(path: P) =>
    request(path as string, { method: "GET" }),
  post: <P extends ApiPath>(path: P, body?: unknown) =>
    request(path as string, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <P extends ApiPath>(path: P, body?: unknown) =>
    request(path as string, {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
};
