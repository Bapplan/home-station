/**
 * ModelsProviders — Q12 Providers tab.
 *
 * Two tables: cost per provider (top), then cost per (provider, model)
 * pair. Both come from the same /summary/ endpoint, sorted server-side
 * by cost descending.
 */
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { EmptyState } from "@/components/primitives/EmptyState";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useModelsSummary } from "@/lib/api/models-usage";

type ProviderRow = {
  provider: string;
  cost_usd: number;
  input_tokens: number;
  output_tokens: number;
};

type ModelRow = ProviderRow & { model: string };

export function ModelsProviders() {
  const { data, isLoading } = useModelsSummary(30);

  if (isLoading) return <Skeleton className="h-32" />;
  if (!data)
    return <p className="text-sm text-rose-400">Failed to load summary.</p>;

  const providerColumns: DataListColumn<ProviderRow>[] = [
    {
      id: "provider",
      header: "Provider",
      primary: true,
      cell: (row) => <span className="font-medium">{row.provider}</span>,
    },
    {
      id: "cost",
      header: "Cost",
      cell: (row) => (
        <StatusBadge tone="info">${row.cost_usd.toFixed(2)}</StatusBadge>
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
  ];

  const modelColumns: DataListColumn<ModelRow>[] = [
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
      id: "cost",
      header: "Cost",
      cell: (row) => (
        <StatusBadge tone="info">${row.cost_usd.toFixed(2)}</StatusBadge>
      ),
    },
    {
      id: "tokens",
      header: "Tokens",
      cell: (row) => (
        <span className="font-mono text-xs">
          {row.input_tokens.toLocaleString()} / {row.output_tokens.toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card className="p-3">
        <DataList
          data={data.by_provider as ProviderRow[]}
          columns={providerColumns}
          getKey={(row) => row.provider}
          empty={
            <EmptyState
              variant="empty"
              title="No provider data"
              description="Will populate as usage rows accumulate."
            />
          }
        />
      </Card>

      <Card className="p-3">
        <DataList
          data={data.by_model as ModelRow[]}
          columns={modelColumns}
          getKey={(row) => `${row.provider}:${row.model}`}
          empty={
            <EmptyState
              variant="empty"
              title="No model data"
              description="Will populate as usage rows accumulate."
            />
          }
        />
      </Card>
    </div>
  );
}
