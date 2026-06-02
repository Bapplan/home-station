/**
 * Home — hero strip on top, 8 cards below.
 *
 * Hero polls every 5s through useDashboardSummary; the 8 cards keep
 * their own per-card endpoints (no churn to existing flows in PR2).
 * Each card sits inside a CardErrorBoundary so one broken card cannot
 * blank the rest of the home page.
 */
import { ActiveProjectsCard } from "@/components/cards/ActiveProjectsCard";
import { OpenReviewCard } from "@/components/cards/OpenReviewCard";
import { WikiHealthCard } from "@/components/cards/WikiHealthCard";
import { HermesStatusCard } from "@/components/cards/HermesStatusCard";
import { RecentSessionsCard } from "@/components/cards/RecentSessionsCard";
import { ServiceHealthCard } from "@/components/cards/ServiceHealthCard";
import { ModelCostCard } from "@/components/cards/ModelCostCard";
import { RecentDocsCard } from "@/components/cards/RecentDocsCard";
import { HeroStrip } from "@/components/home/HeroStrip";
import { CardErrorBoundary } from "@/components/app-shell/ErrorBoundaries";
import type { ComponentType } from "react";

const CARDS: Array<{ label: string; component: ComponentType }> = [
  { label: "Active projects", component: ActiveProjectsCard },
  { label: "Open review", component: OpenReviewCard },
  { label: "Wiki health", component: WikiHealthCard },
  { label: "Hermes status", component: HermesStatusCard },
  { label: "Service health", component: ServiceHealthCard },
  { label: "Recent sessions", component: RecentSessionsCard },
  { label: "Model cost", component: ModelCostCard },
  { label: "Recent docs", component: RecentDocsCard },
];

export default function HomeRoute() {
  return (
    <div className="space-y-6">
      <HeroStrip />
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {CARDS.map(({ label, component: C }) => (
          <CardErrorBoundary key={label} label={label}>
            <C />
          </CardErrorBoundary>
        ))}
      </section>
    </div>
  );
}
