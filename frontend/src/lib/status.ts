/**
 * Status color and label semantics — single source of truth.
 *
 * Per redesign-spec Q17, status maps to a tinted-chip variant (faint bg
 * tint, bright text). Pulse dots use the solid color. Priority is the
 * same vocabulary applied to review items.
 */

export type StatusTone =
  | "ok"
  | "warn"
  | "down"
  | "info"
  | "idle";

export type Priority = "low" | "normal" | "high" | "urgent";

// ─────────────────────────────────────────────
// Tailwind class fragments per tone
// Chip = bg/10 tint + foreground-400; dot = solid 500.
// ─────────────────────────────────────────────
export const STATUS_CHIP: Record<StatusTone, string> = {
  ok: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  warn: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  down: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  info: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  idle: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

export const STATUS_DOT: Record<StatusTone, string> = {
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  down: "bg-rose-500",
  info: "bg-sky-500",
  idle: "bg-zinc-500",
};

// ─────────────────────────────────────────────
// Aliases mapping domain words → tone
// Lets callers pass `"healthy"`/`"approved"`/etc. without re-mapping
// at every call site.
// ─────────────────────────────────────────────
export const STATUS_ALIASES: Record<string, StatusTone> = {
  ok: "ok",
  healthy: "ok",
  active: "ok",
  approved: "ok",
  running: "ok",

  warn: "warn",
  warning: "warn",
  stale: "warn",
  draft: "warn",
  "needs-review": "warn",

  down: "down",
  error: "down",
  rejected: "down",
  critical: "down",

  info: "info",
  live: "info",
  syncing: "info",

  unknown: "idle",
  idle: "idle",
  archived: "idle",
};

const VALID_TONES = new Set<StatusTone>(["ok", "warn", "down", "info", "idle"]);

export function resolveTone(input: string | StatusTone | null | undefined): StatusTone {
  if (!input) return "idle";
  const aliased = STATUS_ALIASES[input];
  if (aliased) return aliased;
  if (VALID_TONES.has(input as StatusTone)) return input as StatusTone;
  return "idle";
}

export const PRIORITY_TONE: Record<Priority, StatusTone> = {
  low: "idle",
  normal: "info",
  high: "warn",
  urgent: "down",
};
