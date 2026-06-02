/**
 * /hermes — stub route for redesign-spec Phase 4 (Hermes Integration).
 *
 * Renders an EmptyState `stub` variant pointing at the spec phase so the
 * shell shows a complete nav surface even before the Hermes reader and
 * "Send to Hermes" inbox writer are built.
 */
import { EmptyState } from "@/components/primitives/EmptyState";
import { SPEC_PHASES } from "@/lib/spec-phases";

export default function HermesRoute() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Hermes</h1>
        <p className="text-sm text-muted-foreground">
          Main agent coordinator. Status, sessions, skills, memory — and a
          one-way command inbox.
        </p>
      </header>
      <EmptyState
        variant="stub"
        title="Hermes integration"
        phase={SPEC_PHASES.hermes}
      />
    </div>
  );
}
