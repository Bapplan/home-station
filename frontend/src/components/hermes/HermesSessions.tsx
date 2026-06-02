/**
 * HermesSessions — Q12 Sessions tab.
 *
 * Lists active sessions from Hermes' sessions.json. Schema varies by
 * Hermes version, so we render best-effort columns (title, project,
 * started_at) and fall back to the full row JSON in a fold-out.
 */
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { EmptyState } from "@/components/primitives/EmptyState";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { useHermesSessions, type HermesSession } from "@/lib/api/hermes";

export function HermesSessions() {
  const { data, isLoading } = useHermesSessions();
  const rows = data ?? [];

  const columns: DataListColumn<HermesSession>[] = [
    {
      id: "title",
      header: "Session",
      primary: true,
      cell: (row) => (
        <span className="font-medium">
          {(row.title as string) || (row.id as string) || "(unnamed)"}
        </span>
      ),
    },
    {
      id: "project",
      header: "Project",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {(row.project as string) ?? "—"}
        </span>
      ),
    },
    {
      id: "started_at",
      header: "Started",
      cell: (row) => <RelativeTime date={(row.started_at as string) ?? null} />,
    },
  ];

  if (isLoading) return <Card className="h-32 animate-pulse" />;

  return (
    <Card className="p-3">
      <DataList
        data={rows}
        columns={columns}
        getKey={(row, i = 0) =>
          (row.id as string | undefined) ??
          (row.title as string | undefined) ??
          String(i)
        }
        empty={
          <EmptyState
            variant="empty"
            title="No active Hermes sessions"
            description="Sessions surface here once Hermes writes sessions.json on the host."
          />
        }
      />
    </Card>
  );
}
