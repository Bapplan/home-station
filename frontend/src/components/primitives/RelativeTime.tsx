/**
 * RelativeTime — human-readable elapsed time, auto-refreshing.
 *
 * Uses date-fns/formatDistanceToNow with a 30-second tick so "2s ago"
 * becomes "a minute ago" without a router event. Tree-shaken via the
 * subpath import.
 */
import { formatDistanceToNow } from "date-fns/formatDistanceToNow";
import { useEffect, useState } from "react";

const TICK_MS = 30_000;

type RelativeTimeProps = {
  /** ISO 8601 string or Date instance. */
  date: string | Date | null | undefined;
  /** Append "ago" / "in" suffix per date-fns option. Default true. */
  addSuffix?: boolean;
  /** Fallback text when date is null/undefined. */
  fallback?: string;
  className?: string;
};

function toDate(input: string | Date | null | undefined): Date | null {
  if (!input) return null;
  if (input instanceof Date) return input;
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function RelativeTime({
  date,
  addSuffix = true,
  fallback = "—",
  className,
}: RelativeTimeProps) {
  const target = toDate(date);
  const [, force] = useState(0);

  // ─────────────────────────────────────────────
  // Tick every 30s so the rendered string stays current
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (!target) return;
    const id = setInterval(() => force((n) => n + 1), TICK_MS);
    return () => clearInterval(id);
  }, [target]);

  if (!target) {
    return <span className={className}>{fallback}</span>;
  }

  return (
    <time
      dateTime={target.toISOString()}
      className={className}
      title={target.toLocaleString()}
    >
      {formatDistanceToNow(target, { addSuffix })}
    </time>
  );
}
