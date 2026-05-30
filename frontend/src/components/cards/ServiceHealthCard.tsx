/**
 * Service health card — lists services with status badges; polls every 10s.
 * Uses Recharts for a small sparkline of the first service's latency history.
 */
import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, LineChart, Line } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

type Service = { slug: string; name: string; current_status: string };
type Check = { latency_ms: number | null; checked_at: string };

// ─────────────────────────────────────────────
// Badge variant mapper — maps service status to shadcn Badge variant
// ─────────────────────────────────────────────
function statusVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "ok") return "default";
  if (status === "error" || status === "unhealthy") return "destructive";
  return "secondary";
}

export function ServiceHealthCard() {
  // ─────────────────────────────────────────────
  // Services list — polls every 10s for live status
  // ─────────────────────────────────────────────
  const { data } = useQuery({
    queryKey: ["services"],
    queryFn: () => api.get("/api/services/"),
    refetchInterval: 10_000,
  });
  const services = toRows<Service>(data);
  const first = services[0];

  // ─────────────────────────────────────────────
  // History for sparkline — only fetched when at least one service exists
  // ─────────────────────────────────────────────
  const { data: history } = useQuery({
    queryKey: ["service-history", first?.slug ?? ""],
    queryFn: () =>
      api.get(`/api/services/${first!.slug}/history/` as "/api/services/{slug}/history/"),
    enabled: Boolean(first?.slug),
    refetchInterval: 30_000,
  });
  const points = toRows<Check>(history)
    .map(c => ({ y: c.latency_ms ?? 0 }))
    .reverse();

  return (
    <Card>
      <CardHeader><CardTitle>Service Health</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {services.length === 0 ? (
          <p className="text-sm text-muted-foreground">No services registered.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {services.map(s => (
              <li key={s.slug} className="flex items-center gap-2">
                <span className="flex-1 truncate">{s.name}</span>
                <Badge variant={statusVariant(s.current_status)}>{s.current_status}</Badge>
              </li>
            ))}
          </ul>
        )}
        {/* Latency sparkline — shown only when history data is available */}
        {first && points.length > 1 && (
          <div className="h-12">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points}>
                <Line type="monotone" dataKey="y" dot={false} strokeWidth={1.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
