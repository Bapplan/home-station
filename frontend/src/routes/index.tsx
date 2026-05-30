/**
 * Home dashboard — 8 cards in a responsive grid.
 */
import { ActiveProjectsCard } from "@/components/cards/ActiveProjectsCard";
import { OpenReviewCard } from "@/components/cards/OpenReviewCard";
import { WikiHealthCard } from "@/components/cards/WikiHealthCard";
import { HermesStatusCard } from "@/components/cards/HermesStatusCard";
import { RecentSessionsCard } from "@/components/cards/RecentSessionsCard";
import { ServiceHealthCard } from "@/components/cards/ServiceHealthCard";
import { ModelCostCard } from "@/components/cards/ModelCostCard";
import { RecentDocsCard } from "@/components/cards/RecentDocsCard";

export default function HomeRoute() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <ActiveProjectsCard />
      <OpenReviewCard />
      <WikiHealthCard />
      <HermesStatusCard />
      <ServiceHealthCard />
      <RecentSessionsCard />
      <ModelCostCard />
      <RecentDocsCard />
    </div>
  );
}
