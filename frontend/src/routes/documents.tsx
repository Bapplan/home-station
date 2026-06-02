/**
 * /documents — Q12 tabs (All · By Type · Inbox).
 */
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { DocumentsAll } from "@/components/documents/DocumentsAll";
import { DocumentsByType } from "@/components/documents/DocumentsByType";
import { DocumentsInbox } from "@/components/documents/DocumentsInbox";

export default function DocumentsRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Documents</h1>
        <p className="text-sm text-muted-foreground">
          Private notes, PDFs, and other documents picked up by the
          indexer. Metadata only — full content stays on disk.
        </p>
      </header>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="by-type">By Type</TabsTrigger>
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <DocumentsAll />
        </TabsContent>
        <TabsContent value="by-type">
          <DocumentsByType />
        </TabsContent>
        <TabsContent value="inbox">
          <DocumentsInbox />
        </TabsContent>
      </Tabs>
    </section>
  );
}
