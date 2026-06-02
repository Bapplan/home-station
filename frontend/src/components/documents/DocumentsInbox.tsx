/**
 * DocumentsInbox — Q12 "Inbox" tab.
 *
 * Lists documents that look "incoming" — currently inferred as items
 * with no project FK + an "inbox" path component. Once the indexer
 * pipeline pumps real inbox metadata this filter tightens.
 */
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { EmptyState } from "@/components/primitives/EmptyState";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { useDocuments, type Document } from "@/lib/api/documents";

export function DocumentsInbox() {
  const { data, isLoading } = useDocuments();
  const inbox = (data ?? []).filter(
    (doc) => doc.project === null || /(^|\/)inbox(\/|$)/i.test(doc.path),
  );

  const columns: DataListColumn<Document>[] = [
    {
      id: "title",
      header: "Title",
      primary: true,
      cell: (doc) => (
        <span>
          <span className="font-medium">{doc.title}</span>
          <code className="ml-2 text-xs text-muted-foreground">{doc.path}</code>
        </span>
      ),
    },
    {
      id: "type",
      header: "Type",
      cell: (doc) => <StatusBadge tone="info">{doc.document_type}</StatusBadge>,
    },
    {
      id: "updated",
      header: "Updated",
      cell: (doc) => <RelativeTime date={doc.updated_at} />,
    },
  ];

  if (isLoading) return <Card className="h-32 animate-pulse" />;

  return (
    <Card className="p-3">
      <DataList
        data={inbox}
        columns={columns}
        getKey={(doc) => doc.id}
        empty={
          <EmptyState
            variant="empty"
            title="Inbox is empty"
            description="Documents without a project link or sitting under an inbox/ path will surface here."
          />
        }
      />
    </Card>
  );
}
