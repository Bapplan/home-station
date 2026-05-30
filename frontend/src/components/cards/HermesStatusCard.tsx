/**
 * Hermes status card — polls /api/hermes/status/ every 10s.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

type HermesStatus = { online: boolean; reason?: string };

export function HermesStatusCard() {
  const { data, isLoading } = useQuery({
    queryKey: ["hermes-status"],
    queryFn: () => api.get("/api/hermes/status/") as Promise<HermesStatus>,
    refetchInterval: 10_000,
  });
  const online = data?.online ?? false;
  return (
    <Card>
      <CardHeader><CardTitle>Hermes</CardTitle></CardHeader>
      <CardContent className="flex items-center gap-2">
        <Badge variant={online ? "default" : "destructive"}>
          {isLoading ? "…" : online ? "Online" : "Offline"}
        </Badge>
        {data?.reason && (
          <span className="text-xs text-muted-foreground">{data.reason}</span>
        )}
      </CardContent>
    </Card>
  );
}
