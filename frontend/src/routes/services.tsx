/**
 * /services — Current · History tabs (Q12).
 */
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { ServicesCurrent } from "@/components/services/ServicesCurrent";
import { ServicesHistory } from "@/components/services/ServicesHistory";

export default function ServicesRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Services</h1>
        <p className="text-sm text-muted-foreground">
          Health and uptime for every monitored service. Current snapshot
          and 24-hour flakiness leaderboard.
        </p>
      </header>

      <Tabs defaultValue="current" className="space-y-4">
        <TabsList>
          <TabsTrigger value="current">Current</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="current">
          <ServicesCurrent />
        </TabsContent>

        <TabsContent value="history">
          <ServicesHistory />
        </TabsContent>
      </Tabs>
    </section>
  );
}
