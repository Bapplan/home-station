/**
 * /review — Q12 tabs (Open · Approved · Rejected).
 *
 * The Open tab is where 99% of triage happens; Approved / Rejected
 * exist for audit. Each list mounts its own ReviewList instance so
 * the keyboard handler only fires for the active tab.
 */
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { ReviewList } from "@/components/review/ReviewList";

export default function ReviewRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Review queue</h1>
        <p className="text-sm text-muted-foreground">
          The single gate for changes into the Knowledge Vault. Approve
          to merge; reject to soft-delete (audit trail kept).
        </p>
      </header>

      <Tabs defaultValue="open" className="space-y-4">
        <TabsList>
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>

        <TabsContent value="open" className="space-y-3">
          <ReviewList status="open" emptyTitle="Inbox zero" />
        </TabsContent>
        <TabsContent value="approved">
          <ReviewList status="approved" emptyTitle="No approved items yet" />
        </TabsContent>
        <TabsContent value="rejected">
          <ReviewList status="rejected" emptyTitle="No rejected items" />
        </TabsContent>
      </Tabs>
    </section>
  );
}
