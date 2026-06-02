/**
 * /wiki — Browser · Health · Inbox tabs (Q12).
 *
 * Each tab is self-contained; switching tabs does not refetch the others
 * (TanStack Query keeps their cache while the user moves around).
 */
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { WikiBrowser } from "@/components/wiki/WikiBrowser";
import { WikiHealth } from "@/components/wiki/WikiHealth";
import { WikiInbox } from "@/components/wiki/WikiInbox";

export default function WikiRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Wiki</h1>
        <p className="text-sm text-muted-foreground">
          Read the Knowledge Vault. Edits still go through Obsidian; the
          dashboard never writes back here.
        </p>
      </header>

      <Tabs defaultValue="browser" className="space-y-4">
        <TabsList>
          <TabsTrigger value="browser">Browser</TabsTrigger>
          <TabsTrigger value="health">Health</TabsTrigger>
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
        </TabsList>

        <TabsContent value="browser">
          <WikiBrowser />
        </TabsContent>
        <TabsContent value="health">
          <WikiHealth />
        </TabsContent>
        <TabsContent value="inbox">
          <WikiInbox />
        </TabsContent>
      </Tabs>
    </section>
  );
}
