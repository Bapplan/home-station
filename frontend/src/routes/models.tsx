/**
 * /models — Q12 tabs (Usage · Cost · Providers).
 *
 * Per Q6a split, this page is about LLM endpoints (OpenAI, Anthropic,
 * OpenRouter, local) and their usage/cost. Agents that USE these
 * models live under /agents.
 */
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { ModelsUsage } from "@/components/models/ModelsUsage";
import { ModelsCost } from "@/components/models/ModelsCost";
import { ModelsProviders } from "@/components/models/ModelsProviders";

export default function ModelsRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Models</h1>
        <p className="text-sm text-muted-foreground">
          LLM endpoints, usage, and cost. Recent activity, 30-day cost
          trend, and per-provider breakdowns.
        </p>
      </header>

      <Tabs defaultValue="cost" className="space-y-4">
        <TabsList>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="cost">Cost</TabsTrigger>
          <TabsTrigger value="providers">Providers</TabsTrigger>
        </TabsList>

        <TabsContent value="usage">
          <ModelsUsage />
        </TabsContent>
        <TabsContent value="cost">
          <ModelsCost />
        </TabsContent>
        <TabsContent value="providers">
          <ModelsProviders />
        </TabsContent>
      </Tabs>
    </section>
  );
}
