/**
 * ServicesHistory — Q12 "History" tab.
 *
 * Top: flaky leaderboard (last 24h) — services with the most status
 * transitions float to the top. Each row shows transitions, checks,
 * and uptime %.
 *
 * Bottom: when a row is selected, render the same per-service latency
 * chart as the Current tab's sheet, inline this time.
 */
import { useState } from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { EmptyState } from "@/components/primitives/EmptyState";
import {
  useFlakyServices,
  useServiceHistory,
  type FlakyRow,
} from "@/lib/api/services";

export function ServicesHistory() {
  const { data, isLoading } = useFlakyServices(24);
  const rows = data ?? [];
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const columns: DataListColumn<FlakyRow>[] = [
    {
      id: "name",
      header: "Service",
      primary: true,
      cell: (row) => (
        <span>
          <span className="font-medium">{row.name}</span>
          <code className="ml-2 text-xs text-muted-foreground">{row.slug}</code>
        </span>
      ),
    },
    {
      id: "transitions",
      header: "Transitions",
      cell: (row) => (
        <StatusBadge tone={row.transitions > 0 ? "warn" : "ok"}>
          {row.transitions}
        </StatusBadge>
      ),
    },
    {
      id: "uptime",
      header: "Uptime",
      cell: (row) => (
        <span className="font-mono text-xs">
          {row.uptime_pct.toFixed(1)}%
        </span>
      ),
    },
    {
      id: "checks",
      header: "Checks",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">{row.checks}</span>
      ),
    },
    {
      id: "now",
      header: "Now",
      cell: (row) => (
        <StatusBadge tone={row.current_status}>
          {row.current_status}
        </StatusBadge>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Flaky in the last 24h</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-24" />
          ) : (
            <DataList
              data={rows}
              columns={columns}
              getKey={(row) => row.slug}
              onRowClick={(row) => setSelectedSlug(row.slug)}
              empty={
                <EmptyState
                  variant="empty"
                  title="All quiet"
                  description="No status transitions in the last 24h. Either every service is stable or no checks ran."
                />
              }
            />
          )}
        </CardContent>
      </Card>

      <LatencyPanel slug={selectedSlug} />
    </div>
  );
}

// ─────────────────────────────────────────────
// Latency panel — inline chart for the row the user picked
// ─────────────────────────────────────────────
function LatencyPanel({ slug }: { slug: string | null }) {
  const history = useServiceHistory(slug, 200);
  const rows = history.data ?? [];
  const series = [...rows].reverse().map((row) => ({
    t: new Date(row.checked_at).toLocaleTimeString(),
    ms: row.latency_ms ?? null,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">
          {slug ? `${slug} — latency` : "Pick a service"}
        </CardTitle>
      </CardHeader>
      <CardContent className="h-56">
        {!slug ? (
          <p className="text-sm text-muted-foreground">
            Click a row above to see its latency history.
          </p>
        ) : history.isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : series.length === 0 ? (
          <EmptyState
            variant="empty"
            title="No history rows yet"
            description="The worker hasn't recorded any checks for this service in the selected window."
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <XAxis dataKey="t" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="ms"
                stroke="currentColor"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
