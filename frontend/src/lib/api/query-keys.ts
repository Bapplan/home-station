/**
 * Stable queryKey factories.
 *
 * Every hook in lib/api/*.ts derives its TanStack Query key through one
 * of these factories. Centralising it keeps invalidation predictable
 * (e.g. `queryClient.invalidateQueries({ queryKey: queryKeys.projects.all })`)
 * and avoids the typo class of bugs that drift apart over time.
 */

export const queryKeys = {
  // ─────────────────────────────────────────────
  // Dashboard
  // ─────────────────────────────────────────────
  dashboard: {
    summary: () => ["dashboard", "summary"] as const,
  },

  // ─────────────────────────────────────────────
  // Projects
  // ─────────────────────────────────────────────
  projects: {
    all: ["projects"] as const,
    list: () => [...queryKeys.projects.all, "list"] as const,
    detail: (slug: string) =>
      [...queryKeys.projects.all, "detail", slug] as const,
    git: (slug: string) =>
      [...queryKeys.projects.all, "git", slug] as const,
    readiness: (slug: string) =>
      [...queryKeys.projects.all, "readiness", slug] as const,
  },

  // ─────────────────────────────────────────────
  // Knowledge / wiki
  // ─────────────────────────────────────────────
  knowledge: {
    all: ["knowledge"] as const,
    pages: () => [...queryKeys.knowledge.all, "pages"] as const,
    health: () => [...queryKeys.knowledge.all, "health"] as const,
    forProject: (slug: string) =>
      [...queryKeys.knowledge.all, "project", slug] as const,
  },

  // ─────────────────────────────────────────────
  // Documents
  // ─────────────────────────────────────────────
  documents: {
    all: ["documents"] as const,
    list: () => [...queryKeys.documents.all, "list"] as const,
    forProject: (slug: string) =>
      [...queryKeys.documents.all, "project", slug] as const,
  },

  // ─────────────────────────────────────────────
  // Agents
  // ─────────────────────────────────────────────
  agents: {
    all: ["agents"] as const,
    list: () => [...queryKeys.agents.all, "list"] as const,
    sessions: () => [...queryKeys.agents.all, "sessions"] as const,
  },

  // ─────────────────────────────────────────────
  // Hermes
  // ─────────────────────────────────────────────
  hermes: {
    status: () => ["hermes", "status"] as const,
    sessions: () => ["hermes", "sessions"] as const,
    memory: () => ["hermes", "memory"] as const,
  },

  // ─────────────────────────────────────────────
  // Review queue
  // ─────────────────────────────────────────────
  review: {
    all: ["review"] as const,
    list: (status?: string) =>
      status
        ? ([...queryKeys.review.all, "list", status] as const)
        : ([...queryKeys.review.all, "list"] as const),
    item: (id: string) =>
      [...queryKeys.review.all, "item", id] as const,
  },

  // ─────────────────────────────────────────────
  // Services
  // ─────────────────────────────────────────────
  services: {
    all: ["services"] as const,
    current: () => [...queryKeys.services.all, "current"] as const,
    history: (slug: string) =>
      [...queryKeys.services.all, "history", slug] as const,
  },

  // ─────────────────────────────────────────────
  // Model usage
  // ─────────────────────────────────────────────
  modelsUsage: {
    all: ["models-usage"] as const,
    list: () => [...queryKeys.modelsUsage.all, "list"] as const,
  },

  // ─────────────────────────────────────────────
  // Search
  // ─────────────────────────────────────────────
  search: {
    query: (q: string) => ["search", q] as const,
  },
} as const;
