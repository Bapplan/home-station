/**
 * Services page — live list of all services + per-service latency history.
 *
 * Row click selects a service and renders its latency_ms history as a
 * Recharts line chart. List polls every 10s; history every 30s.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

// ─────────────────────────────────────────────
// Types — shape of API responses
// ─────────────────────────────────────────────
type Service = {
  id: string;
  slug: string;
  name: string;
  service_type: string;
  current_status: string;
  url: string;
  last_checked_at: string | null;
};

type Check = {
  id: number;
  status: string;
  latency_ms: number | null;
  error: string;
  checked_at: string;
};

// ─────────────────────────────────────────────
// Helpers — derive Badge variant from status string
// ─────────────────────────────────────────────
function statusVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "ok") return "default";
  if (status === "error" || status === "unhealthy") return "destructive";
  return "secondary";
}

// ─────────────────────────────────────────────
// Page component
// ─────────────────────────────────────────────
export default function ServicesRoute() {
  const [selected, setSelected] = useState<string | null>(null);

  // ── Data fetching ──────────────────────────
  const services = useQuery({
    queryKey: ["services"],
    queryFn: () => api.get("/api/services/"),
    refetchInterval: 10_000,
  });

  const history = useQuery({
    queryKey: ["service-history", selected ?? ""],
    queryFn: () =>
      api.get(
        `/api/services/${selected}/history/?limit=200` as `/api/services/{slug}/history/`,
      ),
    enabled: Boolean(selected),
    refetchInterval: 30_000,
  });

  // ── Normalize rows ─────────────────────────
  const rows = toRows<Service>(services.data);

  // Default selection on first load: highlight the first service so the chart
  // isn't empty if the user just navigated in.
  if (!selected && rows.length > 0) {
    setSelected(rows[0].slug);
  }

  // ── Prepare chart data ─────────────────────
  const points = toRows<Check>(history.data)
    .map(c => ({
      t: new Date(c.checked_at).getTime(),
      latency: c.latency_ms ?? 0,
    }))
    .sort((a, b) => a.t - b.t);

  // ── Render ─────────────────────────────────
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Services</h1>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No services registered.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last checked</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(s => (
              <TableRow
                key={s.slug}
                onClick={() => setSelected(s.slug)}
                className={
                  "cursor-pointer " +
                  (s.slug === selected ? "bg-muted" : "")
                }
              >
                <TableCell>{s.name}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{s.service_type}</TableCell>
                <TableCell>
                  <Badge variant={statusVariant(s.current_status)}>{s.current_status}</Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {s.last_checked_at ? new Date(s.last_checked_at).toLocaleString() : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {selected && (
        <Card>
          <CardHeader>
            <CardTitle>Latency history — {selected}</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {history.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : points.length < 2 ? (
              <p className="text-sm text-muted-foreground">Not enough data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={points}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="t"
                    tickFormatter={t => new Date(t).toLocaleTimeString()}
                    minTickGap={40}
                  />
                  <YAxis />
                  <Tooltip
                    labelFormatter={t => new Date(t as number).toLocaleString()}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    formatter={(v: any) => [`${v ?? "—"} ms`, "Latency"]}
                  />
                  <Line type="monotone" dataKey="latency" dot={false} strokeWidth={1.5} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
