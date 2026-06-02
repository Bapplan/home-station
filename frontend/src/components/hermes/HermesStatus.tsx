/**
 * HermesStatus — Q12 Status tab.
 *
 * Pulse dot + state + last-seen relative time. Raw status payload is
 * shown as JSON so a Hermes operator can see what's in status.json
 * without leaving the dashboard.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PulseDot } from "@/components/primitives/PulseDot";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { useHermesStatus } from "@/lib/api/hermes";

function deriveState(raw: Record<string, unknown> | undefined): {
  state: "running" | "idle" | "down" | "unknown";
  reason: string | null;
} {
  if (!raw) return { state: "unknown", reason: null };
  if (raw.online === true) return { state: "running", reason: null };
  const reason = typeof raw.reason === "string" ? raw.reason : null;
  if (reason && /no status file/i.test(reason))
    return { state: "unknown", reason };
  return { state: "down", reason };
}

const STATE_TONE: Record<string, string> = {
  running: "ok",
  idle: "info",
  down: "down",
  unknown: "idle",
};

export function HermesStatus() {
  const { data, isLoading } = useHermesStatus();

  if (isLoading) return <Skeleton className="h-32" />;

  const { state, reason } = deriveState(data);
  const tone = STATE_TONE[state];
  const lastSeen =
    (data?.lastSeenAt as string | undefined) ??
    (data?.last_seen_at as string | undefined) ??
    null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PulseDot tone={tone} />
            <span className="capitalize">{state}</span>
            <StatusBadge tone={tone}>{state}</StatusBadge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {lastSeen ? (
            <p className="text-muted-foreground">
              last seen <RelativeTime date={lastSeen} />
            </p>
          ) : null}
          {reason ? (
            <p className="text-xs text-muted-foreground">reason: {reason}</p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Raw status.json</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="overflow-auto rounded bg-muted/40 p-3 text-[11px]">
            {JSON.stringify(data ?? {}, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
