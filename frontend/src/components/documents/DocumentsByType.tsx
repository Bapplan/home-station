/**
 * DocumentsByType — Q12 "By Type" tab.
 *
 * Grid of KPI cards, one per document_type, plus a totals header. Clicks
 * filter the list view in the future (post-PR scope).
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/primitives/EmptyState";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { useDocumentsSummary } from "@/lib/api/documents";

const TONE_BY_TYPE: Record<string, string> = {
  note: "info",
  markdown: "info",
  pdf: "warn",
  docx: "warn",
  other: "idle",
};

export function DocumentsByType() {
  const { data, isLoading } = useDocumentsSummary();

  if (isLoading) return <Skeleton className="h-32" />;
  if (!data)
    return <p className="text-sm text-rose-400">Failed to load summary.</p>;

  if (data.total === 0) {
    return (
      <EmptyState
        variant="empty"
        title="No documents indexed yet"
        description="Once the indexer runs, you'll see counts by type here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {data.total} document{data.total === 1 ? "" : "s"} across{" "}
        {data.by_type.length} type{data.by_type.length === 1 ? "" : "s"}.
      </p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {data.by_type.map((bucket) => (
          <Card key={bucket.type}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm capitalize">
                {bucket.type}
              </CardTitle>
              <StatusBadge tone={TONE_BY_TYPE[bucket.type] ?? "idle"}>
                {bucket.count}
              </StatusBadge>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {bucket.count} document{bucket.count === 1 ? "" : "s"}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
