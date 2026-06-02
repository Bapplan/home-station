/**
 * ServicesCurrent — Q12 "Current" tab.
 *
 * Live DataList of every monitored service. Row click opens a side
 * Sheet with the recent latency chart and the last 50 check rows.
 * Polls at 10s for the list and 30s for the per-service history.
 */
import { useMemo, useState } from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { PulseDot } from "@/components/primitives/PulseDot";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { EmptyState } from "@/components/primitives/EmptyState";
import {
  useServiceHistory,
  useServices,
  type Service,
  type ServiceCheck,
} from "@/lib/api/services";

export function ServicesCurrent() {
  const { data, isLoading } = useServices();
  const services = data ?? [];

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const columns: DataListColumn<Service>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Service",
        primary: true,
        cell: (svc) => (
          <span className="flex items-center gap-2">
            <PulseDot tone={svc.current_status} />
            <span className="font-medium">{svc.name}</span>
            <code className="text-xs text-muted-foreground">{svc.slug}</code>
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: (svc) => (
          <StatusBadge tone={svc.current_status}>
            {svc.current_status}
          </StatusBadge>
        ),
      },
      {
        id: "type",
        header: "Type",
        cell: (svc) => (
          <span className="text-xs text-muted-foreground">
            {svc.service_type}
          </span>
        ),
      },
      {
        id: "last_checked",
        header: "Last checked",
        cell: (svc) => <RelativeTime date={svc.last_checked_at} />,
      },
    ],
    [],
  );

  if (isLoading) return <Skeleton className="h-48" />;

  return (
    <>
      <Card className="p-4">
        <DataList
          data={services}
          columns={columns}
          getKey={(svc) => svc.slug}
          onRowClick={(svc) => setSelectedSlug(svc.slug)}
          empty={
            <EmptyState
              variant="empty"
              title="No services tracked yet"
              description="Run `just check-services` (or wait for the scheduled job) to populate the list."
            />
          }
        />
      </Card>

      <ServiceDetailSheet
        slug={selectedSlug}
        onClose={() => setSelectedSlug(null)}
      />
    </>
  );
}

// ─────────────────────────────────────────────
// Side sheet — recent latency + last check rows
// ─────────────────────────────────────────────
function ServiceDetailSheet({
  slug,
  onClose,
}: {
  slug: string | null;
  onClose: () => void;
}) {
  const history = useServiceHistory(slug, 50);
  const rows = history.data ?? [];

  // Recharts wants oldest-first; backend returns newest-first.
  const series = useMemo(
    () =>
      [...rows]
        .reverse()
        .map((row) => ({
          t: new Date(row.checked_at).toLocaleTimeString(),
          ms: row.latency_ms ?? null,
        })),
    [rows],
  );

  const lastFail = rows.find((r) => r.status !== "ok");

  return (
    <Sheet open={Boolean(slug)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full max-w-xl">
        <SheetHeader>
          <SheetTitle>{slug ?? "Service"}</SheetTitle>
          <SheetDescription>
            Last 50 checks. Latency in milliseconds; gaps mean the check
            failed before measuring.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 h-48 w-full">
          {history.isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : series.length === 0 ? (
            <EmptyState
              variant="empty"
              title="No history yet"
              description="History rows appear as the worker runs its check schedule."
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
        </div>

        {lastFail ? (
          <Card className="mt-4 border-rose-500/30 bg-rose-500/5 p-3 text-xs">
            <p className="font-medium">Most recent failure</p>
            <p className="text-muted-foreground">
              <RelativeTime date={lastFail.checked_at} /> —{" "}
              {lastFail.status}
            </p>
            {lastFail.error ? (
              <pre className="mt-1 whitespace-pre-wrap break-words text-[11px]">
                {lastFail.error}
              </pre>
            ) : null}
          </Card>
        ) : null}

        <RowList rows={rows} />
      </SheetContent>
    </Sheet>
  );
}

function RowList({ rows }: { rows: ServiceCheck[] }) {
  if (rows.length === 0) return null;
  return (
    <ol className="mt-4 max-h-64 space-y-1 overflow-auto text-xs">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex items-center gap-2 border-b border-border/40 py-1"
        >
          <StatusBadge tone={row.status}>{row.status}</StatusBadge>
          <span className="text-muted-foreground">
            <RelativeTime date={row.checked_at} />
          </span>
          {row.latency_ms != null ? (
            <span className="ml-auto font-mono">{row.latency_ms} ms</span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
