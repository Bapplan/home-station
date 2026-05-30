/**
 * Normalize a DRF list endpoint's response shape.
 * Returns the inner results array whether the API paginates or not.
 */
export function toRows<T = unknown>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object" && "results" in data) {
    const rows = (data as { results: unknown }).results;
    if (Array.isArray(rows)) return rows as T[];
  }
  return [];
}
