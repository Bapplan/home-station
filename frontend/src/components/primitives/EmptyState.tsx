/**
 * EmptyState — two variants per Q15.
 *
 * - `empty` — real "no rows yet" surface. Icon Inbox, optional CTA.
 * - `stub`  — route is scaffolded but the phase has not shipped yet.
 *             Icon Construction, bullet list of upcoming features,
 *             footer link referencing the spec phase. No CTA.
 *
 * Both centered in a card-like container with min-height to feel
 * intentional, not broken.
 */
import { Construction, Inbox } from "lucide-react";
import type { ReactNode } from "react";
import type { SpecPhase } from "@/lib/spec-phases";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EmptyVariantProps = {
  variant: "empty";
  title: string;
  description?: string;
  /** Optional call-to-action (e.g. "Scan now"). */
  cta?: { label: string; onClick: () => void };
  icon?: ReactNode;
  className?: string;
};

type StubVariantProps = {
  variant: "stub";
  title: string;
  /** Spec phase reference shown in the footer. */
  phase: SpecPhase;
  /** Optional override; defaults to phase.features. */
  features?: string[];
  className?: string;
};

type EmptyStateProps = EmptyVariantProps | StubVariantProps;

export function EmptyState(props: EmptyStateProps) {
  if (props.variant === "empty") {
    return <EmptyStateEmpty {...props} />;
  }
  return <EmptyStateStub {...props} />;
}

// ─────────────────────────────────────────────
// "empty" variant — real zero-state
// ─────────────────────────────────────────────
function EmptyStateEmpty({
  title,
  description,
  cta,
  icon,
  className,
}: EmptyVariantProps) {
  return (
    <div
      className={cn(
        "flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-dashed bg-card/40 p-8 text-center",
        className,
      )}
      data-empty-state="empty"
    >
      <div className="mb-3 text-muted-foreground">
        {icon ?? <Inbox className="size-8" aria-hidden />}
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {cta ? (
        <Button size="sm" className="mt-4" onClick={cta.onClick}>
          {cta.label}
        </Button>
      ) : null}
    </div>
  );
}

// ─────────────────────────────────────────────
// "stub" variant — not yet wired
// ─────────────────────────────────────────────
function EmptyStateStub({
  title,
  phase,
  features,
  className,
}: StubVariantProps) {
  const list = features ?? phase.features;
  return (
    <div
      className={cn(
        "flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-dashed bg-card/40 p-8 text-center",
        className,
      )}
      data-empty-state="stub"
    >
      <div className="mb-3 text-muted-foreground">
        <Construction className="size-8" aria-hidden />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Not yet wired. Lands with Phase {phase.number}.
      </p>
      {list.length ? (
        <ul className="mt-4 space-y-1 text-left text-sm text-muted-foreground">
          {list.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <span className="mt-1 size-1 rounded-full bg-muted-foreground" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-6 text-xs text-muted-foreground">
        Spec → Phase {phase.number} ({phase.title})
      </p>
    </div>
  );
}
