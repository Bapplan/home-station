/**
 * Spec phase references for stub EmptyState components.
 *
 * Each route that ships as a Q15 "stub" variant references the phase of
 * `_anders-command-center-build-spec.md` it will eventually fulfill,
 * plus a short list of features that will live there once built.
 *
 * Keep this file as the single source so phase numbers do not drift
 * across the codebase.
 */

export type SpecPhase = {
  /** Phase number in the canonical spec. */
  number: number;
  /** Short title shown in the stub footer link. */
  title: string;
  /** What will live on the page once the phase ships. */
  features: string[];
};

export const SPEC_PHASES: Record<string, SpecPhase> = {
  hermes: {
    number: 4,
    title: "Hermes Integration",
    features: [
      "Live Hermes agent status from ~/.hermes:ro",
      "Sessions, skills, memory summaries, cron jobs",
      "Send-to-Hermes one-way command inbox",
    ],
  },
  models: {
    number: 11,
    title: "Model & API Usage",
    features: [
      "Per-provider usage and cost",
      "Daily / weekly / monthly cost trends",
      "Provider key management (later)",
    ],
  },
  documents: {
    number: 6,
    title: "Documents & Notes",
    features: [
      "Detected documents from indexer (read-only)",
      "Filter by type and project",
      "Inbox for documents awaiting review",
    ],
  },
};
