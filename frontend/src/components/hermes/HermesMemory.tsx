/**
 * HermesMemory — Q12 Memory tab.
 *
 * Renders memory.json as a key/value view if shape is shallow, otherwise
 * falls back to pretty-printed JSON. We don't pretend to know Hermes'
 * memory schema — just surface what's there.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/primitives/EmptyState";
import { useHermesMemory } from "@/lib/api/hermes";

export function HermesMemory() {
  const { data, isLoading } = useHermesMemory();

  if (isLoading) return <Skeleton className="h-32" />;

  if (!data || Object.keys(data).length === 0) {
    return (
      <EmptyState
        variant="empty"
        title="Hermes has no memory recorded"
        description="Memory summaries from memory.json render here. Missing file shows up as empty."
      />
    );
  }

  return (
    <div className="space-y-4">
      {Object.entries(data).map(([key, value]) => (
        <Card key={key}>
          <CardHeader>
            <CardTitle className="text-sm capitalize">{key}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {Array.isArray(value) ? (
              <ul className="list-disc space-y-1 pl-5 text-xs">
                {value.map((item, i) => (
                  <li key={i}>
                    {typeof item === "string" ? item : JSON.stringify(item)}
                  </li>
                ))}
              </ul>
            ) : typeof value === "string" ? (
              <p className="whitespace-pre-wrap">{value}</p>
            ) : (
              <pre className="overflow-auto rounded bg-muted/40 p-2 text-[11px]">
                {JSON.stringify(value, null, 2)}
              </pre>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
