/**
 * /documents — stub route for redesign-spec Phase 6 (Documents & Notes).
 *
 * Once the indexer ships this lists detected documents with filters by
 * type and project, plus an inbox of items awaiting review.
 */
import { EmptyState } from "@/components/primitives/EmptyState";
import { SPEC_PHASES } from "@/lib/spec-phases";

export default function DocumentsRoute() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Documents</h1>
        <p className="text-sm text-muted-foreground">
          Private notes, PDFs, and other documents picked up by the
          indexer. Metadata only — full content stays on disk.
        </p>
      </header>
      <EmptyState
        variant="stub"
        title="Documents"
        phase={SPEC_PHASES.documents}
      />
    </div>
  );
}
