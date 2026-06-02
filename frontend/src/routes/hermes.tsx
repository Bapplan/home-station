/**
 * /hermes — Q12 tabs (Status · Sessions · Skills · Memory · Send).
 *
 * Hermes is read-only from the dashboard's point of view except for
 * the Send tab, which writes one JSON file per submission into the
 * narrow :rw inbox mount (D2).
 */
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { HermesStatus } from "@/components/hermes/HermesStatus";
import { HermesSessions } from "@/components/hermes/HermesSessions";
import { HermesSkills } from "@/components/hermes/HermesSkills";
import { HermesMemory } from "@/components/hermes/HermesMemory";
import { HermesSend } from "@/components/hermes/HermesSend";

export default function HermesRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Hermes</h1>
        <p className="text-sm text-muted-foreground">
          Main agent coordinator. Read status, sessions, skills, memory
          — and dispatch tasks via the one-way command inbox.
        </p>
      </header>

      <Tabs defaultValue="status" className="space-y-4">
        <TabsList>
          <TabsTrigger value="status">Status</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="memory">Memory</TabsTrigger>
          <TabsTrigger value="send">Send</TabsTrigger>
        </TabsList>

        <TabsContent value="status">
          <HermesStatus />
        </TabsContent>
        <TabsContent value="sessions">
          <HermesSessions />
        </TabsContent>
        <TabsContent value="skills">
          <HermesSkills />
        </TabsContent>
        <TabsContent value="memory">
          <HermesMemory />
        </TabsContent>
        <TabsContent value="send">
          <HermesSend />
        </TabsContent>
      </Tabs>
    </section>
  );
}
