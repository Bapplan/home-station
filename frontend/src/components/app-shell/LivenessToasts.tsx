/**
 * LivenessToasts — Sonner toasts on dashboard summary state changes (Q14).
 *
 * Sits in the shell, subscribes to useDashboardSummary, and diffs the
 * previous response against the next one. When something changed in a
 * user-visible way, fires a single toast through Sonner.
 *
 * Cases:
 *  - hermes.state crossed in/out of "down" or "unknown"
 *  - services_summary.up went down (a service flipped to down)
 *  - openReview.count grew (new review item arrived)
 *
 * The first response after mount is the baseline — no toasts fire on
 * the very first poll so the user does not see a stale notification
 * burst on page load.
 */
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useDashboardSummary, type DashboardSummary } from "@/lib/api/dashboard";

export function LivenessToasts() {
  const { data } = useDashboardSummary();
  const prev = useRef<DashboardSummary | null>(null);

  useEffect(() => {
    if (!data) return;
    const previous = prev.current;
    prev.current = data;

    // First poll establishes the baseline; do not fire toasts.
    if (!previous) return;

    diff(previous, data);
  }, [data]);

  return null;
}

// ─────────────────────────────────────────────
// diff — single place where all liveness rules live
// ─────────────────────────────────────────────
function diff(prev: DashboardSummary, next: DashboardSummary) {
  // Hermes state transition
  if (prev.hermes.state !== next.hermes.state) {
    if (next.hermes.state === "down") {
      toast.error("Hermes is down");
    } else if (next.hermes.state === "running" && prev.hermes.state !== "running") {
      toast.success("Hermes is back online");
    } else if (next.hermes.state === "idle" && prev.hermes.state === "running") {
      toast.warning("Hermes went idle");
    }
  }

  // Services up count dropped (= something flipped to down)
  const prevDown = prev.services_summary.total - prev.services_summary.up;
  const nextDown = next.services_summary.total - next.services_summary.up;
  if (nextDown > prevDown) {
    toast.error(
      `${nextDown - prevDown} service${nextDown - prevDown > 1 ? "s" : ""} went down`,
    );
  } else if (nextDown < prevDown && nextDown === 0) {
    toast.success("All services healthy");
  }

  // New review item arrived
  if (next.openReview.count > prev.openReview.count) {
    const delta = next.openReview.count - prev.openReview.count;
    toast(
      delta === 1
        ? "New review item awaiting your attention"
        : `${delta} new review items awaiting your attention`,
      { duration: 6000 },
    );
  }
}
