/**
 * ModelsUsage — Q12 Usage tab.
 *
 * Recent usage rows from /api/model-usage/. Each row shows provider,
 * model, tokens, cost, and either the import id or the period date.
 */
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { EmptyState } from "@/components/primitives/EmptyState";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { useModelUsage, type ModelUsage } from "@/lib/api/models-usage";

export function ModelsUsage() {
  const { data, isLoading } = useModelUsage();
  const rows = data ?? [];

  const columns: DataListColumn<ModelUsage>[] = [
    {
      id: "model",
      header: "Model",
      primary: true,
      cell: (row) => (
        <span>
          <span className="font-medium">{row.model}</span>
          <code className="ml-2 text-xs text-muted-foreground">
            {row.provider}
          </code>
        </span>
      ),
    },
    {
      id: "tokens",
      header: "Tokens",
      cell: (row) => (
        <span className="font-mono text-xs">
          {row.input_tokens.toLocaleString()} in /{" "}
          {row.output_tokens.toLocaleString()} out
        </span>
      ),
    },
    {
      id: "cost",
      header: "Cost",
      cell: (row) => (
        <StatusBadge tone="info">${Number(row.cost_usd).toFixed(2)}</StatusBadge>
      ),
    },
    {
      id: "period",
      header: "When",
      cell: (row) =>
        row.period_date ? (
          <span className="text-xs text-muted-foreground">{row.period_date}</span>
        ) : (
          <RelativeTime date={row.created_at} />
        ),
    },
  ];

  if (isLoading) return <Card className="h-32 animate-pulse" />;

  return (
    <Card className="p-3">
      <DataList
        data={rows}
        columns={columns}
        getKey={(row) => row.id}
        empty={
          <EmptyState
            variant="empty"
            title="No model usage recorded"
            description="Manual entries and provider imports appear here. Import a CSV or POST events to /api/model-usage/."
          />
        }
      />
    </Card>
  );
}
