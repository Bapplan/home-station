/**
 * /models — stub route for redesign-spec Phase 11 (Model & API Usage).
 *
 * Split from /agents per grill Q6a so model endpoints (OpenAI / Anthropic
 * / OpenRouter / local) live on their own page with cost + usage data.
 */
import { EmptyState } from "@/components/primitives/EmptyState";
import { SPEC_PHASES } from "@/lib/spec-phases";

export default function ModelsRoute() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Models</h1>
        <p className="text-sm text-muted-foreground">
          LLM endpoints, usage and cost. Separate from Agents — the things
          that use models versus the models themselves.
        </p>
      </header>
      <EmptyState
        variant="stub"
        title="Model usage"
        phase={SPEC_PHASES.models}
      />
    </div>
  );
}
