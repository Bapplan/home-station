/**
 * DocumentsAll — Q12 "All" tab.
 *
 * Live DataList of every indexed document. Tags render as info chips;
 * the type chip is tinted to make scanning a long list faster.
 */
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { EmptyState } from "@/components/primitives/EmptyState";
import { useDocuments, type Document } from "@/lib/api/documents";

export function DocumentsAll() {
  const { data, isLoading } = useDocuments();
  const rows = data ?? [];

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
      id: "tags",
      header: "Tags",
      cell: (doc) => (
        <span className="flex flex-wrap gap-1">
          {doc.tags.length === 0 ? (
            <span className="text-xs text-muted-foreground">—</span>
          ) : (
            doc.tags.slice(0, 3).map((tag) => (
              <StatusBadge key={tag} tone="info">
                {tag}
              </StatusBadge>
            ))
          )}
        </span>
      ),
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
        data={rows}
        columns={columns}
        getKey={(doc) => doc.id}
        empty={
          <EmptyState
            variant="empty"
            title="No documents indexed yet"
            description="Drop files into a watched folder or run the document scanner to populate this list."
          />
        }
      />
    </Card>
  );
}
