/**
 * /agents — Q12 tabs (Roster · Sessions).
 *
 * Per Q6a split, this page is about agents that DO work. LLM endpoints
 * and cost live under /models.
 */
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { AgentsRoster } from "@/components/agents/AgentsRoster";
import { AgentsSessions } from "@/components/agents/AgentsSessions";

export default function AgentsRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Agents</h1>
        <p className="text-sm text-muted-foreground">
          Local agents (Hermes, Claude Code, Codex, Windsurf, Cursor)
          and their session history. Model usage and cost live under
          /models.
        </p>
      </header>

      <Tabs defaultValue="roster" className="space-y-4">
        <TabsList>
          <TabsTrigger value="roster">Roster</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="roster">
          <AgentsRoster />
        </TabsContent>
        <TabsContent value="sessions">
          <AgentsSessions />
        </TabsContent>
      </Tabs>
    </section>
  );
}
